def _create(client, headers, **extra):
    body = {"title": "Screen", "job_role": "Data Scientist", "skills": ["Python", "Statistics"]}
    body.update(extra)
    return client.post("/api/assessments", headers=headers, json=body)


def test_candidates_cannot_create(client, candidate):
    assert _create(client, candidate).status_code == 403


def test_generate_stores_answer_keys(client, recruiter):
    aid = _create(client, recruiter).json()["id"]
    r = client.post(f"/api/assessments/{aid}/generate", headers=recruiter, json={"count": 6})
    assert r.status_code == 200
    qs = r.json()["questions"]
    assert len(qs) == 6
    assert all(0 <= q["correct_index"] < len(q["options"]) for q in qs)
    assert {q["topic"] for q in qs} == {"Python", "Statistics"}


def test_regenerate_replaces_and_append_appends(client, recruiter):
    aid = _create(client, recruiter).json()["id"]
    client.post(f"/api/assessments/{aid}/generate", headers=recruiter, json={"count": 3})
    r = client.post(f"/api/assessments/{aid}/generate", headers=recruiter, json={"count": 2})
    assert len(r.json()["questions"]) == 2
    r = client.post(
        f"/api/assessments/{aid}/generate", headers=recruiter, json={"count": 2, "replace": False}
    )
    assert [q["position"] for q in r.json()["questions"]] == [0, 1, 2, 3]


def test_manual_question_crud_and_validation(client, recruiter):
    aid = _create(client, recruiter).json()["id"]
    bad = {"prompt": "Q?", "options": ["a", "b"], "correct_index": 2}
    assert (
        client.post(f"/api/assessments/{aid}/questions", headers=recruiter, json=bad).status_code
        == 422
    )
    good = {"prompt": "Q?", "options": ["a", "b"], "correct_index": 1, "topic": "x"}
    r = client.post(f"/api/assessments/{aid}/questions", headers=recruiter, json=good)
    assert r.status_code == 201
    qid = r.json()["id"]
    good["prompt"] = "Edited?"
    r = client.put(f"/api/assessments/{aid}/questions/{qid}", headers=recruiter, json=good)
    assert r.json()["prompt"] == "Edited?"
    assert (
        client.delete(f"/api/assessments/{aid}/questions/{qid}", headers=recruiter).status_code
        == 204
    )


def test_cannot_publish_empty(client, recruiter):
    aid = _create(client, recruiter).json()["id"]
    r = client.patch(f"/api/assessments/{aid}", headers=recruiter, json={"status": "published"})
    assert r.status_code == 422


def test_other_recruiters_cannot_see(client, recruiter, published):
    from tests.conftest import _signup

    other = _signup(client, "other@example.com", "recruiter")
    assert client.get(f"/api/assessments/{published['id']}", headers=other).status_code == 404
    assert client.get("/api/assessments", headers=other).json() == []


def test_questions_locked_after_candidate_starts(client, recruiter, candidate, published):
    client.post(f"/api/invites/{published['invite_code']}/start", headers=candidate)
    r = client.post(f"/api/assessments/{published['id']}/generate", headers=recruiter, json={})
    assert r.status_code == 409
