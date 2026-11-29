# PRE-REGISTRATION — CM-1: the commons, single turn against evolution (Ostrom)

Written 2026-11-29 BEFORE `experiments/commons/run.mjs` has produced a number on the seeds below. The sha256 of this file, of
`native/organs/commons.js` and of `run.mjs` is written to `STAMP.json` with the UTC time, and `run.mjs` REFUSES to run if any of the three
no longer hashes to its stamp. Anything that changes after the stamp is an AMENDMENT in a later file with its reason; this file is never edited.

## 0. What is being decided, and what this is not

The owner (2026-11-29): "focus on the Ostrom evolution over single turn game theory". The question: given a common-pool resource, what
FOLLOWS from the single-turn game (the tragedy: every user takes the cap), and what follows when the users carry Ostrom's six conditions
(SEP *Free Rider Problem* §4 "Solving Free Rider Problems", quoting Ostrom 2010) and groups that keep their resource are copied
(SEP *Prisoner's Dilemma* §16 "Evolution", §21 "Group Selection and the Haystack PD").

**This is a MECHANISM test of a model, said first.** It decides what follows from declared conditions inside `native/organs/commons.js`.
It is NOT evidence about human groups: SEP says solving a free-rider problem "is a topic for empirical investigation, rather than
game-theoretic calculation", and Ostrom's evidence is field and laboratory work this does not reproduce. The mapping from each of the six
sentences to a mechanism is OURS (a candidate, listed in the organ's header). The 1990 eight design principles are received, not read.

**Deviation disclosed before the stamp.** The organ was developed on seeds 1–8 (and the test file's seeds), and I SAW these dev results:
with all six conditions, groups starting with three or more greedy members of six die in their first season and the rest did not die
later; with none, every group died; removing `communication` or `capital` killed every group; removing `importance` changed little;
group selection from a random start raised `communication` and `capital` to about 0.9 against about 0.5 under the null, and the others
less. Two model choices were changed after seeing dev runs, both before this file: members switch after every round, not only at the
season's end (otherwise no fine can deter inside the horizon), and a reciprocator trusts on the count of others who kept the rule, not on
whether the stock fell (a hair trigger that never forgave). The predictions below are OSTROM'S (as SEP states them), not fitted to dev;
where dev already suggests one will fail, it stays as written and its failure will be reported.
A DRY RUN of the stamped instrument (`run.mjs --dry`, dev seeds 1–30, written outside the experiment) was made to check the code runs;
on those dev seeds P4-importance, P6-importance and P9 (group size; survival ROSE with n) were falsified and the rest held. They stay as written.

## 1. Inputs

- Dials: `DIALS` in the organ as stamped (K 100, r 1/2, n 6, cap 5, T 10, detect 1/2, fines 2-4-8-16, levy 0, noise 1/2, imitate 1/5,
  mutate 1/50, innovate 1/50), each with its reason in the organ. Maximum sustainable yield 12 a round; n x cap = 30.
- FRESH SEEDS, never run before: `20261129000 + k` reduced mod 2^32 by the LCG, k = 0..29 (30 seeds per arm). Every arm uses the same 30.
- Fixed-institution arms: 24 groups, 20 seasons, `selection: "none"`, no innovation, initial greedy share 1/2 per member.
- Evolution arms: 24 groups, 200 seasons, innovation on, initial greedy share 1/2.

## 2. Arms

- A. SINGLE TURN: `allCapCollapse(DIALS)` (the predicted round of death when all take the cap) and `myopicTake` (cap weakly dominant in a round).
- B. FIXED: NONE (no condition); ALL6; ALL6 minus each one condition (6 arms); each condition alone (6 arms).
- C. EVOLUTION: start random (`{ chance: [1, 2] }` per flag) with `selection: "groups"` (REAL) and `selection: "revive"` (NULL: the same deaths,
  a dead group restored with its own institution, so survival chooses nothing).
- D. EVOLUTION FROM NOTHING: start with no condition, `selection: "groups"`.
- E. GROUP SIZE: ALL6 fixed with n x cap = 30 held: n ∈ {3, 5, 6, 10, 15, 30}, cap = 30 / n.
- F. SENSITIVITY (exploratory, no prediction): arm C REAL with levy 1.

## 3. Measures (each quoted with its split FRESH-SEEDS, EXPLORATORY model, and the stamp)

- survival(arm) = groups alive at the end of 20 seasons / groups started, pooled over seeds, with a Wilson 95% interval.
- late deaths(arm) = deaths after a group's first season.
- yield = net harvest per round run by living groups / maximum sustainable yield.
- freq(c) at season 200 = share of living groups holding condition c, per seed; the REAL minus NULL difference of means over seeds, tested
  by a seeded label permutation over the 60 seed-results (10,000 permutations, LCG seed 20261129); a condition is SELECTED when the
  one-sided permutation p < 0.05 / 6 (Bonferroni over the six; alpha 0.05 is the declared convention, not a tuned number).

## 4. Predictions and their falsifiers

- P1 (single turn): the predicted all-cap world dies (a finite round), and the cap is weakly dominant. Falsifier: either fails.
- P2 (the single-turn prediction holds without Ostrom's conditions): survival(NONE) = 0. Falsifier: any NONE group alive at season 20.
- P3 (Ostrom against the single turn): survival(ALL6) > survival(NONE), Wilson intervals disjoint. Falsifier: overlapping intervals.
- P4 (each condition matters, Ostrom's "when six main conditions are met"): for every condition c, survival(ALL6 − c) < survival(ALL6)
  with disjoint Wilson intervals. Falsifier, per condition: overlapping intervals or the reverse. (Dev suggests `importance` will fail.)
- P5 (no one condition suffices): survival(c alone) < survival(ALL6) for every c, disjoint intervals. Falsifier per condition.
- P6 (the institutions EVOLVE): every condition is SELECTED in C (REAL over NULL, §3). Falsifier per condition: not selected.
- P7 (selection keeps the commons): late deaths per group-season in C REAL < in C NULL (Wilson intervals disjoint).
- P8 (from nothing, nothing evolves; the single-turn world): every world in D is extinct. Falsifier: any world alive at season 200.
- P9 (smaller groups, SEP: "more easily satisfied in smaller groups"): survival in E falls with n: Spearman ρ(n, survival) < 0 and
  survival(n=3) > survival(n=30) with disjoint intervals. Falsifier: either fails.

A prediction that fails is reported as failed with its falsifier and is never re-run, re-seeded or re-dialed.
