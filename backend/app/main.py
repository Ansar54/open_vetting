import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import get_settings
from app.db import SessionLocal, engine
from app.routers import analytics, assessments, attempts, auth, library, pipeline, team

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
access_log = logging.getLogger("app.access")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if get_settings().demo_mode:
        from app.seed import seed

        with SessionLocal() as db:
            seed(db)
    yield


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
        title="Open Vetting API",
        version="0.3.0",
        docs_url=None if s.is_production else "/docs",
        redoc_url=None,
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def request_log(request: Request, call_next):
        """Tag each request with an id and log method, path, status and duration."""
        rid = request.headers.get("x-request-id") or uuid.uuid4().hex[:16]
        start = time.perf_counter()
        response = await call_next(request)
        ms = (time.perf_counter() - start) * 1000
        response.headers["x-request-id"] = rid
        access_log.info(
            "rid=%s %s %s %s %.1fms",
            rid,
            request.method,
            request.url.path,
            response.status_code,
            ms,
        )
        return response

    for r in (
        auth.router,
        assessments.router,
        attempts.router,
        team.router,
        team.public,
        pipeline.router,
        library.router,
        analytics.router,
    ):
        app.include_router(r, prefix="/api")

    @app.get("/api/health", tags=["meta"])
    def health() -> dict:
        with engine.connect() as conn:
            conn.execute(text("select 1"))
        return {"status": "ok"}

    return app


app = create_app()
