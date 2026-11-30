import secrets
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Idea, User, Vote
from app.rate_limit import POST_ATTEMPTS, SIGNUP_ATTEMPTS, VOTE_ATTEMPTS


def _count(db: Session, model: type) -> int:
    return db.scalar(select(func.count()).select_from(model)) or 0


def test_ac033_signup_over_the_limit_creates_no_account(
    client: TestClient, db_session: Session
) -> None:
    for _ in range(SIGNUP_ATTEMPTS):
        client.post("/auth/signup", json={"email": "bad", "password": "x"})
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/signup", json={"email": "ok@example.com", "password": pw})

    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"
    assert "try again later" in response.json()["message"].lower()
    assert _count(db_session, User) == 0


def test_ac035_a_few_signups_are_not_limited(client: TestClient) -> None:
    for i in range(3):
        pw = secrets.token_urlsafe(16)
        response = client.post(
            "/auth/signup", json={"email": f"human{i}@example.com", "password": pw}
        )
        assert response.status_code == 201


def test_ac033_login_over_the_limit_is_refused_even_with_the_right_password(
    client: TestClient,
) -> None:
    pw = secrets.token_urlsafe(16)
    client.post("/auth/signup", json={"email": "who@example.com", "password": pw})
    bad = secrets.token_urlsafe(16)
    for _ in range(25):
        client.post("/auth/login", json={"email": "who@example.com", "password": bad})

    response = client.post("/auth/login", json={"email": "who@example.com", "password": pw})

    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"


def test_ac033_posting_over_the_limit_creates_no_idea(
    auth_client: TestClient, db_session: Session
) -> None:
    for _ in range(POST_ATTEMPTS):
        auth_client.post("/ideas", json={"title": "T", "description": "D"})
    before = _count(db_session, Idea)

    response = auth_client.post("/ideas", json={"title": "T", "description": "D"})

    assert response.status_code == 429
    assert _count(db_session, Idea) == before


def test_ac033_voting_over_the_limit_creates_no_vote(
    auth_client: TestClient, db_session: Session
) -> None:
    for _ in range(VOTE_ATTEMPTS):
        auth_client.post(f"/ideas/{uuid4()}/vote")

    idea = auth_client.post("/ideas", json={"title": "T", "description": "D"}).json()
    response = auth_client.post(f"/ideas/{idea['id']}/vote")

    assert response.status_code == 429
    assert _count(db_session, Vote) == 0


def test_ac035_normal_posting_and_voting_are_not_limited(auth_client: TestClient) -> None:
    idea = auth_client.post("/ideas", json={"title": "T", "description": "D"})
    assert idea.status_code == 201

    vote = auth_client.post(f"/ideas/{idea.json()['id']}/vote")

    assert vote.status_code == 200
