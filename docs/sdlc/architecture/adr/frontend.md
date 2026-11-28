<!-- sdlc:auto:start adr -->
# ADR-0001: Use React 19 for Frontend

Status: Accepted  
Date: 2026-11-28

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- React 19
- Next.js

## Decision Outcome

Chosen option: React 19, because A few screens (board, sign-up, login, post form) suit a static SPA served from S3 and CloudFront. The SPA stores the session token and sends it as a Bearer header to the API on a different origin, with its base URL taken from VITE_API_BASE_URL.

## Consequences

No server-side rendering, so the public board is rendered client-side. That is acceptable for this MVP.
<!-- sdlc:auto:end adr -->