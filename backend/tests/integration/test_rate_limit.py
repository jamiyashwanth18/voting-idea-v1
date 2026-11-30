"""Rate limiting on sign-up, log-in, posting and voting (US-014).

Limits are 5 attempts per 60 seconds. Users and emails are made at run time, and each
test uses its own client address (X-Forwarded-For) so the per-IP limits of one test do
not leak into another.
"""

import secrets
import time
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user

WINDOW_WAIT = 65


def _ip() -> dict[str, str]:
    n = uuid4().int
    return {"X-Forwarded-For": f"10.{n % 250 + 1}.{(n >> 8) % 250 + 1}.{(n >> 16) % 250 + 1}"}


def _email(name: str) -> str:
    return f"{name}-{uuid4().hex[:10]}@example.com"


def _message(response: Any) -> str:
    body = response.json()
    assert isinstance(body, dict), body
    assert isinstance(body.get("message"), str), body
    return str(body["message"]).lower()


def _assert_limited(response: Any) -> None:
    assert response.status_code == 429, response.text
    assert "try again later" in _message(response)


def _user(client: TestClient, db_session: Session, name: str) -> dict[str, str]:
    """A new account; returns its Authorization header (logged in from a private address)."""
    email = _email(name)
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw}, headers=_ip())
    assert response.status_code == 200, response.text
    tok = response.json()["token"]
    return {"Authorization": f"Bearer {tok}"}


def _account(db_session: Session, name: str) -> tuple[str, str]:
    email = _email(name)
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    return email, pw


def _titles(client: TestClient, head: dict[str, str]) -> list[str]:
    response = client.get("/ideas", params={"limit": 100}, headers=head)
    assert response.status_code == 200, response.text
    return [str(item["title"]) for item in response.json()["items"]]


def test_tc133_sixth_rapid_signup_is_refused(client: TestClient) -> None:
    ip = _ip()
    pw = secrets.token_urlsafe(16)
    emails = [_email(f"flood{i}") for i in range(1, 7)]
    for email in emails[:5]:
        ok = client.post("/auth/signup", json={"email": email, "password": pw}, headers=ip)
        assert ok.status_code == 201, ok.text

    refused = client.post("/auth/signup", json={"email": emails[5], "password": pw}, headers=ip)
    _assert_limited(refused)
    assert "token" not in refused.json()

    # No account exists for the sixth email: it cannot log in (from another address).
    check = client.post("/auth/login", json={"email": emails[5], "password": pw}, headers=_ip())
    assert check.status_code == 401, check.text


def test_tc134_rapid_logins_are_refused_even_with_correct_password(
    client: TestClient, db_session: Session
) -> None:
    ip = _ip()
    email, pw = _account(db_session, "alice")
    wrong = secrets.token_urlsafe(16)
    for _ in range(5):
        bad = client.post("/auth/login", json={"email": email, "password": wrong}, headers=ip)
        assert bad.status_code == 401, bad.text

    refused = client.post("/auth/login", json={"email": email, "password": pw}, headers=ip)
    _assert_limited(refused)
    assert "token" not in refused.json()


def test_tc135_sixth_rapid_idea_post_is_refused(client: TestClient, db_session: Session) -> None:
    bob = _user(client, db_session, "bob")
    tag = uuid4().hex[:8]
    for i in range(1, 6):
        ok = client.post(
            "/ideas",
            json={"title": f"Idea {i} {tag}", "description": "Short description"},
            headers=bob,
        )
        assert ok.status_code == 201, ok.text

    refused = client.post(
        "/ideas",
        json={"title": f"Idea 6 {tag}", "description": "Short description"},
        headers=bob,
    )
    _assert_limited(refused)

    titles = _titles(client, bob)
    for i in range(1, 6):
        assert f"Idea {i} {tag}" in titles
    assert f"Idea 6 {tag}" not in titles


def test_tc136_sixth_rapid_vote_is_refused(client: TestClient, db_session: Session) -> None:
    tag = uuid4().hex[:8]
    ids: list[str] = []
    titles: list[str] = []
    for i in range(1, 7):
        author = _user(client, db_session, f"author{i}")
        title = f"Vote idea {i} {tag}"
        made = client.post(
            "/ideas", json={"title": title, "description": "Short description"}, headers=author
        )
        assert made.status_code == 201, made.text
        ids.append(str(made.json()["id"]))
        titles.append(title)

    carol = _user(client, db_session, "carol")
    for idea_id in ids[:5]:
        ok = client.post(f"/ideas/{idea_id}/vote", headers=carol)
        assert ok.status_code == 200, ok.text

    refused = client.post(f"/ideas/{ids[5]}/vote", headers=carol)
    _assert_limited(refused)

    listing = client.get("/ideas", params={"limit": 100}, headers=carol)
    assert listing.status_code == 200, listing.text
    by_id = {str(item["id"]): item for item in listing.json()["items"]}
    for idea_id in ids[:5]:
        assert by_id[idea_id]["voteCount"] == 1
    assert by_id[ids[5]]["voteCount"] == 0
    assert by_id[ids[5]]["hasVoted"] is False


def test_tc141_login_works_again_after_window(client: TestClient, db_session: Session) -> None:
    ip = _ip()
    email, pw = _account(db_session, "alice")
    wrong = secrets.token_urlsafe(16)
    for _ in range(5):
        bad = client.post("/auth/login", json={"email": email, "password": wrong}, headers=ip)
        assert bad.status_code == 401, bad.text

    refused = client.post("/auth/login", json={"email": email, "password": pw}, headers=ip)
    _assert_limited(refused)

    time.sleep(WINDOW_WAIT)

    again = client.post("/auth/login", json={"email": email, "password": pw}, headers=ip)
    assert again.status_code == 200, again.text
    assert again.json()["token"]


def test_tc142_posting_works_again_after_window(client: TestClient, db_session: Session) -> None:
    bob = _user(client, db_session, "bob")
    tag = uuid4().hex[:8]
    for i in range(1, 6):
        ok = client.post(
            "/ideas",
            json={"title": f"Wave {i} {tag}", "description": "Short description"},
            headers=bob,
        )
        assert ok.status_code == 201, ok.text

    refused = client.post(
        "/ideas",
        json={"title": f"Wave 6 {tag}", "description": "Short description"},
        headers=bob,
    )
    _assert_limited(refused)

    time.sleep(WINDOW_WAIT)

    again = client.post(
        "/ideas",
        json={"title": f"Wave 7 {tag}", "description": "Short description"},
        headers=bob,
    )
    assert again.status_code == 201, again.text

    titles = _titles(client, bob)
    for i in (1, 2, 3, 4, 5, 7):
        assert f"Wave {i} {tag}" in titles
    assert f"Wave 6 {tag}" not in titles


def test_tc145_normal_pace_use_is_never_limited(client: TestClient, db_session: Session) -> None:
    other = _user(client, db_session, "other")
    tag = uuid4().hex[:8]
    first = client.post(
        "/ideas",
        json={"title": f"Existing {tag}", "description": "Short description"},
        headers=other,
    )
    assert first.status_code == 201, first.text
    idea_id = str(first.json()["id"])

    ip = _ip()
    email = _email("dave")
    pw = secrets.token_urlsafe(16)
    signup = client.post("/auth/signup", json={"email": email, "password": pw}, headers=ip)
    assert signup.status_code == 201, signup.text

    time.sleep(10)
    login = client.post("/auth/login", json={"email": email, "password": pw}, headers=ip)
    assert login.status_code == 200, login.text
    dave = {"Authorization": f"Bearer {login.json()['token']}"}

    time.sleep(10)
    made = client.post(
        "/ideas",
        json={"title": f"My first idea {tag}", "description": "Helpful description"},
        headers=dave,
    )
    assert made.status_code == 201, made.text

    time.sleep(10)
    vote = client.post(f"/ideas/{idea_id}/vote", headers=dave)
    assert vote.status_code == 200, vote.text

    listing = client.get("/ideas", params={"limit": 100}, headers=dave)
    assert listing.status_code == 200, listing.text
    by_id = {str(item["id"]): item for item in listing.json()["items"]}
    assert by_id[idea_id]["hasVoted"] is True
    assert f"My first idea {tag}" in [str(i["title"]) for i in by_id.values()]


def test_tc146_a_couple_of_mistyped_passwords_do_not_cause_a_limit(
    client: TestClient, db_session: Session
) -> None:
    ip = _ip()
    email, pw = _account(db_session, "erin")
    wrong = secrets.token_urlsafe(16)

    first = client.post("/auth/login", json={"email": email, "password": wrong}, headers=ip)
    assert first.status_code == 401, first.text

    time.sleep(15)
    second = client.post("/auth/login", json={"email": email, "password": wrong}, headers=ip)
    assert second.status_code == 401, second.text
    assert "try again later" not in second.text.lower()

    time.sleep(15)
    third = client.post("/auth/login", json={"email": email, "password": pw}, headers=ip)
    assert third.status_code == 200, third.text
    assert third.json()["token"]
