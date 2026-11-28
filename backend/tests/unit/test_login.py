import secrets
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import UserSession
from app.routers.auth import LOGIN_FAILURES, login_limiter

EMAIL = "login-user@example.com"


@pytest.fixture(autouse=True)
def _fresh_limiter() -> Iterator[None]:
    login_limiter.reset()
    yield
    login_limiter.reset()


@pytest.fixture
def pw(db_session: Session) -> str:
    value = secrets.token_urlsafe(16)
    ensure_user(db_session, email=EMAIL, password=value, role=USER_ROLE)
    return value


def test_ac005_correct_credentials_log_in_and_start_a_session(
    client: TestClient, db_session: Session, pw: str
) -> None:
    response = client.post("/auth/login", json={"email": EMAIL, "password": pw})

    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == EMAIL
    assert "expiresAt" in data
    assert "passwordHash" not in data["user"]
    assert len(db_session.scalars(select(UserSession)).all()) == 1
    tok = data["token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == EMAIL


def test_ac005_the_email_is_matched_in_any_letter_case(client: TestClient, pw: str) -> None:
    response = client.post("/auth/login", json={"email": EMAIL.upper(), "password": pw})

    assert response.status_code == 200


def test_ac006_a_wrong_password_and_an_unknown_email_get_the_same_error(
    client: TestClient, pw: str
) -> None:
    other = secrets.token_urlsafe(16)
    wrong = client.post("/auth/login", json={"email": EMAIL, "password": other})
    unknown = client.post("/auth/login", json={"email": "nobody@example.com", "password": pw})

    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()
    assert wrong.json()["code"] == "INVALID_CREDENTIALS"


def test_ac006_a_failed_login_starts_no_session(
    client: TestClient, db_session: Session, pw: str
) -> None:
    client.post("/auth/login", json={"email": EMAIL, "password": secrets.token_urlsafe(16)})

    assert db_session.scalars(select(UserSession)).all() == []


def test_ac006_an_empty_field_is_refused(client: TestClient) -> None:
    response = client.post("/auth/login", json={"email": "", "password": ""})

    assert response.status_code == 422


def test_ac006_login_is_rate_limited_by_client_ip(client: TestClient, pw: str) -> None:
    bad = secrets.token_urlsafe(16)
    for _ in range(LOGIN_FAILURES):
        client.post("/auth/login", json={"email": EMAIL, "password": bad})

    response = client.post("/auth/login", json={"email": EMAIL, "password": pw})

    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"


def test_ac005_correct_logins_do_not_use_up_the_limit(client: TestClient, pw: str) -> None:
    for _ in range(LOGIN_FAILURES + 1):
        response = client.post("/auth/login", json={"email": EMAIL, "password": pw})

    assert response.status_code == 200
