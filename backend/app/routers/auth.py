"""Sign-up route."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app import errors
from app.auth import (
    EmailInUse,
    authenticate,
    current_session,
    current_user,
    end_session,
    issue_token,
    signup_user,
    start_session,
    user_key,
)
from app.database import get_db
from app.models import User, UserSession
from app.rate_limit import login_limiter, signup_limiter
from app.schemas import (
    CurrentUser,
    ErrorResponse,
    LoginRequest,
    LoginResponse,
    SignupRequest,
    SignupResponse,
    UserRead,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def limit_signup_by_ip(request: Request, db: Annotated[Session, Depends(get_db)]) -> None:
    signup_limiter.enforce(db, _client_ip(request))


def _declared(*declared: errors.ApiError) -> dict[int | str, dict[str, Any]]:
    return {e.status: {"model": ErrorResponse, "description": e.message} for e in declared}


@router.post(
    "/signup",
    status_code=status.HTTP_201_CREATED,
    responses=_declared(errors.EMAIL_IN_USE, errors.SIGNUP_INVALID, errors.RATE_LIMITED),
    dependencies=[Depends(limit_signup_by_ip)],
)
def signup(body: SignupRequest, session: Annotated[Session, Depends(get_db)]) -> SignupResponse:
    """Create an account and log in. Rate limited by client IP. Email is unique in any case."""
    try:
        user = signup_user(session, email=body.email, password=body.password)
    except EmailInUse:
        raise errors.ApiException(
            errors.EMAIL_IN_USE,
            "This email is already in use: an account already exists for it.",
        ) from None
    user_session = start_session(session, user)
    session.commit()
    return SignupResponse(
        token=issue_token(user, user_session),
        user=UserRead(id=user_key(user), email=user.email, role=user.role),
    )


@router.post(
    "/login",
    response_model=LoginResponse,
    responses=_declared(errors.INVALID_CREDENTIALS, errors.RATE_LIMITED),
)
def login(
    body: LoginRequest, request: Request, session: Annotated[Session, Depends(get_db)]
) -> LoginResponse:
    """Log in with email and password. Rate limited by client IP.

    A wrong password and an unknown email return the same generic error.
    """
    ip = _client_ip(request)
    if login_limiter.exceeded(session, ip):
        raise errors.ApiException(errors.RATE_LIMITED)
    user = authenticate(session, body.email, body.password)
    if user is None:
        login_limiter.hit(session, ip)
        raise errors.ApiException(errors.INVALID_CREDENTIALS)
    user_session = start_session(session, user)
    session.commit()
    return LoginResponse(
        token=issue_token(user, user_session),
        user=UserRead(id=user_key(user), email=user.email, role=user.role),
        expires_at=user_session.expires_at,
    )


@router.post(
    "/logout",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=_declared(errors.NOT_AUTHENTICATED),
)
def logout(
    user_session: Annotated[UserSession, Depends(current_session)],
    session: Annotated[Session, Depends(get_db)],
) -> None:
    """Revoke the current session on the server. Returns no body."""
    end_session(session, user_session)


@router.get(
    "/me",
    response_model=CurrentUser,
    responses=_declared(errors.NOT_AUTHENTICATED),
)
def me(user: Annotated[User, Depends(current_user)]) -> CurrentUser:
    """The current user, for the SPA to show logged-in state and detect expiry."""
    return CurrentUser(id=user_key(user), email=user.email, role=user.role)
