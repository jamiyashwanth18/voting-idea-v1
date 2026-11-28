# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:v1

Small Idea Voting Board on the approved stack: React 19 SPA, FastAPI 0.115 API, PostgreSQL 16 on RDS, hosted on AWS. The SPA and API run on separate origins. No external services, API keys or cache are needed.

- Version 1, status approved.
- Frontend: React 19 single-page app.
- Backend: FastAPI 0.115 API.
- Database: PostgreSQL 16 on RDS.
- Sign-in: server-side sessions with an opaque token.
  - Signup and login return the token in the response body.
  - The SPA sends it as 'Authorization: Bearer <token>'.
  - Logout, expiry, deactivation or user deletion invalidate it on the server.
- Ranking: vote count, then newest first, then id. The list is paginated.
- One vote per user per idea: UNIQUE (user_id, idea_id) on the votes table.
- vote_count on ideas is denormalised. It is incremented in the same transaction, only when the vote insert actually succeeded.
- Rate limiting: PostgreSQL fixed-window counter table with thresholds from configuration, because no cache is approved.
- No external services, API keys or cache are needed.

**Related:** ARCH-COMP-WEB, ARCH-COMP-API, ARCH-COMP-AUTH, ARCH-COMP-IDEAS, ARCH-COMP-RATE, ARCH-COMP-DB

### ARCH-COMP-WEB · approved · source: architecture:component:web_spa

Idea Board SPA (React 19). It provides the public board, account forms, the post-idea form, voting and a short guide page.

- Public board with pagination and an empty state.
- Sign-up and login forms.
- Post-idea form that keeps the user's input when an error occurs.
- Upvote button. Visitors who are not logged in see a login prompt.
- Short setup and usage guide page.
- Stores the session token client-side and sends it as a Bearer header.
- Reads the API base URL from VITE_API_BASE_URL.

**Related:** ARCH-COMP-API, ARCH-DEP-WEB, ARCH-TECH-FRONTEND

### ARCH-COMP-API · approved · source: architecture:component:api

REST API (FastAPI 0.115). It handles routing, validation, error mapping, CORS and injection of the current user.

- HTTP routing.
- Request validation:
  - email format
  - password length
  - title <= 100 characters
  - description <= 500 characters
- Error mapping.
- CORS allowed for the SPA origin only.
- Dependency injection of the current user.
- Exposes no edit or delete idea routes.

**Related:** ARCH-COMP-AUTH, ARCH-COMP-IDEAS, ARCH-COMP-RATE, ARCH-ENDPOINTS, ARCH-TECH-BACKEND

### ARCH-COMP-AUTH · approved · source: architecture:component:auth

Auth and Sessions (FastAPI 0.115). It handles sign-up, login, opaque-token sessions, logout and session invalidation.

- Sign-up with a case-insensitive unique email.
- Password hashing.
- Login with a generic failure message.
- Opaque session token issuance. Only a hash of the token is stored.
- Session expiry.
- Logout revocation.
- Rejection of sessions for deactivated or deleted users.

**Related:** ARCH-PATH-AUTH, ARCH-DATA, ARCH-TECH-BACKEND

### ARCH-COMP-IDEAS · approved · source: architecture:component:ideas_voting

Ideas and Voting (FastAPI 0.115). It creates ideas, lists them in ranked order and records upvotes idempotently.

- Create ideas.
- List ideas ranked by vote_count desc, created_at desc, id desc, with pagination.
- Record upvotes idempotently using the database uniqueness rule plus an atomic counter increment.
- Reports has_voted per idea for the logged-in user.

**Related:** ARCH-PATH-VOTE, ARCH-PATH-BOARD, ARCH-DATA

### ARCH-COMP-RATE · approved · source: architecture:component:rate_limit

Rate Limiter (FastAPI 0.115). Fixed-window attempt counting for signup, login, post and vote. It returns 429 when a limit is exceeded.

- Actions covered: signup, login, post, vote.
- Keys:
  - client IP for signup and login
  - user id for post and vote
- Thresholds and window come from configuration.
- Returns 429 with a try-again-later message.
- Counters are stored in the rate_limit_counters table in PostgreSQL.

**Related:** ARCH-DATA, ARCH-ENDPOINTS

### ARCH-COMP-DB · approved · source: architecture:component:database

Relational Database (PostgreSQL 16). It stores all application data and enforces key integrity rules.

- Stores users, sessions, ideas, votes and rate-limit counters.
- Enforces:
  - one vote per user per idea
  - unique email
  - field length limits
- Automatic backups via RDS.

**Related:** ARCH-DATA, ARCH-DEP-DB, ARCH-TECH-DATABASE

### ARCH-PATH-AUTH · approved · source: architecture:critical_path:sign-up-login

Sign up and log in with a token session. Signup creates the user and a session, and login returns a token after verifying the password.

- Signup:
  - validates input
  - normalises the email to lower case
  - hashes the password
  - creates the user and a session
  - returns an opaque token
- Login:
  - verifies the password and returns a token
  - returns the same generic error for an unknown email or a wrong password
- The token is stored only as a hash, with an expiry.

**Related:** ARCH-COMP-AUTH, ARCH-COMP-RATE

### ARCH-PATH-VOTE · approved · source: architecture:critical_path:upvote

Upvote an idea with one vote per user. The request is authenticated and rate-limited. The database constraint prevents duplicates, even under concurrency.

- Requires authentication and is rate-limited.
- Inserts a vote relying on UNIQUE (user_id, idea_id) with ON CONFLICT DO NOTHING.
- Increments ideas.vote_count in the same transaction, only when a row was actually inserted.
- A duplicate returns 409 with already_voted and the current count.
- The count rises by at most 1 under concurrency.

**Related:** ARCH-COMP-IDEAS, ARCH-COMP-RATE, ARCH-DATA

### ARCH-PATH-BOARD · approved · source: architecture:critical_path:ranked-board

Ranked, paginated public board. Anyone can view it, and a valid token adds per-user vote flags.

- Public endpoint.
- Orders by vote_count desc, created_at desc, id desc. This is a total order: ties are broken newest first, and nothing is repeated or skipped within a stable data set.
- Uses page and page_size (capped).
- Optionally reads the Bearer token to flag ideas the user has voted on.
- Never returns author emails.

**Related:** ARCH-COMP-IDEAS, ARCH-ENDPOINTS

### ARCH-DATA · approved · source: architecture:entities

Data model with five entities: users, sessions, ideas, votes and rate_limit_counters.

- users: id, email, password_hash, is_active, created_at
- sessions: id, token_hash, user_id, created_at, expires_at, revoked_at
- ideas: id, author_id, title, description, vote_count, created_at
- votes: id, user_id, idea_id, created_at
- rate_limit_counters: key, window_start, count
- Rules stated elsewhere in the architecture:
  - UNIQUE (user_id, idea_id) on votes
  - case-insensitive unique email
  - length limits enforced by the database
  - covering ranking index on vote_count

**Related:** ARCH-COMP-DB

### ARCH-ENDPOINTS · approved · source: architecture:endpoints

The API exposes eight endpoints for auth, ideas, voting and health.

- POST /auth/signup: create an account and log in.
  - Rate limited by client IP.
  - Email is case-insensitively unique.
  - No email verification.
- POST /auth/login: log in with email and password.
  - Rate limited by client IP.
  - Wrong password and unknown email return the same generic error.
- POST /auth/logout: revoke the current session on the server.
- GET /auth/me: return the current user. The SPA uses it to show logged-in state and detect expiry.
- GET /ideas: public ranked list (vote_count desc, created_at desc, id desc).
  - Paginated.
  - Includes has_voted per item when a valid Bearer token is present.
  - Never includes author emails.
- POST /ideas: post an idea attributed to the session's user.
  - Title 1-100 characters, description 1-500 characters.
  - Rate limited per user.
- POST /ideas/{idea_id}/vote: upvote an idea. Own ideas are allowed.
  - One vote per user per idea, enforced by the database.
  - Rate limited per user.
- GET /health: liveness and database check for the deploy.

**Related:** ARCH-COMP-API, ARCH-PATH-AUTH, ARCH-PATH-VOTE, ARCH-PATH-BOARD

### ARCH-DEP-WEB · approved · source: architecture:deployment_node:web-frontend

The SPA is served as a static build from a private S3 bucket behind CloudFront.

- Hosting: Amazon S3 (private bucket) behind CloudFront.
- Content: static build of the React 19 SPA.
- VITE_API_BASE_URL is set at build time.

**Related:** ARCH-COMP-WEB

### ARCH-DEP-API · approved · source: architecture:deployment_node:api-service

The API runs as a container on AWS App Runner, on its own host and domain separate from the SPA origin.

- Hosting: AWS App Runner (container).
- Runtime: Python container running FastAPI 0.115 under uvicorn.
- Own host and domain, separate from the SPA origin. CORS is limited to the SPA origin.

**Related:** ARCH-COMP-API, ARCH-COMP-AUTH, ARCH-COMP-IDEAS, ARCH-COMP-RATE

### ARCH-DEP-DB · approved · source: architecture:deployment_node:postgres-db

PostgreSQL 16 runs on Amazon RDS with encrypted storage.

- Service: Amazon RDS for PostgreSQL 16.
- Instance: db.t4g.micro or similar.
- Single-AZ for dev.
- Encrypted storage.
- Automatic backups via RDS.

**Related:** ARCH-COMP-DB

### ARCH-TECH-FRONTEND · approved · source: architecture:technology_decision:frontend

Frontend: React 19 was chosen over Next.js.

- Chosen: React 19. Alternative considered: Next.js.
- Rationale: there are only a few screens (board, sign-up, login, post form), which suit a static SPA served from S3 and CloudFront.
- The SPA stores the session token and sends it as a Bearer header to the API on a different origin.
- Its base URL comes from VITE_API_BASE_URL.

**Related:** ARCH-COMP-WEB, ARCH-DEP-WEB

### ARCH-TECH-BACKEND · approved · source: architecture:technology_decision:backend

Backend: FastAPI 0.115 was chosen over Django and Flask. Sign-in uses Bearer-token sessions, which differ from the cookie sessions mentioned in the requirements.

- Chosen: FastAPI 0.115. Alternatives considered: Django, Flask.
- Rationale:
  - Pydantic validation enforces the 100/500 character limits and the email format on the server.
  - The dependency system fits the current-user check and the rate limiter.
- Conflict between inputs (both versions recorded):
  - Requirements mention cookie sessions.
  - Architecture implements server-side opaque-token sessions sent as a Bearer header.
  - Stated reason: the SPA and API are on different origins.

**Related:** ARCH-COMP-API, ARCH-COMP-AUTH, ARCH-PATH-AUTH

### ARCH-TECH-DATABASE · approved · source: architecture:technology_decision:database

Database: PostgreSQL 16 was chosen over MySQL. It handles vote uniqueness, sessions, ranking and rate-limit counters, so no cache or separate store is needed.

- Chosen: PostgreSQL 16. Alternative considered: MySQL.
- Rationale:
  - The UNIQUE (user_id, idea_id) constraint makes duplicate votes impossible under concurrency.
  - It also holds sessions, a denormalised vote_count with a covering ranking index, and rate-limit counters.

**Related:** ARCH-COMP-DB, ARCH-PATH-VOTE, ARCH-COMP-RATE

### ARCH-TECH-CLOUD · approved · source: architecture:technology_decision:cloud

Cloud: AWS was chosen over other managed hosts. RDS, S3 with CloudFront, and App Runner fit a small budget.

- Chosen: AWS. Alternative considered: other managed hosts.
- Rationale:
  - RDS provides managed PostgreSQL 16 with automatic backups.
  - S3 with CloudFront hosts the SPA.
  - App Runner hosts the API on a separate origin.
  - All of this fits within a small budget.

**Related:** ARCH-DEP-WEB, ARCH-DEP-API, ARCH-DEP-DB
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| web_spa | Idea Board SPA | React 19 | Public board with pagination and empty state, sign-up and login forms, post-idea form that keeps input on error, upvote button with login prompt for visitors, short setup and usage guide page. Stores the session token client-side and sends it as a Bearer header. Reads the API base URL from VITE_API_BASE_URL. | api |
| api | REST API | FastAPI 0.115 | HTTP routing, request validation (email format, password length, title <= 100, description <= 500), error mapping, CORS for the SPA origin only, and dependency injection of the current user. It exposes no edit or delete idea routes. | auth, ideas_voting, rate_limit |
| auth | Auth and Sessions | FastAPI 0.115 | Sign-up with case-insensitive unique email, password hashing, login with a generic failure message, opaque session token issuance (only a hash of it is stored), expiry, logout revocation, and rejection of sessions for deactivated or deleted users. | database |
| ideas_voting | Ideas and Voting | FastAPI 0.115 | Create ideas, list them ranked by vote_count desc, created_at desc, id desc with pagination, and record upvotes idempotently using the database uniqueness rule plus an atomic counter increment. Reports has_voted per idea for the logged-in user. | database |
| rate_limit | Rate Limiter | FastAPI 0.115 | Fixed-window attempt counting for signup, login, post and vote, keyed by client IP (signup, login) or user id (post, vote). Thresholds and window come from configuration. Returns 429 with a try-again-later message. | database |
| database | Relational Database | PostgreSQL 16 | Stores users, sessions, ideas, votes and rate-limit counters. Enforces the one-vote-per-user-per-idea constraint, unique email, and field length limits. Automatic backups via RDS. | — |

```mermaid
graph TD
  c_web_spa["Idea Board SPA"]
  c_api["REST API"]
  c_auth["Auth and Sessions"]
  c_ideas_voting["Ideas and Voting"]
  c_rate_limit["Rate Limiter"]
  c_database["Relational Database"]
  c_web_spa --> c_api
  c_api --> c_auth
  c_api --> c_ideas_voting
  c_api --> c_rate_limit
  c_auth --> c_database
  c_ideas_voting --> c_database
  c_rate_limit --> c_database
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Sign up and log in with token session

Validates input, normalises the email to lower case, hashes the password, creates the user and a session, and returns an opaque token. Login verifies the password and returns the same generic error for an unknown email or a wrong password. The token is stored only as a hash, with an expiry.

- **Components:** web_spa, api, auth, rate_limit, database
- **Modules:** api.routers.auth, auth.service, auth.passwords, auth.sessions, rate_limit.service
- **Key functions:** signup(email, password) -> SessionOut, login(email, password) -> SessionOut, hash_password(plain) -> str, verify_password(plain, hash) -> bool, create_session(user_id) -> token, get_current_user(authorization_header) -> User, logout(token), check_rate_limit(action, key)

```mermaid
sequenceDiagram
  participant B as Browser SPA
  participant A as API
  participant R as RateLimiter
  participant S as AuthService
  participant D as PostgreSQL
  B->>A: POST /auth/login (email, password)
  A->>R: check_rate_limit(login, client_ip)
  R->>D: upsert counter for window
  R-->>A: allowed
  A->>S: login(email, password)
  S->>D: select user by lower(email)
  S->>S: verify hash (dummy hash if user unknown)
  alt valid and user active
    S->>D: insert session (token_hash, expires_at)
    S-->>A: opaque token
    A-->>B: 200 token and user
    B->>B: store token, send Bearer on later calls
  else invalid
    A-->>B: 401 generic invalid email or password
  end
```

### Upvote an idea (one vote per user)

Authenticated and rate-limited. Inserts a vote relying on UNIQUE (user_id, idea_id) with ON CONFLICT DO NOTHING. Only when a row was actually inserted, increments ideas.vote_count in the same transaction. A duplicate returns 409 with already_voted and the current count, so the count rises by at most 1 under concurrency.

- **Components:** web_spa, api, auth, rate_limit, ideas_voting, database
- **Modules:** api.routers.ideas, ideas.voting, auth.sessions, rate_limit.service
- **Key functions:** get_current_user(authorization_header) -> User, check_rate_limit(vote, user_id), cast_vote(user_id, idea_id) -> VoteResult

```mermaid
sequenceDiagram
  participant B as Browser SPA
  participant A as API
  participant S as AuthService
  participant R as RateLimiter
  participant V as VotingService
  participant D as PostgreSQL
  B->>A: POST /ideas/{id}/vote (Bearer token)
  A->>S: validate session
  S->>D: session not revoked, not expired, user active
  alt no valid session
    A-->>B: 401 prompt login
  else valid
    A->>R: check_rate_limit(vote, user_id)
    A->>V: cast_vote(user_id, idea_id)
    V->>D: BEGIN, insert vote ON CONFLICT DO NOTHING
    alt row inserted
      V->>D: update ideas set vote_count = vote_count + 1
      V->>D: COMMIT
      A-->>B: 201 vote_count, has_voted true
    else duplicate
      V->>D: ROLLBACK or COMMIT with no change
      A-->>B: 409 already voted, vote_count
    end
  end
```

### Ranked, paginated public board

Public endpoint. Orders by vote_count desc, created_at desc, id desc, a total order, so ties are broken newest first and nothing is repeated or skipped within a stable data set. Uses page and page_size (capped), and optionally reads the Bearer token to flag ideas the user has voted on. Never returns author emails.

- **Components:** web_spa, api, ideas_voting, database
- **Modules:** api.routers.ideas, ideas.queries
- **Key functions:** list_ideas(page, page_size, current_user_optional) -> IdeaPage

```mermaid
sequenceDiagram
  participant B as Browser SPA
  participant A as API
  participant Q as IdeasService
  participant D as PostgreSQL
  B->>A: GET /ideas?page=1&page_size=20
  A->>Q: list_ideas(page, page_size, user optional)
  Q->>D: select ideas order by vote_count desc, created_at desc, id desc limit offset
  Q->>D: select idea_ids voted by user (if logged in)
  Q-->>A: items, total, page
  A-->>B: 200 items with title, description, vote_count, has_voted
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| web-frontend | Amazon S3 (private bucket) behind CloudFront | Static build of the React 19 SPA, VITE_API_BASE_URL set at build | CDN-managed, no servers | dev |
| api-service | AWS App Runner (container) on its own host and domain, separate from the SPA origin | Python container running FastAPI 0.115 under uvicorn | App Runner auto-scaling, 1 to 2 instances for MVP | dev |
| postgres-db | Amazon RDS for PostgreSQL 16 | db.t4g.micro or similar, single-AZ for dev, encrypted storage | Vertical resize, no read replicas for MVP | dev |

| Source | Target | Protocol |
|---|---|---|
| web-frontend | api-service | HTTPS (cross-origin, Bearer token, CORS) |
| api-service | postgres-db | PostgreSQL over TLS (private network) |

```mermaid
graph LR
  n_web_frontend["web-frontend<br/>Amazon S3 (private bucket) behind CloudFront"]
  n_api_service["api-service<br/>AWS App Runner (container) on its own host and domain, separate from the SPA origin"]
  n_postgres_db["postgres-db<br/>Amazon RDS for PostgreSQL 16"]
  n_web_frontend -->|"HTTPS (cross-origin, Bearer token, CORS)"| n_api_service
  n_api_service -->|"PostgreSQL over TLS (private network)"| n_postgres_db
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | React 19 | [ADR-0001](adr/frontend.md) |
| Backend | FastAPI 0.115 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
