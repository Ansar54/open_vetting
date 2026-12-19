from app.models import Attempt
from app.schemas import QuestionReview, ResultDetailOut, ResultOut, TopicScore, UserOut


def build_result(t: Attempt, detail: bool = False) -> ResultOut | ResultDetailOut:
    a = t.assessment
    base = {
        "attempt_id": t.id,
        "assessment_id": a.id,
        "assessment_title": a.title,
        "candidate": UserOut.model_validate(t.candidate),
        "started_at": t.started_at,
        "submitted_at": t.submitted_at,
        "score": t.score,
        "correct_count": t.correct_count,
        "total": len(a.questions),
        "passed": None if t.score is None else t.score >= a.pass_threshold,
        "topics": [TopicScore(**x) for x in (t.topic_breakdown or [])],
        "feedback": t.feedback,
    }
    if not detail:
        return ResultOut(**base)
    by_q = {ans.question_id: ans for ans in t.answers}
    review = []
    for q in a.questions:
        ans = by_q.get(q.id)
        review.append(
            QuestionReview(
                question_id=q.id,
                prompt=q.prompt,
                options=q.options,
                selected_index=ans.selected_index if ans else None,
                correct_index=q.correct_index,
                is_correct=bool(ans and ans.is_correct),
                explanation=q.explanation,
                topic=q.topic,
            )
        )
    return ResultDetailOut(**base, review=review)
