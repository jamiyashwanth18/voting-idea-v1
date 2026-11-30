"""Rate limiting: a fixed-window counter per scope and key, kept in the database.

Thresholds and the window are configuration (environment), so the operator changes them
without rewriting the app.
"""

import os
from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app import errors
from app.models import RateLimitCounter


def _int_setting(name: str, default: int) -> int:
    return int(os.getenv(name) or default)


def _float_setting(name: str, default: float) -> float:
    return float(os.getenv(name) or default)


SIGNUP_ATTEMPTS = _int_setting("RATE_LIMIT_SIGNUP_ATTEMPTS", 20)
LOGIN_FAILURES = _int_setting("RATE_LIMIT_LOGIN_FAILURES", 20)
POST_ATTEMPTS = _int_setting("RATE_LIMIT_POST_ATTEMPTS", 200)
VOTE_ATTEMPTS = _int_setting("RATE_LIMIT_VOTE_ATTEMPTS", 200)
WINDOW_SECONDS = _float_setting("RATE_LIMIT_WINDOW_SECONDS", 60.0)


class RateLimiter:
    """At most `limit` hits per key in each window of `window` seconds."""

    def __init__(self, scope: str, limit: int, window: float = WINDOW_SECONDS) -> None:
        self.scope = scope
        self.limit = limit
        self.window = timedelta(seconds=window)

    def _row(self, db: Session, key: str, now: datetime) -> RateLimitCounter | None:
        """The live counter of `key`; None when it has none or its window has passed."""
        row = db.get(RateLimitCounter, f"{self.scope}:{key}", with_for_update=True)
        if row is not None and now - row.window_start >= self.window:
            return None
        return row

    def exceeded(self, db: Session, key: str, now: datetime | None = None) -> bool:
        """True when `key` already used its attempts in this window; records nothing."""
        row = self._row(db, key, now or datetime.now(UTC))
        return row is not None and row.count >= self.limit

    def hit(self, db: Session, key: str, now: datetime | None = None) -> None:
        """Record one attempt for `key` and save it."""
        now = now or datetime.now(UTC)
        row = self._row(db, key, now)
        if row is None:
            row = db.get(RateLimitCounter, f"{self.scope}:{key}")
            if row is None:
                row = RateLimitCounter(key=f"{self.scope}:{key}", window_start=now, count=0)
                db.add(row)
            row.window_start = now
            row.count = 0
        row.count += 1
        db.commit()

    def allow(self, db: Session, key: str, now: datetime | None = None) -> bool:
        """Count an attempt; False (and nothing counted) when the limit is already reached."""
        now = now or datetime.now(UTC)
        if self.exceeded(db, key, now):
            return False
        self.hit(db, key, now)
        return True

    def enforce(self, db: Session, key: str, now: datetime | None = None) -> None:
        """Count an attempt, or raise the try-again-later error."""
        if not self.allow(db, key, now):
            raise errors.ApiException(errors.RATE_LIMITED)


signup_limiter = RateLimiter("signup", SIGNUP_ATTEMPTS)
# Failed logins per client IP: a user who signs in correctly is never slowed by it.
login_limiter = RateLimiter("login", LOGIN_FAILURES)
post_limiter = RateLimiter("post", POST_ATTEMPTS)
vote_limiter = RateLimiter("vote", VOTE_ATTEMPTS)
