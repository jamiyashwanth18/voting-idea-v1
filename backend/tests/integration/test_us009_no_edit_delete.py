"""Posted ideas are permanent for their authors (US-009: AC-022, AC-023, NFR-005)."""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

TITLE = "Dark mode"
TEXT = "Add a dark colour theme to the app."


def _alice(client: TestClient, db_session: Session) -> dict[str, str]:
    email = f"alice-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return {"Authorization": f"Bearer {tok}"}


def _create(client: TestClient, head: dict[str, str]) -> str:
    response = client.post("/ideas", json={"title": TITLE, "description": TEXT}, headers=head)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def _find(client: TestClient, idea_id: str, head: dict[str, str]) -> dict[str, Any]:
    response = client.get("/ideas", params={"limit": 100}, headers=head)
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return dict(found[0])


def test_tc118_own_posted_idea_has_no_edit_or_delete_option(
    client: TestClient, db_session: Session
) -> None:
    head = _alice(client, db_session)
    idea_id = _create(client, head)

    item = _find(client, idea_id, head)

    assert item["title"] == TITLE
    assert item["description"] == TEXT
    assert item["voteCount"] == 0
    for key in item:
        assert "edit" not in key.lower(), key
        assert "delete" not in key.lower(), key
        assert "remove" not in key.lower(), key
    listing = client.get("/ideas", params={"limit": 100}, headers=head)
    assert "edit" not in listing.text.lower()
    assert "delete" not in listing.text.lower()


def test_tc120_logged_in_attempt_to_overwrite_an_idea_leaves_it_unchanged(
    client: TestClient, db_session: Session
) -> None:
    head = _alice(client, db_session)
    idea_id = _create(client, head)
    before = _find(client, idea_id, head)
    assert before["description"] == TEXT
    assert before["voteCount"] == 0

    client.post("/ideas", json={"title": TITLE, "description": "Changed text"}, headers=head)

    after = _find(client, idea_id, head)
    assert after["title"] == TITLE
    assert after["description"] == TEXT
    assert after["voteCount"] == 0
    assert after == before


def test_tc122_overwrite_attempt_without_login_is_refused_and_changes_nothing(
    client: TestClient, db_session: Session
) -> None:
    head = _alice(client, db_session)
    idea_id = _create(client, head)

    refused = client.post("/ideas", json={"title": TITLE, "description": "Changed text"})
    assert refused.status_code == 401, refused.text

    response = client.get("/ideas", params={"limit": 100})
    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert [i for i in items if i["description"] == "Changed text"] == []
    found = [i for i in items if i["id"] == idea_id]
    assert len(found) == 1
    assert found[0]["title"] == TITLE
    assert found[0]["description"] == TEXT
    assert found[0]["voteCount"] == 0
