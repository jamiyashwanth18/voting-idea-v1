import secrets
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import errors, ideas_service
from app.auth import USER_ROLE, ensure_user, find_user, user_key
from app.models import Idea
from app.routers.ideas import POST_ATTEMPTS, post_limiter


@pytest.fixture(autouse=True)
def _fresh_limiter() -> Iterator[None]:
    post_limiter.reset()
    yield
    post_limiter.reset()


def _user_id(db_session: Session, email: str) -> str:
    pw = secrets.token_urlsafe(16)
    ensure_user(db_session, email=email, password=pw, role=USER_ROLE)
    user = find_user(db_session, email)
    assert user is not None
    return user_key(user)


def _count(db_session: Session) -> int:
    return db_session.scalar(select(func.count()).select_from(Idea)) or 0


def test_ac019_a_valid_idea_is_posted_with_zero_votes_and_appears_on_the_board(
    auth_client: TestClient,
) -> None:
    response = auth_client.post("/ideas", json={"title": "Dark mode", "description": "Add it"})

    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Dark mode"
    assert data["voteCount"] == 0
    board = auth_client.get("/ideas").json()["items"]
    assert [i["id"] for i in board] == [data["id"]]
    assert board[0]["voteCount"] == 0


def test_ac019_the_idea_is_attributed_to_the_signed_in_user(
    auth_client: TestClient, db_session: Session
) -> None:
    me = auth_client.get("/auth/me").json()
    response = auth_client.post("/ideas", json={"title": "T", "description": "D"})

    idea = db_session.get(Idea, response.json()["id"])
    assert idea is not None
    user = find_user(db_session, me["email"])
    assert user is not None
    assert idea.author_id == user_key(user)


def test_ac019_the_limits_themselves_are_accepted(auth_client: TestClient) -> None:
    response = auth_client.post("/ideas", json={"title": "t" * 100, "description": "d" * 500})

    assert response.status_code == 201


def test_ac019_an_author_in_the_body_is_ignored(
    auth_client: TestClient, db_session: Session
) -> None:
    other_id = _user_id(db_session, "other-poster@example.com")
    response = auth_client.post(
        "/ideas", json={"title": "T", "description": "D", "authorId": other_id}
    )

    idea = db_session.get(Idea, response.json()["id"])
    assert idea is not None
    assert idea.author_id != other_id


def test_ac020_a_title_over_100_characters_is_refused_naming_the_title(
    auth_client: TestClient, db_session: Session
) -> None:
    response = auth_client.post("/ideas", json={"title": "t" * 101, "description": "ok"})

    assert response.status_code == 422
    assert response.json()["code"] == "IDEA_INVALID"
    assert "title" in response.json()["message"]
    assert "description" not in response.json()["message"]
    assert _count(db_session) == 0


def test_ac020_a_description_over_500_characters_is_refused_naming_the_description(
    auth_client: TestClient, db_session: Session
) -> None:
    response = auth_client.post("/ideas", json={"title": "ok", "description": "d" * 501})

    assert response.status_code == 422
    assert response.json()["code"] == "IDEA_INVALID"
    assert "description" in response.json()["message"]
    assert "title" not in response.json()["message"]
    assert _count(db_session) == 0


@pytest.mark.parametrize(
    "body",
    [
        {"title": "", "description": "ok"},
        {"title": "ok", "description": ""},
        {"title": "   ", "description": "ok"},
        {"title": "ok", "description": "   "},
        {"description": "ok"},
        {"title": "ok"},
    ],
)
def test_ac020_an_empty_or_missing_field_is_refused(
    auth_client: TestClient, db_session: Session, body: dict[str, str]
) -> None:
    response = auth_client.post("/ideas", json=body)

    assert response.status_code == 422
    assert response.json()["code"] == "IDEA_INVALID"
    assert _count(db_session) == 0


def test_ac020_both_fields_are_named_when_both_are_wrong(auth_client: TestClient) -> None:
    response = auth_client.post("/ideas", json={"title": "", "description": "d" * 501})

    message = response.json()["message"]
    assert "title" in message
    assert "description" in message


def test_ac021_posting_without_a_token_is_refused_and_creates_nothing(
    client: TestClient, db_session: Session
) -> None:
    response = client.post("/ideas", json={"title": "T", "description": "D"})

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"
    assert _count(db_session) == 0


def test_ac021_a_bad_token_is_refused_even_with_an_invalid_body(
    client: TestClient, db_session: Session
) -> None:
    response = client.post(
        "/ideas",
        json={"title": "", "description": ""},
        headers={"Authorization": "Bearer not-a-token"},
    )

    assert response.status_code == 401
    assert response.json()["code"] == "NOT_AUTHENTICATED"
    assert _count(db_session) == 0


def test_ac019_posting_is_rate_limited_per_user(auth_client: TestClient) -> None:
    for _ in range(POST_ATTEMPTS):
        auth_client.post("/ideas", json={"title": "T", "description": "D"})

    response = auth_client.post("/ideas", json={"title": "T", "description": "D"})

    assert response.status_code == 429
    assert response.json()["code"] == "RATE_LIMITED"


def test_ac019_the_limit_of_one_user_does_not_block_another(
    client: TestClient, auth_client: TestClient, admin_client: TestClient
) -> None:
    for _ in range(POST_ATTEMPTS):
        auth_client.post("/ideas", json={"title": "T", "description": "D"})

    response = admin_client.post("/ideas", json={"title": "T", "description": "D"})

    assert response.status_code == 201


def test_ac020_the_service_refuses_text_outside_the_limits(db_session: Session) -> None:
    author = _user_id(db_session, "svc-poster@example.com")

    with pytest.raises(errors.ApiException) as caught:
        ideas_service.create_idea(db_session, author_id=author, title=" ", description="ok")

    assert caught.value.error is errors.IDEA_INVALID
    assert _count(db_session) == 0
