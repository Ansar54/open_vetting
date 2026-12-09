# Open Vetting

Role-specific screening tests for hiring. A recruiter describes the role and the
skills, Gemini drafts practical multiple-choice questions **with an answer key**,
the recruiter reviews and publishes, and candidates take the test from a link.
Scores are marked deterministically against the stored key and broken down by
skill; Gemini then writes short feedback for the candidate.

![CI](https://github.com/Ansar54/open_vetting/actions/workflows/ci.yml/badge.svg)

## Stack

| Layer    | Tech |
|----------|------|
| API      | FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16 |
| Auth     | Argon2id password hashing, JWT in an httpOnly SameSite cookie, login rate limiting |
| AI       | Google Gemini (`gemini-3.8-flash` by default) via `google-genai`, structured JSON output validated with Pydantic |
| Web      | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Quality  | pytest (28 tests on real Postgres), ruff, ESLint, TypeScript, GitHub Actions |
| Ops      | Dockerfiles for both apps, Docker Compose for local full stack |

```
browser ──► Next.js (web) ──/api/* rewrite──► FastAPI (api) ──► Postgres
                                                  └──────────► Gemini
```

The browser only ever talks to the Next.js origin; `/api/*` is proxied to FastAPI,
so the session cookie stays first-party and no CORS is needed.

## How it works

**Recruiter**
1. Create a test: title, role, seniority, skills, number of questions, optional time limit and pass mark.
2. Gemini writes the questions. Each has four options, the correct index, an explanation and a skill tag.
3. Edit, delete, add your own, or regenerate. Publish to get a candidate link.
4. See every candidate's score, per-skill breakdown and answer-by-answer review.

**Candidate**
1. Open the link, sign up or sign in, start.
2. Answers autosave; you can leave and resume. Time limits are enforced on the server.
3. Submit once and see your score, per-skill breakdown and written feedback.
   The answer key is never sent to the candidate's browser.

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
backend/   FastAPI app, Alembic migrations, tests
frontend/  Next.js app
.github/   CI workflow
```

## Author

Ansar Ul Haq · [LinkedIn](https://www.linkedin.com/in/ansar-ul-haq-a455b0241/)
