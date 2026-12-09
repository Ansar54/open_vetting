from collections import OrderedDict

from app.models import Question


def score_answers(
    questions: list[Question], selections: dict[str, int | None]
) -> tuple[int, int, list[dict], dict[str, bool]]:
    """Deterministic scoring against the stored answer key.

    Returns (percent, correct_count, per-topic breakdown, per-question correctness).
    Unanswered questions count as wrong.
    """
    topics: OrderedDict[str, dict] = OrderedDict()
    correctness: dict[str, bool] = {}
    correct = 0
    for q in questions:
        ok = selections.get(q.id) == q.correct_index
        correctness[q.id] = ok
        correct += ok
        name = q.topic or "General"
        t = topics.setdefault(name, {"topic": name, "correct": 0, "total": 0})
        t["total"] += 1
        t["correct"] += ok
    total = len(questions)
    percent = round(100 * correct / total) if total else 0
    return percent, correct, list(topics.values()), correctness
