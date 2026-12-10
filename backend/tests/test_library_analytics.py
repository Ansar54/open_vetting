from app.db import SessionLocal
from app.seed import DEMO_EMAIL, seed
from tests.test_pipeline import _finish


def test_save_to_library_and_reuse(client, recruiter, published):
    detail = client.get(f"/api/assessments/{published['id']}", headers=recruiter).json()
    qid = detail["questions"][0]["id"]
    url = f"/api/assessments/{published['id']}/questions/{qid}/save-to-library"
    first = client.post(url, headers=recruiter).json()
    again = client.post(url, headers=recruiter).json()
    assert first["id"] == again["id"]  # no duplicates

    new = client.post(
        "/api/assessments",
        headers=recruiter,
        json={"title": "t2", "job_role": "r", "skills": ["s"]},
    ).json()
    r = client.post(
        f"/api/assessments/{new['id']}/questions/from-library",
        headers=recruiter,
        json={"ids": [first["id"]]},
    )
    assert r.status_code == 200
    assert r.json()["questions"][0]["prompt"] == detail["questions"][0]["prompt"]
    assert len(client.get("/api/library?q=sample", headers=recruiter).json()) == 1


def test_overview_analytics(client, recruiter, candidate, published):
    _finish(client, candidate, published, right=3)
    o = client.get("/api/analytics/overview", headers=recruiter).json()
    assert o["kpis"]["completed"] == 1 and o["kpis"]["avg_score"] == 75.0
    assert o["kpis"]["pass_rate"] == 1.0
    assert sum(b["count"] for b in o["score_histogram"]) == 1
    assert o["score_histogram"][7]["count"] == 1
    assert len(o["submissions_by_day"]) == 30 and o["submissions_by_day"][-1]["count"] == 1
    assert o["stage_counts"] == {"to_review": 1}
    assert {s["topic"] for s in o["skills"]} == {"Python", "SQL"}


def test_assessment_analytics(client, recruiter, candidate, published):
    _finish(client, candidate, published, right=2)
    a = client.get(f"/api/assessments/{published['id']}/analytics", headers=recruiter).json()
    assert a["completed"] == 1 and a["median_score"] == 50.0
    qs = a["questions"]
    assert [q["pct_correct"] for q in qs] == [100.0, 100.0, 0.0, 0.0]
    assert qs[0]["avg_time_ms"] == 30_000
    assert sum(qs[0]["option_counts"]) == 1


def test_seed_and_demo_login(client, monkeypatch):
    with SessionLocal() as db:
        assert seed(db) is True
        assert seed(db) is False  # idempotent
    from app.config import get_settings

    monkeypatch.setattr(get_settings(), "demo_mode", True)
    r = client.post("/api/auth/demo")
    assert r.status_code == 200 and r.json()["user"]["email"] == DEMO_EMAIL
    o = client.get("/api/analytics/overview").json()
    assert o["kpis"]["candidates"] == 32 and o["kpis"]["published_tests"] == 3
    assert len(client.get("/api/candidates").json()) == 32


def test_demo_login_disabled_by_default(client):
    assert client.post("/api/auth/demo").status_code == 404
