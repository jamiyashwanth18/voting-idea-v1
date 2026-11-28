"""Sign-up route."""

import threading
import time
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.orm import Session

from app import errors
from app.auth import EmailInUse, issue_token, signup_user, user_key
from app.database import get_db
from app.schemas import ErrorResponse, SignupRequest, SignupResponse, UserRead

router = APIRouter(prefix="/auth", tags=["Auth"])

SIGNUP_ATTEMPTS = 20
SIGNUP_WINDOW_SECONDS = 60.0


class RateLimiter:
    """At most `limit` hits per key in a sliding window, kept in memory."""

    def __init__(self, limit: int, window: float) -> None:
        self.limit = limit
        self.window = window
        self._hits: dict[str, list[float]] = {}
        self._lock = threading.Lock()

    def allow(self, key: str, now: float | None = None) -> bool:
        now = time.monotonic() if now is None else now
        with self._lock:
            recent = [t for t in self._hits.get(key, []) if now - t < self.window]
            if len(recent) >= self.limit:
                self._hits[key] = recent
                return False
            recent.append(now)
            self._hits[key] = recent
            return True

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


signup_limiter = RateLimiter(SIGNUP_ATTEMPTS, SIGNUP_WINDOW_SECONDS)


def limit_signup_by_ip(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    if not signup_limiter.allow(ip):
        raise errors.ApiException(errors.RATE_LIMITED)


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
        raise errors.ApiException(errors.EMAIL_IN_USE) from None
    return SignupResponse(
        token=issue_token(user),
        user=UserRead(id=user_key(user), email=user.email, role=user.role),
    )
