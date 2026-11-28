"""GET /ideas: the public ranked board, its empty state and its pages (US-004).

Users are made at run time and no password is written in code. Ideas and votes are made
through the API: an idea is posted by a signed-in user, and each vote is one user's vote.
"""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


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
    heads = _voters(client, db_session, 4)
    titles = [f"Idea {number:02d}" for number in range(1, 26)]
    for number, title in enumerate(titles):
        idea_id = _post_idea(client, heads[0], title, f"Description of {title}")
        for head in heads[: number % 4]:
            _vote(client, head, idea_id)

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
