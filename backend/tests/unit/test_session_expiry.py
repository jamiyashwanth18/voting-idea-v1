import secrets
from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user, find_user, issue_token, start_session
from app.models import UserSession

EMAIL = "expiry-user@example.com"


def _login(client: TestClient, db_session: Session) -> tuple[str, str]:
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=EMAIL, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": EMAIL, "password": pw})
    assert response.status_code == 200
    return response.json()["token"], pw


def _me(client: TestClient, tok: str | None) -> int:
    headers = {"Authorization": f"Bearer {tok}"} if tok else {}
    return client.get("/auth/me", headers=headers).status_code


def test_ac005_me_returns_the_current_user(client: TestClient, db_session: Session) -> None:
    tok, _ = _login(client, db_session)

    response = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 200
    assert response.json()["email"] == EMAIL
    assert response.json()["role"] == USER_ROLE


def test_ac007_me_without_a_token_is_refused(client: TestClient) -> None:
    response = client.get("/auth/me")

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"


def test_ac007_a_session_past_its_maximum_lifetime_is_refused(
    client: TestClient, db_session: Session
) -> None:
    tok, _ = _login(client, db_session)
    assert _me(client, tok) == 200
    row = db_session.scalars(select(UserSession)).one()
    row.expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db_session.flush()

    response = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"


def test_ac007_a_token_past_its_expiry_is_refused(client: TestClient, db_session: Session) -> None:
    _login(client, db_session)
    user = find_user(db_session, EMAIL)
    assert user is not None
    ended = start_session(db_session, user, timedelta(seconds=-5))

    assert _me(client, issue_token(user, ended)) == 401


def test_ac007_an_ended_session_stays_refused_when_the_request_is_repeated(
    client: TestClient, db_session: Session
) -> None:
    tok, _ = _login(client, db_session)
    db_session.delete(db_session.scalars(select(UserSession)).one())
    db_session.flush()

    assert [_me(client, tok) for _ in range(3)] == [401, 401, 401]


def test_ac007_logging_in_again_gives_a_working_session(
    client: TestClient, db_session: Session
) -> None:
    tok, pw = _login(client, db_session)
    db_session.delete(db_session.scalars(select(UserSession)).one())
    db_session.flush()
    assert _me(client, tok) == 401

    again = client.post("/auth/login", json={"email": EMAIL, "password": pw})

    assert _me(client, again.json()["token"]) == 200


def test_ac007_a_tampered_token_is_refused(client: TestClient, db_session: Session) -> None:
    tok, _ = _login(client, db_session)

    assert _me(client, tok[:-2] + "xx") == 401
