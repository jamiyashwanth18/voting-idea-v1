# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Foundation and accounts: app skeleton, sign up, log in, log out, and a public board that lists ideas

Capacity: 20 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Sign up with email and password | 8 | backend-agent | — |
| ↳ US-001-T1 | Task | Scaffold FastAPI app and PostgreSQL connection | — | devops-agent | — |
| ↳ US-001-T2 | Task | Add migrations for users and sessions tables | — | backend-agent | — |
| ↳ US-001-T3 | Task | Implement POST /auth/signup | — | backend-agent | — |
| ↳ US-001-T4 | Task | Build the sign-up form in the SPA | — | frontend-agent | — |
| US-002 | Story | Log in | 3 | backend-agent | US-001 |
| US-003 | Story | Log out | 2 | backend-agent | US-002 |
| US-004 | Story | View ideas without logging in | 5 | backend-agent | US-001 |

## Sprint 2: Sprint 2

Core loop: post ideas, vote once per user per idea, ranked and paginated board with vote counts

Capacity: 20 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-005 | Story | Ideas ranked by votes, highest first | 2 | backend-agent | US-004, US-011 |
| US-006 | Story | Vote count shown on each idea | 1 | backend-agent | US-011, US-004 |
| US-007 | Story | Paginated list | 3 | backend-agent | US-005 |
| US-008 | Story | Post an idea | 5 | backend-agent | US-002, US-004 |
| US-010 | Story | Upvote an idea | 5 | backend-agent | US-011, US-002, US-004 |
| US-011 | Story | One vote per user per idea enforced by the database | 3 | backend-agent | US-004 |

## Sprint 3: Sprint 3

Hardening and docs: permanence rules, login prompt, upvote-only UI, rate limiting, data protection, setup and usage guides

Capacity: 20 points · Committed: 16

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-009 | Story | No editing or deleting by authors | 2 | backend-agent | US-008 |
| US-012 | Story | Login prompt for visitors who try to vote | 2 | frontend-agent | US-010, US-002 |
| US-013 | Story | No un-voting or downvoting | 1 | frontend-agent | US-010 |
| US-014 | Story | Rate limiting on sensitive actions | 5 | backend-agent | US-001, US-002, US-008, US-010 |
| US-015 | Story | Account and data protection basics | 3 | security-agent | US-001, US-002 |
| US-016 | Story | Setup guide | 2 | devops-agent | US-001 |
| US-017 | Story | Usage guide | 1 | frontend-agent | US-010 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
