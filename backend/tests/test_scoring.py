from app.models import Question
from app.services.generator import FakeGenerator, template_feedback
from app.services.scoring import score_answers


def _q(i, correct, topic):
    return Question(
        id=f"q{i}",
        position=i,
        prompt="?",
        options=["a", "b", "c", "d"],
        correct_index=correct,
        topic=topic,
    )


def test_score_answers_breakdown():
    qs = [_q(0, 1, "SQL"), _q(1, 2, "SQL"), _q(2, 0, "Python")]
    pct, correct, topics, ok = score_answers(qs, {"q0": 1, "q1": 0, "q2": None})
    assert (pct, correct) == (33, 1)
    assert topics == [
        {"topic": "SQL", "correct": 1, "total": 2},
        {"topic": "Python", "correct": 0, "total": 1},
    ]
    assert ok == {"q0": True, "q1": False, "q2": False}


def test_empty_assessment_scores_zero():
    assert score_answers([], {})[0] == 0


def test_fake_generator_is_deterministic_and_valid():
    g = FakeGenerator()
    a = g.generate_questions(job_role="r", skills=["x"], difficulty="mid", count=3)
    b = g.generate_questions(job_role="r", skills=["x"], difficulty="mid", count=3)
    assert a == b
    assert all("correct" in q.options[q.correct_index] for q in a)


def test_template_feedback_mentions_weak_topics():
    text = template_feedback(
        50,
        [{"topic": "SQL", "correct": 0, "total": 2}, {"topic": "Python", "correct": 2, "total": 2}],
    )
    assert "SQL" in text and "Python" in text
