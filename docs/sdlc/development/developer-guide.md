# Developer Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start status -->
_Up to date._
<!-- sdlc:auto:end status -->

<!-- sdlc:auto:start source -->
Generated from commit `e0c7202` · model `auto`
<!-- sdlc:auto:end source -->

<!-- sdlc:auto:start overview -->
Voting idea V1 is a two-app repository for a small Idea Voting Board (sign up/log in, post ideas, list ideas by votes, one upvote per user per idea). `frontend/` is a Vite + React 19 + TypeScript SPA (Tailwind, react-router, an openapi-fetch client generated from the backend's OpenAPI document). Per the READMEs, its screens still run on seeded sample data. `backend/` is a FastAPI 0.115 service using SQLAlchemy 2, Alembic migrations (run automatically on startup) and JWT/bcrypt auth. It defaults to SQLite, and the approved stack names PostgreSQL 16. The only extracted routes are POST /auth/login, GET /auth/me and GET /health. The models and schemas only cover User so far, and the idea and vote endpoints are not implemented yet.
<!-- sdlc:auto:end overview -->

<!-- sdlc:auto:start prerequisites -->
- Python 3.12 (the version the backend Dockerfile uses)
- Node.js and npm (a current LTS release; package.json does not pin a version)
- Docker with Docker Compose (optional: PostgreSQL 16 via docker-compose.yml, or building the backend image)
- PostgreSQL 16 (needed for the backend test suite; see TESTING.md)
<!-- sdlc:auto:end prerequisites -->

<!-- sdlc:auto:start setup -->
1. cd backend && python -m venv .venv && source .venv/bin/activate
2. pip install -r requirements.txt
3. Review .env.example at the repository root and set any variables you need (the backend falls back to a local SQLite file when DATABASE_URL is unset)
4. (Optional) From the repository root, start PostgreSQL: docker compose up -d db
5. cd frontend && npm install
6. (Optional, for e2e tests) cd frontend && npm run test:e2e:install
<!-- sdlc:auto:end setup -->

<!-- sdlc:auto:start run -->
| Name | Command | Description |
|---|---|---|
| backend dev | `cd backend && uvicorn app.main:app --reload` | Starts the FastAPI service on port 8000 with auto-reload. On startup it runs the Alembic migrations and seeds the first users. |
| frontend dev | `cd frontend && npm run dev` | Starts the Vite dev server. The default CORS allow-list in the backend expects http://localhost:5173. |
| frontend build | `cd frontend && npm run build` | Bundles the SPA with Vite. It does not typecheck. |
| frontend preview | `cd frontend && npm run preview` | Serves the built bundle locally. |
| typecheck | `cd frontend && npm run typecheck` | Runs tsc --noEmit over src. |
| lint (frontend) | `cd frontend && npm run lint` | Runs ESLint over the frontend. Use npm run lint:fix to apply automatic fixes. |
| format (frontend) | `cd frontend && npm run format` | Formats the frontend with Prettier. Use npm run format:check to only check. |
| lint (backend) | `cd backend && ruff check .` | Lints the backend with Ruff. |
| format (backend) | `cd backend && ruff format .` | Formats the backend with Ruff. |
| gen:api | `cd frontend && npm run gen:api` | Exports the backend OpenAPI document via backend/scripts/export_openapi.py (using backend/.venv/bin/python unless PYTHON is set) and regenerates src/api/schema.ts with openapi-typescript. |
| database only | `docker compose up -d db` | Starts the PostgreSQL 16 container defined in docker-compose.yml. |
| backend image | `cd backend && docker build -t voting-idea-backend .` | Builds the backend container image (runs uvicorn on port 8000 as an unprivileged user). |
<!-- sdlc:auto:end run -->

<!-- sdlc:auto:start structure -->
| Path | Purpose |
|---|---|
| `.devcontainer/` | Dev container configuration. |
| `.quorq/` | Platform handoff metadata (handoff.json). |
| `backend/` | FastAPI service: Dockerfile, requirements.txt, alembic.ini, pytest.ini, ruff.toml. |
| `backend/app/` | Application code: main.py (app, CORS, lifespan with migrations and seeding), auth.py, database.py, models.py, schemas.py, api_model.py, seed.py. |
| `backend/app/routers/` | Generated routers, one per architecture component that owns endpoints (currently only the package marker). |
| `backend/alembic/` | Alembic environment (env.py, script template). |
| `backend/alembic/versions/` | Database migrations (0001_initial.py). |
| `backend/scripts/` | export_openapi.py (used by gen:api) and smoke.py. |
| `backend/tests/` | pytest suite with shared conftest.py. |
| `backend/tests/integration/` | Integration tests (test_auth.py, test_health.py). |
| `backend/tests/unit/` | Unit tests (package present, no tests listed yet). |
| `frontend/` | Vite + React SPA with package.json, vite/tsconfig/eslint/prettier/playwright config. |
| `frontend/src/` | SPA source: main.tsx, index.css, test-setup.ts. |
| `frontend/src/api/` | openapi-fetch client (client.ts) and generated types (schema.ts). |
| `frontend/src/lib/` | Shared helpers: api.ts (API base URL, session token storage), navigate.ts, ui.tsx, icons.tsx. |
| `frontend/e2e/` | Playwright acceptance tests and support helpers. |
<!-- sdlc:auto:end structure -->

<!-- sdlc:auto:start conventions -->
- All API models inherit ApiModel (backend/app/api_model.py) so JSON uses camelCase field names.
- The database schema comes from Alembic migrations in backend/alembic/versions/, run on startup; create_all is not used.
- Importing the app never opens a database connection; migrations and seeding run in the FastAPI lifespan.
- Configuration is by environment variables: DATABASE_URL (default sqlite:///./app.db), ALLOWED_ORIGINS (comma-separated; defaults to the Vite dev origins), VITE_API_BASE_URL (default http://localhost:8000), VITE_API_PROJECT_ID, E2E_BASE_URL.
- One router per architecture component that owns endpoints; routers are included in app/main.py.
- The frontend calls the API only through the generated client in src/api/client.ts, regenerated with npm run gen:api, not through ad-hoc fetch calls.
- The session token returned by /auth/login is stored in localStorage via setSessionToken and sent as the bearer token.
- Frontend imports use the @ alias for src/.
- Frontend component tests are Vitest files named *.test.* or *.spec.* under src/; Playwright specs live in e2e/.
- A test for test case TC-102 includes tc102 in its name; JUnit XML reports are written to reports/junit/.
- Formatting and linting: Prettier and ESLint on the frontend, Ruff on the backend.
<!-- sdlc:auto:end conventions -->

<!-- sdlc:auto:start testing -->
| Name | Command | Description |
|---|---|---|
| backend tests | `cd backend && pytest` | Runs the pytest suite in tests/ and writes a JUnit report to reports/junit/pytest.xml. The tests expect PostgreSQL; see TESTING.md for the setup. |
| frontend unit tests | `cd frontend && npm test` | Runs Vitest component tests under src/ (passes when none exist) and writes reports/junit/vitest.xml. |
| e2e tests | `cd frontend && npm run test:e2e` | Runs Playwright specs from e2e/. Without E2E_BASE_URL it starts the backend from backend/.venv and builds and serves the frontend on port 4173; with E2E_BASE_URL set it tests that deployment. |
| e2e browser install | `cd frontend && npm run test:e2e:install` | Installs the Chromium browser Playwright needs. |
| backend lint check | `cd backend && ruff check .` | Static checks for the backend. |
<!-- sdlc:auto:end testing -->

<!-- sdlc:auto:start troubleshooting -->
| Problem | Solution |
|---|---|
| pytest fails to connect to a database, or tests error at setup. | The backend tests need PostgreSQL (see the comment in backend/app/database.py and TESTING.md). Start it with docker compose up -d db and follow TESTING.md for how to point the tests at it. |
| Backend fails at startup with 'alembic.ini is missing beside app/'. | Run uvicorn from backend/ and make sure alembic.ini and alembic/ exist there. The Dockerfile copies both into the image. |
| Backend startup fails with a database connection error after setting DATABASE_URL. | Migrations run at startup, so the database server must be reachable. Check the URL and that the server is up (docker compose up -d db), or unset DATABASE_URL to use the local SQLite file. |
| The browser blocks API calls from the frontend with a CORS error. | The backend only allows http://localhost:5173 and http://127.0.0.1:5173 by default. Run the Vite dev server on that port, or set ALLOWED_ORIGINS to your frontend's origin. |
| Frontend requests go to the wrong API host. | Set VITE_API_BASE_URL at build or dev time. It defaults to http://localhost:8000. |
| npm run gen:api fails because the Python interpreter is not found. | The script uses backend/.venv/bin/python unless PYTHON is set. Create the venv in backend/ and install requirements.txt, or set PYTHON to your interpreter. |
| npm run build succeeds but npm run typecheck reports errors. | This is expected: the build does not typecheck, and generated screens may have type errors. Fix the errors reported by npm run typecheck. |
| The frontend build cannot resolve @/App, or the README mentions src/screens/ and src/App.tsx, but they are not in the provided file tree. | src/main.tsx imports @/App. Confirm that frontend/src/App.tsx and the screens exist in your checkout; if they are missing, the build will fail until they are restored. |
| Playwright e2e tests cannot start the backend. | The config runs backend/.venv/bin/python -m uvicorn, so create backend/.venv and install requirements.txt first. Alternatively, set E2E_BASE_URL to test an already running deployment. |
<!-- sdlc:auto:end troubleshooting -->
