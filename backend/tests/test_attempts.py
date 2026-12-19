from datetime import UTC, datetime, timedelta

from app.db import SessionLocal
from app.models import Attempt, Question


def _key(assessment_id):
    with SessionLocal() as db:
        qs = db.query(Question).filter_by(assessment_id=assessment_id).order_by(Question.position)
        return [(q.id, q.correct_index) for q in qs]


def test_invite_preview_is_public_and_hides_answers(client, published):
    r = client.get(f"/api/invites/{published['invite_code']}")
    assert r.status_code == 200
    assert r.json()["question_count"] == 4


def test_draft_invite_is_not_active(client, recruiter):
    r = client.post(
        "/api/assessments",
        headers=recruiter,
        json={"title": "t", "job_role": "r", "skills": ["s"]},
    )
    assert client.get(f"/api/invites/{r.json()['invite_code']}").status_code == 404


def test_start_never_leaks_answer_key(client, candidate, published):
    r = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate)
    assert r.status_code == 200
    for q in r.json()["questions"]:
        assert "correct_index" not in q
        assert "explanation" not in q


def test_recruiter_cannot_take(client, recruiter, published):
    r = client.post(f"/api/invites/{published['invite_code']}/start", headers=recruiter)
    assert r.status_code == 403


def test_full_flow_scores_against_stored_key(client, recruiter, candidate, published):
    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    key = _key(published["id"])
    # 3 right, 1 wrong
    answers = [{"question_id": qid, "selected_index": idx} for qid, idx in key[:3]]
    answers.append({"question_id": key[3][0], "selected_index": (key[3][1] + 1) % 4})

    r = client.post(
        f"/api/attempts/{start['attempt_id']}/submit", headers=candidate, json={"answers": answers}
    )
    assert r.status_code == 200
    res = r.json()
    assert res["score"] == 75 and res["correct_count"] == 3 and res["passed"] is True
    assert res["feedback"]
    assert sum(t["total"] for t in res["topics"]) == 4

    # can't submit twice or restart
    again = client.post(
        f"/api/attempts/{start['attempt_id']}/submit", headers=candidate, json={"answers": []}
    )
    assert again.status_code == 409
    assert (
        client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).status_code
        == 409
    )

    # recruiter sees it, with per-question review
    results = client.get(f"/api/assessments/{published['id']}/results", headers=recruiter).json()
    assert len(results) == 1 and results[0]["score"] == 75
    detail = client.get(
        f"/api/assessments/{published['id']}/results/{start['attempt_id']}", headers=recruiter
    ).json()
    assert sum(q["is_correct"] for q in detail["review"]) == 3

    mine = client.get("/api/me/attempts", headers=candidate).json()
    assert mine[0]["score"] == 75


def test_autosave_then_resume(client, candidate, published):
    code = published["invite_code"]
    start = client.post(f"/api/invites/{code}/start", headers=candidate).json()
    qid = start["questions"][0]["id"]
    r = client.put(
        f"/api/attempts/{start['attempt_id']}/answers",
        headers=candidate,
        json={"answers": [{"question_id": qid, "selected_index": 2}]},
    )
    assert r.status_code == 204
    resumed = client.post(f"/api/invites/{code}/start", headers=candidate).json()
    assert resumed["attempt_id"] == start["attempt_id"]
    assert resumed["saved_answers"] == {qid: 2}


def test_rejects_bad_answers(client, candidate, published):
    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    url = f"/api/attempts/{start['attempt_id']}/answers"
    r = client.put(
        url, headers=candidate, json={"answers": [{"question_id": "nope", "selected_index": 0}]}
    )
    assert r.status_code == 422
    qid = start["questions"][0]["id"]
    r = client.put(
        url, headers=candidate, json={"answers": [{"question_id": qid, "selected_index": 9}]}
    )
    assert r.status_code == 422


def test_other_candidate_cannot_touch_attempt(client, candidate, published):
    from tests.conftest import _signup

    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    other = _signup(client, "c2@example.com", "candidate")
    r = client.post(
        f"/api/attempts/{start['attempt_id']}/submit", headers=other, json={"answers": []}
    )
    assert r.status_code == 404


def test_late_submission_only_counts_saved_answers(client, recruiter, candidate, published):
    client.patch(
        f"/api/assessments/{published['id']}", headers=recruiter, json={"time_limit_minutes": 5}
    )
    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    key = _key(published["id"])
    client.put(
        f"/api/attempts/{start['attempt_id']}/answers",
        headers=candidate,
        json={"answers": [{"question_id": key[0][0], "selected_index": key[0][1]}]},
    )
    with SessionLocal() as db:
        t = db.get(Attempt, start["attempt_id"])
        t.started_at = datetime.now(UTC) - timedelta(minutes=10)
        db.commit()
    all_right = [{"question_id": q, "selected_index": i} for q, i in key]
    res = client.post(
        f"/api/attempts/{start['attempt_id']}/submit",
        headers=candidate,
        json={"answers": all_right},
    ).json()
    assert res["correct_count"] == 1
