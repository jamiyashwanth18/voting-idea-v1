# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-STACK · approved · source: requirements:technology-stack

The product owner approved a fixed technology stack: FastAPI backend, React frontend and PostgreSQL database. Design must use exactly these and not substitute others.

- Backend: FastAPI 0.115 (Python).
  - Covers hashed-password sign-up and log-in, secure HTTP-only cookie sessions, posting ideas, voting and rate limiting on sign-up, log-in, posting and voting.
  - Its automatic input validation enforces the 100-character title and 500-character description limits.
  - Changed from the original plan of a TypeScript full-stack app, because FastAPI is the only backend option available.
- Frontend: React 19.
  - Screens: public list sorted by votes, sign up and log in, post-an-idea form, upvote button.
  - Changed from the originally planned Next.js, which is not a buildable option on this platform. React is the closest available option.
- Database: PostgreSQL 16 (matches the original plan).
  - A unique rule on (user, idea) in the votes table guarantees one vote per person per idea, even with double-clicks or concurrent requests.
  - Sorting by vote count, newest first on ties, and pagination are routine queries at hundreds to thousands of users.

**Related:** REQ-SERVICES, NFR-009, NFR-011

### REQ-SERVICES · approved · source: requirements:technology-stack

AWS is the approved cloud and hosts the API, the React site and a managed PostgreSQL database. No cache and no external services or API keys are needed.

- Cloud: AWS, the only cloud option available. It fits the 'managed host' assumption.
- Managed PostgreSQL (RDS) with automatic backups.
- AWS can host both the API and the React site.
- A few thousand users fits a small, low-cost setup, which suits the $500 budget.
- Cache: none. The suggested Redis was removed from the stack.
- No external services or API keys are needed (stated for the setup guide).

**Related:** REQ-STACK, NFR-013, NFR-014

### REQ-SCOPE · approved · source: requirements:scope

Delivery scope is lightweight (requirements version 1). The scope covers a public ranked idea board with sign-up, posting and upvoting, and a basic setup and usage guide.

In scope:
- Public idea board, viewable without logging in.
- Ideas ranked by vote count, highest first; newest first for ties.
- Vote count shown on each idea.
- Email and password sign-up; log in and log out.
- Idea posting with title and short description.
- Upvoting by logged-in users; one vote per user per idea.
- Login prompt for visitors who try to vote.
- Basic setup and usage guide.

Rules and assumptions:
- Only logged-in users can vote.
- Upvote only: no un-voting, no downvotes.
- Users may vote on their own ideas.
- Ideas cannot be edited or deleted by their authors.
- Title limited to about 100 characters, description to about 500.
- One account per email address.
- No email verification and no password reset in v1.

Out of scope (do not design or build):
- Comments.
- Downvotes.
- Social login.
- Admin moderation.
- Email notifications.
- Native mobile apps.
- Cache (the suggested Redis was removed).

**Related:** REQ-STACK, REQ-SERVICES

### REQ-FR-ACCOUNTS · approved · source: requirements:functional:sign-in-and-accounts

Visitors sign up with email and password, log in and log out. Personal details are protected.

- Sign up with email:
  - A visitor creates an account with an email and a password.
  - No email check is needed.
  - The same email in any letter case cannot be used twice.
  - Invalid details give a clear message.
- Log in:
  - A registered user logs in with email and password, and the screen shows they are logged in.
  - A wrong password or unknown email gives a general message.
  - Sessions run out after a set time.
- Log out:
  - A logged-in user can log out.
  - The screen then shows the logged-out state.
  - Posting or voting is refused until they log in again.
- Protect personal details:
  - Passwords are kept only in hashed form.
  - Other people's emails are never shown.
  - A session stops working once its account is deactivated or removed.

**Related:** NFR-001, NFR-002, NFR-003, NFR-004, NFR-006, NFR-011, NFR-012

### REQ-FR-BOARD · approved · source: requirements:functional:idea-board

Anyone can browse a public, vote-ranked, paginated board of ideas without logging in.

- Browse ideas publicly:
  - Anyone can open the board without logging in.
  - They see each idea's title, short description and vote count.
  - An empty board invites people to post the first idea.
- Rank ideas by votes:
  - Ideas are listed from most votes to fewest.
  - Ideas with equal votes show newest first.
  - A reload shows new votes and updated positions.
- Show vote counts:
  - Each idea shows its vote count, starting at 0.
  - The number equals the count of different users who voted for it.
- Page through ideas:
  - The board shows one page at a time with a way to reach the next page.
  - The order carries on across pages with nothing repeated or skipped.

**Related:** NFR-010

### REQ-FR-POSTING · approved · source: requirements:functional:posting-ideas

Logged-in users post ideas with a title and description. Posted ideas are permanent for their authors.

- Post an idea:
  - A logged-in user posts an idea with a title of up to 100 characters and a description of up to 500.
  - It appears with 0 votes under their account.
  - Bad input is rejected with a message and the text is kept.
- Ideas are permanent:
  - Authors see no edit or delete controls on their ideas.
  - Any direct attempt to edit or delete is refused.

**Related:** NFR-005, NFR-011, NFR-012

### REQ-FR-VOTING · approved · source: requirements:functional:voting

Logged-in users upvote ideas once each. Visitors are prompted to log in, and no un-voting or downvoting exists.

- Upvote an idea:
  - A logged-in user can upvote any idea, including their own.
  - The count goes up by one and the idea shows they have voted.
  - A repeat vote is refused and shows they already voted.
- One vote per person:
  - The database allows only one vote per user per idea, however the vote is sent.
  - A user can still vote on many different ideas.
- Prompt visitors to log in:
  - A visitor who tries to vote or post is asked to log in or sign up, and nothing is recorded.
  - After logging in they return to the board and can vote.
- Upvote only:
  - There is an upvote control only.
  - No control removes a vote and no downvote control exists.

**Related:** NFR-005, NFR-009

### REQ-FR-ABUSE · approved · source: requirements:functional:abuse-protection

Rapid repeated attempts to sign up, log in, post or vote are refused with a try-again-later message.

- Limit rapid requests:
  - Too many quick attempts to sign up, log in, post or vote are refused with a try-again-later message.
  - The user can act again after the waiting period.
  - Normal use is not affected.

**Related:** NFR-007, NFR-008

### REQ-FR-GUIDES · approved · source: requirements:functional:guides

Two short guides are required: one for setting up the app and one for using it.

- Setup guide:
  - Explains how to configure the app, create the database tables and start it.
  - Secrets are shown only as placeholders.
  - States that no outside services, keys or cache are needed.
- Usage guide:
  - Explains how to sign up, log in and out, post, and vote.
  - States the title and description limits and the one-vote rule.
  - Says ideas cannot be edited or deleted and that there is no password reset.

**Related:** NFR-013

### NFR-001 · approved · source: requirements:NFR-001

[security] Passwords are stored only as hashes.

- A password must never be stored, logged or shown as plain text.
- This holds even when the database is read directly.

**Related:** REQ-FR-ACCOUNTS

### NFR-002 · approved · source: requirements:NFR-002

[security] Sessions expire at their maximum lifetime and end on log out.

- After expiry or log out, posting or voting must be refused until the user logs in again.
- This applies when an earlier request is repeated.
- This applies when the browser back button is used.

**Related:** REQ-FR-ACCOUNTS

### NFR-003 · approved · source: requirements:NFR-003

[security] Removed or deactivated accounts lose access.

- If the operator deactivates an account or removes it from the database, any earlier session for that account must stop being accepted.

**Related:** REQ-FR-ACCOUNTS

### NFR-004 · approved · source: requirements:NFR-004

[security] Login errors do not reveal whether an account exists.

- A failed login must show one generic message.
- The message must not reveal whether the email address has an account.

**Related:** REQ-FR-ACCOUNTS

### NFR-005 · approved · source: requirements:NFR-005

[security] Posting and voting require login, enforced on the server.

- Posting an idea and voting must be refused when the person is not logged in, even if the request is sent directly rather than through the screens.
- Editing or deleting an idea by a direct request must also be refused and leave the idea unchanged.

**Related:** REQ-FR-POSTING, REQ-FR-VOTING

### NFR-006 · approved · source: requirements:NFR-006

[privacy] Personal data is never shown to other users.

- Other users' email addresses and password data must never appear on any page or response shown to visitors or other users.
- Only basic personal-data handling is needed, with no region-specific compliance work.

**Related:** REQ-FR-ACCOUNTS

### NFR-007 · approved · source: requirements:NFR-007

[security] Rate limiting applies to sign-up, login, posting and voting.

- Repeated rapid attempts must be refused with a message to try again later, and nothing must be created.
- The client must be able to act again once the limit window has passed.
- Normal human use must not be limited.
- The thresholds must be easy to change.

**Related:** REQ-FR-ABUSE, NFR-008

### NFR-008 · approved · source: requirements:NFR-008

[maintainability] Rate limit thresholds are set in configuration.

- The operator must be able to change the thresholds without rewriting the app.

**Related:** NFR-007, REQ-FR-ABUSE

### NFR-009 · approved · source: requirements:NFR-009

[scalability] The database enforces one vote per user per idea, even under simultaneous requests.

- The count rises by at most 1 even with double-clicks, repeated clicks or simultaneous requests.
- Vote counts cannot be inflated by any route.

**Related:** REQ-FR-VOTING, REQ-STACK

### NFR-010 · approved · source: requirements:NFR-010

[scalability] The board stays fast as ideas grow into the thousands.

- The board must load in pages.
- Ranking must stay continuous across pages, with no idea repeated or skipped.
- The audience is hundreds to thousands of users.

**Related:** REQ-FR-BOARD

### NFR-011 · approved · source: requirements:NFR-011

[compliance] Input limits apply to ideas and sign-up and are enforced by the server.

- Target: title up to 100 characters; description up to 500 characters.
- Empty fields, invalid email formats and too-short passwords must be rejected with a message saying what to correct.
- Checks must be enforced by the server, not only on the screen.

**Related:** REQ-FR-POSTING, REQ-FR-ACCOUNTS

### NFR-012 · approved · source: requirements:NFR-012

[usability] Rejected forms give clear feedback and keep the user's input.

- The user must see a clear message about which field to fix.
- Posted idea text must be kept in the form so it is not lost.

**Related:** REQ-FR-POSTING, REQ-FR-ACCOUNTS

### NFR-013 · approved · source: requirements:NFR-013

[maintainability] The setup guide uses placeholders and needs no external services.

- A developer must be able to configure, create the database tables and start the app from a fresh checkout and a PostgreSQL database.
- Secrets and connection strings must appear only as angle-bracket placeholders.
- The guide must state that no external services, API keys or cache are needed.

**Related:** REQ-FR-GUIDES, REQ-SERVICES

### NFR-014 · approved · source: requirements:NFR-014

[availability] The managed database should have automatic backups.

- Use the automatic backups offered by the chosen hosting, so that ideas, votes and accounts can be recovered.
- No uptime target was stated.

**Related:** REQ-SERVICES
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-11-28

**Capabilities in scope:** Public idea board, viewable without logging in, Ideas ranked by vote count, highest first, Newest-first ordering for tied ideas, Vote count shown on each idea, Email and password sign-up, Log in and log out, Idea posting with title and short description, Upvoting by logged-in users, One vote per user per idea, Login prompt for visitors who try to vote, Basic setup and usage guide, Only logged-in users can vote, Upvote only: no un-voting, no downvotes, Users may vote on their own ideas, Ideas cannot be edited or deleted by their authors, Title limited to about 100 characters, description to about 500, One account per email address, No email verification and no password reset in v1

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | FastAPI | Your plan was a TypeScript full-stack app, but the only backend option available here is FastAPI (Python), so I changed it to that. It covers what you need: sign up and log in with hashed passwords, secure HTTP-only cookie sessions, posting ideas, voting, and rate limiting on signup, login, posting and voting. Its automatic input validation also enforces the 100-character title and 500-character description limits. |
| cloud | AWS | AWS is the only cloud option available, and it fits your 'managed host' assumption. It offers a managed PostgreSQL database (RDS) with automatic backups, and it can host both the API and the React site. A few thousand users is well inside a small, low-cost setup, which suits your $500 budget. |
| database | PostgreSQL | This matches your plan. A unique rule on (user, idea) in the votes table guarantees one vote per person per idea, even if someone double-clicks or sends many requests at once. Sorting by vote count, with newest first on ties, and paginating the list are routine queries at hundreds to thousands of users. |
| frontend | React | The board is a few simple screens: a public list sorted by votes, sign up and log in, a post-an-idea form and an upvote button. React handles that well. Your plan named Next.js, which is built on React, but Next.js is not on the list this platform can build. React is the closest available option, so I changed it to React. |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Accounts and sign-in

Open sign-up with email and password, log in and log out. Assumptions: one account per email address; no email verification and no password reset in v1 (a user who forgets their password cannot recover the account in this version); no social login. Session security is stated as outcomes (sessions expire, logging out ends them, passwords stored hashed); the mechanism is left to the build.

### US-001: Sign up with email and password

**Priority:** critical

> As a visitor, I want to create an account with my email and a password, so that I can post ideas and vote.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | I am a visitor and no account exists for my email | I submit a valid email address and a password that meets the stated password rules | an account is created and I am logged in, or directed to log in, without needing to verify my email |
| AC-002 | an account already exists for an email address | I try to sign up with that same email (in any letter case) | no second account is created and I see a clear message that the email is already in use |
| AC-003 | I am on the sign-up form | I submit an invalid email format, an empty field or a password that is too short | the account is not created and I see a message saying what to correct |
| AC-004 | an account has been created | the stored data is inspected | the password is stored only in hashed form and is never stored or shown as plain text |

### US-002: Log in

**Priority:** critical

> As a registered user, I want to log in with my email and password, so that I can post ideas and vote.

| ID | Given | When | Then |
|---|---|---|---|
| AC-005 | I have an account | I submit my correct email and password | I am logged in and the interface shows that I am logged in |
| AC-006 | I am on the login form | I submit a wrong password or an unknown email | I am not logged in and see a generic message that does not reveal whether the email exists |
| AC-007 | I am logged in | my session reaches its maximum lifetime | I am treated as logged out and must log in again before posting or voting |

### US-003: Log out

**Priority:** high

> As a logged-in user, I want to log out, so that nobody else using my device can act as me.

| ID | Given | When | Then |
|---|---|---|---|
| AC-008 | I am logged in | I choose log out | my session ends and the interface shows the logged-out state |
| AC-009 | I have logged out | I try to post an idea or vote, including by going back in the browser or repeating an earlier request | the action is rejected and I am asked to log in |

## EPIC-002: Public idea board

A public board that anyone can view without logging in. Ideas are ranked by vote count, highest first, with ties broken by newest first (assumption). The list is paginated (assumption). Ideas cannot be edited or deleted by their authors, and there is no admin or moderation UI.

### US-004: View ideas without logging in

**Priority:** critical

> As a visitor, I want to see the list of ideas without an account, so that I can browse what the community is proposing before deciding to join.

| ID | Given | When | Then |
|---|---|---|---|
| AC-010 | I am not logged in | I open the board | I see ideas with title, short description and vote count, without being asked to log in |
| AC-011 | no ideas have been posted | I open the board | I see an empty-state message inviting users to post the first idea |

### US-005: Ideas ranked by votes, highest first

**Priority:** critical

> As a visitor or user, I want ideas ordered by vote count with the highest first, so that the most popular ideas are easy to find.

| ID | Given | When | Then |
|---|---|---|---|
| AC-012 | ideas with different vote counts exist | I view the board | they are ordered from the highest vote count to the lowest |
| AC-013 | two or more ideas have the same vote count | I view the board | the most recently posted of those ideas appears first |
| AC-014 | an idea receives a vote | I reload the board | its vote count and position reflect the new vote |

### US-006: Vote count shown on each idea

**Priority:** high

> As a visitor or user, I want to see the number of votes on every idea, so that I can judge its popularity.

| ID | Given | When | Then |
|---|---|---|---|
| AC-015 | an idea has zero votes | I view it on the board | its vote count is shown as 0 |
| AC-016 | an idea has received votes | I view it on the board | the displayed count equals the number of distinct users who voted for it |

### US-007: Paginated list

**Priority:** medium

> As a visitor or user, I want the board to load in pages, so that it stays fast as ideas grow into the thousands.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | there are more ideas than fit on one page | I open the board | only the first page is shown, with a way to move to the next page |
| AC-018 | I move between pages | I view each page | the ranking order is continuous across pages with no idea repeated or skipped |

## EPIC-003: Posting ideas

Logged-in users post ideas made of a title and a short description. Assumptions: title limited to about 100 characters and description to about 500; once posted, ideas cannot be edited or deleted by their authors in v1, and there is no admin or moderation UI.

### US-008: Post an idea

**Priority:** critical

> As a logged-in user, I want to post an idea with a title and a short description, so that the community can see it and vote on it.

| ID | Given | When | Then |
|---|---|---|---|
| AC-019 | I am logged in | I submit a non-empty title of up to 100 characters and a non-empty description of up to 500 characters | the idea appears on the board with 0 votes and is attributed to my account |
| AC-020 | I am logged in | I submit a title over 100 characters, a description over 500 characters, or an empty title or description | the idea is not created and I see a message explaining which field to fix, with my input preserved |
| AC-021 | I am not logged in | I try to post an idea, including by sending the request directly | no idea is created and I am prompted to log in |

### US-009: No editing or deleting by authors

**Priority:** low

> As a product owner, I want posted ideas to be permanent for their authors in v1, so that votes always refer to the idea as it was voted on and v1 stays simple.

| ID | Given | When | Then |
|---|---|---|---|
| AC-022 | I am logged in and have posted an idea | I view my idea | no edit or delete control is offered |
| AC-023 | I am logged in | I try to edit or delete an idea by sending a request directly | the request is rejected and the idea is unchanged |

## EPIC-004: Voting

Logged-in users upvote ideas. Assumptions: only logged-in users can vote and visitors are prompted to log in; upvote only, with no un-voting and no downvotes; users may vote on their own ideas; one vote per user per idea, enforced by a database uniqueness rule on user and idea so it holds even under simultaneous requests.

### US-010: Upvote an idea

**Priority:** critical

> As a logged-in user, I want to upvote an idea, so that I can show support and push it up the ranking.

| ID | Given | When | Then |
|---|---|---|---|
| AC-024 | I am logged in and have not voted on an idea | I upvote it | its vote count increases by exactly 1 and the idea shows that I have voted |
| AC-025 | I am logged in and authored an idea | I upvote my own idea | the vote is accepted and counted like any other |
| AC-026 | I have already voted on an idea | I try to vote on it again, including by repeated clicks or simultaneous requests | the count increases by at most 1 in total and I am shown that I have already voted |

### US-011: One vote per user per idea enforced by the database

**Priority:** critical

> As a product owner, I want the uniqueness of a user's vote on an idea to be enforced at the data level, so that the vote counts cannot be inflated by any path.

| ID | Given | When | Then |
|---|---|---|---|
| AC-027 | a vote by a user on an idea is already stored | a second vote for the same user and idea is attempted by any means | the database rejects it and the stored vote count for that idea is unchanged |
| AC-028 | one user votes on several different ideas | each vote is submitted | every vote is stored, one per idea |

### US-012: Login prompt for visitors who try to vote

**Priority:** high

> As a visitor, I want to be prompted to log in when I try to vote, so that I know what I need to do to take part.

| ID | Given | When | Then |
|---|---|---|---|
| AC-029 | I am not logged in | I try to upvote an idea | no vote is recorded and I am prompted to log in or sign up |
| AC-030 | I was prompted to log in after trying to vote | I complete login | I return to the board and can vote |

### US-013: No un-voting or downvoting

**Priority:** low

> As a product owner, I want votes to be upvote-only and permanent in v1, so that ranking stays simple and downvotes remain out of scope.

| ID | Given | When | Then |
|---|---|---|---|
| AC-031 | I have voted on an idea | I view it | no control to remove my vote is offered |
| AC-032 | I view any idea | I look at the available voting controls | there is an upvote control only and no downvote control |

## EPIC-005: Abuse protection

Basic rate limiting against abuse on signup, login, posting and voting (assumption). Specific thresholds are to be set at build time and should be easy to change. No CAPTCHA, email verification or moderation tooling in v1.

### US-014: Rate limiting on sensitive actions

**Priority:** high

> As a site operator, I want repeated rapid requests to sign up, log in, post ideas and vote to be limited, so that bots and abusers cannot flood the board or guess passwords.

| ID | Given | When | Then |
|---|---|---|---|
| AC-033 | a client has exceeded the allowed number of attempts for signup, login, posting or voting within the limit window | it makes another attempt | the attempt is refused with a message that says to try again later, and no account, idea or vote is created |
| AC-034 | a client has been rate limited | the limit window has passed | it can perform the action again |
| AC-035 | a legitimate user acts at normal human pace | they sign up, log in, post or vote | they are not rate limited |

### US-015: Account and data protection basics

**Priority:** high

> As a user, I want my personal data to be handled with basic care, so that my email and password are not exposed.

| ID | Given | When | Then |
|---|---|---|---|
| AC-036 | any page or response of the app is viewed | I inspect what is shown to visitors | other users' email addresses and password data are never displayed |
| AC-037 | an account's password is stored | the database content is read | only a hashed password is present |
| AC-038 | a user deactivates or is removed from the database by the operator | their earlier session is used again | it is no longer accepted |

## EPIC-006: Setup and usage guide

A short guide for running and using the app. The stack is Next.js with TypeScript and PostgreSQL on a managed host; no external services or API keys are needed, and no cache is used. Any secret values in the guide appear only as angle-bracket placeholders.

### US-016: Setup guide

**Priority:** medium

> As a developer or site operator, I want a basic setup guide, so that I can run and deploy the board myself.

| ID | Given | When | Then |
|---|---|---|---|
| AC-039 | I have a fresh checkout and a PostgreSQL database | I follow the guide | I can configure the required settings, create the database tables and start the app so the board loads |
| AC-040 | the guide lists configuration values | a secret or connection string is shown | it is a placeholder in angle brackets and not a real value |
| AC-041 | I read the guide | I look for external requirements | it states that no external services, API keys or cache are needed |

### US-017: Usage guide

**Priority:** low

> As a new community member, I want short instructions on using the board, so that I know how to sign up, post and vote.

| ID | Given | When | Then |
|---|---|---|---|
| AC-042 | I read the usage guide | I look for the key rules | it explains sign-up, logging in and out, posting limits (100-character title, 500-character description), one vote per idea, and that ideas cannot be edited or deleted and there is no password reset in this version |
<!-- sdlc:auto:end epics -->
