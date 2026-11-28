# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Sign up with email and password | US-001, US-001-T1, US-001-T2, US-001-T3, US-001-T4 | 1 | POST /auth/signup, api, auth, database, sessions, users, web_spa | backend/alembic/versions/0002_unique_email_any_case.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +21 more | 0579765 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | d228c853f2f9 |
| US-002 | EPIC-001 | Log in | US-002 | 1 | GET /auth/me, POST /auth/login, auth, sessions, users, web_spa | backend/alembic/versions/0003_sessions.py, backend/app/auth.py, backend/app/errors.py, backend/app/main.py, backend/app/models.py +12 more | 79de9f6 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | d228c853f2f9 |
| US-003 | EPIC-001 | Log out | US-003 | 1 | POST /auth/logout, auth, sessions, web_spa | backend/app/auth.py, backend/app/routers/auth.py, backend/tests/integration/test_logout.py, backend/tests/unit/test_logout.py, frontend/src/api/openapi.json +3 more | 87d954d | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | d228c853f2f9 |
| US-004 | EPIC-002 | View ideas without logging in | US-004 | 1 | GET /ideas, api, database, ideas, ideas_voting, web_spa | backend/alembic/versions/0004_ideas_and_votes.py, backend/app/errors.py, backend/app/ideas_service.py, backend/app/main.py, backend/app/models.py +8 more | 4ef7373 | delivered | succeeded | 0 | No tests | 0/2 tested · 0/2 passing | d228c853f2f9 |
| US-005 | EPIC-002 | Ideas ranked by votes, highest first | US-005 | 2 | GET /ideas, database, ideas, ideas_voting, votes | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-006 | EPIC-002 | Vote count shown on each idea | US-006 | 2 | GET /ideas, ideas, ideas_voting, votes, web_spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-007 | EPIC-002 | Paginated list | US-007 | 2 | GET /ideas, ideas, ideas_voting, votes, web_spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-008 | EPIC-003 | Post an idea | US-008 | 2 | POST /ideas, auth, ideas, ideas_voting, users, web_spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-009 | EPIC-003 | No editing or deleting by authors | US-009 | 3 | ideas, ideas_voting, web_spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-010 | EPIC-004 | Upvote an idea | US-010 | 2 | POST /ideas/{idea_id}/vote, database, ideas, ideas_voting, votes, web_spa | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-011 | EPIC-004 | One vote per user per idea enforced by the database | US-011 | 2 | database, ideas, ideas_voting, users, votes | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-012 | EPIC-004 | Login prompt for visitors who try to vote | US-012 | 3 | POST /ideas/{idea_id}/vote, auth, web_spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-013 | EPIC-004 | No un-voting or downvoting | US-013 | 3 | web_spa | — | — | not started | not run | 0 | No tests | 0/2 tested · 0/2 passing | — |
| US-014 | EPIC-005 | Rate limiting on sensitive actions | US-014 | 3 | POST /auth/login, POST /auth/signup, POST /ideas, POST /ideas/{idea_id}/vote, api, database, rate_limit, rate_limit_counters | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-015 | EPIC-005 | Account and data protection basics | US-015 | 3 | GET /auth/me, api, auth, sessions, users | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-016 | EPIC-006 | Setup guide | US-016 | 3 | api, database | — | — | not started | not run | 0 | No tests | 0/3 tested · 0/3 passing | — |
| US-017 | EPIC-006 | Usage guide | US-017 | 3 | web_spa | — | — | not started | not run | 0 | No tests | 0/1 tested · 0/1 passing | — |
<!-- sdlc:auto:end matrix -->
