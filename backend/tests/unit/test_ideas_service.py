import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.auth import USER_ROLE, ensure_user, find_user, user_key
from app.models import Idea, Vote

NOW = datetime(2026, 1, 1, tzinfo=UTC)


def _author(db_session: Session) -> str:
    email = f"author-{uuid4().hex[:10]}@example.com"
    ensure_user(db_session, email=email, password=secrets.token_urlsafe(16), role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    return user_key(user)


def _idea(
    db_session: Session, author: str, votes: int = 0, age_minutes: int = 0, title: str = "Idea"
) -> Idea:
    idea = Idea(
        id=str(uuid4()),
        author_id=author,
        title=title,
        description="A short description",
        vote_count=votes,
        created_at=NOW - timedelta(minutes=age_minutes),
    )
    db_session.add(idea)
    db_session.flush()
    return idea


def test_ac011_an_empty_board_returns_no_ideas(client: TestClient) -> None:
    response = client.get("/ideas")

    assert response.status_code == 200
    assert response.json() == {"items": [], "nextCursor": None}


def test_ac010_the_board_is_public_and_shows_title_description_and_votes(
    client: TestClient, db_session: Session
) -> None:
    _idea(db_session, _author(db_session), votes=3, title="Dark mode")

    response = client.get("/ideas")

    assert response.status_code == 200
    item = response.json()["items"][0]
    assert item["title"] == "Dark mode"
    assert item["description"] == "A short description"
    assert item["voteCount"] == 3
    assert item["hasVoted"] is None


def test_ac010_no_author_data_is_returned(client: TestClient, db_session: Session) -> None:
    _idea(db_session, _author(db_session))

    response = client.get("/ideas")

    assert "@" not in response.text
    assert set(response.json()["items"][0]) == {
        "id",
        "title",
        "description",
        "voteCount",
        "createdAt",
        "hasVoted",
    }


def test_nfr010_ranks_by_votes_then_newest_then_id(db_session: Session) -> None:
    author = _author(db_session)
    low = _idea(db_session, author, votes=1)
    old = _idea(db_session, author, votes=5, age_minutes=10)
    new = _idea(db_session, author, votes=5, age_minutes=1)
    tie_a = _idea(db_session, author, votes=5, age_minutes=1)

    page = ideas_service.list_ideas(db_session, limit=10)

    tied = sorted([new.id, tie_a.id], reverse=True)
    assert [i.id for i in page.items] == [*tied, old.id, low.id]


def test_nfr010_pages_are_continuous_with_no_repeat_or_skip(db_session: Session) -> None:
    author = _author(db_session)
    made = [_idea(db_session, author, votes=n % 3, age_minutes=n % 4) for n in range(23)]

    seen: list[str] = []
    cursor = None
    pages = 0
    while True:
        page = ideas_service.list_ideas(db_session, limit=5, cursor=cursor)
        seen += [i.id for i in page.items]
        pages += 1
        cursor = page.next_cursor
        if cursor is None:
            break

    assert pages == 5
    assert len(seen) == len(set(seen)) == len(made)
    ranked = sorted(made, key=lambda i: (i.vote_count, i.created_at, i.id), reverse=True)
    assert seen == [i.id for i in ranked]


def test_nfr010_the_last_page_has_no_cursor(db_session: Session) -> None:
    author = _author(db_session)
    for n in range(3):
        _idea(db_session, author, age_minutes=n)

    page = ideas_service.list_ideas(db_session, limit=3)

    assert len(page.items) == 3
    assert page.next_cursor is None


def test_nfr010_the_limit_is_validated(client: TestClient) -> None:
    assert client.get("/ideas", params={"limit": 0}).status_code == 422
    assert client.get("/ideas", params={"limit": 101}).status_code == 422


@pytest.mark.parametrize("cursor", ["not-a-cursor", "e30=", "WzEsICJ4IiwgInkiXQ=="])
def test_nfr010_a_bad_cursor_is_refused(client: TestClient, cursor: str) -> None:
    response = client.get("/ideas", params={"cursor": cursor})

    assert response.status_code == errors.INVALID_CURSOR.status
    assert response.json()["code"] == errors.INVALID_CURSOR.code


def test_ac010_has_voted_is_set_for_a_signed_in_user(
    auth_client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    voted = _idea(db_session, author, votes=2, age_minutes=1)
    other = _idea(db_session, author, votes=1)
    me = auth_client.get("/auth/me").json()["id"]
    db_session.add(Vote(id=str(uuid4()), user_id=me, idea_id=voted.id))
    db_session.flush()

    items = auth_client.get("/ideas").json()["items"]

    assert {i["id"]: i["hasVoted"] for i in items} == {voted.id: True, other.id: False}


def test_ac012_ideas_are_ordered_from_the_most_votes_to_the_fewest(
    client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    few = _idea(db_session, author, votes=1, age_minutes=1)
    most = _idea(db_session, author, votes=9, age_minutes=30)
    some = _idea(db_session, author, votes=4, age_minutes=5)

    items = client.get("/ideas").json()["items"]

    assert [i["id"] for i in items] == [most.id, some.id, few.id]
    assert [i["voteCount"] for i in items] == [9, 4, 1]


def test_ac013_equal_votes_show_the_most_recently_posted_first(
    client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    oldest = _idea(db_session, author, votes=2, age_minutes=30)
    newest = _idea(db_session, author, votes=2, age_minutes=1)
    middle = _idea(db_session, author, votes=2, age_minutes=10)

    items = client.get("/ideas").json()["items"]

    assert [i["id"] for i in items] == [newest.id, middle.id, oldest.id]


def test_ac014_a_new_vote_changes_the_count_and_the_position(
    auth_client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    leader = _idea(db_session, author, votes=1, age_minutes=1)
    chaser = _idea(db_session, author, votes=1, age_minutes=10)
    before = auth_client.get("/ideas").json()["items"]
    assert [i["id"] for i in before] == [leader.id, chaser.id]

    assert auth_client.post(f"/ideas/{chaser.id}/vote").status_code == 200

    after = auth_client.get("/ideas").json()["items"]
    assert [i["id"] for i in after] == [chaser.id, leader.id]
    assert after[0]["voteCount"] == 2
    assert after[0]["hasVoted"] is True
    assert after[1]["hasVoted"] is False


def test_ac010_a_bad_token_reads_the_board_as_a_visitor(
    client: TestClient, db_session: Session
) -> None:
    _idea(db_session, _author(db_session))
    tok = secrets.token_urlsafe(16)

    response = client.get("/ideas", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 200
    assert response.json()["items"][0]["hasVoted"] is None


def _voter(db_session: Session) -> str:
    email = f"voter-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    return user_key(user)


def test_ac015_an_idea_with_no_votes_shows_a_count_of_zero(
    client: TestClient, db_session: Session
) -> None:
    posted = ideas_service.create_idea(
        db_session, author_id=_author(db_session), title="Quiet", description="No votes yet"
    )

    items = client.get("/ideas").json()["items"]

    assert [i["id"] for i in items] == [posted.id]
    assert items[0]["voteCount"] == 0


def test_ac016_the_count_equals_the_number_of_distinct_users_who_voted(
    client: TestClient, db_session: Session
) -> None:
    idea = ideas_service.create_idea(
        db_session, author_id=_author(db_session), title="Popular", description="Many votes"
    )
    other = ideas_service.create_idea(
        db_session, author_id=_author(db_session), title="Other", description="One vote"
    )
    voters = [_voter(db_session) for _ in range(3)]
    for voter in voters:
        ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)
    ideas_service.vote_for_idea(db_session, user_id=voters[0], idea_id=other.id)

    counts = {i["id"]: i["voteCount"] for i in client.get("/ideas").json()["items"]}

    assert counts == {idea.id: 3, other.id: 1}


def test_ac016_a_repeated_vote_by_the_same_user_is_not_counted_twice(
    client: TestClient, db_session: Session
) -> None:
    idea = ideas_service.create_idea(
        db_session, author_id=_author(db_session), title="Once", description="One voter"
    )
    voter = _voter(db_session)
    ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    with pytest.raises(errors.ApiException):
        ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    items = client.get("/ideas").json()["items"]
    assert items[0]["voteCount"] == 1


def test_ac017_only_the_first_page_is_shown_with_a_way_to_the_next(
    client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    for n in range(7):
        _idea(db_session, author, age_minutes=n)

    response = client.get("/ideas", params={"limit": 3})

    body = response.json()
    assert response.status_code == 200
    assert len(body["items"]) == 3
    assert body["nextCursor"] is not None


def test_ac017_the_default_page_is_smaller_than_a_large_board(
    client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    for n in range(25):
        _idea(db_session, author, age_minutes=n)

    body = client.get("/ideas").json()

    assert len(body["items"]) == 20
    assert body["nextCursor"] is not None


def test_ac018_the_ranking_is_continuous_across_pages_over_http(
    client: TestClient, db_session: Session
) -> None:
    author = _author(db_session)
    made = [_idea(db_session, author, votes=n % 3, age_minutes=n % 4) for n in range(17)]

    seen: list[str] = []
    params: dict[str, str | int] = {"limit": 4}
    for _ in range(10):
        body = client.get("/ideas", params=params).json()
        seen += [i["id"] for i in body["items"]]
        if body["nextCursor"] is None:
            break
        params = {"limit": 4, "cursor": body["nextCursor"]}

    ranked = sorted(made, key=lambda i: (i.vote_count, i.created_at, i.id), reverse=True)
    assert seen == [i.id for i in ranked]
