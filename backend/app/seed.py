"""Seed a realistic demo workspace. Idempotent: does nothing if it already exists.

uv run python -m app.seed
"""

import logging
import random
import secrets
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import (
    Answer,
    Assessment,
    AssessmentStatus,
    Attempt,
    Difficulty,
    LibraryQuestion,
    Note,
    Organization,
    OrgRole,
    Question,
    Role,
    Stage,
    User,
)
from app.security import hash_password
from app.seed_data import FIRST, LAST, NOTES, TESTS
from app.services.generator import template_feedback
from app.services.scoring import score_answers

log = logging.getLogger(__name__)

DEMO_EMAIL = "demo@openvetting.dev"


def _unusable_password() -> str:
    # Demo accounts sign in through /auth/demo only.
    return hash_password(secrets.token_urlsafe(32))


def seed(db: Session, rng: random.Random | None = None) -> bool:
    if db.scalar(select(User).where(User.email == DEMO_EMAIL)):
        return False
    rng = rng or random.Random(42)  # noqa: S311 (sample data, not security)
    now = datetime.now(UTC)
    pw = _unusable_password()

    org = Organization(name="Northwind Labs")
    demo = User(
        email=DEMO_EMAIL,
        full_name="Alex Rivera",
        password_hash=pw,
        role=Role.recruiter,
        org=org,
        org_role=OrgRole.owner,
    )
    mates = [
        User(
            email="sam.lee@openvetting.dev",
            full_name="Sam Lee",
            password_hash=pw,
            role=Role.recruiter,
            org=org,
            org_role=OrgRole.admin,
        ),
        User(
            email="jo.martin@openvetting.dev",
            full_name="Jo Martin",
            password_hash=pw,
            role=Role.recruiter,
            org=org,
            org_role=OrgRole.member,
        ),
    ]
    db.add_all([org, demo, *mates])
    recruiters = [demo, *mates]

    names = [(f, la) for f in FIRST for la in LAST]
    rng.shuffle(names)
    used = 0

    for t_i, (title, role, skills, diff, limit, pass_mark, questions, n_cand) in enumerate(TESTS):
        a = Assessment(
            org=org,
            owner=recruiters[t_i % len(recruiters)],
            title=title,
            job_role=role,
            skills=skills,
            difficulty=Difficulty(diff),
            time_limit_minutes=limit,
            pass_threshold=pass_mark,
            status=AssessmentStatus.published if n_cand else AssessmentStatus.draft,
            created_at=now - timedelta(days=34 - t_i * 3),
        )
        for pos, (prompt, opts, correct, expl, topic) in enumerate(questions):
            a.questions.append(
                Question(
                    position=pos,
                    prompt=prompt,
                    options=opts,
                    correct_index=correct,
                    explanation=expl,
                    topic=topic,
                )
            )
        db.add(a)
        db.flush()

        # Per-question difficulty so analytics show a realistic spread.
        q_ease = {q.id: rng.uniform(0.45, 0.92) for q in a.questions}

        for _ in range(n_cand):
            first, last = names[used]
            used += 1
            cand = User(
                email=f"{first.lower()}.{last.lower()}{used}@example.com".replace("á", "a")
                .replace("í", "i")
                .replace("é", "e"),
                full_name=f"{first} {last}",
                password_hash=pw,
                role=Role.candidate,
            )
            db.add(cand)
            ability = rng.gauss(0, 0.18)
            started = now - timedelta(days=rng.uniform(0.2, 28), hours=rng.uniform(0, 8))
            finished = rng.random() > 0.12
            att = Attempt(
                assessment=a,
                candidate=cand,
                started_at=started,
                focus_lost_count=rng.choice([0, 0, 0, 1, 1, 2, 3, 6, 9]),
                paste_count=rng.choice([0, 0, 0, 0, 1, 4]),
            )
            db.add(att)
            selections: dict[str, int | None] = {}
            for q in a.questions:
                p = min(max(q_ease[q.id] + ability, 0.05), 0.98)
                if not finished and rng.random() < 0.5:
                    continue
                if rng.random() < p:
                    pick = q.correct_index
                else:
                    wrong = [i for i in range(len(q.options)) if i != q.correct_index]
                    pick = rng.choice(wrong)
                selections[q.id] = pick
                att.answers.append(
                    Answer(
                        question_id=q.id,
                        selected_index=pick,
                        time_spent_ms=int(rng.uniform(15, 140) * 1000),
                    )
                )
            if finished:
                pct, correct, topics, ok = score_answers(a.questions, selections)
                for ans in att.answers:
                    ans.is_correct = ok.get(ans.question_id, False)
                att.score, att.correct_count, att.topic_breakdown = pct, correct, topics
                att.submitted_at = started + timedelta(
                    milliseconds=sum(x.time_spent_ms for x in att.answers) + 60_000
                )
                att.feedback = template_feedback(pct, topics)
                if pct >= pass_mark:
                    att.stage = rng.choice(
                        [
                            Stage.to_review,
                            Stage.shortlisted,
                            Stage.shortlisted,
                            Stage.interviewing,
                            Stage.hired,
                        ]
                    )
                else:
                    att.stage = rng.choice([Stage.to_review, Stage.rejected, Stage.rejected])
                if rng.random() < 0.35:
                    att.notes.append(
                        Note(
                            author=rng.choice(recruiters),
                            body=rng.choice(NOTES),
                            created_at=att.submitted_at + timedelta(hours=3),
                        )
                    )
            else:
                att.stage = Stage.in_progress

        # Put the first few questions of each test in the shared library.
        for prompt, opts, correct, expl, topic in questions[:3]:
            db.add(
                LibraryQuestion(
                    org=org,
                    created_by_id=demo.id,
                    prompt=prompt,
                    options=opts,
                    correct_index=correct,
                    explanation=expl,
                    topic=topic,
                    difficulty=Difficulty(diff),
                )
            )
    db.commit()
    log.info("Seeded demo workspace with %s candidates", used)
    return True


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    with SessionLocal() as session:
        print("seeded" if seed(session) else "demo data already present")
