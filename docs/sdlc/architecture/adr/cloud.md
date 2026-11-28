<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-11-28

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- Other managed hosts

## Decision Outcome

Chosen option: AWS, because RDS provides managed PostgreSQL 16 with automatic backups. S3 with CloudFront hosts the SPA and App Runner hosts the API on a separate origin, all within a small budget.

## Consequences

Several AWS services to configure, but each is managed and low-cost.
<!-- sdlc:auto:end adr -->