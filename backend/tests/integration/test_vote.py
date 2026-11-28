"""POST /ideas/{idea_id}/vote: first vote, own idea, repeated and simultaneous votes (US-010).

Users are made at run time and no password is written in code. "alice" is the signed-in
user of the case (the kit's `auth_client`); "bob" and the other voters are new accounts.
"""

import secrets
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

TITLE = "Dark mode for dashboard"


def _head(client: TestClient, db_session: Session, name: str) -> dict[str, str]:
    """A new account made for this test only. Returns its Authorization header."""
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    assert tok
    return {"Authorization": f"Bearer {tok}"}


def _alice_head(auth_client: TestClient) -> dict[str, str]:
    return {"Authorization": str(auth_client.headers["Authorization"])}


def _post_idea(client: TestClient, head: dict[str, str], title: str, text: str) -> str:
    response = client.post("/ideas", json={"title": title, "description": text}, headers=head)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def _dark_mode(client: TestClient, db_session: Session) -> str:
    """'Dark mode for dashboard' posted by bob, with 3 votes from three other users."""
    bob = _head(client, db_session, "bob")
    idea_id = _post_idea(client, bob, TITLE, "A dark theme for the dashboard")
    for number in range(3):
        voter = _head(client, db_session, f"voter{number}")
        response = client.post(f"/ideas/{idea_id}/vote", headers=voter)
        assert response.status_code == 200, response.text
    return idea_id


def _listed(client: TestClient, idea_id: str, head: dict[str, str] | None = None) -> dict[str, Any]:
    """The idea as GET /ideas shows it to this caller."""
    response = client.get("/ideas", params={"limit": 100}, headers=head or {})
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return dict(found[0])


def _message(response: Any) -> str:
    body = response.json()
    assert isinstance(body, dict), body
    assert isinstance(body.get("message"), str), body
    return str(body["message"]).lower()


def test_tc065_logged_in_user_upvotes_an_idea_for_the_first_time(
    auth_client: TestClient, client: TestClient, db_session: Session
) -> None:
    alice = _alice_head(auth_client)
    idea_id = _dark_mode(client, db_session)

    before = _listed(client, idea_id, alice)
    assert before["title"] == TITLE
    assert before["voteCount"] == 3
    assert before["hasVoted"] is False

    response = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert response.status_code == 200, response.text

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 4
    assert after["hasVoted"] is True


def test_tc067_vote_request_without_login_is_refused(
    client: TestClient, db_session: Session
) -> None:
    idea_id = _dark_mode(client, db_session)

    response = client.post(f"/ideas/{idea_id}/vote")

    assert response.status_code == 401, response.text
    after = _listed(client, idea_id)
    assert after["voteCount"] == 3
    assert after.get("hasVoted") is None


def test_tc069_vote_on_an_idea_that_does_not_exist(
    auth_client: TestClient, client: TestClient, db_session: Session
) -> None:
    alice = _alice_head(auth_client)
    idea_id = _dark_mode(client, db_session)

    response = client.post("/ideas/999999/vote", headers=alice)

    assert response.status_code == 404, response.text
    assert "exist" in _message(response)
    assert _listed(client, idea_id, alice)["voteCount"] == 3


def test_tc070_author_upvotes_their_own_idea(auth_client: TestClient, client: TestClient) -> None:
    alice = _alice_head(auth_client)
    idea_id = _post_idea(client, alice, "Weekly demo day", "Show finished work every Friday")

    response = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert response.status_code == 200, response.text

    after = _listed(client, idea_id, alice)
    assert after["title"] == "Weekly demo day"
    assert after["voteCount"] == 1
    assert after["hasVoted"] is True


def test_tc072_second_vote_by_the_same_user_is_refused(
    auth_client: TestClient, client: TestClient, db_session: Session
) -> None:
    alice = _alice_head(auth_client)
    idea_id = _dark_mode(client, db_session)

    first = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert first.status_code == 200, first.text

    second = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert second.status_code == 409, second.text
    assert "already voted" in _message(second)

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 4
    assert after["hasVoted"] is True


def test_tc073_simultaneous_vote_requests_count_only_once(
    auth_client: TestClient, client: TestClient, db_session: Session
) -> None:
    alice = _alice_head(auth_client)
    idea_id = _dark_mode(client, db_session)
    total = 10
    gate = Barrier(total)

    def _send() -> int:
        gate.wait()
        return client.post(f"/ideas/{idea_id}/vote", headers=alice).status_code

    with ThreadPoolExecutor(max_workers=total) as pool:
        futures = [pool.submit(_send) for _ in range(total)]
        codes = [future.result() for future in futures]

    assert codes.count(200) == 1, codes
    assert codes.count(409) == total - 1, codes

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 4
    assert after["hasVoted"] is True
