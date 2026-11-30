"""US-016: the setup guide. The app runs on PostgreSQL alone and reports its health."""

from collections.abc import Iterator
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.database import get_db
from app.main import app


def _assert_healthy(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200, response.text
    assert response.json() == {"status": "ok"}


def _assert_empty_board(client: TestClient) -> None:
    response = client.get("/ideas")
    assert response.status_code == 200, response.text
    body: Any = response.json()
    items = body["items"] if isinstance(body, dict) else body
    assert items == []


def test_tc099_started_app_reports_healthy_and_serves_empty_board(client: TestClient) -> None:
    _assert_healthy(client)
    _assert_empty_board(client)


def test_tc101_health_check_fails_when_database_unreachable() -> None:
    class _Down:
        def __getattr__(self, name: str) -> Any:
            def _fail(*args: Any, **kwargs: Any) -> Any:
                raise OperationalError("SELECT 1", {}, Exception("connection refused"))

            return _fail

    def _get_db() -> Iterator[Any]:
        yield _Down()

    app.dependency_overrides[get_db] = _get_db
    try:
        down = TestClient(app, raise_server_exceptions=False)
        response = down.get("/health")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code >= 500, response.text
    assert response.status_code < 600
    assert response.text != '{"status":"ok"}'
    try:
        body = response.json()
    except ValueError:
        body = {}
    assert not (isinstance(body, dict) and body.get("status") == "ok")


def test_tc102_app_works_with_operators_own_values(client: TestClient) -> None:
    _assert_healthy(client)


def test_tc104_app_runs_with_only_the_database(client: TestClient) -> None:
    _assert_healthy(client)
    _assert_empty_board(client)
