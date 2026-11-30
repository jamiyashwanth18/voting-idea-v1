"""Application entrypoint.

Generated from the approved architecture: one router per component that owns
endpoints, one route per endpoint the API spec declares. Every generated route
is a stub that returns a typed placeholder, so the service starts, serves its
OpenAPI document and passes its tests before a single handler is implemented.
"""

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.database import DATABASE_URL, engine, get_db
from app.routers import auth as auth_routes
from app.routers import ideas as ideas_routes
from app.seed import seed_from_env

_ALEMBIC_INI = Path(__file__).resolve().parent.parent / "alembic.ini"


def prepare_database() -> None:
    """Bring the database up to the migrations when the application starts.

    The schema comes from the Alembic migrations in alembic/versions/, never from
    `create_all`, which cannot change a table that already exists. A database that
    `create_all` built before there were migrations has tables but no migration record:
    the first migration describes what it built, so it is marked as applied and only the
    later ones run.
    """
    if not _ALEMBIC_INI.is_file():
        raise RuntimeError(
            "alembic.ini is missing beside app/, so the database cannot be prepared. "
            "Restore alembic.ini and alembic/ (the Dockerfile copies both into the image)."
        )
    from alembic import command
    from alembic.config import Config
    from alembic.script import ScriptDirectory

    config = Config(str(_ALEMBIC_INI))
    config.set_main_option("script_location", str(_ALEMBIC_INI.parent / "alembic"))
    config.set_main_option("sqlalchemy.url", DATABASE_URL.replace("%", "%%"))
    tables = set(inspect(engine).get_table_names())
    if tables and "alembic_version" not in tables:
        command.stamp(config, ScriptDirectory.from_config(config).get_base())
    command.upgrade(config, "head")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Prepares the database and seeds the first users (app/seed.py) on startup and not at
    import, so importing the application never opens a connection. A test can therefore
    point `get_db` at a database of its own, and a deployment whose `DATABASE_URL` names a
    server that is not up fails where you can read the error, not while pytest collects.
    """
    prepare_database()
    seed_from_env()
    yield


app = FastAPI(
    title="Voting idea V1",
    description="Build a small Idea Voting Board with sign up. \n\nFeatures \n1. Sign up with email and password. Log in and log out. \n2. Post an idea (title, short description). Logged-in users only. \n3. List ideas by votes, highest first. Anyone can view. \n4. Upvote an idea. One vote per user per idea.",  # noqa: E501
    version="0.1.0",
    lifespan=lifespan,
)

# The SPA runs on a different origin than the API, so the browser refuses its calls
# unless that origin is allowed here. In development that is the Vite dev server; when
# deployed, the platform injects the frontend's real URL as ALLOWED_ORIGINS (comma
# separated). Point ALLOWED_ORIGINS at the real thing and nothing else has to change.
_dev_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
_allowed_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins or _dev_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_routes.router)
app.include_router(ideas_routes.router)


@app.exception_handler(errors.ApiException)
async def api_exception_handler(request: Request, exc: errors.ApiException) -> JSONResponse:
    return JSONResponse(
        status_code=exc.error.status,
        content={"code": exc.error.code, "message": exc.message},
    )


_FIELD_HINTS = {
    "email": "Enter a valid email address.",
    "password": "Enter a password of at least 8 characters.",
}


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Sign-up and idea input failures say which field to correct; others keep FastAPI's body."""
    if request.method == "POST" and request.url.path == "/ideas":
        fields = {str(e["loc"][-1]) for e in exc.errors()}
        return JSONResponse(
            status_code=errors.IDEA_INVALID.status,
            content={
                "code": errors.IDEA_INVALID.code,
                "message": ideas_service.invalid_idea_message(fields),
            },
        )
    if request.url.path != "/auth/signup":
        return JSONResponse(status_code=422, content={"detail": jsonable_encoder(exc.errors())})
    fields = {str(e["loc"][-1]) for e in exc.errors() if e["loc"][-1] in _FIELD_HINTS}
    hints = [hint for field, hint in _FIELD_HINTS.items() if field in fields]
    message = " ".join(hints) or errors.SIGNUP_INVALID.message
    return JSONResponse(
        status_code=errors.SIGNUP_INVALID.status,
        content={"code": errors.SIGNUP_INVALID.code, "message": message},
    )


@app.get("/health", response_model=None)
def health(db: Annotated[Session, Depends(get_db)]) -> dict[str, str] | JSONResponse:
    """Health probe: reports ok only when the database answers a trivial query."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse(
            status_code=503,
            content={"status": "error", "detail": "The database cannot be reached."},
        )
    return {"status": "ok"}
