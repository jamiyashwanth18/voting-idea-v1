"""Error codes of the API: one constant per error an endpoint returns."""

from dataclasses import dataclass
from http import HTTPStatus


@dataclass(frozen=True)
class ApiError:
    status: int
    code: str
    message: str


# Sign up
EMAIL_IN_USE = ApiError(
    HTTPStatus.CONFLICT, "EMAIL_IN_USE", "An account already exists for this email."
)
SIGNUP_INVALID = ApiError(
    HTTPStatus.UNPROCESSABLE_ENTITY,
    "SIGNUP_INVALID",
    "Enter a valid email address and a password of at least 8 characters.",
)
RATE_LIMITED = ApiError(
    HTTPStatus.TOO_MANY_REQUESTS, "RATE_LIMITED", "Too many attempts. Try again later."
)

# Log in
INVALID_CREDENTIALS = ApiError(
    HTTPStatus.UNAUTHORIZED,
    "INVALID_CREDENTIALS",
    "Wrong email or password.",
)
NOT_AUTHENTICATED = ApiError(
    HTTPStatus.UNAUTHORIZED,
    "NOT_AUTHENTICATED",
    "Your session has ended. Log in again.",
)

# Ideas
IDEA_INVALID = ApiError(
    HTTPStatus.UNPROCESSABLE_ENTITY,
    "IDEA_INVALID",
    "Enter a title of 1 to 100 characters and a description of 1 to 500 characters.",
)
INVALID_CURSOR = ApiError(
    HTTPStatus.UNPROCESSABLE_ENTITY,
    "INVALID_CURSOR",
    "The page cursor is not valid. Reload the board from the first page.",
)

# Vote
IDEA_NOT_FOUND = ApiError(HTTPStatus.NOT_FOUND, "IDEA_NOT_FOUND", "This idea does not exist.")
ALREADY_VOTED = ApiError(
    HTTPStatus.CONFLICT, "ALREADY_VOTED", "You have already voted for this idea."
)


class ApiException(Exception):
    """Raised by a route; the app turns it into {"code", "message"} with the error's status."""

    def __init__(self, error: ApiError, message: str | None = None) -> None:
        super().__init__(message or error.message)
        self.error = error
        self.message = message or error.message
