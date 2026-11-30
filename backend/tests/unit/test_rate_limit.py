from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.orm import Session

from app import errors
from app.rate_limit import RateLimiter

T0 = datetime(2026, 1, 1, tzinfo=UTC)


def test_ac033_an_attempt_over_the_limit_is_refused(db_session: Session) -> None:
    limiter = RateLimiter("t1", 3, 60)
    for _ in range(3):
        assert limiter.allow(db_session, "a", T0)

    assert not limiter.allow(db_session, "a", T0 + timedelta(seconds=1))


def test_ac033_the_refusal_says_to_try_again_later(db_session: Session) -> None:
    limiter = RateLimiter("t2", 1, 60)
    limiter.enforce(db_session, "a", T0)

    with pytest.raises(errors.ApiException) as caught:
        limiter.enforce(db_session, "a", T0)

    assert caught.value.error is errors.RATE_LIMITED
    assert "try again later" in caught.value.message.lower()


def test_ac034_the_client_can_act_again_after_the_window(db_session: Session) -> None:
    limiter = RateLimiter("t3", 2, 60)
    limiter.allow(db_session, "a", T0)
    limiter.allow(db_session, "a", T0)
    assert not limiter.allow(db_session, "a", T0 + timedelta(seconds=59))

    assert limiter.allow(db_session, "a", T0 + timedelta(seconds=61))
    assert limiter.allow(db_session, "a", T0 + timedelta(seconds=62))
    assert not limiter.allow(db_session, "a", T0 + timedelta(seconds=63))


def test_ac035_normal_pace_is_never_limited(db_session: Session) -> None:
    limiter = RateLimiter("t4", 3, 60)
    for i in range(10):
        assert limiter.allow(db_session, "a", T0 + timedelta(seconds=30 * i))


def test_ac033_keys_are_counted_apart(db_session: Session) -> None:
    limiter = RateLimiter("t5", 1, 60)
    limiter.allow(db_session, "a", T0)

    assert limiter.allow(db_session, "b", T0)


def test_ac033_exceeded_records_nothing(db_session: Session) -> None:
    limiter = RateLimiter("t6", 1, 60)
    for _ in range(5):
        assert not limiter.exceeded(db_session, "a", T0)

    assert limiter.allow(db_session, "a", T0)
