"""Hiring analytics, aggregated in Postgres rather than in Python."""

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter
from sqlalchemy import Integer, case, cast, func, select

from app.deps import DbSession, Recruiter
from app.models import Answer, Assessment, AssessmentStatus, Attempt, Question
from app.routers.assessments import _owned
from app.schemas import (
    AssessmentAnalytics,
    Bucket,
    DayCount,
    Kpis,
    OverviewOut,
    QuestionStat,
    SkillScore,
    TestStat,
)

router = APIRouter(tags=["analytics"])

BUCKET_LABELS = [f"{i * 10}–{i * 10 + 9}" for i in range(9)] + ["90–100"]


def _ratio(num: int | None, den: int | None) -> float | None:
    return round(num / den, 4) if den else None


def _round(v) -> float | None:
    return None if v is None else round(float(v), 1)


def _histogram(db: DbSession, *where) -> list[Bucket]:
    bucket = func.least(cast(func.floor(Attempt.score / 10.0), Integer), 9)
    rows = dict(
        db.execute(
            select(bucket, func.count())
            .join(Assessment, Attempt.assessment_id == Assessment.id)
            .where(Attempt.submitted_at.is_not(None), *where)
            .group_by(bucket)
        ).all()
    )
    return [Bucket(label=label, count=rows.get(i, 0)) for i, label in enumerate(BUCKET_LABELS)]


def _skills(db: DbSession, *where) -> list[SkillScore]:
    topic = func.coalesce(func.nullif(Question.topic, ""), "General")
    rows = db.execute(
        select(topic, func.avg(cast(Answer.is_correct, Integer)), func.count())
        .join(Question, Answer.question_id == Question.id)
        .join(Attempt, Answer.attempt_id == Attempt.id)
        .join(Assessment, Attempt.assessment_id == Assessment.id)
        .where(Attempt.submitted_at.is_not(None), *where)
        .group_by(topic)
        .order_by(func.count().desc())
    ).all()
    return [
        SkillScore(topic=t, pct_correct=round(float(p) * 100, 1), answered=n) for t, p, n in rows
    ]


@router.get("/analytics/overview", response_model=OverviewOut)
def overview(db: DbSession, user: Recruiter):
    in_org = Assessment.org_id == user.org_id
    passed_expr = case((Attempt.score >= Assessment.pass_threshold, 1), else_=0)

    published = db.scalar(
        select(func.count()).where(in_org, Assessment.status == AssessmentStatus.published)
    )
    started, completed, avg_score, passed = db.execute(
        select(
            func.count(Attempt.id),
            func.count(Attempt.submitted_at),
            func.avg(Attempt.score),
            func.sum(passed_expr),
        )
        .join(Assessment, Attempt.assessment_id == Assessment.id)
        .where(in_org)
    ).one()

    since = datetime.now(UTC).date() - timedelta(days=29)
    day = func.date(func.timezone("UTC", Attempt.submitted_at))
    by_day = dict(
        db.execute(
            select(day, func.count())
            .join(Assessment, Attempt.assessment_id == Assessment.id)
            .where(in_org, Attempt.submitted_at.is_not(None), day >= since)
            .group_by(day)
        ).all()
    )
    days = [since + timedelta(days=i) for i in range(30)]

    stage_counts = {
        s.value: n
        for s, n in db.execute(
            select(Attempt.stage, func.count())
            .join(Assessment, Attempt.assessment_id == Assessment.id)
            .where(in_org)
            .group_by(Attempt.stage)
        ).all()
    }

    tests = [
        TestStat(
            assessment_id=aid,
            title=title,
            started=s,
            completed=c,
            avg_score=_round(avg),
            pass_rate=_ratio(p, c),
        )
        for aid, title, s, c, avg, p in db.execute(
            select(
                Assessment.id,
                Assessment.title,
                func.count(Attempt.id),
                func.count(Attempt.submitted_at),
                func.avg(Attempt.score),
                func.sum(passed_expr),
            )
            .outerjoin(Attempt, Attempt.assessment_id == Assessment.id)
            .where(in_org)
            .group_by(Assessment.id, Assessment.title, Assessment.created_at)
            .order_by(Assessment.created_at.desc())
        ).all()
    ]

    return OverviewOut(
        kpis=Kpis(
            published_tests=published or 0,
            candidates=started or 0,
            completed=completed or 0,
            completion_rate=_ratio(completed, started),
            avg_score=_round(avg_score),
            pass_rate=_ratio(passed, completed),
        ),
        score_histogram=_histogram(db, in_org),
        submissions_by_day=[DayCount(day=d.isoformat(), count=by_day.get(d, 0)) for d in days],
        stage_counts=stage_counts,
        skills=_skills(db, in_org),
        tests=tests,
    )


@router.get("/assessments/{assessment_id}/analytics", response_model=AssessmentAnalytics)
def assessment_analytics(assessment_id: str, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    this = Assessment.id == a.id
    started, completed, avg_score, median, passed = db.execute(
        select(
            func.count(Attempt.id),
            func.count(Attempt.submitted_at),
            func.avg(Attempt.score),
            func.percentile_cont(0.5).within_group(Attempt.score),
            func.sum(case((Attempt.score >= a.pass_threshold, 1), else_=0)),
        )
        .join(Assessment, Attempt.assessment_id == Assessment.id)
        .where(this)
    ).one()

    submitted = Attempt.submitted_at.is_not(None)
    per_q = {
        qid: (n, pct, avg_t)
        for qid, n, pct, avg_t in db.execute(
            select(
                Answer.question_id,
                func.count(Answer.selected_index),
                func.avg(cast(Answer.is_correct, Integer)),
                func.avg(func.nullif(Answer.time_spent_ms, 0)),
            )
            .join(Attempt, Answer.attempt_id == Attempt.id)
            .where(Attempt.assessment_id == a.id, submitted)
            .group_by(Answer.question_id)
        ).all()
    }
    option_counts: dict[str, dict[int, int]] = {}
    for qid, idx, n in db.execute(
        select(Answer.question_id, Answer.selected_index, func.count())
        .join(Attempt, Answer.attempt_id == Attempt.id)
        .where(Attempt.assessment_id == a.id, submitted, Answer.selected_index.is_not(None))
        .group_by(Answer.question_id, Answer.selected_index)
    ).all():
        option_counts.setdefault(qid, {})[idx] = n

    questions = []
    for q in a.questions:
        n, pct, avg_t = per_q.get(q.id, (0, None, None))
        counts = option_counts.get(q.id, {})
        questions.append(
            QuestionStat(
                question_id=q.id,
                position=q.position,
                prompt=q.prompt,
                topic=q.topic,
                answered=n,
                pct_correct=None if pct is None or not completed else round(float(pct) * 100, 1),
                avg_time_ms=None if avg_t is None else int(avg_t),
                option_counts=[counts.get(i, 0) for i in range(len(q.options))],
                correct_index=q.correct_index,
            )
        )

    return AssessmentAnalytics(
        started=started or 0,
        completed=completed or 0,
        passed=passed or 0,
        avg_score=_round(avg_score),
        median_score=_round(median),
        score_histogram=_histogram(db, this),
        skills=_skills(db, this),
        questions=questions,
    )
