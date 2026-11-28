import secrets

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.auth import EmailInUse, signup_user, verify_password
from app.models import User


def test_ac001_creates_an_account_without_email_verification(db_session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    user = signup_user(db_session, email="Ada@Example.com", password=pw)
    assert user.email == "ada@example.com"
    assert user.role == "user"
    assert db_session.get(User, user.id) is not None


def test_ac002_rejects_the_same_email_in_any_letter_case(db_session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    signup_user(db_session, email="ada@example.com", password=pw)
    with pytest.raises(EmailInUse):
        signup_user(db_session, email="ADA@example.COM", password=pw)
    count = db_session.scalar(select(func.count()).select_from(User))
    assert count == 1


def test_ac002_the_database_refuses_two_emails_that_differ_in_case(db_session: Session) -> None:
    from sqlalchemy.exc import IntegrityError

    pw = secrets.token_urlsafe(16)
    signup_user(db_session, email="ada@example.com", password=pw)
    with pytest.raises(IntegrityError), db_session.begin_nested():
        db_session.add(User(id="x", email="ADA@example.com", password_hash="h", role="user"))
        db_session.flush()


def test_ac004_stores_only_a_hash_of_the_password(db_session: Session) -> None:
    pw = secrets.token_urlsafe(16)
    user = signup_user(db_session, email="ada@example.com", password=pw)
    stored = db_session.execute(
        text("select password_hash from users where id = :id"), {"id": user.id}
    ).scalar_one()
    assert stored != pw
    assert pw not in stored
    assert verify_password(pw, stored)
