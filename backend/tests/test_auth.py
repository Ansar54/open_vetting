from app.db import SessionLocal
from app.models import User


def test_signup_hashes_password_and_sets_cookie(client):
    r = client.post(
        "/api/auth/signup",
        json={
            "email": "A@Example.com",
            "full_name": "A",
            "password": "longenough",
            "role": "candidate",
        },
    )
    assert r.status_code == 201
    assert "ov_session" in r.cookies
    assert r.json()["user"]["email"] == "a@example.com"
    with SessionLocal() as db:
        user = db.query(User).one()
        assert user.password_hash != "longenough"
        assert user.password_hash.startswith("$argon2")


def test_duplicate_email_rejected(client, candidate):
    r = client.post(
        "/api/auth/signup",
        json={
            "email": "CAND@example.com",
            "full_name": "x",
            "password": "longenough",
            "role": "candidate",
        },
    )
    assert r.status_code == 409


def test_short_password_rejected(client):
    r = client.post(
        "/api/auth/signup",
        json={"email": "b@example.com", "full_name": "b", "password": "short", "role": "candidate"},
    )
    assert r.status_code == 422


def test_login_and_me(client, candidate):
    r = client.post(
        "/api/auth/login", json={"email": "cand@example.com", "password": "s3cret-pass"}
    )
    assert r.status_code == 200
    # cookie auth works without a bearer header
    assert client.get("/api/auth/me").json()["role"] == "candidate"


def test_wrong_password(client, candidate):
    r = client.post("/api/auth/login", json={"email": "cand@example.com", "password": "nope-nope"})
    assert r.status_code == 401
    r = client.post("/api/auth/login", json={"email": "ghost@example.com", "password": "nope-nope"})
    assert r.status_code == 401


def test_login_rate_limited(client, candidate):
    for _ in range(10):
        client.post(
            "/api/auth/login", json={"email": "cand@example.com", "password": "bad-bad-bad"}
        )
    r = client.post(
        "/api/auth/login", json={"email": "cand@example.com", "password": "s3cret-pass"}
    )
    assert r.status_code == 429


def test_me_requires_auth(client):
    assert client.get("/api/auth/me").status_code == 401
    bad = {"Authorization": "Bearer not-a-token"}
    assert client.get("/api/auth/me", headers=bad).status_code == 401


def test_logout_clears_cookie(client, candidate):
    client.post("/api/auth/login", json={"email": "cand@example.com", "password": "s3cret-pass"})
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401
