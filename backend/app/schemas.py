from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, model_validator

from app.models import AssessmentStatus, Difficulty, OrgRole, Role, Stage

Str200 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Skill = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- auth ----------
class SignupIn(BaseModel):
    email: EmailStr
    full_name: Str200
    password: str = Field(min_length=8, max_length=128)
    role: Role
    # Recruiters either start a new organization or join one with a team invite.
    company_name: Str200 | None = None
    team_invite_token: str | None = Field(default=None, max_length=64)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class UserOut(ORM):
    id: str
    email: EmailStr
    full_name: str
    role: Role


class MeOut(UserOut):
    org_id: str | None = None
    org_role: OrgRole | None = None
    org_name: str | None = None


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"  # noqa: S105
    user: MeOut


# ---------- questions ----------
class QuestionBase(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)
    options: list[Annotated[str, StringConstraints(min_length=1, max_length=500)]] = Field(
        min_length=2, max_length=6
    )
    topic: str = Field(default="", max_length=120)


class QuestionIn(QuestionBase):
    correct_index: int = Field(ge=0)
    explanation: str = Field(default="", max_length=2000)

    @model_validator(mode="after")
    def _index_in_range(self):
        if self.correct_index >= len(self.options):
            raise ValueError("correct_index must point at one of the options")
        return self


class QuestionRecruiterOut(ORM, QuestionIn):
    id: str
    position: int


class QuestionCandidateOut(ORM, QuestionBase):
    """What a candidate sees: no answer key, no explanation."""

    id: str
    position: int


# ---------- assessments ----------
class AssessmentIn(BaseModel):
    title: Str200
    job_role: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
    skills: list[Skill] = Field(min_length=1, max_length=10)
    difficulty: Difficulty = Difficulty.mid
    time_limit_minutes: int | None = Field(default=None, ge=1, le=240)
    pass_threshold: int = Field(default=70, ge=0, le=100)


class AssessmentUpdate(BaseModel):
    title: Str200 | None = None
    time_limit_minutes: int | None = Field(default=None, ge=1, le=240)
    pass_threshold: int | None = Field(default=None, ge=0, le=100)
    status: AssessmentStatus | None = None


class GenerateIn(BaseModel):
    count: int = Field(default=10, ge=1, le=25)
    replace: bool = True


class AssessmentSummary(ORM):
    id: str
    title: str
    job_role: str
    skills: list[str]
    difficulty: Difficulty
    status: AssessmentStatus
    invite_code: str
    time_limit_minutes: int | None
    pass_threshold: int
    created_at: datetime
    question_count: int = 0
    attempt_count: int = 0
    created_by: str = ""


class AssessmentDetail(AssessmentSummary):
    questions: list[QuestionRecruiterOut]


class InvitePreview(BaseModel):
    title: str
    job_role: str
    skills: list[str]
    difficulty: Difficulty
    question_count: int
    time_limit_minutes: int | None
    company_contact: str


# ---------- attempts ----------
class AttemptStartOut(BaseModel):
    attempt_id: str
    assessment_title: str
    started_at: datetime
    deadline: datetime | None
    questions: list[QuestionCandidateOut]
    saved_answers: dict[str, int | None]


class AnswerIn(BaseModel):
    question_id: str
    selected_index: int | None = Field(default=None, ge=0)


class SubmitIn(BaseModel):
    answers: list[AnswerIn] = Field(max_length=50)


class TopicScore(BaseModel):
    topic: str
    correct: int
    total: int


class ResultOut(BaseModel):
    attempt_id: str
    assessment_id: str
    assessment_title: str
    candidate: UserOut
    started_at: datetime
    submitted_at: datetime | None
    score: int | None
    correct_count: int | None
    total: int
    passed: bool | None
    topics: list[TopicScore]
    feedback: str | None


class QuestionReview(BaseModel):
    question_id: str
    prompt: str
    options: list[str]
    selected_index: int | None
    correct_index: int
    is_correct: bool
    explanation: str
    topic: str


class ResultDetailOut(ResultOut):
    review: list[QuestionReview]


class CandidateAttemptOut(BaseModel):
    attempt_id: str
    assessment_title: str
    job_role: str
    invite_code: str
    started_at: datetime
    submitted_at: datetime | None
    score: int | None
    passed: bool | None


# ---------- team ----------
class MemberOut(ORM):
    id: str
    email: EmailStr
    full_name: str
    org_role: OrgRole
    created_at: datetime


class TeamInviteIn(BaseModel):
    email: EmailStr
    org_role: OrgRole = OrgRole.member


class TeamInviteOut(ORM):
    id: str
    email: EmailStr
    org_role: OrgRole
    token: str
    created_at: datetime
    expires_at: datetime


class TeamOut(BaseModel):
    org_id: str
    org_name: str
    members: list[MemberOut]
    invites: list[TeamInviteOut]


class OrgUpdate(BaseModel):
    name: Str200


class MemberUpdate(BaseModel):
    org_role: OrgRole


class TeamInvitePreview(BaseModel):
    org_name: str
    email: EmailStr
    invited_by: str


# ---------- pipeline ----------
class Signals(BaseModel):
    focus_lost_count: int
    paste_count: int
    total_time_ms: int
    flagged: bool


class CandidateRow(BaseModel):
    attempt_id: str
    candidate: UserOut
    assessment_id: str
    assessment_title: str
    stage: Stage
    score: int | None
    passed: bool | None
    started_at: datetime
    submitted_at: datetime | None
    signals: Signals
    notes_count: int


class NoteIn(BaseModel):
    body: str = Field(min_length=1, max_length=4000)


class NoteOut(BaseModel):
    id: str
    author: str
    body: str
    created_at: datetime


class StageUpdate(BaseModel):
    stage: Stage


class CandidateDetail(ResultDetailOut):
    stage: Stage
    signals: Signals
    notes: list[NoteOut]
    time_spent_ms: dict[str, int]


class SignalsIn(BaseModel):
    focus_lost: int = Field(default=0, ge=0, le=1000)
    paste: int = Field(default=0, ge=0, le=1000)
    time_spent_ms: dict[str, int] = Field(default_factory=dict, max_length=50)


# ---------- library ----------
class LibraryQuestionIn(QuestionIn):
    difficulty: Difficulty = Difficulty.mid


class LibraryQuestionOut(ORM, LibraryQuestionIn):
    id: str
    created_at: datetime


class FromLibraryIn(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=25)


# ---------- analytics ----------
class Kpis(BaseModel):
    published_tests: int
    candidates: int
    completed: int
    completion_rate: float | None
    avg_score: float | None
    pass_rate: float | None


class Bucket(BaseModel):
    label: str
    count: int


class DayCount(BaseModel):
    day: str
    count: int


class SkillScore(BaseModel):
    topic: str
    pct_correct: float
    answered: int


class TestStat(BaseModel):
    assessment_id: str
    title: str
    started: int
    completed: int
    avg_score: float | None
    pass_rate: float | None


class OverviewOut(BaseModel):
    kpis: Kpis
    score_histogram: list[Bucket]
    submissions_by_day: list[DayCount]
    stage_counts: dict[str, int]
    skills: list[SkillScore]
    tests: list[TestStat]


class QuestionStat(BaseModel):
    question_id: str
    position: int
    prompt: str
    topic: str
    answered: int
    pct_correct: float | None
    avg_time_ms: int | None
    option_counts: list[int]
    correct_index: int


class AssessmentAnalytics(BaseModel):
    started: int
    completed: int
    passed: int
    avg_score: float | None
    median_score: float | None
    score_histogram: list[Bucket]
    skills: list[SkillScore]
    questions: list[QuestionStat]
