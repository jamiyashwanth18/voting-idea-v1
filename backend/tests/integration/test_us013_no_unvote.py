"""Votes are upvote-only and permanent (US-013: AC-031, AC-032)."""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient


def _signup(client: TestClient, name: str) -> dict[str, str]:
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    tok = response.json()["token"]
    return {"Authorization": f"Bearer {tok}"}


def _post_idea(client: TestClient, head: dict[str, str], title: str, text: str) -> str:
    response = client.post("/ideas", json={"title": title, "description": text}, headers=head)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def _listed(client: TestClient, idea_id: str, head: dict[str, str] | None) -> dict[str, Any]:
    response = client.get("/ideas", params={"limit": 100}, headers=head or {})
    assert response.status_code == 200, response.text
    found = [item for item in response.json()["items"] if item["id"] == idea_id]
    assert len(found) == 1, f"Idea {idea_id} is not listed exactly once"
    return dict(found[0])


def test_tc113_stored_vote_stays_in_place_and_cannot_be_undone(client: TestClient) -> None:
    alice = _signup(client, "alice")
    idea_id = _post_idea(client, alice, "Dark mode", "Add a dark theme to the app")

    first = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert first.status_code == 200, first.text

    listed = _listed(client, idea_id, alice)
    assert listed["voteCount"] == 1
    assert listed["hasVoted"] is True

    again = client.post(f"/ideas/{idea_id}/vote", headers=alice)
    assert again.status_code == 409, again.text

    after = _listed(client, idea_id, alice)
    assert after["voteCount"] == 1
    assert after["hasVoted"] is True


def test_tc115_votes_on_several_ideas_only_ever_raise_counts(client: TestClient) -> None:
    alice = _signup(client, "alice")
    bob = _signup(client, "bob")
    dark = _post_idea(client, alice, "Dark mode", "Add a dark theme to the app")
    csv = _post_idea(client, alice, "Export to CSV", "Export ideas to a CSV file")
    assert client.post(f"/ideas/{dark}/vote", headers=alice).status_code == 200

    before_dark = _listed(client, dark, bob)
    before_csv = _listed(client, csv, bob)
    assert before_dark["voteCount"] == 1
    assert before_csv["voteCount"] == 0
    assert before_dark["hasVoted"] is False
    assert before_csv["hasVoted"] is False

    r1 = client.post(f"/ideas/{dark}/vote", headers=bob)
    assert r1.status_code == 200, r1.text
    r2 = client.post(f"/ideas/{csv}/vote", headers=bob)
    assert r2.status_code == 200, r2.text

    after_dark = _listed(client, dark, bob)
    after_csv = _listed(client, csv, bob)
    assert after_dark["voteCount"] == 2
    assert after_csv["voteCount"] == 1
    assert after_dark["hasVoted"] is True
    assert after_csv["hasVoted"] is True

    anon_dark = _listed(client, dark, None)
    anon_csv = _listed(client, csv, None)
    assert anon_dark["voteCount"] == 2
    assert anon_csv["voteCount"] == 1
