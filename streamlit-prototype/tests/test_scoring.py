import pytest

from focusflow.scoring import ASRS_QUESTIONS, score_asrs


def test_all_never_is_negative():
    r = score_asrs([0] * 18)
    assert r["total"] == 0 and not r["screen_positive"] and r["part_a_positive_items"] == 0


def test_part_a_thresholds_differ_by_item():
    # items 1-3 flag at Sometimes (2); items 4-6 only at Often (3)
    answers = [2, 2, 2, 2, 2, 2] + [0] * 12
    assert score_asrs(answers)["part_a_positive_items"] == 3
    answers = [2, 2, 2, 3, 3, 3] + [0] * 12
    r = score_asrs(answers)
    assert r["part_a_positive_items"] == 6 and r["screen_positive"]


def test_four_flagged_items_is_positive():
    r = score_asrs([2, 2, 2, 3] + [0] * 14)
    assert r["part_a_positive_items"] == 4 and r["screen_positive"]


def test_subscales_partition_the_total():
    r = score_asrs([4] * 18)
    assert r["inattention"] == 36 and r["hyperactivity"] == 36 and r["total"] == 72
    assert r["inattention_pct"] == r["hyperactivity_pct"] == 100


@pytest.mark.parametrize("bad", [[0] * 17, [5] + [0] * 17, [-1] + [0] * 17])
def test_invalid_answers_rejected(bad):
    with pytest.raises(ValueError):
        score_asrs(bad)


def test_question_count():
    assert len(ASRS_QUESTIONS) == 18
