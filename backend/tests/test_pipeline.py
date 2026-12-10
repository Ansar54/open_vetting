from tests.conftest import _signup
from tests.test_attempts import _key


def _finish(client, candidate, published, right=4):
    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    key = _key(published["id"])
    answers = [
        {"question_id": q, "selected_index": i if n < right else (i + 1) % 4}
        for n, (q, i) in enumerate(key)
    ]
    client.post(
        f"/api/attempts/{start['attempt_id']}/signals",
        headers=candidate,
        json={"focus_lost": 6, "paste": 1, "time_spent_ms": {key[0][0]: 30_000}},
    )
    r = client.post(
        f"/api/attempts/{start['attempt_id']}/submit", headers=candidate, json={"answers": answers}
    )
    assert r.status_code == 200
    return start["attempt_id"]


def test_pipeline_list_detail_stage_and_notes(client, recruiter, candidate, published):
    aid = _finish(client, candidate, published)
    rows = client.get("/api/candidates", headers=recruiter).json()
    assert len(rows) == 1
    row = rows[0]
    assert row["stage"] == "to_review" and row["score"] == 100
    assert row["signals"]["focus_lost_count"] == 6 and row["signals"]["flagged"] is True

    r = client.patch(f"/api/candidates/{aid}", headers=recruiter, json={"stage": "shortlisted"})
    assert r.json()["stage"] == "shortlisted"
    assert client.get("/api/candidates?stage=rejected", headers=recruiter).json() == []
    assert len(client.get("/api/candidates?q=cand", headers=recruiter).json()) == 1

    note = client.post(f"/api/candidates/{aid}/notes", headers=recruiter, json={"body": "Great"})
    assert note.status_code == 201
    detail = client.get(f"/api/candidates/{aid}", headers=recruiter).json()
    assert detail["notes"][0]["body"] == "Great"
    assert sum(detail["time_spent_ms"].values()) == 30_000
    assert len(detail["review"]) == 4


def test_cannot_move_unsubmitted_or_back(client, recruiter, candidate, published):
    start = client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate).json()
    r = client.patch(
        f"/api/candidates/{start['attempt_id']}", headers=recruiter, json={"stage": "hired"}
    )
    assert r.status_code == 409


def test_other_org_cannot_see_candidates(client, recruiter, candidate, published):
    aid = _finish(client, candidate, published)
    other = _signup(client, "other@example.com", "recruiter")
    assert client.get("/api/candidates", headers=other).json() == []
    assert client.get(f"/api/candidates/{aid}", headers=other).status_code == 404
    assert (
        client.post(f"/api/candidates/{aid}/notes", headers=other, json={"body": "x"}).status_code
        == 404
    )


def test_candidates_cannot_use_pipeline(client, candidate):
    assert client.get("/api/candidates", headers=candidate).status_code == 403
