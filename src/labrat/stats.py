"""Small-sample statistics for Lab Rat, kept honest.

Groups here are 2 to 11 nights, so nothing assumes a normal distribution:
- permutation_p: two-sided test of the difference in means between two groups of nights.
- sign_flip_p: two-sided test that per-person differences average to zero (room-wide cards).
- bh_adjust: Benjamini-Hochberg, because every card tests many metrics at once.
- nights_needed: nights per side to detect the observed gap at 80% power, alpha 0.05.

The shuffle treats nights as exchangeable. On the real export (Nov 24-Dec 4, 14 people with
5+ back-to-back nights) one night barely predicts the next: mean lag-1 correlation per measure
runs -0.20 to +0.09. So whole-night shuffles stand; block shuffles would throw away most splits
of groups this small. Recheck this if longer runs of nights arrive.
"""

import itertools
import math
import random
import statistics

EXACT_LIMIT = 100_000  # enumerate every split up to this many, else sample
ALPHA = 0.05
Z_SUM = 1.959964 + 0.841621  # two-sided alpha 0.05 plus 80% power
MIN_NIGHTS_FOR_REAL = 3
MAX_USEFUL_NIGHTS = 60  # past this, the nights vary too much for this gap to show
TOL = 1e-9


def _gap(a: list[float], b: list[float]) -> float:
    return statistics.fmean(a) - statistics.fmean(b)


def permutation_p(a: list[float], b: list[float], rounds: int = 20_000, seed: int = 0) -> float:
    pooled, k = a + b, len(a)
    observed = abs(_gap(a, b)) - TOL
    if math.comb(len(pooled), k) <= EXACT_LIMIT:
        hits = total = 0
        for idx in itertools.combinations(range(len(pooled)), k):
            chosen = set(idx)
            ga = [pooled[i] for i in idx]
            gb = [v for i, v in enumerate(pooled) if i not in chosen]
            hits += abs(_gap(ga, gb)) >= observed
            total += 1
        return hits / total
    rng = random.Random(seed)  # noqa: S311  reproducible shuffles for a test, not security
    hits = 0
    for _ in range(rounds):
        shuffled = rng.sample(pooled, len(pooled))
        hits += abs(_gap(shuffled[:k], shuffled[k:])) >= observed
    return (hits + 1) / (rounds + 1)


def sign_flip_p(diffs: list[float], rounds: int = 20_000, seed: int = 0) -> float:
    observed = abs(statistics.fmean(diffs)) - TOL
    if 2 ** len(diffs) <= EXACT_LIMIT:
        signs = itertools.product((1, -1), repeat=len(diffs))
        flips = [
            abs(statistics.fmean([s * d for s, d in zip(sg, diffs, strict=True)])) for sg in signs
        ]
        return sum(f >= observed for f in flips) / len(flips)
    rng = random.Random(seed)  # noqa: S311  reproducible shuffles for a test, not security
    hits = 0
    for _ in range(rounds):
        hits += abs(statistics.fmean([d if rng.random() < 0.5 else -d for d in diffs])) >= observed  # noqa: PLR2004
    return (hits + 1) / (rounds + 1)


def bh_adjust(ps: list[float]) -> list[float]:
    m = len(ps)
    order = sorted(range(m), key=lambda i: ps[i])
    q = [0.0] * m
    running = 1.0
    for rank in range(m, 0, -1):
        i = order[rank - 1]
        running = min(running, ps[i] * m / rank)
        q[i] = running
    return q


def nights_needed(a: list[float], b: list[float]) -> int | None:
    gap = _gap(a, b)
    if abs(gap) < TOL:
        return None
    pooled_var = ((len(a) - 1) * statistics.variance(a) + (len(b) - 1) * statistics.variance(b)) / (
        len(a) + len(b) - 2
    )
    if pooled_var < TOL:
        return 2
    return max(2, math.ceil(2 * Z_SUM**2 * pooled_var / gap**2))


def verdict(*, q: float, n_a: int, n_b: int, needed: int | None) -> str:
    fewest = min(n_a, n_b)
    if q < ALPHA and fewest >= MIN_NIGHTS_FOR_REAL:
        return "likely real"
    if needed is None:
        return "no sign of a difference yet"
    if needed > MAX_USEFUL_NIGHTS:
        return "too noisy to tell yet"
    # the estimate is nights per side, so count what both sides still lack
    target = max(needed, MIN_NIGHTS_FOR_REAL)
    more = max(0, target - n_a) + max(0, target - n_b)
    # 0: enough nights by the estimate, still unclear after correcting for every measure
    if more == 0 or more > MAX_USEFUL_NIGHTS:
        return "too noisy to tell yet"
    return f"need {more} more night{'s' if more > 1 else ''}"
