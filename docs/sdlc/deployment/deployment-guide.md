# Deployment Guide

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start how-it-deploys -->
Pushes to `main` run `.github/workflows/deploy.yml`, which builds the API image (if there is a backend) and deploys the SPA to AWS Amplify. Commits touching only `docs/sdlc/**` don't deploy. Deployments can also be started from the platform's Deployment tab.
<!-- sdlc:auto:end how-it-deploys -->

<!-- sdlc:auto:start environments -->
| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| web-frontend | Amazon S3 (private bucket) behind CloudFront | Static build of the React 19 SPA, VITE_API_BASE_URL set at build | CDN-managed, no servers | dev |
| api-service | AWS App Runner (container) on its own host and domain, separate from the SPA origin | Python container running FastAPI 0.115 under uvicorn | App Runner auto-scaling, 1 to 2 instances for MVP | dev |
| postgres-db | Amazon RDS for PostgreSQL 16 | db.t4g.micro or similar, single-AZ for dev, encrypted storage | Vertical resize, no read replicas for MVP | dev |
<!-- sdlc:auto:end environments -->

<!-- sdlc:auto:start live -->
**Frontend URL:** https://p8865637653ea.d3j61xaup4zgrx.amplifyapp.com

**Backend URL:** https://184-35-91-105.sslip.io/apps/8865637653ea/

**Database:** PostgreSQL · app

**Version:** 3c1a5a8c8636

**Commit:** `3c1a5a8`

**Finished:** 2026-11-30
<!-- sdlc:auto:end live -->

<!-- sdlc:auto:start topology -->
```mermaid
graph LR
  n_web_frontend["web-frontend<br/>Amazon S3 (private bucket) behind CloudFront"]
  n_api_service["api-service<br/>AWS App Runner (container) on its own host and domain, separate from the SPA origin"]
  n_postgres_db["postgres-db<br/>Amazon RDS for PostgreSQL 16"]
  n_web_frontend -->|"HTTPS (cross-origin, Bearer token, CORS)"| n_api_service
  n_api_service -->|"PostgreSQL over TLS (private network)"| n_postgres_db
```
<!-- sdlc:auto:end topology -->
