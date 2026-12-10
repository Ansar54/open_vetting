from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.deps import Candidate, DbSession
from app.models import Answer, Assessment, AssessmentStatus, Attempt, Stage, User
from app.schemas import (
    AnswerIn,
    AttemptStartOut,
    CandidateAttemptOut,
    InvitePreview,
    QuestionCandidateOut,
    ResultOut,
    SignalsIn,
    SubmitIn,
)
from app.services.generator import get_generator
from app.services.results import build_result
from app.services.scoring import score_answers

router = APIRouter(tags=["candidate"])

GRACE = timedelta(seconds=30)


def _by_code(db: DbSession, code: str) -> Assessment:
    a = db.scalar(select(Assessment).where(Assessment.invite_code == code))
    if a is None or a.status != AssessmentStatus.published:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "This invite link is not active")
    return a


def _deadline(t: Attempt) -> datetime | None:
    mins = t.assessment.time_limit_minutes
    return t.started_at + timedelta(minutes=mins) if mins else None


def _aware(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


def _expired(t: Attempt) -> bool:
    d = _deadline(t)
    return d is not None and datetime.now(UTC) > _aware(d) + GRACE


def _my_attempt(db: DbSession, attempt_id: str, user: User) -> Attempt:
    t = db.get(Attempt, attempt_id)
    if t is None or t.candidate_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Attempt not found")
    return t


def _save_answers(t: Attempt, answers: list[AnswerIn]) -> None:
    valid = {q.id: q for q in t.assessment.questions}
    existing = {a.question_id: a for a in t.answers}
    for ans in answers:
        q = valid.get(ans.question_id)
        if q is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Unknown question")
        if ans.selected_index is not None and ans.selected_index >= len(q.options):
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Option out of range")
        row = existing.get(q.id)
        if row is None:
            row = Answer(question_id=q.id)
            t.answers.append(row)
            existing[q.id] = row
        row.selected_index = ans.selected_index


@router.get("/invites/{code}", response_model=InvitePreview)
def preview_invite(code: str, db: DbSession):
    a = _by_code(db, code)
    return InvitePreview(
        title=a.title,
        job_role=a.job_role,
        skills=a.skills,
        difficulty=a.difficulty,
        question_count=len(a.questions),
        time_limit_minutes=a.time_limit_minutes,
        company_contact=a.owner.full_name,
    )


@router.post("/invites/{code}/start", response_model=AttemptStartOut)
def start_attempt(code: str, db: DbSession, user: Candidate):
    a = _by_code(db, code)
    t = db.scalar(
        select(Attempt).where(Attempt.assessment_id == a.id, Attempt.candidate_id == user.id)
    )
    if t is None:
        t = Attempt(assessment_id=a.id, candidate_id=user.id)
        db.add(t)
        try:
            db.commit()
        except IntegrityError:  # double-click race: reuse the attempt that won
            db.rollback()
            t = db.scalar(
                select(Attempt).where(
                    Attempt.assessment_id == a.id, Attempt.candidate_id == user.id
                )
            )
        db.refresh(t)
    if t.submitted_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "You have already completed this assessment")
    return AttemptStartOut(
        attempt_id=t.id,
        assessment_title=a.title,
        started_at=t.started_at,
        deadline=_deadline(t),
        questions=[QuestionCandidateOut.model_validate(q) for q in a.questions],
        saved_answers={ans.question_id: ans.selected_index for ans in t.answers},
    )


@router.put("/attempts/{attempt_id}/answers", status_code=status.HTTP_204_NO_CONTENT)
def autosave(attempt_id: str, body: SubmitIn, db: DbSession, user: Candidate):
    t = _my_attempt(db, attempt_id, user)
    if t.submitted_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already submitted")
    if _expired(t):
        raise HTTPException(status.HTTP_409_CONFLICT, "Time is up")
    _save_answers(t, body.answers)
    db.commit()


@router.post("/attempts/{attempt_id}/submit", response_model=ResultOut)
def submit(attempt_id: str, body: SubmitIn, db: DbSession, user: Candidate):
    t = _my_attempt(db, attempt_id, user)
    if t.submitted_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Already submitted")
    # After the deadline, only answers autosaved in time count.
    if not _expired(t):
        _save_answers(t, body.answers)
    db.flush()

    a = t.assessment
    selections = {ans.question_id: ans.selected_index for ans in t.answers}
    percent, correct, topics, correctness = score_answers(a.questions, selections)
    for ans in t.answers:
        ans.is_correct = correctness.get(ans.question_id, False)
    t.score, t.correct_count, t.topic_breakdown = percent, correct, topics
    t.submitted_at = datetime.now(UTC)
    t.stage = Stage.to_review
    t.feedback = get_generator().write_feedback(job_role=a.job_role, score=percent, topics=topics)
    db.commit()
    return build_result(t)


@router.post("/attempts/{attempt_id}/signals", status_code=status.HTTP_204_NO_CONTENT)
def report_signals(attempt_id: str, body: SignalsIn, db: DbSession, user: Candidate):
    """Browser-reported integrity signals: tab switches, pastes, time per question.

    Counts are added to what is stored. They are shown to recruiters as context,
    never used to change a score.
    """
    t = _my_attempt(db, attempt_id, user)
    if t.submitted_at:
        return
    t.focus_lost_count += body.focus_lost
    t.paste_count += body.paste
    if body.time_spent_ms:
        valid = {q.id for q in t.assessment.questions}
        rows = {a.question_id: a for a in t.answers}
        for qid, ms in body.time_spent_ms.items():
            if qid not in valid or ms <= 0:
                continue
            row = rows.get(qid)
            if row is None:
                row = Answer(question_id=qid, selected_index=None)
                t.answers.append(row)
                rows[qid] = row
            row.time_spent_ms = (row.time_spent_ms or 0) + min(ms, 3_600_000)
    db.commit()


@router.get("/me/attempts", response_model=list[CandidateAttemptOut])
def my_attempts(db: DbSession, user: Candidate):
    rows = db.scalars(
        select(Attempt).where(Attempt.candidate_id == user.id).order_by(Attempt.started_at.desc())
    )
    return [
        CandidateAttemptOut(
            attempt_id=t.id,
            assessment_title=t.assessment.title,
            job_role=t.assessment.job_role,
            invite_code=t.assessment.invite_code,
            started_at=t.started_at,
            submitted_at=t.submitted_at,
            score=t.score,
            passed=None if t.score is None else t.score >= t.assessment.pass_threshold,
        )
        for t in rows
    ]


@router.get("/attempts/{attempt_id}", response_model=ResultOut)
def my_result(attempt_id: str, db: DbSession, user: Candidate):
    t = _my_attempt(db, attempt_id, user)
    if not t.submitted_at:
        raise HTTPException(status.HTTP_409_CONFLICT, "Not submitted yet")
    return build_result(t)
