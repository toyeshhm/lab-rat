import pytest

from labrat.stats import bh_adjust, nights_needed, permutation_p, sign_flip_p, verdict


def test_identical_groups_give_p_one() -> None:
    assert permutation_p([5.0, 5.0, 5.0], [5.0, 5.0]) == 1.0


def test_fully_separated_groups_exact_p() -> None:
    # 70 ways to split 8 nights 4/4; only the 2 most extreme splits match the observed gap.
    assert permutation_p([1.0, 2.0, 3.0, 4.0], [10.0, 11.0, 12.0, 13.0]) == pytest.approx(2 / 70)


def test_large_groups_fall_back_to_seeded_sampling() -> None:
    a = [float(x) for x in range(12)]
    b = [float(x) + 20 for x in range(12)]
    p = permutation_p(a, b, rounds=2000)
    assert p == permutation_p(a, b, rounds=2000)  # same seed, same answer
    assert p < 0.01


def test_sign_flip_exact_all_positive() -> None:
    # 32 sign patterns for 5 people; only all-plus and all-minus are as extreme.
    assert sign_flip_p([1.0, 2.0, 3.0, 4.0, 5.0]) == pytest.approx(2 / 32)


def test_sign_flip_large_samples() -> None:
    p = sign_flip_p([1.0] * 20, rounds=2000)
    assert p < 0.01


def test_bh_adjust_known_values() -> None:
    assert bh_adjust([0.01, 0.04, 0.03, 0.005]) == pytest.approx([0.02, 0.04, 0.04, 0.02])


def test_bh_adjust_empty() -> None:
    assert bh_adjust([]) == []


def test_nights_needed_from_effect_size() -> None:
    # Gap of 2, pooled SD sqrt(2): 2 * (1.96 + 0.84)^2 * 2 / 4 = 7.85, so 8 nights per side.
    assert nights_needed([0.0, 2.0], [2.0, 4.0]) == 8


def test_nights_needed_no_gap_is_none() -> None:
    assert nights_needed([1.0, 3.0], [3.0, 1.0]) is None


def test_nights_needed_no_spread() -> None:
    assert nights_needed([1.0, 1.0], [3.0, 3.0]) == 2


def test_verdicts() -> None:
    assert verdict(q=0.01, n_a=4, n_b=5, needed=3) == "likely real"
    assert verdict(q=0.01, n_a=2, n_b=5, needed=3) == "need 1 more night"
    assert verdict(q=0.30, n_a=3, n_b=5, needed=9) == "need 10 more nights"  # 6 + 4: both sides
    # the estimate is already met, yet still not clear after correction
    assert verdict(q=0.30, n_a=5, n_b=6, needed=3) == "too noisy to tell yet"
    assert verdict(q=0.30, n_a=3, n_b=5, needed=None) == "no sign of a difference yet"
    assert verdict(q=0.30, n_a=3, n_b=5, needed=400) == "too noisy to tell yet"
    assert verdict(q=0.30, n_a=3, n_b=5, needed=40) == "too noisy to tell yet"  # 37 + 35 more
