"""Question generation and feedback via Gemini, with an offline fallback.

Gemini is asked for JSON that matches a Pydantic schema (structured output), so each
question arrives with its answer key. Nothing is parsed out of free text.
"""

import hashlib
import json
import logging
from typing import Protocol

from pydantic import BaseModel, Field, ValidationError

from app.config import Settings, get_settings
from app.schemas import QuestionIn

log = logging.getLogger(__name__)


class GenerationError(RuntimeError):
    pass


class GeneratedQuestion(BaseModel):
    prompt: str
    options: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str
    topic: str


class GeneratedSet(BaseModel):
    questions: list[GeneratedQuestion]


class Generator(Protocol):
    def generate_questions(
        self, *, job_role: str, skills: list[str], difficulty: str, count: int
    ) -> list[QuestionIn]: ...

    def write_feedback(self, *, job_role: str, score: int, topics: list[dict]) -> str: ...


QUESTION_PROMPT = """You are a senior hiring manager writing a technical screening test.

Role: {job_role}
Seniority: {difficulty}
Skills to cover: {skills}

Write exactly {count} multiple-choice questions.
Rules:
- Practical, job-relevant scenarios (debugging, design choices, reading code), not trivia
  such as release years.
- Exactly 4 options per question, exactly one correct. Distractors must be plausible.
- Do not use "all of the above", "none of the above" or "I don't know".
- Vary the position of the correct option.
- Spread questions across the listed skills and set `topic` to the skill being tested.
- `explanation`: one or two sentences on why the correct option is right.
- Code, if any, goes inline in backticks.
"""

FEEDBACK_PROMPT = """You are reviewing a candidate's screening test for the role {job_role}.
Overall score: {score}%.
Per-topic results (correct/total): {topics}

Write 3 to 5 short sentences of constructive feedback addressed to the candidate:
name the strongest areas, name the topics to study next, and keep it encouraging and
specific. Plain text, no headings, no markdown."""


class GeminiGenerator:
    def __init__(self, api_key: str, model: str):
        from google import genai

        self._client = genai.Client(api_key=api_key)
        self._model = model

    def generate_questions(self, *, job_role, skills, difficulty, count):
        from google.genai import types

        prompt = QUESTION_PROMPT.format(
            job_role=job_role, difficulty=difficulty, skills=", ".join(skills), count=count
        )
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GeneratedSet,
                    temperature=0.8,
                ),
            )
            parsed = resp.parsed if isinstance(resp.parsed, GeneratedSet) else None
            data = parsed or GeneratedSet.model_validate(json.loads(resp.text or "{}"))
        except (ValidationError, ValueError) as exc:
            raise GenerationError("The AI returned questions in an unexpected format") from exc
        except Exception as exc:  # network / quota / auth errors from the SDK
            log.exception("Gemini question generation failed")
            raise GenerationError("Question generation is unavailable right now") from exc

        questions = [QuestionIn(**q.model_dump()) for q in data.questions[:count]]
        if not questions:
            raise GenerationError("The AI returned no questions")
        return questions

    def write_feedback(self, *, job_role, score, topics):
        try:
            resp = self._client.models.generate_content(
                model=self._model,
                contents=FEEDBACK_PROMPT.format(
                    job_role=job_role, score=score, topics=json.dumps(topics)
                ),
            )
            return (resp.text or "").strip() or template_feedback(score, topics)
        except Exception:
            log.exception("Gemini feedback failed; using template feedback")
            return template_feedback(score, topics)


class FakeGenerator:
    """Deterministic offline generator for local development and tests."""

    def generate_questions(self, *, job_role, skills, difficulty, count):
        out = []
        for i in range(count):
            skill = skills[i % len(skills)]
            seed = int(hashlib.sha256(f"{job_role}{skill}{i}".encode()).hexdigest(), 16)
            correct = seed % 4
            options = [f"Option {chr(65 + j)} about {skill}" for j in range(4)]
            options[correct] = f"The correct approach for {skill}"
            out.append(
                QuestionIn(
                    prompt=f"[{difficulty}] Sample {skill} question {i + 1} for a {job_role}?",
                    options=options,
                    correct_index=correct,
                    explanation=f"Sample explanation for {skill}.",
                    topic=skill,
                )
            )
        return out

    def write_feedback(self, *, job_role, score, topics):
        return template_feedback(score, topics)


def template_feedback(score: int, topics: list[dict]) -> str:
    ranked = sorted(topics, key=lambda t: t["correct"] / max(t["total"], 1), reverse=True)
    strong = [t["topic"] for t in ranked if t["correct"] == t["total"]]
    weak = [t["topic"] for t in ranked if t["correct"] / max(t["total"], 1) < 0.5]
    parts = [f"You scored {score}%."]
    if strong:
        parts.append(f"Strong areas: {', '.join(strong)}.")
    if weak:
        parts.append(f"Worth reviewing next: {', '.join(weak)}.")
    return " ".join(parts)


def build_generator(settings: Settings | None = None) -> Generator:
    s = settings or get_settings()
    provider = s.llm_provider
    if provider == "auto":
        provider = "gemini" if s.gemini_api_key else "fake"
    if provider == "gemini":
        if not s.gemini_api_key:
            raise RuntimeError("LLM_PROVIDER=gemini needs GEMINI_API_KEY")
        return GeminiGenerator(s.gemini_api_key, s.gemini_model)
    return FakeGenerator()


_generator: Generator | None = None


def get_generator() -> Generator:
    global _generator
    if _generator is None:
        _generator = build_generator()
    return _generator
