# CM-1 ANALYSIS — what the single turn gets right, and where evolution over seasons overturns it

Split: FRESH SEEDS (20261129000 + k, k = 0..29), one run, EXPLORATORY model; stamp 2026-11-29T04:02:00.785Z, organ sha256
`87e7e029…fe41b` (STAMP.json). Every number is inside the model (`native/organs/commons.js`); none is a claim about human groups (PREREG §0).
Numbers are from RESULTS.md and results.json; nothing here was re-run.

## 1. The single turn is right about what it can see
Taking the cap is weakly dominant in a round (enumerated), every pure Nash equilibrium of the appropriation game over-appropriates
(217 of 300 seeded games strictly, `commons.test.mjs`), and a world where all take the cap dies in round 5. With none of Ostrom's
conditions the evolving model agrees: 0 of 720 groups survive (P2 held), and the control test shows this for every mix of strategies.
The model is not rigged toward cooperation.

## 2. Where evolution overturns it
With all six conditions, 269 of 720 groups survive 20 seasons (Wilson 0.339–0.410, P3 held). The deaths are almost all in a group's first
season: 6 of 720 groups die later. A group that starts with half or more of its members greedy dies before any rule can work (dev,
disclosed in PREREG); the institutions keep a commons that begins mostly trusting, and they do not rescue one that does not.
Survivors harvest 1.061 x the maximum sustainable yield per round, against 2.291 for groups mining their stock to death.

## 3. Which of the six conditions carry it (P4, P5)
- **Necessary in the model:** communication (removing it: 0/720) and capital (0/720). Without a stated rule there is nothing to break or
  enforce, so monitoring has nothing to act on. Without a trusting opening, reciprocators that trust on a majority fall into a defection
  they never leave (SEP PD §14.1's point that an unforgiving rule cannot recover).
- **Strong:** reputation (42/720 without it): copying a rule-breaker who out-earned you is what spreads greed.
- **Moderate:** information (120/720 without), monitoring (170/720 without).
- **No effect: importance** (269/720 with or without; **P4-importance FALSIFIED**). Falsifier: identical survival. The finding is about
  OUR MAPPING (judging a strategy by its whole season rather than its last round), not about Ostrom: with switching after every round, the
  ordering of payoffs a member compares is almost always the same under both windows.
- **No condition alone keeps any group** (0/720 each; P5 held): in the model the conditions work only together, as SEP's "when six main
  conditions are met" says.

## 4. The institutions evolve (P6, P7)
From a random start, group selection (a dead group replaced by a copy of a survivor, weighted by yield) raises communication 0.49 → 0.84,
capital 0.49 → 0.94, reputation 0.50 → 0.73, monitoring 0.49 → 0.63 and information 0.50 → 0.63 over the revive null, each with one-sided
permutation p ≤ 0.0004 (5 of 6 selected). **Importance is not selected** (0.535 against 0.460, p = 0.020 > 0.05/6; **P6-importance
FALSIFIED**), consistent with §3. Late deaths fall from 0.943 per group-season under the null to 0.067 (P7 held).

## 5. Nothing evolves from nothing (P8)
Start every group with no condition and all 30 worlds die in their first season (P8 held). Selection needs variation to work on, and the
single-turn world never lives long enough to produce it. In the model, institutions are not invented under the tragedy. They have to be
present, at least in some groups, before the tragedy closes. This is the model's version of "previous successes".

## 6. Smaller groups did not fare better (P9 FALSIFIED)
SEP: the conditions "are more easily satisfied in smaller groups". In the model survival ROSE with group size (Spearman +0.83; n = 3:
0.075, n = 30: 0.424). Falsifier: the sign. A candidate reason, NOT tested: the arm holds n x cap = 30, so one greedy member takes a
smaller share of the yield as n grows, and the model has no cost of communicating or monitoring that grows with n. The model omits what
makes large groups hard; the prediction failed for that reason or another, and it stays failed.

## 7. Costly monitoring is not selected (sensitivity, no prediction)
With a levy of 1 a member a round for monitoring, monitoring falls to 0.44 (p = 0.92) while the other selected conditions stay selected.
This is SEP free-rider §4's warning in the model: sanctioning swaps "one free rider problem for another (more tolerable) one", and here
groups that skip the cost out-copy groups that pay it.

## What remains a gap
Mixed equilibria and extensive-form games (T3 is single-turn only); a cost of group size; second-order free riding by monitors who are
members rather than a levy; Ostrom's 1990 principles from a read source; and reading a commons from prose, which is khora's reader.
