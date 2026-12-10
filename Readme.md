# Open Vetting

Skills screening for hiring teams. A recruiter describes the role and the skills,
Gemini drafts practical multiple-choice questions **with an answer key**, the team
reviews and publishes, and candidates take the test from a link. Scores are marked
deterministically against the stored key, candidates move through a shared hiring
pipeline, and analytics show where applicants struggle.

![CI](https://github.com/Ansar54/open_vetting/actions/workflows/ci.yml/badge.svg)

**Try it:** `docker compose up --build`, open http://localhost:3000 and press
**Explore the live demo**. That signs you in to a seeded team with 4 tests and 32 candidates.

| Dashboard | Candidate review |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Candidate](docs/screenshots/candidate.png) |
| **Per-question analytics** | **Taking a test (mobile)** |
| ![Analytics](docs/screenshots/analytics.png) | ![Take a test](docs/screenshots/take-test-mobile.png) |

## Features

**For hiring teams**
- Teams with owner, admin and member roles; teammates join through single-use, expiring invite links
- AI-written questions (role, seniority, skills), editable, with explanations; a shared question library
- Publish a test, share one link, close it when you're done
- Hiring pipeline: to review, shortlisted, interviewing, hired, rejected, with threaded team notes
- Analytics: completion and pass rates, score distribution, 30-day submissions, accuracy by skill,
  and per-question difficulty with the spread of chosen options to catch ambiguous questions
- Activity signals (tab switches, pastes, time per question) shown as interview context, never used to change a score

**For candidates**
- One link, autosaved answers, resume after closing the tab, server-enforced time limit
- Score, per-skill breakdown and written feedback right after submitting
- The answer key never reaches the browser

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages| W[Next.js 16 web]
  B -->|/api/* same origin| W
  W -->|rewrite| A[FastAPI]
  A --> P[(PostgreSQL 16)]
  A -->|structured JSON| G[Gemini API]
```

- **Same-origin API.** The browser only talks to the Next.js origin; `/api/*` is proxied to
  FastAPI, so the session cookie is first-party (`httpOnly`, `SameSite=Lax`) and no CORS is needed.
- **Deterministic scoring.** Gemini returns questions validated against a Pydantic schema. The
  correct option is stored server-side; scoring is a pure function over the stored key
  (`app/services/scoring.py`), and AI only writes the feedback text afterwards.
- **Multi-tenant by organization.** Every recruiter query is scoped to the caller's
  `org_id`; candidates can only reach their own attempts.
- **Analytics in SQL.** Aggregates (histograms, medians via `percentile_cont`, per-skill
  accuracy, option distributions) are computed in Postgres, not in Python loops.
- **Offline mode.** Without `GEMINI_API_KEY` a deterministic generator stands in, so the app,
  tests and CI run with no external calls.

```mermaid
erDiagram
  ORGANIZATION ||--o{ USER : "recruiters"
  ORGANIZATION ||--o{ ASSESSMENT : owns
  ORGANIZATION ||--o{ LIBRARY_QUESTION : owns
  ORGANIZATION ||--o{ TEAM_INVITE : issues
  ASSESSMENT ||--o{ QUESTION : has
  ASSESSMENT ||--o{ ATTEMPT : receives
  USER ||--o{ ATTEMPT : "candidate takes"
  ATTEMPT ||--o{ ANSWER : records
  ATTEMPT ||--o{ NOTE : "team notes"
```

## Stack

| Layer    | Tech |
|----------|------|
| API      | FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16 |
| Auth     | Argon2id hashing, JWT in an httpOnly cookie, login rate limiting, org roles |
| AI       | Google Gemini (`gemini-3.8-flash` by default) via `google-genai`, JSON schema output |
| Web      | Next.js 16 (App Router), React 19, Tailwind CSS 4, hand-built SVG charts |
| Testing  | pytest on real Postgres, Playwright end-to-end, ruff, ESLint, TypeScript |
| Ops      | Docker images for both apps, Docker Compose, GitHub Actions, request-id access logs |

## Run locally

### Everything in Docker

```bash
cp backend/.env.example .env            # optional: add GEMINI_API_KEY
docker compose up --build
# open http://localhost:3000
```

Without `GEMINI_API_KEY` the API uses an offline sample-question generator, so
the whole flow works with no API key.

### Without Docker

```bash
# Postgres 16 running locally with a database "openvetting"
cd backend
cp .env.example .env
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload       # http://localhost:8000/docs

cd ../frontend
npm install
npm run dev                                # http://localhost:3000
```

### Tests

```bash
cd backend && uv run pytest            # needs a Postgres DB "openvetting_test"
cd frontend && npm run lint && npm run typecheck && npm run build
# End to end: start the API with DEMO_MODE=true LLM_PROVIDER=fake, and the web app, then
cd e2e && npm ci && npx playwright install chromium && npx playwright test
```

## Configuration (API)

| Variable | Default | Notes |
|----------|---------|-------|
| `DATABASE_URL` | local Postgres | `postgres://` URLs from hosts are accepted |
| `JWT_SECRET` | dev value | **Required** in production (32+ chars) |
| `ENVIRONMENT` | `development` | `production` hides `/docs` and enforces the secret |
| `COOKIE_SECURE` | `false` | Set `true` behind HTTPS |
| `GEMINI_API_KEY` | empty | Empty means offline sample generator |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Any Gemini model that supports JSON schema output |
| `LLM_PROVIDER` | `auto` | `auto`, `gemini` or `fake` |
| `DEMO_MODE` | `false` | Seeds the sample team and enables one-click demo sign-in |

The web app needs one build-time variable: `API_URL`, the API's base URL.

## Deploy (free tiers)

1. **Database:** create a free Postgres on [Neon](https://neon.tech) and copy the connection string.
2. **API:** on [Render](https://render.com), "New Blueprint" from this repo (uses `render.yaml`).
   Set `DATABASE_URL`, `GEMINI_API_KEY`, and `CORS_ORIGINS` (e.g. `["https://your-app.vercel.app"]`).
   Migrations run on start.
3. **Web:** on [Vercel](https://vercel.com), import the repo with root directory `frontend`
   and set `API_URL` to the Render URL.

## Project layout

```
backend/   FastAPI app, Alembic migrations, seed data, tests
frontend/  Next.js app
e2e/       Playwright end-to-end tests
docs/      Screenshots
.github/   CI workflow
```

## Author

Ansar Ul Haq · [LinkedIn](https://www.linkedin.com/in/ansar-ul-haq-a455b0241/)
