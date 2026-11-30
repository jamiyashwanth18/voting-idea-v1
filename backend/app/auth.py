"""Sign-in: an email and a password in, a bearer token out.

Part of the scaffold's test kit, so the seed script, the signed-in test client and the
smoke check have a real login from the first commit. The frontend and the API are on
different origins once deployed, so the token travels in the response body and comes back
as `Authorization: Bearer <token>`, never as a cookie.

JWT_SECRET_KEY signs the tokens. Without it (local runs, tests) a random key is made per
process, so tokens stop working on restart: fine anywhere except a deployed app, where the
platform always sets it.
"""

import os
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any
from uuid import uuid4

import bcrypt
import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import errors
from app.database import get_db
from app.models import User, UserSession

ADMIN_ROLE = "admin"
USER_ROLE = "user"
# Maximum session lifetime: 12 hours unless SESSION_LIFETIME_SECONDS sets another value
# (a test setup sets it to a few seconds to see a session expire).
TOKEN_LIFETIME = timedelta(seconds=float(os.getenv("SESSION_LIFETIME_SECONDS") or 12 * 3600))

_ALGORITHM = "HS256"
_SECRET = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(32)
_bearer = HTTPBearer(auto_error=False)
# The users table may come from the approved data model, so its key is read, not assumed:
# an integer key is made by the database, a text key here.
_KEY_COLUMN = User.__mapper__.primary_key[0]
_KEY = User.__mapper__.get_property_by_column(_KEY_COLUMN).key


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), hashed.encode())
    except ValueError:  # not a bcrypt hash
        return False


_DUMMY_HASH = hash_password(secrets.token_urlsafe(8))


class EmailInUse(Exception):
    """An account already exists for this email, in any letter case."""


def find_user(session: Session, email: str) -> User | None:
    """The user with this email, whatever the letter case of either."""
    return session.scalars(select(User).where(func.lower(User.email) == email.lower())).first()


def user_key(user: User) -> str:
    return str(getattr(user, _KEY))


def _add_user(session: Session, *, email: str, password: str, role: str) -> User:
    values: dict[str, Any] = {
        "email": email,
        "password_hash": hash_password(password),
        "role": role,
    }
    if _KEY_COLUMN.type.python_type is str:
        values[_KEY] = str(uuid4())
    user = User(**values)
    session.add(user)
    session.flush()
    return user


def ensure_user(session: Session, *, email: str, password: str, role: str) -> bool:
    """Create the user unless one with this email exists. True when it was created."""
    if find_user(session, email) is not None:
        return False
    _add_user(session, email=email, password=password, role=role)
    return True


def signup_user(session: Session, *, email: str, password: str) -> User:
    """Create a normal user with a lower-cased email and a hashed password.

    No email verification: the account is usable at once. Raises EmailInUse when the email
    is taken in any letter case, also when a concurrent sign-up wins the race (the unique
    index on lower(email) refuses the second row).
    """
    normalized = email.strip().lower()
    if find_user(session, normalized) is not None:
        raise EmailInUse
    try:
        with session.begin_nested():
            user = _add_user(session, email=normalized, password=password, role=USER_ROLE)
    except IntegrityError:
        raise EmailInUse from None
    session.commit()
    return user


def _aware(moment: datetime) -> datetime:
    """The moment with a time zone; a database that drops it (SQLite) stores UTC."""
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def authenticate(session: Session, email: str, password: str) -> User | None:
    """The user for a correct email and password, else None, for either failure alike.

    An unknown email still pays for one password check, so the time taken does not tell
    whether the email has an account.
    """
    user = find_user(session, email.strip())
    if user is None:
        verify_password(password, _DUMMY_HASH)
        return None
    if not verify_password(password, user.password_hash or "") or not user.is_active:
        return None
    return user


def start_session(
    session: Session, user: User, lifetime: timedelta = TOKEN_LIFETIME
) -> UserSession:
    """Record a new login that ends `lifetime` from now."""
    now = datetime.now(UTC)
    user_session = UserSession(
        id=str(uuid4()), user_id=user_key(user), created_at=now, expires_at=now + lifetime
    )
    session.add(user_session)
    session.flush()
    return user_session


def issue_token(user: User, user_session: UserSession) -> str:
    """A signed token bound to one session, valid no longer than that session."""
    claims = {
        "sub": user_key(user),
        "sid": user_session.id,
        "role": user.role,
        "iat": _aware(user_session.created_at),
        "exp": _aware(user_session.expires_at),
    }
    return jwt.encode(claims, _SECRET, algorithm=_ALGORITHM)


def _refused() -> errors.ApiException:
    return errors.ApiException(errors.NOT_AUTHENTICATED)


def current_session(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    session: Annotated[Session, Depends(get_db)],
) -> UserSession:
    """The live session of the token. Refused when there is none.

    Refused when there is no token, the token is bad or past its expiry, or its session
    is gone (logged out) or past its maximum lifetime: the row is checked on every request.
    """
    if credentials is None:
        raise _refused()
    try:
        claims = jwt.decode(credentials.credentials, _SECRET, algorithms=[_ALGORITHM])
        key = _KEY_COLUMN.type.python_type(claims["sub"])
        session_id = str(claims["sid"])
    except (jwt.PyJWTError, KeyError, TypeError, ValueError):
        raise _refused() from None
    user_session = session.get(UserSession, session_id)
    if (
        user_session is None
        or user_session.user_id != str(key)
        or _aware(user_session.expires_at) <= datetime.now(UTC)
    ):
        raise _refused()
    return user_session


def current_user(
    user_session: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user. Add `Depends(current_user)` to any route that needs one."""
    user = session.get(User, _KEY_COLUMN.type.python_type(user_session.user_id))
    if user is None or not user.is_active:
        raise _refused()
    return user


def end_session(session: Session, user_session: UserSession) -> None:
    """Revoke a session for good: its row is deleted, so its token is refused from now on."""
    session.delete(user_session)
    session.commit()
