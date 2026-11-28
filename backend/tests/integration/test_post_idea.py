"""POST /ideas: posting an idea, its input limits and the login it needs (US-008).

Emails and passwords are made at run time and no password is written in code. "alice"
stands for the case's account: a new account made for each test.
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


def _login(client: TestClient, email: str, pw: str) -> dict[str, str]:
    """Log in through POST /auth/login. Returns the Authorization header."""
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return {"Authorization": f"Bearer {tok}"}


def _alice(client: TestClient, db_session: Session) -> tuple[str, dict[str, str]]:
    email, pw = _account(db_session)
    return email, _login(client, email, pw)


def _post(client: TestClient, title: str, text: str, headers: dict[str, str]) -> Any:
    return client.post("/ideas", json={"title": title, "description": text}, headers=headers)


def _listed(client: TestClient) -> list[dict[str, Any]]:
    """Every idea of the first page of the public list (no session)."""
    response = client.get("/ideas", params={"limit": 100})
    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body["items"], list)
    return list(body["items"])


def _message(response: Any) -> str:
    body = response.json()
    assert isinstance(body, dict), body
    assert isinstance(body.get("message"), str), body
    return body["message"].lower()


def test_tc083_logged_in_user_posts_a_valid_idea(client: TestClient, db_session: Session) -> None:
    email, head = _alice(client, db_session)
    title = "Add a community garden"
    text = "Turn the empty lot on Elm Street into a shared vegetable garden."

    created = _post(client, title, text, head)

    assert created.status_code == 201, created.text
    body = created.json()
    assert body["title"] == title
    assert body["description"] == text
    assert body["voteCount"] == 0
    assert body["id"]
    assert email.lower() not in created.text.lower()

    response = client.get("/ideas", params={"limit": 100})
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["title"] == title]
    assert len(found) == 1
    assert found[0]["id"] == body["id"]
    assert found[0]["description"] == text
    assert found[0]["voteCount"] == 0
    assert email.lower() not in response.text.lower()
    assert "@example.com" not in response.text


def test_tc084_idea_at_the_exact_maximum_lengths_is_accepted(
    client: TestClient, db_session: Session
) -> None:
    _email, head = _alice(client, db_session)
    title = "A" * 100
    text = "B" * 500

    created = _post(client, title, text, head)

    assert created.status_code == 201, created.text
    body = created.json()
    assert body["title"] == title
    assert body["voteCount"] == 0

    found = [item for item in _listed(client) if item["id"] == body["id"]]
    assert len(found) == 1
    assert found[0]["title"] == title
    assert len(found[0]["title"]) == 100
    assert found[0]["voteCount"] == 0


def test_tc087_title_over_100_characters_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    _email, head = _alice(client, db_session)
    title = "A" * 101

    response = _post(client, title, "Too long title test", head)

    assert response.status_code == 422, response.text
    assert "title" in _message(response)
    assert [item for item in _listed(client) if item["title"] == title] == []
    assert [item for item in _listed(client) if item["description"] == "Too long title test"] == []


def test_tc088_description_over_500_characters_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    _email, head = _alice(client, db_session)

    response = _post(client, "Long description test", "B" * 501, head)

    assert response.status_code == 422, response.text
    assert "description" in _message(response)
    assert [item for item in _listed(client) if item["title"] == "Long description test"] == []


def test_tc089_empty_title_is_rejected(client: TestClient, db_session: Session) -> None:
    _email, head = _alice(client, db_session)

    response = _post(client, "", "Idea with no title", head)

    assert response.status_code == 422, response.text
    assert "title" in _message(response)
    assert [item for item in _listed(client) if item["description"] == "Idea with no title"] == []


def test_tc090_empty_description_is_rejected(client: TestClient, db_session: Session) -> None:
    _email, head = _alice(client, db_session)

    response = _post(client, "Idea with no description", "", head)

    assert response.status_code == 422, response.text
    assert "description" in _message(response)
    assert [item for item in _listed(client) if item["title"] == "Idea with no description"] == []


def test_tc095_posting_directly_without_logging_in_is_refused(client: TestClient) -> None:
    response = _post(client, "Anonymous idea", "Posted without logging in", {})

    assert response.status_code == 401, response.text
    assert [item for item in _listed(client) if item["title"] == "Anonymous idea"] == []


def test_tc096_posting_with_a_session_that_was_logged_out_is_refused(
    client: TestClient, db_session: Session
) -> None:
    _email, head = _alice(client, db_session)

    out = client.post("/auth/logout", headers=head)
    assert out.status_code in (200, 204), out.text

    response = _post(client, "Replayed idea", "Posted with an ended session", head)

    assert response.status_code == 401, response.text
    assert [item for item in _listed(client) if item["title"] == "Replayed idea"] == []
