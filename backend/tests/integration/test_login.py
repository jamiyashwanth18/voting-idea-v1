"""POST /auth/login and GET /auth/me: login, generic failure, expiry and log out (US-002).

Emails and passwords are made at run time: the database may already hold other users, and
no password is written in code. "alice" and "nobody" stand for the case's two emails.
"""

import secrets
import time
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

IDEA_TITLE = "Dark mode"
IDEA_TEXT = "Add a dark theme for night use"
MAX_WAIT_SECONDS = 30


def _email(name: str) -> str:
    return f"{name}-{uuid4().hex[:10]}@example.com"


def _account(db_session: Session, name: str = "alice") -> tuple[str, str]:
    """A new account made for this test only. Returns its email and its password."""
    email = _email(name)
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


def _bearer(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _login(client: TestClient, email: str, pw: str) -> Any:
    return client.post("/auth/login", json={"email": email, "password": pw})


def _bobs_idea(bob: TestClient) -> Any:
    """An idea posted by another user; returns its id."""
    response = bob.post("/ideas", json={"title": "Bob's idea", "description": "Posted by Bob"})
    assert response.status_code in (200, 201), response.text
    return response.json()["id"]


def _titles(client: TestClient) -> list[str]:
    """The titles of every listed idea (the list is public)."""
    response = client.get("/ideas")
    assert response.status_code == 200, response.text
    body = response.json()
    items = body if isinstance(body, list) else body.get("items", body.get("ideas", []))
    return [item["title"] for item in items]


def test_tc021_log_in_with_correct_email_and_password(
    client: TestClient, db_session: Session
) -> None:
    email, pw = _account(db_session)

    response = _login(client, email, pw)

    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok

    me = client.get("/auth/me", headers=_bearer(tok))
    assert me.status_code == 200, me.text
    assert me.json()["email"].lower() == email.lower()


def test_tc023_wrong_password_is_refused(client: TestClient, db_session: Session) -> None:
    email, _pw = _account(db_session)
    wrong = secrets.token_urlsafe(16)

    response = _login(client, email, wrong)

    assert response.status_code == 401, response.text
    body = response.json()
    assert "token" not in body
    assert body["message"]
    assert body["message"].strip()

    me = client.get("/auth/me")
    assert me.status_code == 401, me.text


def test_tc024_unknown_email_is_refused(client: TestClient) -> None:
    email = _email("nobody")
    pw = secrets.token_urlsafe(16)

    response = _login(client, email, pw)

    assert response.status_code == 401, response.text
    body = response.json()
    assert "token" not in body
    assert body["message"]
    assert body["message"].strip()

    me = client.get("/auth/me")
    assert me.status_code == 401, me.text


def test_tc025_wrong_password_and_unknown_email_look_the_same(
    client: TestClient, db_session: Session
) -> None:
    email, _pw = _account(db_session)
    wrong = secrets.token_urlsafe(16)

    known = _login(client, email, wrong)
    unknown = _login(client, _email("nobody"), wrong)

    assert known.status_code == 401, known.text
    assert unknown.status_code == known.status_code
    assert unknown.json() == known.json()
    assert unknown.json()["message"] == known.json()["message"]
    assert "token" not in known.json()
    assert "token" not in unknown.json()


def test_tc028_expired_session_cannot_post_or_vote(
    client: TestClient, db_session: Session, auth_client: TestClient
) -> None:
    email, pw = _account(db_session)
    idea_id = _bobs_idea(auth_client)

    first = _login(client, email, pw)
    assert first.status_code == 200, first.text
    body = first.json()
    old = _bearer(body["token"])

    # The session reaches its maximum lifetime: wait for the moment the login response names.
    expires_at = datetime.fromisoformat(body["expiresAt"].replace("Z", "+00:00"))
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    remaining = (expires_at - datetime.now(UTC)).total_seconds()
    assert remaining <= MAX_WAIT_SECONDS, (
        f"The session lives {remaining:.0f} s: the test setup must set the maximum "
        "session lifetime to 5 seconds."
    )
    time.sleep(max(remaining, 0) + 1)

    me = client.get("/auth/me", headers=old)
    assert me.status_code == 401, me.text

    posted = client.post(
        "/ideas", json={"title": IDEA_TITLE, "description": IDEA_TEXT}, headers=old
    )
    assert posted.status_code == 401, posted.text
    assert IDEA_TITLE not in _titles(client)

    voted = client.post(f"/ideas/{idea_id}/vote", headers=old)
    assert voted.status_code == 401, voted.text

    second = _login(client, email, pw)
    assert second.status_code == 200, second.text
    new = _bearer(second.json()["token"])

    created = client.post(
        "/ideas", json={"title": IDEA_TITLE, "description": IDEA_TEXT}, headers=new
    )
    assert created.status_code in (200, 201), created.text
    assert _titles(client).count(IDEA_TITLE) == 1


def test_tc029_session_is_refused_after_log_out_even_when_a_request_is_repeated(
    client: TestClient, db_session: Session, auth_client: TestClient
) -> None:
    email, pw = _account(db_session)
    idea_id = _bobs_idea(auth_client)

    login = _login(client, email, pw)
    assert login.status_code == 200, login.text
    old = _bearer(login.json()["token"])

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    posted = client.post(
        "/ideas", json={"title": IDEA_TITLE, "description": IDEA_TEXT}, headers=old
    )
    assert posted.status_code == 401, posted.text
    assert IDEA_TITLE not in _titles(client)

    voted = client.post(f"/ideas/{idea_id}/vote", headers=old)
    assert voted.status_code == 401, voted.text

    repeated = client.post(f"/ideas/{idea_id}/vote", headers=old)
    assert repeated.status_code == 401, repeated.text
