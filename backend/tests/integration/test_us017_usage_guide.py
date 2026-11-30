"""The rules the usage guide states are true of the API (US-017: AC-042).

Accounts are made at run time through POST /auth/signup, with a generated password.
"""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient


def _account(client: TestClient, name: str) -> tuple[str, str]:
    email = f"{name}-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    return email, pw


def _login(client: TestClient, email: str, pw: str) -> dict[str, str]:
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['token']}"}


def _items(client: TestClient) -> list[dict[str, Any]]:
    response = client.get("/ideas", params={"limit": 100})
    assert response.status_code == 200, response.text
    return list(response.json()["items"])


def _one(client: TestClient, idea_id: str) -> dict[str, Any]:
    found = [item for item in _items(client) if item["id"] == idea_id]
    assert len(found) == 1
    return found[0]


def test_tc124_sign_up_log_out_and_log_in_work_as_the_guide_describes(
    client: TestClient,
) -> None:
    email = f"guide.user1-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)

    signup = client.post("/auth/signup", json={"email": email, "password": pw})
    assert signup.status_code == 201, signup.text
    old = {"Authorization": f"Bearer {signup.json()['token']}"}

    me = client.get("/auth/me", headers=old)
    assert me.status_code == 200, me.text
    assert me.json()["email"] == email

    out = client.post("/auth/logout", headers=old)
    assert out.status_code in (200, 204), out.text

    me_after = client.get("/auth/me", headers=old)
    assert me_after.status_code == 401, me_after.text

    again = client.post("/auth/login", json={"email": email, "password": pw})
    assert again.status_code == 200, again.text
    assert again.json()["token"]


def test_tc125_idea_at_exactly_the_stated_limits_is_accepted(client: TestClient) -> None:
    email, pw = _account(client, "guide.user2")
    head = _login(client, email, pw)
    title = "A" * 100
    text = "B" * 500

    created = client.post("/ideas", json={"title": title, "description": text}, headers=head)
    assert created.status_code == 201, created.text
    idea_id = created.json()["id"]

    listed = _one(client, idea_id)
    assert listed["title"] == title
    assert listed["description"] == text
    assert listed["voteCount"] == 0


def test_tc126_title_of_101_characters_is_rejected(client: TestClient) -> None:
    email, pw = _account(client, "guide.user2")
    head = _login(client, email, pw)
    before = len(_items(client))

    response = client.post(
        "/ideas",
        json={"title": "A" * 101, "description": "Short description"},
        headers=head,
    )
    assert response.status_code == 422, response.text
    assert len(_items(client)) == before


def test_tc127_description_of_501_characters_is_rejected(client: TestClient) -> None:
    email, pw = _account(client, "guide.user2")
    head = _login(client, email, pw)
    before = len(_items(client))

    response = client.post(
        "/ideas",
        json={"title": "Bike repair stand", "description": "B" * 501},
        headers=head,
    )
    assert response.status_code == 422, response.text
    assert len(_items(client)) == before


def test_tc128_second_vote_on_the_same_idea_is_refused(client: TestClient) -> None:
    author_email, author_pw = _account(client, "guide.author")
    author = _login(client, author_email, author_pw)
    created = client.post(
        "/ideas",
        json={"title": "Bike repair stand", "description": "A stand for fixing bikes"},
        headers=author,
    )
    assert created.status_code == 201, created.text
    idea_id = created.json()["id"]
    assert created.json()["voteCount"] == 0

    email, pw = _account(client, "guide.user3")
    head = _login(client, email, pw)

    first = client.post(f"/ideas/{idea_id}/vote", headers=head)
    assert first.status_code == 200, first.text

    second = client.post(f"/ideas/{idea_id}/vote", headers=head)
    assert second.status_code == 409, second.text

    assert _one(client, idea_id)["voteCount"] == 1


def test_tc131_an_idea_stays_unchanged_after_it_is_posted_and_voted_on(
    client: TestClient,
) -> None:
    author_email, author_pw = _account(client, "guide.user5")
    author = _login(client, author_email, author_pw)
    title = "Community garden"
    text = "Plant beds on the empty lot"

    created = client.post("/ideas", json={"title": title, "description": text}, headers=author)
    assert created.status_code == 201, created.text
    idea_id = created.json()["id"]

    voter_email, voter_pw = _account(client, "guide.user6")
    voter = _login(client, voter_email, voter_pw)
    vote = client.post(f"/ideas/{idea_id}/vote", headers=voter)
    assert vote.status_code == 200, vote.text

    listed = _one(client, idea_id)
    assert listed["title"] == title
    assert listed["description"] == text
    assert listed["voteCount"] == 1
