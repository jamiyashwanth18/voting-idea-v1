"""Pydantic request and response models.

One pair per entity in the approved data model, plus the placeholder every
generated route returns until it has been implemented. Every model is an ApiModel,
so its JSON uses camelCase names (app/api_model.py).
"""

from datetime import datetime

from pydantic import Field

from app.api_model import ApiModel


class StubResponse(ApiModel):
    """What a generated route returns until someone implements it.

    A stub that returns a typed body rather than raising keeps the service
    startable and its OpenAPI document complete, so the frontend can be built
    against the agreed shape while the handlers are still being written.
    """

    endpoint: str
    status: str = "not_implemented"
    detail: str = "Scaffolded from the approved API spec; no behaviour yet."


class SignupRequest(ApiModel):
    email: str = Field(
        min_length=3,
        max_length=255,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        description="Email address; unique regardless of letter case.",
    )
    password: str = Field(
        min_length=8,
        max_length=72,
        description="Plain password, 8 to 72 characters. Stored only as a hash.",
    )


class ErrorResponse(ApiModel):
    code: str
    message: str


class UserCreate(ApiModel):
    email: str
    role: str


class UserRead(ApiModel):
    id: str
    email: str
    role: str


class SignupResponse(ApiModel):
    token: str
    user: UserRead


class LoginRequest(ApiModel):
    email: str = Field(min_length=1, max_length=255, description="Email, any letter case.")
    password: str = Field(min_length=1, max_length=72, description="Plain password.")


class LoginResponse(ApiModel):
    # "token", not "access_token": one word reads the same in camelCase, and it is a name
    # the platform's smoke check looks for.
    token: str
    user: UserRead
    expires_at: datetime = Field(description="When the session reaches its maximum lifetime.")


class CurrentUser(ApiModel):
    id: str
    email: str
    role: str


class IdeaRead(ApiModel):
    """One idea on the board. Carries no author data: never an email."""

    id: str
    title: str
    description: str = Field(description="Short description of the idea.")
    vote_count: int = Field(ge=0, description="Number of votes the idea has.")
    created_at: datetime
    has_voted: bool | None = Field(
        default=None,
        description="Whether the signed-in user voted for this idea. "
        "Present only when a valid Bearer token is sent; null otherwise.",
    )


class IdeaCreate(ApiModel):
    """Request body of POST /ideas. Server-side limits: title 1-100, description 1-500."""

    title: str = Field(min_length=1, max_length=100, description="Title of the idea.")
    description: str = Field(
        min_length=1, max_length=500, description="Short description of the idea."
    )


class IdeaPage(ApiModel):
    """One page of the ranked board: vote count desc, newest first, then id desc."""

    items: list[IdeaRead] = Field(description="Ideas of this page, in ranking order.")
    next_cursor: str | None = Field(
        default=None,
        description="Opaque cursor for the next page; null on the last page. "
        "Send it back as the cursor query parameter.",
    )
