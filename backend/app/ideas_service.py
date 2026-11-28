"""The idea board: a ranked list read page by page.

The ranking is vote count desc, created at desc, id desc. Pages follow a keyset cursor (the
ranking values of the last idea sent), so an idea is never repeated or skipped from one page
to the next, and a page costs the same however many ideas there are.
"""

import base64
import binascii
import json
from datetime import datetime

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app import errors
from app.models import Idea, Vote
from app.schemas import IdeaPage, IdeaRead


def encode_cursor(idea: Idea) -> str:
    raw = json.dumps([idea.vote_count, idea.created_at.isoformat(), idea.id])
    return base64.urlsafe_b64encode(raw.encode()).decode()


def decode_cursor(cursor: str) -> tuple[int, datetime, str]:
    """The ranking values a cursor stands for. Raises INVALID_CURSOR when it is not ours."""
    try:
        votes, created_at, idea_id = json.loads(base64.urlsafe_b64decode(cursor.encode()))
        if type(votes) is not int or not isinstance(idea_id, str):
            raise ValueError("bad cursor values")
        moment = datetime.fromisoformat(created_at)
        if moment.tzinfo is None:
            raise ValueError("cursor time has no zone")
    except (binascii.Error, ValueError, TypeError, UnicodeError):
        raise errors.ApiException(errors.INVALID_CURSOR) from None
    return votes, moment, idea_id


def list_ideas(
    session: Session, limit: int, cursor: str | None = None, user_id: str | None = None
) -> IdeaPage:
    """One page of the board. `has_voted` is set only when `user_id` (a signed-in user) is given."""
    query = select(Idea).order_by(Idea.vote_count.desc(), Idea.created_at.desc(), Idea.id.desc())
    if cursor is not None:
        votes, created_at, idea_id = decode_cursor(cursor)
        query = query.where(
            or_(
                Idea.vote_count < votes,
                and_(Idea.vote_count == votes, Idea.created_at < created_at),
                and_(Idea.vote_count == votes, Idea.created_at == created_at, Idea.id < idea_id),
            )
        )
    rows = list(session.scalars(query.limit(limit + 1)))
    page, more = rows[:limit], len(rows) > limit

    voted: set[str] = set()
    if user_id is not None and page:
        voted = set(
            session.scalars(
                select(Vote.idea_id).where(
                    Vote.user_id == user_id, Vote.idea_id.in_([i.id for i in page])
                )
            )
        )
    items = [
        IdeaRead(
            id=i.id,
            title=i.title,
            description=i.description,
            vote_count=i.vote_count,
            created_at=i.created_at,
            has_voted=(i.id in voted) if user_id is not None else None,
        )
        for i in page
    ]
    return IdeaPage(items=items, next_cursor=encode_cursor(page[-1]) if more else None)
