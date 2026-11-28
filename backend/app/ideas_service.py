"""The idea board: a ranked list read page by page.

The ranking is vote count desc, created at desc, id desc. Pages follow a keyset cursor (the
ranking values of the last idea sent), so an idea is never repeated or skipped from one page
to the next, and a page costs the same however many ideas there are.
"""

import base64
import binascii
import json
from datetime import UTC, datetime
from http import HTTPStatus
from uuid import uuid4

from sqlalchemy import and_, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import errors
from app.models import Idea, Vote
from app.schemas import IdeaPage, IdeaRead

IDEA_NOT_FOUND = errors.ApiError(
    HTTPStatus.NOT_FOUND, "IDEA_NOT_FOUND", "This idea does not exist."
)
ALREADY_VOTED = errors.ApiError(
    HTTPStatus.CONFLICT, "ALREADY_VOTED", "You have already voted for this idea."
)


def _read(idea: Idea, has_voted: bool | None = None) -> IdeaRead:
    return IdeaRead(
        id=idea.id,
        title=idea.title,
        description=idea.description,
        vote_count=idea.vote_count,
        created_at=idea.created_at,
        has_voted=has_voted,
    )


TITLE_MAX = 100
DESCRIPTION_MAX = 500
_TITLE_HINT = f"Enter a title of 1 to {TITLE_MAX} characters."
_DESCRIPTION_HINT = f"Enter a description of 1 to {DESCRIPTION_MAX} characters."


def invalid_idea_message(fields: set[str]) -> str:
    """A message that names each field of an idea to fix."""
    hints = []
    if "title" in fields:
        hints.append(_TITLE_HINT)
    if "description" in fields:
        hints.append(_DESCRIPTION_HINT)
    return " ".join(hints) or errors.IDEA_INVALID.message


def create_idea(session: Session, *, author_id: str, title: str, description: str) -> IdeaRead:
    """Post a new idea with no votes. Text is trimmed; limits are title 1-100, description 1-500."""
    title, description = title.strip(), description.strip()
    bad = set()
    if not 1 <= len(title) <= TITLE_MAX:
        bad.add("title")
    if not 1 <= len(description) <= DESCRIPTION_MAX:
        bad.add("description")
    if bad:
        raise errors.ApiException(errors.IDEA_INVALID, invalid_idea_message(bad))
    idea = Idea(
        id=str(uuid4()),
        author_id=author_id,
        title=title,
        description=description,
        vote_count=0,
        created_at=datetime.now(UTC),
    )
    session.add(idea)
    session.commit()
    return _read(idea, has_voted=False)


def vote_for_idea(session: Session, *, user_id: str, idea_id: str) -> IdeaRead:
    """Record one vote of this user for the idea. One vote per user per idea."""
    idea = session.scalars(select(Idea).where(Idea.id == idea_id).with_for_update()).first()
    if idea is None:
        raise errors.ApiException(IDEA_NOT_FOUND)
    already = session.scalars(
        select(Vote.id).where(Vote.user_id == user_id, Vote.idea_id == idea_id)
    ).first()
    if already is not None:
        raise errors.ApiException(ALREADY_VOTED)
    try:
        with session.begin_nested():
            session.add(Vote(id=str(uuid4()), user_id=user_id, idea_id=idea_id))
            session.flush()
    except IntegrityError:
        raise errors.ApiException(ALREADY_VOTED) from None
    idea.vote_count += 1
    session.commit()
    return _read(idea, has_voted=True)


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
