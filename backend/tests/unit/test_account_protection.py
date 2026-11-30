import secrets

from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.auth import USER_ROLE, ensure_user
from app.models import User

EMAIL = "protect-user@example.com"


def _login(client: TestClient, db_session: Session, email: str = EMAIL) -> tuple[str, str]:
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    response = client.post("/auth/login", json={"email": email, "password": pw})
    assert response.status_code == 200
    return response.json()["token"], pw


def test_ac037_only_a_hash_is_stored(client: TestClient, db_session: Session) -> None:
    _, pw = _login(client, db_session)

    stored = db_session.scalars(select(User.password_hash)).all()

    assert stored
    assert all(value != pw and pw not in value and value.startswith("$2") for value in stored)


def test_ac036_me_shows_no_password_data(client: TestClient, db_session: Session) -> None:
    tok, pw = _login(client, db_session)

    response = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 200
    assert set(response.json()) == {"id", "email", "role"}
    assert pw not in response.text


def test_ac038_a_session_of_a_removed_user_is_refused(
    client: TestClient, db_session: Session
) -> None:
    tok, _ = _login(client, db_session)
    db_session.execute(text("DELETE FROM users"))
    db_session.commit()

    response = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"
