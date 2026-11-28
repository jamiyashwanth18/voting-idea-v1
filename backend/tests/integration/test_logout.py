"""POST /auth/logout: the session ends, and posting or voting with it is refused (US-003).

Emails and passwords are made at run time: the database may already hold other users, and
no password is written in code. "alice" stands for the case's account.
"""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user


def _account(db_session: Session) -> tuple[str, str]:
    """A new account made for this test only. Returns its email and its password."""
    email = f"alice-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


def _bearer(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _login(client: TestClient, email: str, pw: str) -> Any:
    return client.post("/auth/login", json={"email": email, "password": pw})


def _items(client: TestClient) -> list[dict[str, Any]]:
    """Every listed idea (the list is public)."""
    response = client.get("/ideas")
    assert response.status_code == 200, response.text
    body = response.json()
    items = body if isinstance(body, list) else body.get("items", body.get("ideas", []))
    return list(items)


def _titles(client: TestClient) -> list[str]:
    return [item["title"] for item in _items(client)]


def _post_idea(client: TestClient, title: str, text: str, headers: dict[str, str]) -> Any:
    return client.post("/ideas", json={"title": title, "description": text}, headers=headers)


def test_tc032_logging_out_ends_the_session(client: TestClient, db_session: Session) -> None:
    email, pw = _account(db_session)

    login = _login(client, email, pw)
    assert login.status_code == 200, login.text
    old = _bearer(login.json()["token"])

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    me = client.get("/auth/me", headers=old)
    assert me.status_code == 401, me.text
    assert "email" not in me.json()

    again = _login(client, email, pw)
    assert again.status_code == 200, again.text


def test_tc034_logging_out_without_a_session_is_refused(client: TestClient) -> None:
    response = client.post("/auth/logout")

    assert response.status_code == 401, response.text


def test_tc035_posting_an_idea_after_logout_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    email, pw = _account(db_session)
    title = f"Solar bench {uuid4().hex[:8]}"

    login = _login(client, email, pw)
    assert login.status_code == 200, login.text
    old = _bearer(login.json()["token"])

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    posted = _post_idea(client, title, "A park bench with phone charging", old)
    assert posted.status_code == 401, posted.text
    assert title not in _titles(client)


def test_tc036_voting_after_logout_is_rejected(
    client: TestClient, db_session: Session, auth_client: TestClient
) -> None:
    email, pw = _account(db_session)

    created = _post_idea(auth_client, f"Bench {uuid4().hex[:8]}", "Posted by another user", {})
    assert created.status_code in (200, 201), created.text
    idea_id = created.json()["id"]

    def _votes() -> Any:
        mine = [item for item in _items(client) if item["id"] == idea_id]
        assert len(mine) == 1
        return mine[0].get("voteCount", mine[0].get("votes"))

    before = _votes()

    login = _login(client, email, pw)
    assert login.status_code == 200, login.text
    old = _bearer(login.json()["token"])

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    voted = client.post(f"/ideas/{idea_id}/vote", headers=old)
    assert voted.status_code == 401, voted.text
    assert _votes() == before


def test_tc037_repeating_an_earlier_request_after_logout_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    email, pw = _account(db_session)
    title = f"Rain barrels {uuid4().hex[:8]}"
    text = "Collect rain from the roof for the garden"

    login = _login(client, email, pw)
    assert login.status_code == 200, login.text
    old = _bearer(login.json()["token"])

    first = _post_idea(client, title, text, old)
    assert first.status_code in (200, 201), first.text

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    repeated = _post_idea(client, title, text, old)
    assert repeated.status_code == 401, repeated.text

    assert _titles(client).count(title) == 1
