import secrets
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.routers.auth import signup_limiter


@pytest.fixture(autouse=True)
def _fresh_limiter() -> Iterator[None]:
    signup_limiter.reset()
    yield
    signup_limiter.reset()


def test_ac001_signup_creates_the_account_and_logs_in(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": "Ada@Example.com", "password": pw})
    assert response.status_code == 201
    data = response.json()
    assert data["user"]["email"] == "ada@example.com"
    assert "passwordHash" not in data["user"]
    tok = data["token"]
    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200
    assert me.json()["email"] == "ada@example.com"


def test_ac001_the_new_user_can_log_in_with_any_letter_case(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)
    client.post("/auth/signup", json={"email": "ada@example.com", "password": pw})
    response = client.post("/auth/login", json={"email": "ADA@example.com", "password": pw})
    assert response.status_code == 200


def test_ac002_a_taken_email_is_refused_in_any_case(client: TestClient) -> None:
    pw = secrets.token_urlsafe(16)
    client.post("/auth/signup", json={"email": "ada@example.com", "password": pw})
    response = client.post("/auth/signup", json={"email": "ADA@EXAMPLE.COM", "password": pw})
    assert response.status_code == 409
    assert response.json()["code"] == "EMAIL_IN_USE"
    assert "already" in response.json()["message"]


@pytest.mark.parametrize(
    ("email", "field"),
    [("not-an-email", "email"), ("", "email")],
)
def test_ac003_an_invalid_email_says_what_to_correct(
    client: TestClient, email: str, field: str
) -> None:
    pw = secrets.token_urlsafe(16)
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 422
    assert response.json()["code"] == "SIGNUP_INVALID"
    assert field in response.json()["message"].lower()


def test_ac003_a_short_password_says_what_to_correct(client: TestClient) -> None:
    response = client.post("/auth/signup", json={"email": "ada@example.com", "password": "abc"})
    assert response.status_code == 422
    assert "password" in response.json()["message"].lower()


def test_ac003_a_missing_field_is_refused(client: TestClient) -> None:
    response = client.post("/auth/signup", json={})
    assert response.status_code == 422
    assert response.json()["code"] == "SIGNUP_INVALID"


def test_ac001_signup_is_rate_limited_by_client_ip(client: TestClient) -> None:
    for _ in range(20):
        client.post("/auth/signup", json={"email": "bad", "password": "x"})
    response = client.post("/auth/signup", json={"email": "bad", "password": "x"})
    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"
