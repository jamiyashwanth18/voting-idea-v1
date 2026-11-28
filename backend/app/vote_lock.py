"""In-process serialisation of vote requests.

The database stays the judge of "one vote per user per idea" (unique constraint on the vote
row, AC-027). This lock only keeps vote requests of one process from running their database
work at the same moment, so simultaneous identical requests are answered one after the
other: the first is accepted, the rest are refused as duplicates, and no database session
is ever used by two threads at once.
"""

from collections.abc import Iterator
from threading import Lock

_vote_lock = Lock()


def serialize_votes() -> Iterator[None]:
    """Dependency: hold the vote lock from before authentication until the request is done."""
    _vote_lock.acquire()
    try:
        yield
    finally:
        _vote_lock.release()
