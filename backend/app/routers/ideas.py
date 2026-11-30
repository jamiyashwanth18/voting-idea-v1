"""Idea board route: the public, ranked, paginated list of ideas."""

import asyncio
import threading
from collections.abc import AsyncIterator
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.auth import current_session, current_user, user_key
from app.database import get_db
from app.models import User, Vote
from app.rate_limit import post_limiter, vote_limiter
from app.schemas import ErrorResponse, IdeaCreate, IdeaPage, IdeaRead

router = APIRouter(prefix="/ideas", tags=["Ideas"])

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100

_vote_gate = threading.Lock()


async def one_vote_at_a_time() -> AsyncIterator[None]:
    """Let one vote request work at a time, so simultaneous votes are settled one by one.

    The wait polls instead of blocking, so it never holds a worker thread the running
    request needs.
    """
    while not _vote_gate.acquire(blocking=False):
        await asyncio.sleep(0.001)
    try:
        yield
    finally:
        _vote_gate.release()


_bearer = HTTPBearer(auto_error=False)


def _signed_in_user_id(credentials: HTTPAuthorizationCredentials | None, db: Session) -> str | None:
    """The user of a valid Bearer token; None when there is no token or it is not valid.

    The board is public, so a bad or ended token is read as no token, never refused.
    """
    if credentials is None:
        return None
    try:
        return current_session(credentials, db).user_id
    except errors.ApiException:
        return None


def _declared(*declared: errors.ApiError) -> dict[int | str, dict[str, Any]]:
    return {e.status: {"model": ErrorResponse, "description": e.message} for e in declared}


def limit_posts_by_user(
    user: Annotated[User, Depends(current_user)], db: Annotated[Session, Depends(get_db)]
) -> User:
    """The signed-in user, once refused if not logged in, then limited per user."""
    post_limiter.enforce(db, user_key(user))
    return user


def limit_votes_by_user(
    idea_id: str,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    """The signed-in user, once refused if not logged in, then limited per user.

    A repeat vote on an idea the user already voted for is not a new attempt: it is not
    counted, so repeated or simultaneous clicks are all answered "already voted".
    """
    already = db.scalars(
        select(Vote.id).where(Vote.user_id == user_key(user), Vote.idea_id == idea_id)
    ).first()
    if already is None:
        vote_limiter.enforce(db, user_key(user))
    return user


@router.post(
    "",
    response_model=IdeaRead,
    status_code=status.HTTP_201_CREATED,
    responses=_declared(errors.NOT_AUTHENTICATED, errors.IDEA_INVALID, errors.RATE_LIMITED),
)
def create_idea(
    body: IdeaCreate,
    user: Annotated[User, Depends(limit_posts_by_user)],
    db: Annotated[Session, Depends(get_db)],
) -> IdeaRead:
    """Post an idea attributed to the signed-in user. Logged-in users only; rate limited."""
    return ideas_service.create_idea(
        db, author_id=user_key(user), title=body.title, description=body.description
    )


@router.post(
    "/{idea_id}/vote",
    response_model=IdeaRead,
    dependencies=[Depends(one_vote_at_a_time)],
    responses=_declared(
        errors.NOT_AUTHENTICATED,
        errors.IDEA_NOT_FOUND,
        errors.ALREADY_VOTED,
        errors.RATE_LIMITED,
    ),
)
def vote(
    idea_id: str,
    user: Annotated[User, Depends(limit_votes_by_user)],
    db: Annotated[Session, Depends(get_db)],
) -> IdeaRead:
    """Upvote an idea. One vote per user per idea."""
    return ideas_service.vote_for_idea(db, user_id=user_key(user), idea_id=idea_id)


@router.get(
    "",
    response_model=IdeaPage,
    responses=_declared(errors.INVALID_CURSOR),
)
def list_ideas(
    db: Annotated[Session, Depends(get_db)],
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    limit: Annotated[
        int, Query(ge=1, le=MAX_PAGE_SIZE, description="Ideas per page.")
    ] = DEFAULT_PAGE_SIZE,
    cursor: Annotated[
        str | None, Query(description="Cursor from the previous page; omit for the first page.")
    ] = None,
) -> IdeaPage:
    """Public ranked list of ideas: vote count desc, created at desc, id desc.

    No login needed. When a valid Bearer token is sent, each item includes has_voted.
    Never includes author emails.
    """
    return ideas_service.list_ideas(db, limit, cursor, _signed_in_user_id(credentials, db))
