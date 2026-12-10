import os

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg://openvetting:openvetting@localhost:5432/openvetting_test",
)
os.environ["LLM_PROVIDER"] = "fake"
os.environ["GEMINI_API_KEY"] = ""

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.routers import auth as auth_router  # noqa: E402


@pytest.fixture(autouse=True)
def _db():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    auth_router._attempts.clear()
    yield


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


def _signup(client: TestClient, email: str, role: str, **extra) -> dict:
    if role == "recruiter" and "team_invite_token" not in extra:
        extra.setdefault("company_name", f"{email.split('@')[0]} Inc")
    r = client.post(
        "/api/auth/signup",
        json={
            **extra,
            "email": email,
            "full_name": email.split("@")[0],
            "password": "s3cret-pass",
            "role": role,
        },
    )
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture
def recruiter(client) -> dict:
    return _signup(client, "rec@example.com", "recruiter")


@pytest.fixture
def candidate(client) -> dict:
    return _signup(client, "cand@example.com", "candidate")


@pytest.fixture
def published(client, recruiter) -> dict:
    r = client.post(
        "/api/assessments",
        headers=recruiter,
        json={
            "title": "Backend screen",
            "job_role": "Backend Engineer",
            "skills": ["Python", "SQL"],
        },
    )
    aid = r.json()["id"]
    r = client.post(f"/api/assessments/{aid}/generate", headers=recruiter, json={"count": 4})
    assert r.status_code == 200, r.text
    r = client.patch(f"/api/assessments/{aid}", headers=recruiter, json={"status": "published"})
    assert r.status_code == 200
    return r.json()
