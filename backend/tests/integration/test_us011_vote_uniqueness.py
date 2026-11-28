"""One vote per user per idea, enforced for every path (US-011: AC-027, AC-028, NFR-009).

Every user signs up through POST /auth/signup with a password made at run time.
"""

import secrets
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient


def _signup(client: TestClient, name: str) -> dict[str, str]:
    """A new account made through the API. Returns its Authorization header."""
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    tok = response.json()["token"]
    assert tok
    return {"Authorization": f"Bearer {tok}"}


def _post_idea(client: TestClient, head: dict[str, str], title: str, text: str) -> str:
    response = client.post("/ideas", json={"title": title, "description": text}, headers=head)
    assert response.status_code == 201, response.text
    assert response.json()["voteCount"] == 0, response.text
    return str(response.json()["id"])


def _listed(client: TestClient, idea_id: str, head: dict[str, str]) -> dict[str, Any]:
    """The idea as GET /ideas shows it to this caller."""
    response = client.get("/ideas", params={"limit": 100}, headers=head)
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return dict(found[0])


def test_tc076_second_vote_by_the_same_user_on_the_same_idea_is_rejected(
    client: TestClient,
) -> None:
    alice = _signup(client, "alice")
    idea_id = _post_idea(client, alice, "Dark mode", "Add a dark theme to the app")

    first = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert first.status_code == 200, first.text

    second = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert second.status_code == 409, second.text

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 1
    assert after["hasVoted"] is True


def test_tc077_simultaneous_vote_requests_count_only_once(client: TestClient) -> None:
    bob = _signup(client, "bob")
    idea_id = _post_idea(client, bob, "Weekly digest", "Send a weekly email summary of top ideas")
    total = 5
    gate = Barrier(total)

    def _send() -> int:
        gate.wait()
        return client.post(f"/ideas/{idea_id}/vote", headers=bob).status_code

    with ThreadPoolExecutor(max_workers=total) as pool:
        futures = [pool.submit(_send) for _ in range(total)]
        codes = [future.result() for future in futures]

    assert codes.count(200) == 1, codes
    assert codes.count(409) == total - 1, codes

    after = _listed(client, idea_id, bob)
    assert after["voteCount"] == 1
    assert after["hasVoted"] is True


def test_tc078_different_users_can_each_vote_once_on_the_same_idea(
    client: TestClient,
) -> None:
    dana = _signup(client, "dana")
    idea_id = _post_idea(client, dana, "Offline mode", "Let people read ideas without a connection")

    dana_vote = client.post(f"/ideas/{idea_id}/vote", headers=dana)
    assert dana_vote.status_code == 200, dana_vote.text

    erin = _signup(client, "erin")
    erin_vote = client.post(f"/ideas/{idea_id}/vote", headers=erin)
    assert erin_vote.status_code == 200, erin_vote.text

    erin_again = client.post(f"/ideas/{idea_id}/vote", headers=erin)
    assert erin_again.status_code == 409, erin_again.text

    after = _listed(client, idea_id, erin)
    assert after["voteCount"] == 2
    assert after["hasVoted"] is True


def test_tc081_one_users_votes_on_several_ideas_are_all_stored(client: TestClient) -> None:
    henry = _signup(client, "henry")
    ids = [
        _post_idea(client, henry, "Idea Alpha", "First test idea"),
        _post_idea(client, henry, "Idea Beta", "Second test idea"),
        _post_idea(client, henry, "Idea Gamma", "Third test idea"),
    ]

    for idea_id in ids:
        response = client.post(f"/ideas/{idea_id}/vote", headers=henry)
        assert response.status_code == 200, response.text

    for idea_id in ids:
        listed = _listed(client, idea_id, henry)
        assert listed["voteCount"] == 1
        assert listed["hasVoted"] is True
