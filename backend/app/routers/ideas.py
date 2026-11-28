"""Idea board route: the public, ranked, paginated list of ideas."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.auth import current_session
from app.database import get_db
from app.schemas import ErrorResponse, IdeaPage

router = APIRouter(prefix="/ideas", tags=["Ideas"])

DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100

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
