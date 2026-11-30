import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
README = (ROOT / "README.md").read_text()
ENV = (ROOT / ".env.example").read_text()


def test_ac039_guide_covers_configure_migrate_and_start():
    assert "cp .env.example .env" in README
    assert "alembic upgrade head" in README
    assert "uvicorn app.main:app" in README
    assert "PostgreSQL" in README


def test_ac040_connection_string_and_secrets_are_placeholders():
    url = re.search(r"^DATABASE_URL=(.*)$", ENV, re.M).group(1)
    assert "<db-password>" in url
    for line in ENV.splitlines():
        if re.match(r"[A-Z_]+=", line):
            assert re.search(r"<[^>]+>", line.split("=", 1)[1])


def test_ac041_guide_states_no_external_requirements():
    assert "No external services, API keys or cache are needed" in README
