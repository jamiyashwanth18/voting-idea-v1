import secrets

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import UserSession

EMAIL = "logout-user@example.com"


def _login(client: TestClient, db_session: Session, email: str = EMAIL) -> tuple[str, str]:
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200
    return response.json()["token"], pw


def _bearer(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def test_ac008_logout_ends_the_session(client: TestClient, db_session: Session) -> None:
    tok, _ = _login(client, db_session)

    response = client.post("/auth/logout", headers=_bearer(tok))

    assert response.status_code == 204
    assert response.content == b""
    assert db_session.scalars(select(UserSession)).all() == []


def test_ac009_a_token_is_refused_after_logout(client: TestClient, db_session: Session) -> None:
    tok, _ = _login(client, db_session)
    client.post("/auth/logout", headers=_bearer(tok))

    response = client.get("/auth/me", headers=_bearer(tok))

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"


def test_ac009_a_repeated_request_is_refused_after_logout(
    client: TestClient, db_session: Session
) -> None:
    tok, _ = _login(client, db_session)
    client.post("/auth/logout", headers=_bearer(tok))

    codes = [client.get("/auth/me", headers=_bearer(tok)).status_code for _ in range(3)]
    again = client.post("/auth/logout", headers=_bearer(tok))

    assert codes == [401, 401, 401]
    assert again.status_code == 401
    assert again.json()["code"] == "NOT_AUTHENTICATED"


def test_ac008_logout_without_a_token_is_refused(client: TestClient) -> None:
    response = client.post("/auth/logout")

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"


def test_ac008_logout_ends_only_the_current_session(
    client: TestClient, db_session: Session
) -> None:
    first, pw = _login(client, db_session)
    other = client.post("/auth/login", json={"email": EMAIL, "password": pw}).json()["token"]

    client.post("/auth/logout", headers=_bearer(first))

    assert client.get("/auth/me", headers=_bearer(first)).status_code == 401
    assert client.get("/auth/me", headers=_bearer(other)).status_code == 200


def test_ac009_logging_in_again_after_logout_works(client: TestClient, db_session: Session) -> None:
    tok, pw = _login(client, db_session)
    client.post("/auth/logout", headers=_bearer(tok))

    again = client.post("/auth/login", json={"email": EMAIL, "password": pw})

    assert client.get("/auth/me", headers=_bearer(again.json()["token"])).status_code == 200
