<!-- sdlc:auto:start adr -->
# ADR-0002: Use FastAPI 0.115 for Backend

Status: Accepted  
Date: 2026-11-28

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- FastAPI 0.115
- Django
- Flask

## Decision Outcome

Chosen option: FastAPI 0.115, because Pydantic validation enforces the 100/500 character limits and email format on the server. The dependency system fits the current-user check and the rate limiter. Sign-in is implemented as server-side opaque-token sessions sent as a Bearer header instead of the cookie sessions mentioned in the requirements, because the SPA and API are on different origins.

## Consequences

Session and rate-limit logic are written by hand, which keeps dependencies small but needs careful tests.
<!-- sdlc:auto:end adr -->