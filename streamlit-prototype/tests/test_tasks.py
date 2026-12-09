from focusflow.tasks import d_prime, domain_score, summarize, summarize_signal_task


def trial(is_target, responded, rt=None, extra=0):
    return {"is_target": is_target, "responded": responded, "rt": rt, "extra": extra}


def test_perfect_signal_task():
    trials = [trial(True, True, 400)] * 10 + [trial(False, False)] * 40
    m = summarize_signal_task(trials)
    assert m["omissions"] == 0 and m["commissions"] == 0
    assert m["rt_mean"] == 400 and m["d_prime"] > 2.5
    assert domain_score("cpt", m) > 70


def test_errors_counted_and_anticipatory_excluded():
    trials = ([trial(True, True, 100), trial(True, True, 500), trial(True, False)]
              + [trial(False, True, 300), trial(False, False)])
    m = summarize_signal_task(trials)
    assert m["omissions"] == 1 and m["commissions"] == 1 and m["anticipatory"] == 1
    assert m["rt_mean"] == 500


def test_d_prime_finite_at_extremes():
    assert abs(d_prime(10, 10, 0, 40)) < 10
    assert d_prime(0, 10, 40, 40) < 0
    assert d_prime(0, 0, 0, 0) == 0.0


def test_stroop_interference():
    trials = ([{"congruent": True, "correct": True, "rt": 600}] * 10
              + [{"congruent": False, "correct": True, "rt": 800}] * 10
              + [{"congruent": False, "correct": False, "rt": 2000}])
    m = summarize("stroop", trials)
    assert m["interference_ms"] == 200 and m["errors_incongruent"] == 1
    assert 0 <= domain_score("stroop", m) <= 100


def test_span_best_correct_length():
    trials = [
        {"direction": "forward", "length": 3, "correct": True},
        {"direction": "forward", "length": 4, "correct": True},
        {"direction": "forward", "length": 5, "correct": False},
        {"direction": "backward", "length": 3, "correct": True},
    ]
    m = summarize("span", trials)
    assert m["span_forward"] == 4 and m["span_backward"] == 3 and m["total_correct"] == 3
    assert 0 <= domain_score("span", m) <= 100


def test_scores_bounded_for_awful_run():
    trials = [trial(True, False)] * 10 + [trial(False, True, 200)] * 40
    m = summarize_signal_task(trials)
    for t in ("cpt", "gonogo"):
        assert 0 <= domain_score(t, m) <= 100
