"""Account and data protection basics (US-015): no leaked emails or password data,
hashed passwords only, and refused sessions of removed or deactivated accounts.

Emails and passwords are made at run time; no password is written in code.
"""

import re
import secrets
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
_LEAKS = ("password", "hash", "argon", "bcrypt", "pbkdf2", "$2b$")


def _email(name: str) -> str:
    return f"{name}-{uuid4().hex[:10]}@example.com"


def _signup(client: TestClient, email: str, pw: str) -> str:
    response = client.post("/auth/signup", json={"email": email, "password": pw})
    assert response.status_code == 201, response.text
    tok = str(response.json()["token"])
    assert tok
    return tok


def _head(tok: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {tok}"}


def _no_password_data(body: str, pw: str | None = None) -> None:
    low = body.lower()
    for word in _LEAKS:
        assert word not in low, f"{word!r} appears in {body}"
    if pw is not None:
        assert pw not in body


def _post_idea(client: TestClient, tok: str, title: str, desc: str) -> str:
    response = client.post("/ideas", json={"title": title, "description": desc}, headers=_head(tok))
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def _all_items(client: TestClient, head: dict[str, str] | None = None) -> list[dict[str, Any]]:
    response = client.get("/ideas", params={"limit": 100}, headers=head or {})
    assert response.status_code == 200, response.text
    return list(response.json()["items"])


def _user_row(db_session: Session, email: str) -> dict[str, Any]:
    result = db_session.execute(
        text("SELECT * FROM users WHERE lower(email) = :e"), {"e": email.lower()}
    )
    rows = [dict(r._mapping) for r in result]
    assert len(rows) == 1, rows
    return rows[0]


def _remove_user(db_session: Session, email: str) -> None:
    db_session.execute(text("DELETE FROM users WHERE lower(email) = :e"), {"e": email.lower()})
    db_session.flush()
    result = db_session.execute(
        text("SELECT count(*) FROM users WHERE lower(email) = :e"), {"e": email.lower()}
    )
    assert result.scalar() == 0


def _deactivate_user(db_session: Session, email: str) -> None:
    columns = {c["name"]: c for c in inspect(db_session.get_bind()).get_columns("users")}
    for name, active_value in (
        ("is_active", False),
        ("active", False),
        ("enabled", False),
        ("is_enabled", False),
        ("deactivated", True),
        ("is_deactivated", True),
        ("disabled", True),
        ("is_disabled", True),
    ):
        if name in columns:
            db_session.execute(
                text(f"UPDATE users SET {name} = :v WHERE lower(email) = :e"),  # noqa: S608
                {"v": active_value, "e": email.lower()},
            )
            db_session.flush()
            return
    for name in ("deactivated_at", "disabled_at"):
        if name in columns:
            db_session.execute(
                text(f"UPDATE users SET {name} = now() WHERE lower(email) = :e"),  # noqa: S608
                {"e": email.lower()},
            )
            db_session.flush()
            return
    pytest.fail(f"users has no deactivation column: {sorted(columns)}")


def test_tc149_public_idea_list_shows_no_emails_or_password_data(
    client: TestClient,
) -> None:
    alice_mail, bob_mail = _email("alice"), _email("bob")
    pw = secrets.token_urlsafe(16)
    a_tok = _signup(client, alice_mail, pw)
    b_tok = _signup(client, bob_mail, pw)
    _post_idea(client, a_tok, "Dark mode", "Add a dark theme")
    _post_idea(client, b_tok, "Offline support", "Work without a connection")

    response = client.get("/ideas", params={"limit": 100})

    assert response.status_code == 200, response.text
    titles = [item["title"] for item in response.json()["items"]]
    assert "Dark mode" in titles
    assert "Offline support" in titles
    assert alice_mail.lower() not in response.text.lower()
    assert bob_mail.lower() not in response.text.lower()
    assert _EMAIL.findall(response.text) == []
    _no_password_data(response.text, pw)


def test_tc150_logged_in_user_sees_no_other_email_or_password_data(
    client: TestClient,
) -> None:
    alice_mail, bob_mail = _email("alice"), _email("bob")
    pw = secrets.token_urlsafe(16)
    a_tok = _signup(client, alice_mail, pw)
    _signup(client, bob_mail, pw)
    _post_idea(client, a_tok, "Dark mode", "Add a dark theme")

    login = client.post("/auth/login", json={"email": bob_mail, "password": pw})
    assert login.status_code == 200, login.text
    _no_password_data(login.text, pw)
    tok = login.json()["token"]

    listing = client.get("/ideas", params={"limit": 100}, headers=_head(tok))
    assert listing.status_code == 200, listing.text
    assert "Dark mode" in [item["title"] for item in listing.json()["items"]]
    assert alice_mail.lower() not in listing.text.lower()
    _no_password_data(listing.text, pw)

    me = client.get("/auth/me", headers=_head(tok))
    assert me.status_code == 200, me.text
    assert me.json()["email"].lower() == bob_mail.lower()
    assert alice_mail.lower() not in me.text.lower()
    _no_password_data(me.text, pw)


def test_tc151_failed_login_exposes_no_email_or_password_data(client: TestClient) -> None:
    email = _email("alice")
    pw = secrets.token_urlsafe(16)
    wrong = secrets.token_urlsafe(16)
    _signup(client, email, pw)

    response = client.post("/auth/login", json={"email": email, "password": wrong})

    assert response.status_code == 401, response.text
    assert "token" not in response.json()
    assert email.lower() not in response.text.lower()
    assert _EMAIL.findall(response.text) == []
    _no_password_data(response.text.replace("password", ""), wrong)
    assert wrong not in response.text
    unknown = client.post("/auth/login", json={"email": _email("nobody"), "password": wrong})
    assert unknown.status_code == response.status_code
    assert unknown.json() == response.json()


def test_tc154_password_is_stored_only_as_a_hash_after_signup(
    client: TestClient, db_session: Session
) -> None:
    email = _email("carol")
    pw = secrets.token_urlsafe(16)

    signup = client.post("/auth/signup", json={"email": email, "password": pw})
    assert signup.status_code == 201, signup.text
    _no_password_data(signup.text.replace("password", ""), pw)

    login = client.post("/auth/login", json={"email": email, "password": pw})
    assert login.status_code == 200, login.text
    assert pw not in login.text

    row = _user_row(db_session, email)
    for value in row.values():
        assert pw not in str(value)
    stored = [v for k, v in row.items() if "password" in k.lower() or "hash" in k.lower()]
    assert stored, f"no password column found in {sorted(row)}"
    for value in stored:
        assert isinstance(value, str)
        assert value != pw
        assert pw not in value
        assert len(value) > len(pw)


def test_tc155_stored_hash_cannot_be_used_as_a_password(
    client: TestClient, db_session: Session
) -> None:
    email = _email("carol")
    pw = secrets.token_urlsafe(16)
    _signup(client, email, pw)
    row = _user_row(db_session, email)
    stored = [v for k, v in row.items() if "hash" in k.lower() or "password" in k.lower()]
    assert stored and isinstance(stored[0], str)
    hashed = stored[0]

    wrong = client.post("/auth/login", json={"email": email, "password": hashed})
    plain_wrong = client.post("/auth/login", json={"email": email, "password": "x" * 20})

    assert wrong.status_code == 401, wrong.text
    assert "token" not in wrong.json()
    assert wrong.status_code == plain_wrong.status_code
    assert wrong.json() == plain_wrong.json()
    assert _user_row(db_session, email) == row


def test_tc157_session_of_an_account_removed_from_the_database_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    pw = secrets.token_urlsafe(16)
    author = _signup(client, _email("author"), pw)
    idea_id = _post_idea(client, author, "Dark mode", "Add a dark theme")
    email = _email("erin")
    tok = _signup(client, email, pw)
    _remove_user(db_session, email)

    me = client.get("/auth/me", headers=_head(tok))
    assert me.status_code == 401, me.text
    assert email.lower() not in me.text.lower()

    post = client.post(
        "/ideas",
        json={"title": "Late idea", "description": "Posted after removal"},
        headers=_head(tok),
    )
    assert post.status_code == 401, post.text

    vote = client.post(f"/ideas/{idea_id}/vote", headers=_head(tok))
    assert vote.status_code == 401, vote.text

    items = _all_items(client)
    assert "Late idea" not in [item["title"] for item in items]
    dark = [item for item in items if item["id"] == idea_id]
    assert len(dark) == 1
    assert dark[0]["voteCount"] == 0


def test_tc158_session_of_a_deactivated_account_is_rejected(
    client: TestClient, db_session: Session
) -> None:
    pw = secrets.token_urlsafe(16)
    author = _signup(client, _email("author"), pw)
    idea_id = _post_idea(client, author, "Dark mode", "Add a dark theme")
    email = _email("gina")
    tok = _signup(client, email, pw)
    _deactivate_user(db_session, email)

    me = client.get("/auth/me", headers=_head(tok))
    assert me.status_code == 401, me.text
    assert email.lower() not in me.text.lower()

    vote = client.post(f"/ideas/{idea_id}/vote", headers=_head(tok))
    assert vote.status_code == 401, vote.text

    dark = [item for item in _all_items(client) if item["id"] == idea_id]
    assert len(dark) == 1
    assert dark[0]["voteCount"] == 0
    assert _user_row(db_session, email)


def test_tc159_removing_one_account_does_not_affect_another_session(
    client: TestClient, db_session: Session
) -> None:
    pw = secrets.token_urlsafe(16)
    frank_mail, hank_mail = _email("frank"), _email("hank")
    frank = _signup(client, frank_mail, pw)
    hank = _signup(client, hank_mail, pw)
    _remove_user(db_session, hank_mail)

    gone = client.get("/auth/me", headers=_head(hank))
    assert gone.status_code == 401, gone.text

    ok = client.get("/auth/me", headers=_head(frank))
    assert ok.status_code == 200, ok.text
    assert ok.json()["email"].lower() == frank_mail.lower()
    assert hank_mail.lower() not in ok.text.lower()
