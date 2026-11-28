<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-11-28

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- MySQL

## Decision Outcome

Chosen option: PostgreSQL 16, because The UNIQUE (user_id, idea_id) constraint makes duplicate votes impossible under concurrency. It also holds sessions, a denormalised vote_count with a covering ranking index, and rate-limit counters, so no cache or separate store is needed.

## Consequences

Rate limiting costs a small database write per attempt. This is fine at hundreds to thousands of users.
<!-- sdlc:auto:end adr -->