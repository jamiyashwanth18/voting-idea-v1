import secrets

import pytest
from pydantic import ValidationError

from app.schemas import SignupRequest


def test_ac003_accepts_a_valid_email_and_password() -> None:
    pw = secrets.token_urlsafe(16)
    body = SignupRequest(email="ada@example.com", password=pw)
    assert body.email == "ada@example.com"


@pytest.mark.parametrize("email", ["", "no-at-sign", "a@b", "a b@example.com", "@example.com"])
def test_ac003_rejects_an_invalid_or_empty_email(email: str) -> None:
    pw = secrets.token_urlsafe(16)
    with pytest.raises(ValidationError):
        SignupRequest(email=email, password=pw)


@pytest.mark.parametrize("short", ["", "abc", "abcdefg"])
def test_ac003_rejects_an_empty_or_too_short_password(short: str) -> None:
    with pytest.raises(ValidationError):
        SignupRequest(email="ada@example.com", password=short)


def test_ac003_reads_camel_case_json() -> None:
    pw = secrets.token_urlsafe(16)
    body = SignupRequest.model_validate({"email": "ada@example.com", "password": pw})
    assert body.password == pw
