# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Open sign-up with email and password, plus log in and log out. Session security is stated as outcomes, and the mechanism is left to the build.

- Goal: let visitors create accounts and sign in or out.
- Assumptions: one account per email; no email verification; no password reset in v1 (a user who forgets their password cannot recover the account); no social login.
- Security outcomes: sessions expire, logging out ends them, passwords are stored hashed.
- Plan items: US-001 (8 pts, backend-agent), US-002 (3 pts, backend-agent), US-003 (2 pts, backend-agent). Story points total 13.
- Tasks exist only for US-001: scaffold app and PostgreSQL connection (devops-agent); migrations for users and sessions tables (backend-agent); POST /auth/signup (backend-agent); sign-up form in the SPA (frontend-agent).
- Conflict to resolve: task US-001-T1 says 'Scaffold FastAPI app', while EPIC-006 says the stack is Next.js with TypeScript. See EPIC-006 for both versions.

**Related:** US-001, US-002, US-003

### EPIC-002 · approved · source: planning:EPIC-002

A public board anyone can view without logging in. Ideas are ranked by vote count, highest first, and the list is paginated.

- Goal: public, ranked, paginated browsing of ideas.
- Assumptions: ties are broken by newest first; the list is paginated; authors cannot edit or delete ideas; there is no admin or moderation UI.
- Plan items: US-004 (5 pts), US-005 (2 pts), US-006 (1 pt), US-007 (3 pts), all backend-agent. Story points total 11.

**Related:** US-004, US-005, US-006, US-007

### EPIC-003 · approved · source: planning:EPIC-003

Logged-in users post ideas made of a title and a short description. Posted ideas are permanent for their authors in v1.

- Goal: let logged-in users contribute ideas.
- Assumptions: title about 100 characters at most; description about 500 characters at most; no editing or deleting by authors in v1; no admin or moderation UI.
- Plan items: US-008 (5 pts, backend-agent), US-009 (2 pts, backend-agent). Story points total 7.

**Related:** US-008, US-009

### EPIC-004 · approved · source: planning:EPIC-004

Logged-in users upvote ideas, with one vote per user per idea enforced by a database uniqueness rule. Voting is upvote-only.

- Goal: let logged-in users upvote ideas without inflating counts.
- Assumptions: only logged-in users can vote and visitors are prompted to log in; no un-voting and no downvotes; users may vote on their own ideas.
- Uniqueness: a database rule on user and idea enforces one vote per user per idea, so it holds under simultaneous requests.
- Plan items: US-010 (5 pts, backend-agent), US-011 (3 pts, backend-agent), US-012 (2 pts, frontend-agent), US-013 (1 pt, frontend-agent). Story points total 11.

**Related:** US-010, US-011, US-012, US-013

### EPIC-005 · approved · source: planning:EPIC-005

Basic rate limiting on signup, login, posting and voting, plus basic protection of account data.

- Goal: limit abuse and protect user data.
- Assumptions: rate limiting covers signup, login, posting and voting; thresholds are set at build time and should be easy to change; no CAPTCHA, email verification or moderation tooling in v1.
- Plan items: US-014 (5 pts, backend-agent), US-015 (3 pts, security-agent). Story points total 8.

**Related:** US-014, US-015

### EPIC-006 · approved · source: planning:EPIC-006

A short setup guide and a short usage guide for the board. The epic also states the technology stack, which conflicts with the plan tasks.

- Goal: let developers or operators run and deploy the board, and let new members learn to use it.
- Stack per epic: Next.js with TypeScript and PostgreSQL on a managed host; no external services or API keys; no cache.
- Guide rule: any secret values in the guide appear only as angle-bracket placeholders.
- Plan items: US-016 (2 pts, devops-agent), US-017 (1 pt, frontend-agent). Story points total 3.
- Conflict, version A (epic text): Next.js with TypeScript.
- Conflict, version B (plan tasks under US-001): 'Scaffold FastAPI app and PostgreSQL connection', 'POST /auth/signup' and 'sign-up form in the SPA'.
- No decision between the two is stated in the input.

**Related:** US-016, US-017

### SPRINT-1 · approved · source: plan:SPRINT-1

Sprint 1 covers the foundation and accounts: app skeleton, sign up, log in, log out, and a public board that lists ideas. Capacity is 20.

- Goal: Foundation and accounts: app skeleton, sign up, log in, log out, and a public board that lists ideas.
- Capacity: 20.
- Related stories are inferred from the sprint goal; the plan does not list explicit story-to-sprint assignments. Estimates for the inferred stories: US-001 (8), US-002 (3), US-003 (2), US-004 (5) = 18 pts.
- Note: the skeleton task for this sprint is described as FastAPI (US-001-T1), which conflicts with the Next.js stack in EPIC-006.

**Related:** EPIC-001, US-001, US-002, US-003, US-004

### SPRINT-2 · approved · source: plan:SPRINT-2

Sprint 2 covers the core loop: posting ideas, one vote per user per idea, and a ranked, paginated board with vote counts. Capacity is 20.

- Goal: Core loop: post ideas, vote once per user per idea, ranked and paginated board with vote counts.
- Capacity: 20.
- Related stories are inferred from the sprint goal; the plan does not list explicit story-to-sprint assignments. Estimates for the inferred stories: US-005 (2), US-006 (1), US-007 (3), US-008 (5), US-010 (5), US-011 (3) = 19 pts.

**Related:** EPIC-002, EPIC-003, EPIC-004, US-005, US-006, US-007, US-008, US-010, US-011

### SPRINT-3 · approved · source: plan:SPRINT-3

Sprint 3 covers hardening and docs: permanence rules, login prompt, upvote-only UI, rate limiting, data protection, and the setup and usage guides. Capacity is 20.

- Goal: Hardening and docs: permanence rules, login prompt, upvote-only UI, rate limiting, data protection, setup and usage guides.
- Capacity: 20.
- Related stories are inferred from the sprint goal; the plan does not list explicit story-to-sprint assignments. Estimates for the inferred stories: US-009 (2), US-012 (2), US-013 (1), US-014 (5), US-015 (3), US-016 (2), US-017 (1) = 16 pts.

**Related:** EPIC-003, EPIC-004, EPIC-005, EPIC-006, US-009, US-012, US-013, US-014, US-015, US-016, US-017
<!-- sdlc:auto:end narrative -->
