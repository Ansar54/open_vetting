from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import func, or_, select

from app.deps import DbSession, Recruiter
from app.models import Assessment, LibraryQuestion, Question
from app.routers.assessments import _detail, _ensure_editable, _owned
from app.schemas import AssessmentDetail, FromLibraryIn, LibraryQuestionIn, LibraryQuestionOut

router = APIRouter(tags=["library"])


@router.get("/library", response_model=list[LibraryQuestionOut])
def list_library(
    db: DbSession,
    user: Recruiter,
    q: str | None = Query(default=None, max_length=100),
    topic: str | None = Query(default=None, max_length=120),
):
    stmt = select(LibraryQuestion).where(LibraryQuestion.org_id == user.org_id)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(
            or_(
                func.lower(LibraryQuestion.prompt).like(like),
                func.lower(LibraryQuestion.topic).like(like),
            )
        )
    if topic:
        stmt = stmt.where(func.lower(LibraryQuestion.topic) == topic.lower())
    return db.scalars(stmt.order_by(LibraryQuestion.created_at.desc()).limit(500)).all()


@router.post("/library", response_model=LibraryQuestionOut, status_code=status.HTTP_201_CREATED)
def create_library_question(body: LibraryQuestionIn, db: DbSession, user: Recruiter):
    lq = LibraryQuestion(org_id=user.org_id, created_by_id=user.id, **body.model_dump())
    db.add(lq)
    db.commit()
    return lq


@router.delete("/library/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_library_question(item_id: str, db: DbSession, user: Recruiter):
    lq = db.get(LibraryQuestion, item_id)
    if lq is None or lq.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    db.delete(lq)
    db.commit()


@router.post(
    "/assessments/{assessment_id}/questions/{question_id}/save-to-library",
    response_model=LibraryQuestionOut,
    status_code=status.HTTP_201_CREATED,
)
def save_to_library(assessment_id: str, question_id: str, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    q = next((q for q in a.questions if q.id == question_id), None)
    if q is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    existing = db.scalar(
        select(LibraryQuestion).where(
            LibraryQuestion.org_id == user.org_id, LibraryQuestion.prompt == q.prompt
        )
    )
    if existing:
        return existing
    lq = LibraryQuestion(
        org_id=user.org_id,
        created_by_id=user.id,
        prompt=q.prompt,
        options=list(q.options),
        correct_index=q.correct_index,
        explanation=q.explanation,
        topic=q.topic,
        difficulty=a.difficulty,
    )
    db.add(lq)
    db.commit()
    return lq


@router.post("/assessments/{assessment_id}/questions/from-library", response_model=AssessmentDetail)
def add_from_library(assessment_id: str, body: FromLibraryIn, db: DbSession, user: Recruiter):
    a: Assessment = _owned(db, assessment_id, user)
    _ensure_editable(a)
    items = db.scalars(
        select(LibraryQuestion).where(
            LibraryQuestion.org_id == user.org_id, LibraryQuestion.id.in_(body.ids)
        )
    ).all()
    if len(items) != len(set(body.ids)):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Some library questions were not found")
    start = len(a.questions)
    for i, lq in enumerate(items):
        a.questions.append(
            Question(
                position=start + i,
                prompt=lq.prompt,
                options=list(lq.options),
                correct_index=lq.correct_index,
                explanation=lq.explanation,
                topic=lq.topic,
            )
        )
    db.commit()
    db.refresh(a)
    return _detail(a)
