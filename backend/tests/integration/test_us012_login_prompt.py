"""US-012: voting and posting need a login on the server (AC-029, AC-030, NFR-005)."""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

TITLE = "Add dark mode"


def _new_user(db_session: Session, name: str) -> tuple[str, str]:
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


def _make_idea(client: TestClient, db_session: Session) -> str:
    email, pw = _new_user(db_session, "author")
    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    response = client.post(
        "/ideas",
        json={"title": TITLE, "description": "A dark theme for the board"},
        headers={"Authorization": f"Bearer {tok}"},
    )
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def _listed(client: TestClient, idea_id: str, head: dict[str, str] | None = None) -> dict[str, Any]:
    response = client.get("/ideas", params={"limit": 100}, headers=head or {})
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return dict(found[0])


def test_tc106_vote_without_login_is_refused_and_not_recorded(
    client: TestClient, db_session: Session
) -> None:
    idea_id = _make_idea(client, db_session)
    before = _listed(client, idea_id)
    assert before["title"] == TITLE
    assert before["voteCount"] == 0

    response = client.post(f"/ideas/{idea_id}/vote")
    assert response.status_code == 401, response.text

    assert _listed(client, idea_id)["voteCount"] == 0


def test_tc108_vote_with_invalid_token_is_refused(client: TestClient, db_session: Session) -> None:
    idea_id = _make_idea(client, db_session)

    response = client.post(
        f"/ideas/{idea_id}/vote", headers={"Authorization": "Bearer invalid-token-123"}
    )
    assert response.status_code == 401, response.text

    assert _listed(client, idea_id)["voteCount"] == 0


def test_tc109_posting_an_idea_without_login_is_refused(client: TestClient) -> None:
    title = f"Add export to CSV {uuid4().hex[:8]}"

    response = client.post(
        "/ideas",
        json={"title": title, "description": "Let me download the board as a CSV file"},
    )
    assert response.status_code == 401, response.text

    listing = client.get("/ideas", params={"limit": 100})
    assert listing.status_code == 200, listing.text
    assert all(item["title"] != title for item in listing.json()["items"])


def test_tc110_after_login_the_person_can_vote(client: TestClient, db_session: Session) -> None:
    idea_id = _make_idea(client, db_session)
    email, pw = _new_user(db_session, "alice")

    refused = client.post(f"/ideas/{idea_id}/vote")
    assert refused.status_code == 401, refused.text

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    tok = login.json()["token"]
    assert tok
    alice = {"Authorization": f"Bearer {tok}"}

    accepted = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert accepted.status_code == 200, accepted.text

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 1
    assert after["hasVoted"] is True
