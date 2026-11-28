# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: plan:EPIC-001

Open sign-up with email and password, log in and log out.

- Assumptions: one account per email; no email verification and no password reset in v1 (a user who forgets their password cannot recover the account); no social login.
- Session security is stated as outcomes (sessions expire, logging out ends them, passwords stored hashed); the mechanism is left to the build.

**Related:** US-001, US-002, US-003, REQ-FR-ACCOUNTS

### EPIC-002 · approved · source: plan:EPIC-002

A public board that anyone can view without logging in, with ideas ranked by votes.

- Ranking is by vote count, highest first.
- Ties are broken by newest first (assumption).
- The list is paginated (assumption).
- Authors cannot edit or delete ideas, and there is no admin or moderation UI.

**Related:** US-004, US-005, US-006, US-007, REQ-FR-BOARD

### EPIC-003 · approved · source: plan:EPIC-003

Logged-in users post ideas made of a title and a short description.

- Assumptions: title limited to about 100 characters and description to about 500.
- Once posted, ideas cannot be edited or deleted by their authors in v1.
- There is no admin or moderation UI.

**Related:** US-008, US-009, REQ-FR-POSTING

### EPIC-004 · approved · source: plan:EPIC-004

Logged-in users upvote ideas, with one vote per user per idea.

- Only logged-in users can vote; visitors are prompted to log in.
- Upvote only: no un-voting and no downvotes.
- Users may vote on their own ideas.
- One vote per user per idea is enforced by a database uniqueness rule on user and idea, so it holds under simultaneous requests.

**Related:** US-010, US-011, US-012, US-013, REQ-FR-VOTING

### EPIC-005 · approved · source: plan:EPIC-005

Basic rate limiting against abuse on sign-up, login, posting and voting, plus basic data protection.

- Rate limiting is an assumption.
- Thresholds are to be set at build time and should be easy to change.
- No CAPTCHA, email verification or moderation tooling in v1.

**Related:** US-014, US-015, REQ-FR-ABUSE

### EPIC-006 · approved · source: plan:EPIC-006

A short guide for running and using the app. Its stated technology stack conflicts with the approved requirements.

- Goal: short setup and usage guides.
- No external services or API keys are needed, and no cache is used.
- Any secret values appear only as angle-bracket placeholders.
- CONFLICT on the stack:
  - The plan states: Next.js with TypeScript and PostgreSQL on a managed host.
  - The approved requirements state: FastAPI 0.115 backend, React 19 frontend, PostgreSQL 16 database, hosted on AWS.
  - The requirements say to design against exactly their stack and not substitute. The plan text has not been reconciled with this in the input.

**Related:** US-016, US-017, REQ-FR-GUIDES, REQ-STACK
<!-- sdlc:auto:end narrative -->
