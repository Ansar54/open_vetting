from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import DbSession, Recruiter
from app.models import Assessment, AssessmentStatus, Attempt, Question, User
from app.schemas import (
    AssessmentDetail,
    AssessmentIn,
    AssessmentSummary,
    AssessmentUpdate,
    GenerateIn,
    QuestionIn,
    QuestionRecruiterOut,
    ResultDetailOut,
    ResultOut,
)
from app.services.generator import GenerationError, get_generator
from app.services.results import build_result

router = APIRouter(prefix="/assessments", tags=["assessments"])


def _summary(a: Assessment) -> AssessmentSummary:
    out = AssessmentSummary.model_validate(a)
    out.question_count = len(a.questions)
    out.attempt_count = sum(1 for t in a.attempts if t.submitted_at)
    out.created_by = a.owner.full_name
    return out


def _detail(a: Assessment) -> AssessmentDetail:
    return AssessmentDetail(
        **_summary(a).model_dump(),
        questions=[QuestionRecruiterOut.model_validate(q) for q in a.questions],
    )


def _owned(db: DbSession, assessment_id: str, user: User) -> Assessment:
    a = db.get(Assessment, assessment_id)
    if a is None or a.org_id != user.org_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Assessment not found")
    return a


def _ensure_editable(a: Assessment) -> None:
    if any(t for t in a.attempts):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Candidates have already started this assessment, so its questions are locked",
        )


@router.get("", response_model=list[AssessmentSummary])
def list_assessments(db: DbSession, user: Recruiter):
    rows = db.scalars(
        select(Assessment)
        .where(Assessment.org_id == user.org_id)
        .order_by(Assessment.created_at.desc())
    )
    return [_summary(a) for a in rows]


@router.post("", response_model=AssessmentDetail, status_code=status.HTTP_201_CREATED)
def create_assessment(body: AssessmentIn, db: DbSession, user: Recruiter):
    a = Assessment(org_id=user.org_id, owner_id=user.id, **body.model_dump())
    db.add(a)
    db.commit()
    db.refresh(a)
    return _detail(a)


@router.get("/{assessment_id}", response_model=AssessmentDetail)
def get_assessment(assessment_id: str, db: DbSession, user: Recruiter):
    return _detail(_owned(db, assessment_id, user))


@router.patch("/{assessment_id}", response_model=AssessmentDetail)
def update_assessment(assessment_id: str, body: AssessmentUpdate, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    changes = body.model_dump(exclude_unset=True)
    if changes.get("status") == AssessmentStatus.published and not a.questions:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Add questions before publishing"
        )
    for k, v in changes.items():
        setattr(a, k, v)
    db.commit()
    return _detail(a)


@router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assessment(assessment_id: str, db: DbSession, user: Recruiter):
    db.delete(_owned(db, assessment_id, user))
    db.commit()


@router.post("/{assessment_id}/generate", response_model=AssessmentDetail)
def generate_questions(assessment_id: str, body: GenerateIn, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    _ensure_editable(a)
    try:
        generated = get_generator().generate_questions(
            job_role=a.job_role, skills=a.skills, difficulty=a.difficulty.value, count=body.count
        )
    except GenerationError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, str(exc)) from exc
    if body.replace:
        a.questions.clear()
        db.flush()
    start = len(a.questions)
    for i, q in enumerate(generated):
        a.questions.append(Question(position=start + i, **q.model_dump()))
    db.commit()
    db.refresh(a)
    return _detail(a)


@router.post(
    "/{assessment_id}/questions",
    response_model=QuestionRecruiterOut,
    status_code=status.HTTP_201_CREATED,
)
def add_question(assessment_id: str, body: QuestionIn, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    _ensure_editable(a)
    q = Question(position=len(a.questions), **body.model_dump())
    a.questions.append(q)
    db.commit()
    return q


@router.put("/{assessment_id}/questions/{question_id}", response_model=QuestionRecruiterOut)
def update_question(
    assessment_id: str, question_id: str, body: QuestionIn, db: DbSession, user: Recruiter
):
    a = _owned(db, assessment_id, user)
    _ensure_editable(a)
    q = next((q for q in a.questions if q.id == question_id), None)
    if q is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    for k, v in body.model_dump().items():
        setattr(q, k, v)
    db.commit()
    return q


@router.delete("/{assessment_id}/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(assessment_id: str, question_id: str, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    _ensure_editable(a)
    q = next((q for q in a.questions if q.id == question_id), None)
    if q is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    a.questions.remove(q)
    for i, other in enumerate(a.questions):
        other.position = i
    db.commit()


@router.get("/{assessment_id}/results", response_model=list[ResultOut])
def list_results(assessment_id: str, db: DbSession, user: Recruiter):
    a = _owned(db, assessment_id, user)
    attempts = sorted(
        (t for t in a.attempts if t.submitted_at),
        key=lambda t: t.score or 0,
        reverse=True,
    )
    return [build_result(t) for t in attempts]


@router.get("/{assessment_id}/results/{attempt_id}", response_model=ResultDetailOut)
def get_result(assessment_id: str, attempt_id: str, db: DbSession, user: Recruiter):
    _owned(db, assessment_id, user)
    t = db.get(Attempt, attempt_id)
    if t is None or t.assessment_id != assessment_id or not t.submitted_at:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Result not found")
    return build_result(t, detail=True)
