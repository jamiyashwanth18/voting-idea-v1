"""GET /ideas: the public ranked board, its empty state and its pages (US-004).

Users are made at run time and no password is written in code. Ideas and votes are made
through the API: an idea is posted by a signed-in user, and each vote is one user's vote.
"""

import secrets
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user, user_key
from app.models import Idea, Vote


def _bearer(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _account(db_session: Session, name: str) -> tuple[str, str]:
    """A new account made for this test only. Returns its email and its password."""
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


def _token(client: TestClient, email: str, pw: str) -> str:
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return tok


def _voters(client: TestClient, db_session: Session, count: int) -> list[dict[str, str]]:
    """`count` signed-in users, as Authorization headers."""
    heads = []
    for number in range(count):
        email, pw = _account(db_session, f"voter{number}")
        heads.append(_bearer(_token(client, email, pw)))
    return heads


def _post_idea(client: TestClient, head: dict[str, str], title: str, text: str) -> str:
    response = client.post("/ideas", json={"title": title, "description": text}, headers=head)
    assert response.status_code in (200, 201), response.text
    return response.json()["id"]


def _vote(client: TestClient, head: dict[str, str], idea_id: str) -> None:
    response = client.post(f"/ideas/{idea_id}/vote", headers=head)
    assert response.status_code in (200, 201, 204), response.text


def _items(body: Any) -> list[dict[str, Any]]:
    assert isinstance(body, dict), body
    assert isinstance(body["items"], list)
    return body["items"]


def _all_pages(client: TestClient, limit: int) -> tuple[list[dict[str, Any]], list[int]]:
    """Walk the board from its first page to its last, with no token.

    Returns every item in the order received and the size of each page.
    """
    items: list[dict[str, Any]] = []
    sizes: list[int] = []
    cursor = None
    for _ in range(1000):
        params: dict[str, Any] = {"limit": limit}
        if cursor is not None:
            params["cursor"] = cursor
        response = client.get("/ideas", params=params)
        assert response.status_code == 200, response.text
        body = response.json()
        page = _items(body)
        sizes.append(len(page))
        items.extend(page)
        cursor = body.get("nextCursor")
        if cursor is None:
            return items, sizes
    raise AssertionError("The board never reached its last page.")


def test_tc013_visitor_without_a_token_gets_the_list_of_ideas(
    client: TestClient, db_session: Session
) -> None:
    heads = _voters(client, db_session, 4)
    wanted = {
        "Dark mode": ("Add a dark theme", 4),
        "Weekly meetups": ("Meet every Friday", 2),
        "Shared calendar": ("One calendar for events", 0),
    }
    for title, (text, votes) in wanted.items():
        idea_id = _post_idea(client, heads[0], title, text)
        for head in heads[:votes]:
            _vote(client, head, idea_id)

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    by_title = {item["title"]: item for item in _items(response.json())}
    for title, (text, votes) in wanted.items():
        assert title in by_title, f"{title} is not listed"
        assert by_title[title]["description"] == text
        assert by_title[title]["voteCount"] == votes


def test_tc014_public_list_is_ranked_and_hides_author_emails(
    client: TestClient, db_session: Session
) -> None:
    alice_email, alice_pw = _account(db_session, "alice")
    alice = _bearer(_token(client, alice_email, alice_pw))
    heads = _voters(client, db_session, 4)

    dark = _post_idea(client, alice, "Dark mode", "Add a dark theme")
    weekly = _post_idea(client, heads[0], "Weekly meetups", "Meet every Friday")
    shared = _post_idea(client, heads[0], "Shared calendar", "One calendar for events")
    for head in heads:
        _vote(client, head, dark)
    for head in heads[:2]:
        _vote(client, head, weekly)
        _vote(client, head, shared)

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    items = _items(response.json())
    ids = [item["id"] for item in items]
    for idea_id in (dark, shared, weekly):
        assert idea_id in ids
    assert ids.index(dark) < ids.index(shared) < ids.index(weekly)
    assert alice_email.lower() not in response.text.lower()
    assert "@example.com" not in response.text
    for item in items:
        assert item.get("hasVoted") is None


def test_tc015_paging_through_ideas_gives_no_repeats_or_gaps(
    client: TestClient, db_session: Session
) -> None:
    # Set up directly in the database: posting 25 ideas as one user is rate limited, and
    # the case only says the 25 ideas exist.
    voter_keys = []
    for number in range(3):
        email, _pw = _account(db_session, f"voter{number}")
        user = find_user(db_session, email)
        assert user is not None
        voter_keys.append(user_key(user))
    titles = [f"Idea {number:02d}" for number in range(1, 26)]
    start = datetime.now(UTC) - timedelta(hours=1)
    for number, title in enumerate(titles):
        votes = number % 4
        idea = Idea(
            id=str(uuid4()),
            author_id=voter_keys[0],
            title=title,
            description=f"Description of {title}",
            vote_count=votes,
            created_at=start + timedelta(seconds=number),
        )
        db_session.add(idea)
        db_session.flush()
        for key in voter_keys[:votes]:
            db_session.add(Vote(id=str(uuid4()), user_id=key, idea_id=idea.id))
    db_session.flush()

    first = client.get("/ideas", params={"limit": 10})
    assert first.status_code == 200, first.text
    first_body = first.json()
    assert len(_items(first_body)) < 25
    assert first_body.get("nextCursor") is not None

    items, sizes = _all_pages(client, 10)

    assert len(sizes) > 1
    assert all(size <= 10 for size in sizes)
    ids = [item["id"] for item in items]
    assert len(ids) == len(set(ids)), "An idea is repeated across pages"
    ours = [item for item in items if item["title"] in titles]
    assert sorted(item["title"] for item in ours) == sorted(titles)
    # One continuous ranking: votes high to low, then newest first, then id high to low.
    ranking = sorted(items, key=lambda item: item["id"], reverse=True)
    ranking = sorted(ranking, key=lambda item: item["createdAt"], reverse=True)
    ranking = sorted(ranking, key=lambda item: item["voteCount"], reverse=True)
    assert [item["id"] for item in ranking] == ids


def test_tc018_empty_board_returns_an_empty_list(client: TestClient) -> None:
    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    body = response.json()
    assert _items(body) == []
    assert body.get("nextCursor") is None


def test_tc019_list_fills_in_after_the_first_idea_is_posted(
    client: TestClient, db_session: Session
) -> None:
    before = client.get("/ideas")
    assert before.status_code == 200, before.text
    assert _items(before.json()) == []

    email, pw = _account(db_session, "alice")
    tok = _token(client, email, pw)
    created = client.post(
        "/ideas",
        json={"title": "First idea", "description": "Let us start here"},
        headers=_bearer(tok),
    )
    assert created.status_code in (200, 201), created.text

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    items = _items(response.json())
    assert len(items) == 1
    assert items[0]["title"] == "First idea"
    assert items[0]["description"] == "Let us start here"
    assert items[0]["voteCount"] == 0


# US-005: the board is ranked by votes, highest first, newest first among equals.


def _ours(client: TestClient, wanted: dict[str, str]) -> list[dict[str, Any]]:
    """The board with no token, kept to the ideas of this test, in the order received."""
    response = client.get("/ideas")
    assert response.status_code == 200, response.text
    ids = set(wanted.values())
    return [item for item in _items(response.json()) if item["id"] in ids]


def _post_with_votes(
    client: TestClient, author: dict[str, str], voters: list[dict[str, str]], title: str, votes: int
) -> str:
    idea_id = _post_idea(client, author, title, f"Description of {title}")
    for head in voters[:votes]:
        _vote(client, head, idea_id)
    return idea_id


def test_tc055_ideas_come_back_ordered_by_vote_count_highest_first(
    client: TestClient, db_session: Session
) -> None:
    heads = _voters(client, db_session, 3)
    # Posted in the order Quiet room, Rapid prototyping day, Free fruit Friday.
    ids = {}
    ids["Quiet room"] = _post_with_votes(client, heads[0], heads, "Quiet room", 1)
    ids["Rapid prototyping day"] = _post_with_votes(
        client, heads[0], heads, "Rapid prototyping day", 3
    )
    ids["Free fruit Friday"] = _post_with_votes(client, heads[0], heads, "Free fruit Friday", 2)

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    listed = _items(response.json())
    assert [(item["title"], item["voteCount"]) for item in listed] == [
        ("Rapid prototyping day", 3),
        ("Free fruit Friday", 2),
        ("Quiet room", 1),
    ]
    assert [item["id"] for item in listed] == [
        ids["Rapid prototyping day"],
        ids["Free fruit Friday"],
        ids["Quiet room"],
    ]


def test_tc057_ranking_continues_across_pages_with_no_repeats_or_gaps(
    client: TestClient, db_session: Session
) -> None:
    # Set up directly in the database: posting and voting through the API is rate limited
    # per user, and the case only says the 120 ideas exist.
    voter_keys = []
    for number in range(15):
        email, _pw = _account(db_session, f"voter{number}")
        user = find_user(db_session, email)
        assert user is not None
        voter_keys.append(user_key(user))
    created: dict[str, str] = {}
    start = datetime.now(UTC) - timedelta(hours=1)
    for number in range(120):
        title = f"Idea {number:03d}"
        votes = number % 16
        idea = Idea(
            id=str(uuid4()),
            author_id=voter_keys[0],
            title=title,
            description=f"Description of {title}",
            vote_count=votes,
            created_at=start + timedelta(seconds=number),
        )
        db_session.add(idea)
        db_session.flush()
        for key in voter_keys[:votes]:
            db_session.add(Vote(id=str(uuid4()), user_id=key, idea_id=idea.id))
        created[title] = idea.id
    db_session.flush()

    pages: list[list[dict[str, Any]]] = []
    cursor = None
    for _ in range(1000):
        params: dict[str, Any] = {"limit": 20}
        if cursor is not None:
            params["cursor"] = cursor
        response = client.get("/ideas", params=params)
        assert response.status_code == 200, response.text
        body = response.json()
        pages.append(_items(body))
        cursor = body.get("nextCursor")
        if cursor is None:
            break
    else:
        raise AssertionError("The board never reached its last page.")

    assert len(pages) > 1
    assert len(pages[0]) < 120
    for earlier, later in zip(pages, pages[1:], strict=False):
        assert later, "A page after the first is empty"
        assert later[0]["voteCount"] <= earlier[-1]["voteCount"]
        assert not {item["id"] for item in earlier} & {item["id"] for item in later}

    items = [item for page in pages for item in page]
    ids = [item["id"] for item in items]
    assert len(ids) == len(set(ids)), "An idea is repeated across pages"
    assert set(created.values()) <= set(ids), "An idea is missing from the pages"
    ours = [item for item in items if item["id"] in set(created.values())]
    assert len(ours) == 120
    counts = [item["voteCount"] for item in items]
    assert counts == sorted(counts, reverse=True)
    ranking = sorted(items, key=lambda item: item["id"], reverse=True)
    ranking = sorted(ranking, key=lambda item: item["createdAt"], reverse=True)
    ranking = sorted(ranking, key=lambda item: item["voteCount"], reverse=True)
    assert [item["id"] for item in ranking] == ids


def test_tc059_ideas_with_equal_votes_show_the_newest_first(
    client: TestClient, db_session: Session
) -> None:
    email, pw = _account(db_session, "alice")
    alice = _bearer(_token(client, email, pw))
    posted = [
        ("Standing desks", "Offer height adjustable desks in the office"),
        ("Bike parking", "Add a covered rack near the entrance"),
        ("Team lunch", "Monthly lunch for the whole team"),
    ]
    for title, text in posted:
        created = client.post("/ideas", json={"title": title, "description": text}, headers=alice)
        assert created.status_code in (200, 201), created.text

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    listed = _items(response.json())
    assert [(item["title"], item["voteCount"]) for item in listed] == [
        ("Team lunch", 0),
        ("Bike parking", 0),
        ("Standing desks", 0),
    ]


def _board_of_bob(client: TestClient, db_session: Session) -> tuple[dict[str, str], dict[str, str]]:
    """Rapid prototyping day 5 votes, Free fruit Friday 2, Quiet room 2 (posted last).

    Returns the ids by title and Bob's Authorization header; Bob has voted for nothing.
    """
    heads = _voters(client, db_session, 5)
    ids = {}
    ids["Free fruit Friday"] = _post_with_votes(client, heads[0], heads, "Free fruit Friday", 2)
    ids["Quiet room"] = _post_with_votes(client, heads[0], heads, "Quiet room", 2)
    ids["Rapid prototyping day"] = _post_with_votes(
        client, heads[0], heads, "Rapid prototyping day", 5
    )
    email, pw = _account(db_session, "bob")
    return ids, _bearer(_token(client, email, pw))


def _titles_and_votes(client: TestClient, ids: dict[str, str]) -> list[tuple[str, int]]:
    by_id = {value: key for key, value in ids.items()}
    return [(by_id[item["id"]], item["voteCount"]) for item in _ours(client, ids)]


def test_tc061_a_new_vote_changes_the_count_and_position_in_the_list(
    client: TestClient, db_session: Session
) -> None:
    ids, bob = _board_of_bob(client, db_session)

    assert _titles_and_votes(client, ids) == [
        ("Rapid prototyping day", 5),
        ("Quiet room", 2),
        ("Free fruit Friday", 2),
    ]

    voted = client.post(f"/ideas/{ids['Free fruit Friday']}/vote", headers=bob)
    assert voted.status_code in (200, 201, 204), voted.text

    assert _titles_and_votes(client, ids) == [
        ("Rapid prototyping day", 5),
        ("Free fruit Friday", 3),
        ("Quiet room", 2),
    ]


def test_tc063_a_second_vote_by_the_same_user_does_not_change_the_ranking(
    client: TestClient, db_session: Session
) -> None:
    ids, bob = _board_of_bob(client, db_session)
    first = client.post(f"/ideas/{ids['Free fruit Friday']}/vote", headers=bob)
    assert first.status_code in (200, 201, 204), first.text

    second = client.post(f"/ideas/{ids['Free fruit Friday']}/vote", headers=bob)

    assert second.status_code == 409, second.text
    assert _titles_and_votes(client, ids) == [
        ("Rapid prototyping day", 5),
        ("Free fruit Friday", 3),
        ("Quiet room", 2),
    ]


def test_tc064_a_vote_without_logging_in_is_rejected_and_changes_nothing(
    client: TestClient, db_session: Session
) -> None:
    ids, _bob = _board_of_bob(client, db_session)
    before = _titles_and_votes(client, ids)

    response = client.post(f"/ideas/{ids['Quiet room']}/vote")

    assert response.status_code == 401, response.text
    after = _titles_and_votes(client, ids)
    assert after == before
    assert after == [
        ("Rapid prototyping day", 5),
        ("Quiet room", 2),
        ("Free fruit Friday", 2),
    ]


# US-006: the vote count shown on each idea.


def _signup(client: TestClient, name: str) -> dict[str, str]:
    """Sign up a new account through the API. Returns its Authorization header."""
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    tok = response.json()["token"]
    assert tok
    return _bearer(tok)


def _count_of(client: TestClient, idea_id: str) -> int:
    """The vote count the board shows to a visitor (no token) for one idea."""
    response = client.get("/ideas")
    assert response.status_code == 200, response.text
    found = [item for item in _items(response.json()) if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return found[0]["voteCount"]


def test_tc040_new_idea_with_no_votes_shows_a_count_of_0_to_a_visitor(
    client: TestClient,
) -> None:
    alice = _signup(client, "alice")
    created = client.post(
        "/ideas",
        json={"title": "Add dark mode", "description": "A dark theme for night time use."},
        headers=alice,
    )
    assert created.status_code in (200, 201), created.text
    idea_id = created.json()["id"]

    response = client.get("/ideas")  # no Authorization header: a visitor

    assert response.status_code == 200, response.text
    listed = [item for item in _items(response.json()) if item["id"] == idea_id]
    assert len(listed) == 1
    assert listed[0]["title"] == "Add dark mode"
    assert listed[0]["voteCount"] == 0


def test_tc042_zero_vote_idea_stays_at_0_when_another_idea_has_votes(
    client: TestClient,
) -> None:
    alice = _signup(client, "alice")
    dark = _post_idea(client, alice, "Add dark mode", "A dark theme for night time use.")
    coffee = _post_idea(client, alice, "Free coffee", "Coffee machine on every floor.")
    bob = _signup(client, "bob")
    _vote(client, bob, dark)

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    by_id = {item["id"]: item for item in _items(response.json())}
    assert dark in by_id
    assert coffee in by_id
    assert by_id[dark]["voteCount"] == 1
    assert by_id[coffee]["voteCount"] == 0


def test_tc043_count_equals_the_number_of_different_users_who_voted(
    client: TestClient,
) -> None:
    alice = _signup(client, "alice")
    idea_id = _post_idea(client, alice, "Add dark mode", "A dark theme for night time use.")
    bob = _signup(client, "bob")
    _vote(client, bob, idea_id)
    carol = _signup(client, "carol")
    _vote(client, carol, idea_id)

    assert _count_of(client, idea_id) == 2


def test_tc045_voting_twice_with_the_same_user_counts_once(
    client: TestClient,
) -> None:
    alice = _signup(client, "alice")
    idea_id = _post_idea(client, alice, "Add dark mode", "A dark theme for night time use.")
    bob = _signup(client, "bob")
    _vote(client, bob, idea_id)

    second = client.post(f"/ideas/{idea_id}/vote", headers=bob)

    assert second.status_code == 409, second.text
    assert _count_of(client, idea_id) == 1


# US-007: the board loads in pages.


def _big_board(client: TestClient, db_session: Session) -> list[str]:
    """120 ideas, Idea 001 to Idea 120, posted in that order (Idea 120 the newest).

    Idea 001 to 010 have 3 votes, Idea 011 to 020 have 2 votes, the rest have none.
    Returns the titles in the ranking the board must show: votes high to low, newest first.
    """
    # The board is set up directly in the database: posting and voting through the API is
    # rate limited per user, and the case only says the board holds these ideas.
    voter_keys = []
    for number in range(3):
        email, pw = _account(db_session, f"voter{number}")
        user = find_user(db_session, email)
        assert user is not None
        voter_keys.append(user_key(user))
    start = datetime.now(UTC) - timedelta(hours=1)
    for number in range(1, 121):
        votes = 3 if number <= 10 else 2 if number <= 20 else 0
        idea = Idea(
            id=str(uuid4()),
            author_id=voter_keys[0],
            title=f"Idea {number:03d}",
            description=f"Description of Idea {number:03d}",
            vote_count=votes,
            created_at=start + timedelta(seconds=number),
        )
        db_session.add(idea)
        db_session.flush()
        for key in voter_keys[:votes]:
            db_session.add(Vote(id=str(uuid4()), user_id=key, idea_id=idea.id))
    db_session.flush()
    by_votes = {3: [], 2: [], 0: []}
    for number in range(120, 0, -1):
        votes = 3 if number <= 10 else 2 if number <= 20 else 0
        by_votes[votes].append(f"Idea {number:03d}")
    return by_votes[3] + by_votes[2] + by_votes[0]


def test_tc047_first_page_holds_only_part_of_a_large_board_and_points_to_a_next_page(
    client: TestClient, db_session: Session
) -> None:
    _big_board(client, db_session)

    first = client.get("/ideas")

    assert first.status_code == 200, first.text
    first_body = first.json()
    first_items = _items(first_body)
    assert 0 < len(first_items) < 120
    next_cursor = first_body.get("nextCursor")
    assert next_cursor, "The first page does not point to a next page"

    second = client.get("/ideas", params={"cursor": next_cursor})

    assert second.status_code == 200, second.text
    second_items = _items(second.json())
    assert second_items, "The next page is empty"
    first_ids = {item["id"] for item in first_items}
    second_ids = {item["id"] for item in second_items}
    assert second_ids != first_ids
    assert not first_ids & second_ids


def test_tc048_small_board_fits_on_one_page_with_no_further_page(
    client: TestClient, db_session: Session
) -> None:
    heads = _voters(client, db_session, 1)
    for number in range(1, 6):
        _post_idea(client, heads[0], f"Small {number}", f"Description of Small {number}")

    response = client.get("/ideas")

    assert response.status_code == 200, response.text
    body = response.json()
    items = _items(body)
    assert len(items) == 5
    assert sorted(item["title"] for item in items) == [f"Small {number}" for number in range(1, 6)]
    assert body.get("nextCursor") is None


def test_tc051_order_continues_from_page_1_to_page_2_with_no_repeat_or_gap(
    client: TestClient, db_session: Session
) -> None:
    expected = _big_board(client, db_session)

    first = client.get("/ideas")

    assert first.status_code == 200, first.text
    first_body = first.json()
    first_items = _items(first_body)
    first_titles = [item["title"] for item in first_items]
    assert 0 < len(first_titles) < 120
    assert first_titles == expected[: len(first_titles)]
    counts = [item["voteCount"] for item in first_items]
    assert counts == sorted(counts, reverse=True)
    next_cursor = first_body.get("nextCursor")
    assert next_cursor, "The first page does not point to a next page"

    second = client.get("/ideas", params={"cursor": next_cursor})

    assert second.status_code == 200, second.text
    second_items = _items(second.json())
    second_titles = [item["title"] for item in second_items]
    assert second_titles
    start = len(first_titles)
    assert second_titles == expected[start : start + len(second_titles)]
    assert second_titles[0] == expected[start]
    assert not set(first_titles) & set(second_titles)


def test_tc052_ideas_with_equal_votes_stay_in_a_stable_order_across_all_pages(
    client: TestClient, db_session: Session
) -> None:
    # Posting is rate limited per user (5 per minute), so each of 8 users posts 5 ideas.
    heads = _voters(client, db_session, 8)
    for number in range(1, 41):
        head = heads[(number - 1) // 5]
        _post_idea(client, head, f"Tie {number:02d}", f"Description of Tie {number:02d}")

    items, sizes = _all_pages(client, 15)

    assert len(sizes) > 1
    assert all(item["voteCount"] == 0 for item in items)
    titles = [item["title"] for item in items]
    assert titles[0] == "Tie 40"
    assert len(titles) == len(set(titles)), "An idea is repeated across pages"
    assert titles == [f"Tie {number:02d}" for number in range(40, 0, -1)]
