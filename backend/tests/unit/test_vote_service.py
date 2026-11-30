import secrets
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.auth import USER_ROLE, ensure_user, find_user, user_key
from app.models import Idea, Vote
from app.routers.ideas import POST_ATTEMPTS, vote_limiter


@pytest.fixture(autouse=True)
def _fresh_limiter() -> Iterator[None]:
    vote_limiter.reset()
    yield
    vote_limiter.reset()


def _user_id(db_session: Session, email: str | None = None) -> str:
    email = email or f"voter-{uuid4().hex[:10]}@example.com"
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    return user_key(user)


def _idea(db_session: Session, author: str) -> Idea:
    idea = Idea(
        id=str(uuid4()),
        author_id=author,
        title="Idea",
        description="A short description",
        vote_count=0,
        created_at=datetime(2026, 1, 1, tzinfo=UTC),
    )
    db_session.add(idea)
    db_session.flush()
    return idea


def _votes(db_session: Session, idea_id: str) -> int:
    query = select(func.count()).select_from(Vote).where(Vote.idea_id == idea_id)
    return db_session.scalar(query) or 0


def _my_id(client: TestClient) -> str:
    return client.get("/auth/me").json()["id"]


def test_ac024_a_vote_raises_the_count_by_one_and_shows_the_user_voted(
    db_session: Session,
) -> None:
    idea = _idea(db_session, _user_id(db_session))
    voter = _user_id(db_session)

    result = ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    assert result.vote_count == 1
    assert result.has_voted is True
    assert _votes(db_session, idea.id) == 1


def test_ac024_votes_of_different_users_each_count_once(db_session: Session) -> None:
    idea = _idea(db_session, _user_id(db_session))

    for _ in range(3):
        ideas_service.vote_for_idea(db_session, user_id=_user_id(db_session), idea_id=idea.id)

    db_session.refresh(idea)
    assert idea.vote_count == 3
    assert _votes(db_session, idea.id) == 3


def test_ac024_the_endpoint_counts_the_vote_and_the_board_shows_it(
    auth_client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _user_id(db_session))

    response = auth_client.post(f"/ideas/{idea.id}/vote")

    assert response.status_code == 200
    assert response.json()["voteCount"] == 1
    assert response.json()["hasVoted"] is True
    item = auth_client.get("/ideas").json()["items"][0]
    assert item["voteCount"] == 1
    assert item["hasVoted"] is True


def test_ac025_an_author_can_vote_for_their_own_idea(
    auth_client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _my_id(auth_client))

    response = auth_client.post(f"/ideas/{idea.id}/vote")

    assert response.status_code == 200
    assert response.json()["voteCount"] == 1
    assert response.json()["hasVoted"] is True


def test_ac026_a_repeated_vote_adds_nothing_and_says_already_voted(
    auth_client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _user_id(db_session))
    first = auth_client.post(f"/ideas/{idea.id}/vote")

    second = auth_client.post(f"/ideas/{idea.id}/vote")
    third = auth_client.post(f"/ideas/{idea.id}/vote")

    assert first.status_code == 200
    assert second.status_code == 409
    assert second.json()["code"] == "ALREADY_VOTED"
    assert third.status_code == 409
    db_session.refresh(idea)
    assert idea.vote_count == 1
    assert _votes(db_session, idea.id) == 1


def test_ac026_the_database_refuses_a_second_vote_that_slips_past_the_check(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    idea = _idea(db_session, _user_id(db_session))
    voter = _user_id(db_session)
    db_session.add(Vote(id=str(uuid4()), user_id=voter, idea_id=idea.id))
    idea.vote_count = 1
    db_session.flush()
    # A simultaneous request: it read no vote yet, so only the unique constraint stops it.
    real_scalars = db_session.scalars
    calls = {"n": 0}

    class _NoRows:
        def first(self) -> None:
            return None

    def scalars(statement: Any) -> Any:
        calls["n"] += 1
        if calls["n"] == 2:
            return _NoRows()
        return real_scalars(statement)

    monkeypatch.setattr(db_session, "scalars", scalars)

    with pytest.raises(errors.ApiException) as caught:
        ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    assert caught.value.error.code == "ALREADY_VOTED"
    monkeypatch.undo()
    assert idea.vote_count == 1
    assert _votes(db_session, idea.id) == 1


def test_ac026_the_service_refuses_a_second_vote_by_the_same_user(db_session: Session) -> None:
    idea = _idea(db_session, _user_id(db_session))
    voter = _user_id(db_session)
    ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    with pytest.raises(errors.ApiException) as caught:
        ideas_service.vote_for_idea(db_session, user_id=voter, idea_id=idea.id)

    assert caught.value.error.code == "ALREADY_VOTED"
    assert _votes(db_session, idea.id) == 1


def test_ac024_an_unknown_idea_is_not_found(auth_client: TestClient) -> None:
    response = auth_client.post(f"/ideas/{uuid4()}/vote")

    assert response.status_code == 404
    assert response.json()["code"] == "IDEA_NOT_FOUND"


def test_nfr005_voting_without_a_token_is_refused_and_changes_nothing(
    client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _user_id(db_session))

    response = client.post(f"/ideas/{idea.id}/vote")

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"
    db_session.refresh(idea)
    assert idea.vote_count == 0
    assert _votes(db_session, idea.id) == 0


def test_nfr005_voting_with_a_bad_token_is_refused(client: TestClient, db_session: Session) -> None:
    idea = _idea(db_session, _user_id(db_session))
    tok = secrets.token_urlsafe(16)

    response = client.post(f"/ideas/{idea.id}/vote", headers={"Authorization": f"Bearer {tok}"})

    assert response.status_code == 401
    assert _votes(db_session, idea.id) == 0


def test_ac029_a_visitor_vote_is_refused_and_no_vote_is_recorded(
    client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _user_id(db_session))

    for headers in ({}, {"Authorization": "Bearer"}, {"Authorization": "Basic abc"}):
        response = client.post(f"/ideas/{idea.id}/vote", headers=headers)
        assert response.status_code == 401
        assert response.json()["code"] == "NOT_AUTHENTICATED"

    db_session.refresh(idea)
    assert idea.vote_count == 0
    assert _votes(db_session, idea.id) == 0


def test_ac029_a_visitor_is_refused_before_the_idea_is_looked_up(client: TestClient) -> None:
    response = client.post(f"/ideas/{uuid4()}/vote")

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"


def test_ac026_voting_is_rate_limited_per_user(
    auth_client: TestClient, db_session: Session
) -> None:
    idea = _idea(db_session, _user_id(db_session))
    for _ in range(POST_ATTEMPTS):
        auth_client.post(f"/ideas/{idea.id}/vote")

    response = auth_client.post(f"/ideas/{idea.id}/vote")

    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"
    db_session.refresh(idea)
    assert idea.vote_count == 1
