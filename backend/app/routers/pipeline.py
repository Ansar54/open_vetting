from typing import Literal

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from app.deps import DbSession, Recruiter
from app.models import Assessment, Attempt, Note, Stage, User
from app.schemas import (
    CandidateDetail,
    CandidateRow,
    NoteIn,
    NoteOut,
    Signals,
    StageUpdate,
    UserOut,
)
from app.services.results import build_result

router = APIRouter(prefix="/candidates", tags=["pipeline"])

# A test-taker who left the tab this often, or pasted this often, is worth a closer look.
FOCUS_FLAG, PASTE_FLAG = 5, 3


def signals_for(t: Attempt) -> Signals:
    return Signals(
        focus_lost_count=t.focus_lost_count,
        paste_count=t.paste_count,
        total_time_ms=sum(a.time_spent_ms or 0 for a in t.answers),
        flagged=t.focus_lost_count >= FOCUS_FLAG or t.paste_count >= PASTE_FLAG,
    )


def _row(t: Attempt) -> CandidateRow:
    a = t.assessment
    return CandidateRow(
        attempt_id=t.id,
        candidate=UserOut.model_validate(t.candidate),
        assessment_id=a.id,
        assessment_title=a.title,
        stage=t.stage,
        score=t.score,
        passed=None if t.score is None else t.score >= a.pass_threshold,
        started_at=t.started_at,
        submitted_at=t.submitted_at,
        signals=signals_for(t),
        notes_count=len(t.notes),
    )


def _note(n: Note) -> NoteOut:
    return NoteOut(
        id=n.id,
        author=n.author.full_name if n.author else "Former teammate",
        body=n.body,
        created_at=n.created_at,
    )


def _org_attempt(db: DbSession, attempt_id: str, user: User) -> Attempt:
    t = db.get(Attempt, attempt_id)
    if t is None or t.assessment.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Candidate not found")
    return t


@router.get("", response_model=list[CandidateRow])
def list_candidates(
    db: DbSession,
    user: Recruiter,
    stage: Stage | None = None,
    assessment_id: str | None = None,
    q: str | None = Query(default=None, max_length=100),
    sort: Literal["recent", "score"] = "recent",
    limit: int = Query(default=200, ge=1, le=500),
):
    stmt = (
        select(Attempt)
        .join(Assessment, Attempt.assessment_id == Assessment.id)
        .join(User, Attempt.candidate_id == User.id)
        .where(Assessment.org_id == user.org_id)
        .options(
            selectinload(Attempt.answers),
            selectinload(Attempt.notes),
            selectinload(Attempt.candidate),
            selectinload(Attempt.assessment),
        )
    )
    if stage:
        stmt = stmt.where(Attempt.stage == stage)
    if assessment_id:
        stmt = stmt.where(Attempt.assessment_id == assessment_id)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(
            or_(func.lower(User.full_name).like(like), func.lower(User.email).like(like))
        )
    if sort == "score":
        stmt = stmt.order_by(Attempt.score.desc().nulls_last(), Attempt.started_at.desc())
    else:
        stmt = stmt.order_by(func.coalesce(Attempt.submitted_at, Attempt.started_at).desc())
    return [_row(t) for t in db.scalars(stmt.limit(limit))]


@router.get("/{attempt_id}", response_model=CandidateDetail)
def candidate_detail(attempt_id: str, db: DbSession, user: Recruiter):
    t = _org_attempt(db, attempt_id, user)
    base = build_result(t, detail=True)
    return CandidateDetail(
        **base.model_dump(),
        stage=t.stage,
        signals=signals_for(t),
        notes=[_note(n) for n in t.notes],
        time_spent_ms={a.question_id: a.time_spent_ms or 0 for a in t.answers},
    )


@router.patch("/{attempt_id}", response_model=CandidateRow)
def move_stage(attempt_id: str, body: StageUpdate, db: DbSession, user: Recruiter):
    t = _org_attempt(db, attempt_id, user)
    if not t.submitted_at and body.stage != Stage.in_progress:
        raise HTTPException(status.HTTP_409_CONFLICT, "The candidate hasn't submitted yet")
    if t.submitted_at and body.stage == Stage.in_progress:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "A submitted test can't go back to in progress"
        )
    t.stage = body.stage
    db.commit()
    return _row(t)


@router.post("/{attempt_id}/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def add_note(attempt_id: str, body: NoteIn, db: DbSession, user: Recruiter):
    t = _org_attempt(db, attempt_id, user)
    n = Note(attempt_id=t.id, author_id=user.id, body=body.body.strip())
    db.add(n)
    db.commit()
    db.refresh(n)
    return _note(n)


@router.delete("/{attempt_id}/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(attempt_id: str, note_id: str, db: DbSession, user: Recruiter):
    t = _org_attempt(db, attempt_id, user)
    n = db.get(Note, note_id)
    if n is None or n.attempt_id != t.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Note not found")
    if n.author_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only delete your own notes")
    db.delete(n)
    db.commit()
