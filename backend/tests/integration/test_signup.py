"""POST /auth/signup: sign-up, duplicate email, invalid input and password hashing (US-001).

Passwords and emails are made at run time: the database may already hold other users, and
no password is written in code.
"""

import secrets
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session


def _email(name: str) -> str:
    return f"{name}-{uuid4().hex[:10]}@example.com"


def _user_rows(db_session: Session, email: str) -> list[dict[str, Any]]:
    """Every stored row, in any table with an email column, whose email matches ignoring case."""
    bind = db_session.get_bind()
    rows: list[dict[str, Any]] = []
    for table in inspect(bind).get_table_names():
        columns = [c["name"] for c in inspect(bind).get_columns(table)]
        if "email" not in columns:
            continue
        result = db_session.execute(
            text(f'SELECT * FROM "{table}" WHERE lower(email) = :e'),  # noqa: S608
            {"e": email.lower()},
        )
        rows.extend(dict(r._mapping) for r in result)
    return rows


def test_tc001_new_visitor_signs_up_with_valid_email_and_password(
    client: TestClient, db_session: Session
) -> None:
    email = _email("alice")
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/signup", json={"email": email, "password": pw})

    assert response.status_code == 201, response.text
    body = response.json()
    tok = body["token"]
    assert tok
    assert body["user"]["email"].lower() == email.lower()

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200, me.text
    assert me.json()["email"].lower() == email.lower()

    assert len(_user_rows(db_session, email)) == 1


def test_tc003_signup_with_email_in_use_in_another_letter_case_is_refused(
    client: TestClient, db_session: Session
) -> None:
    email = _email("bob")
    pw = secrets.token_urlsafe(16)

    first = client.post("/auth/signup", json={"email": email, "password": pw})
    assert first.status_code == 201, first.text

    second = client.post("/auth/signup", json={"email": email.upper(), "password": pw})

    assert second.status_code == 409, second.text
    assert "token" not in second.json()
    message = second.text.lower()
    assert "email" in message
    assert "in use" in message
    assert len(_user_rows(db_session, email)) == 1


def test_tc005_signup_with_invalid_email_format_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/signup", json={"email": "not-an-email", "password": pw})

    assert response.status_code == 422, response.text
    assert "token" not in response.json()
    assert "email" in response.text.lower()
    assert _user_rows(db_session, "not-an-email") == []


def test_tc006_signup_with_empty_email_and_password_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    response = client.post("/auth/signup", json={"email": "", "password": ""})

    assert response.status_code == 422, response.text
    assert "token" not in response.json()
    assert response.text.strip()
    assert _user_rows(db_session, "") == []


def test_tc007_signup_with_too_short_password_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    email = _email("erin")

    response = client.post("/auth/signup", json={"email": email, "password": "abc"})

    assert response.status_code == 422, response.text
    assert "token" not in response.json()
    assert "password" in response.text.lower()
    assert _user_rows(db_session, email) == []


def test_tc011_password_is_never_returned_and_is_stored_only_as_a_hash(
    client: TestClient, db_session: Session
) -> None:
    email = _email("gina")
    pw = secrets.token_urlsafe(16)

    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    assert pw not in response.text
    tok = response.json()["token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert me.status_code == 200, me.text
    assert me.json()["email"].lower() == email.lower()
    assert pw not in me.text

    rows = _user_rows(db_session, email)
    assert len(rows) == 1
    row = rows[0]
    for value in row.values():
        assert pw not in str(value)
    stored = [v for k, v in row.items() if "password" in k.lower() or "hash" in k.lower()]
    assert stored, f"no password column found in {sorted(row)}"
    for value in stored:
        assert isinstance(value, str)
        assert value != pw
        assert len(value) > len(pw)
