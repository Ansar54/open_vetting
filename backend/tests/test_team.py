from tests.conftest import _signup


def test_recruiter_signup_creates_org_as_owner(client, recruiter):
    me = client.get("/api/auth/me", headers=recruiter).json()
    assert me["org_role"] == "owner" and me["org_name"] == "rec Inc"


def test_recruiter_signup_needs_company(client):
    r = client.post(
        "/api/auth/signup",
        json={
            "email": "x@example.com",
            "full_name": "x",
            "password": "longenough",
            "role": "recruiter",
        },
    )
    assert r.status_code == 422


def _invite(client, headers, email="mate@example.com", role="member"):
    r = client.post("/api/team/invites", headers=headers, json={"email": email, "org_role": role})
    assert r.status_code == 201, r.text
    return r.json()["token"]


def test_invite_join_and_share_tests(client, recruiter, published):
    token = _invite(client, recruiter)
    preview = client.get(f"/api/team-invites/{token}").json()
    assert preview["org_name"] == "rec Inc"

    mate = _signup(client, "mate@example.com", "recruiter", team_invite_token=token)
    me = client.get("/api/auth/me", headers=mate).json()
    assert me["org_role"] == "member"
    # sees the team's tests
    assert [a["id"] for a in client.get("/api/assessments", headers=mate).json()] == [
        published["id"]
    ]
    # invite is single-use
    assert client.get(f"/api/team-invites/{token}").status_code == 404
    team = client.get("/api/team", headers=recruiter).json()
    assert len(team["members"]) == 2 and team["invites"] == []


def test_invite_email_must_match(client, recruiter):
    token = _invite(client, recruiter)
    r = client.post(
        "/api/auth/signup",
        json={
            "email": "other@example.com",
            "full_name": "o",
            "password": "longenough",
            "role": "recruiter",
            "team_invite_token": token,
        },
    )
    assert r.status_code == 400


def test_members_cannot_manage_team(client, recruiter):
    mate = _signup(
        client, "mate@example.com", "recruiter", team_invite_token=_invite(client, recruiter)
    )
    r = client.post("/api/team/invites", headers=mate, json={"email": "z@example.com"})
    assert r.status_code == 403
    assert client.patch("/api/team", headers=mate, json={"name": "Hack"}).status_code == 403


def test_admin_role_change_and_remove(client, recruiter):
    mate = _signup(
        client, "mate@example.com", "recruiter", team_invite_token=_invite(client, recruiter)
    )
    mate_id = client.get("/api/auth/me", headers=mate).json()["id"]
    r = client.patch(f"/api/team/members/{mate_id}", headers=recruiter, json={"org_role": "admin"})
    assert r.json()["org_role"] == "admin"
    owner_id = client.get("/api/auth/me", headers=recruiter).json()["id"]
    assert client.delete(f"/api/team/members/{owner_id}", headers=mate).status_code == 409
    assert client.delete(f"/api/team/members/{mate_id}", headers=recruiter).status_code == 204
    assert client.get("/api/assessments", headers=mate).status_code in (200, 403)
    assert client.get("/api/auth/me", headers=mate).json()["org_id"] is None
