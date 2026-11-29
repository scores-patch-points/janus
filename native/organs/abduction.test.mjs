// native/organs/abduction.test.mjs — abduction (A1) and IBE against the posterior (A2) against golds the organ does not use, and falsifiers the golds catch.
// Gold (A1): brute force over EVERY subset of the abducibles, a forward-chaining closure written here, entailment and consistency checked per subset, then the
// subset-minimal ones kept. The organ uses label propagation (an ATMS), never enumerates subsets. Gold (A2): an explicit integer POPULATION whose size is the
// product of the denominators; each hypothesis's E-individuals are counted and the posterior's argmax is read off the counts, never a fraction.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/abduction.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { explain, closure, labels, minimize, ibeVersusBayes, simplicity, missingPremises } from "./abduction.js";
import { frac, posterior, eq, cmp } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
const canon = (fam) => fam.map((s) => [...s].sort().join(",")).sort().join(" | ");

// ---- the gold, written here and sharing nothing with the organ ----
function fc(rules, start) { const have = new Set(start); for (let pass = 0; pass <= rules.length; pass += 1) for (const r of rules) if (r.body.every((b) => have.has(b))) have.add(r.head); return have; }
function bruteForce({ rules, facts = [], abducibles, constraints = [] }, obs) {
  const ok = [];
  for (let m = 0; m < 1 << abducibles.length; m += 1) {
    const S = abducibles.filter((_, i) => m & (1 << i)), M = fc(rules, [...facts, ...S]);
    if (obs.every((o) => M.has(o)) && !constraints.some((c) => c.every((a) => M.has(a)))) ok.push(S);
  }
  return ok.filter((S) => !ok.some((T) => T.length < S.length && T.every((x) => S.includes(x))));
}
function randomTheory(r) {
  const atoms = Array.from({ length: ri(r, 4, 8) }, (_, i) => "a" + i), nab = ri(r, 1, Math.min(5, atoms.length - 1));
  const abducibles = atoms.slice(0, nab), rest = atoms.slice(nab);
  const rules = Array.from({ length: ri(r, 2, 10) }, () => ({ head: r() < 0.85 ? pick(r, rest) : pick(r, atoms), body: Array.from({ length: ri(r, 1, 3) }, () => pick(r, atoms)) }));
  const facts = r() < 0.4 ? [pick(r, rest)] : [];
  const constraints = Array.from({ length: ri(r, 0, 2) }, () => Array.from({ length: ri(r, 1, 2) }, () => pick(r, atoms)));
  const obs = Array.from({ length: ri(r, 1, 2) }, () => pick(r, rest.length ? rest : atoms));
  return { theory: { rules, facts, abducibles, constraints }, obs };
}

test("A1: label propagation equals brute force over every subset of the abducibles on 3,000 seeded Horn theories (cycles, facts, constraints included)", () => {
  const r = lcg(101); const seen = { many: 0, none: 0, single: 0, already: 0, pruned: 0, cyclic: 0, badFacts: 0 };
  for (let i = 0; i < 3000; i += 1) {
    const { theory, obs } = randomTheory(r), got = explain(theory, obs), want = bruteForce(theory, obs);
    assert.equal(canon(got.explanations), canon(want), JSON.stringify({ theory, obs, got: got.explanations, want }));
    for (const E of got.explanations) { const M = closure(theory, E); assert.ok(obs.every((o) => M.has(o)), "each explanation entails the observation (the organ's own closure)"); }
    if (got.explanations.length > 1) seen.many += 1; else if (got.explanations.length === 0) seen.none += 1; else seen.single += 1;
    if (got.alreadyEntailed) seen.already += 1; if (got.inconsistentFacts) seen.badFacts += 1;
    const unpruned = bruteForce({ ...theory, constraints: [] }, obs); if (canon(unpruned) !== canon(want)) seen.pruned += 1;
    if (theory.rules.some((x) => x.body.includes(x.head)) || theory.rules.some((x) => theory.rules.some((y) => y.body.includes(x.head) && x.body.includes(y.head)))) seen.cyclic += 1;
  }
  console.log("A1 abduction cases:", JSON.stringify(seen));
  for (const [k, v] of Object.entries(seen)) assert.ok(v > 0, `branch ${k} exercised: ${JSON.stringify(seen)}`);
});

test("A1 worked cases: the wet lawn has two rival licences; Peirce's beans; an integrity constraint removes a licence; a conjunctive observation needs a joint one", () => {
  const lawn = { rules: [{ head: "wet", body: ["rain"] }, { head: "wet", body: ["sprinkler"] }, { head: "streetWet", body: ["rain"] }], abducibles: ["rain", "sprinkler"] };
  assert.equal(canon(explain(lawn, "wet").explanations), "rain | sprinkler");
  assert.equal(canon(explain(lawn, ["wet", "streetWet"]).explanations), "rain", "only rain licenses both");
  assert.equal(canon(explain({ ...lawn, facts: ["sunny"], constraints: [["sunny", "rain"]] }, "wet").explanations), "sprinkler", "rain is inconsistent with the declared sunny day");
  // Peirce (SEP abduction §1.1 recounts it): all the beans from this bag are white; these beans are white; so, perhaps, these beans are from this bag.
  const beans = { rules: [{ head: "white", body: ["fromBag"] }], abducibles: ["fromBag"] };
  assert.equal(canon(missingPremises(beans, "white").explanations), "fromBag");
  assert.equal(explain({ ...beans, facts: ["white"] }, "white").alreadyEntailed, true, "an observation the facts already entail needs no premise");
  assert.deepEqual(explain({ rules: [{ head: "p", body: ["q"] }, { head: "q", body: ["p"] }], abducibles: ["h"] }, "p").explanations, [], "a cycle with no grounded support licenses nothing (least fixpoint)");
  assert.deepEqual(minimize([["b", "a"], ["a"], ["a", "c"], ["a"]]), [["a"]]);
  assert.ok(labels(lawn).get("wet").length === 2);
});

test("A1 FALSIFIER: two broken variants (the integrity constraints ignored; minimality dropped) disagree with the brute-force gold, and the gold catches both", () => {
  const r = lcg(102); let ignoredCaught = 0, nonMinimalCaught = 0, cases = 0;
  for (let i = 0; i < 2000; i += 1) {
    const { theory, obs } = randomTheory(r), want = canon(bruteForce(theory, obs)); cases += 1;
    const broken1 = explain({ ...theory, constraints: [] }, obs).explanations;      // mutated: constraints thrown away
    if (canon(broken1) !== want) ignoredCaught += 1;
    const allOk = []; for (let m = 0; m < 1 << theory.abducibles.length; m += 1) { const S = theory.abducibles.filter((_, j) => m & (1 << j)), M = closure(theory, S); if (obs.every((o) => M.has(o)) && !theory.constraints.some((c) => c.every((a) => M.has(a)))) allOk.push(S); }
    if (canon(allOk) !== want) nonMinimalCaught += 1;                                 // mutated: every adequate set, minimal or not
  }
  console.log(`A1 falsifier: ${cases} cases; constraints-ignored caught ${ignoredCaught}; minimality-dropped caught ${nonMinimalCaught}`);
  assert.ok(ignoredCaught > 0 && nonMinimalCaught > 0, `caught ${ignoredCaught} and ${nonMinimalCaught}`);
});

// ---- A2 ----
function populationArgmax(hs) {   // integer counting gold
  const N = hs.reduce((p, h) => p * h.prior[1] * h.likelihood[1], 1n);
  const counts = hs.map((h) => { const H = (N * h.prior[0]) / h.prior[1]; return (H * h.likelihood[0]) / h.likelihood[1]; });
  const tot = counts.reduce((a, b) => a + b, 0n), max = counts.reduce((a, b) => (b > a ? b : a), -1n);
  return { counts, tot, ids: hs.filter((_, i) => counts[i] === max).map((h) => h.id) };
}
function randomHyps(r, equalPriors) {
  const k = ri(r, 2, 4), d = ri(r, k, 12); let parts;
  if (equalPriors) parts = new Array(k).fill(1).map(() => [1, k]);
  else { const cuts = Array.from({ length: k - 1 }, () => ri(r, 0, d)).sort((a, b) => a - b), pts = [0, ...cuts, d]; parts = pts.slice(1).map((x, i) => [x - pts[i], d]); }
  return parts.map((p, i) => { const ld = ri(r, 1, 10); return { id: "H" + i, prior: frac(p[0], p[1]), likelihood: frac(ri(r, 0, ld), ld) }; });
}

test("A2: the posterior agrees with population counting on 3,000 seeded hypothesis sets; with EQUAL priors IBE-by-likelihood always picks the posterior's choice", () => {
  const r = lcg(103); let checked = 0, equalAgree = 0, unequal = 0, disagree = 0, disjoint = 0, refused = 0;
  for (let i = 0; i < 3000; i += 1) {
    const equal = i % 3 === 0, hs = randomHyps(r, equal), g = populationArgmax(hs);
    if (g.tot === 0n) { assert.throws(() => ibeVersusBayes(hs), RangeError); refused += 1; continue; }
    const got = ibeVersusBayes(hs);
    hs.forEach((h, j) => { const p = got.posterior[h.id]; assert.equal(p[0] * g.tot, g.counts[j] * p[1], `posterior of ${h.id}`); });
    assert.deepEqual([...got.bayes].sort(), [...g.ids].sort()); checked += 1;
    if (equal) { assert.equal(got.agree, true, "equal priors: the likelihood ranking IS the posterior ranking"); equalAgree += 1; }
    else { unequal += 1; if (!got.agree) disagree += 1; if (!got.overlap) disjoint += 1; }
  }
  console.log(`A2: ${checked} posteriors checked (${refused} refused, P(E)=0); equal priors agreed ${equalAgree}/${equalAgree}; unequal priors: IBE's set differs from the posterior's in ${disagree}/${unequal}, shares no id in ${disjoint}/${unequal} (EXPLORATORY, seeded draws)`);
  assert.ok(checked > 0 && equalAgree > 0 && disagree > 0 && disjoint > 0 && refused > 0, "every branch exercised");
});

test("A2 worked case: the base rate. A rare condition explains the sign best (likelihood 1) and a common one less well; the posterior picks the common one", () => {
  const hs = [{ id: "rare", prior: frac(1, 1000), likelihood: frac(1) }, { id: "common", prior: frac(199, 1000), likelihood: frac(1, 5) }, { id: "neither", prior: frac(4, 5), likelihood: frac(1, 100) }];
  const v = ibeVersusBayes(hs);
  assert.deepEqual(v.ibe, ["rare"]); assert.deepEqual(v.bayes, ["common"]); assert.equal(v.agree, false); assert.equal(v.overlap, false);
  // two hypotheses: the organ's posterior equals bayes.js's ratio form
  const two = ibeVersusBayes([{ id: "h", prior: frac(1, 3), likelihood: frac(3, 4) }, { id: "k", prior: frac(2, 3), likelihood: frac(1, 4) }]);
  assert.ok(eq(two.posterior.h, posterior({ prior: frac(1, 3), likelihood: frac(3, 4), likelihoodNot: frac(1, 4) })));
  // a declared simplicity score over A1's explanations: the fewest-premise licence ranks first; the posterior may disagree
  const s = ibeVersusBayes([{ id: "one", prior: frac(1, 10), likelihood: frac(1), score: simplicity(["x"]) }, { id: "two", prior: frac(9, 10), likelihood: frac(1), score: simplicity(["y", "z"]) }], { by: "score" });
  assert.deepEqual(s.ibe, ["one"]); assert.deepEqual(s.bayes, ["two"]);
});

test("A2 FALSIFIER: a 'posterior' that drops the prior (normalised likelihood) disagrees with the counting gold, and the gold catches it", () => {
  const r = lcg(104); let caught = 0, n = 0;
  for (let i = 0; i < 1000; i += 1) {
    const hs = randomHyps(r, false), g = populationArgmax(hs); if (g.tot === 0n) continue; n += 1;
    const lmax = hs.reduce((m, h) => (m === null || cmp(h.likelihood, m) > 0 ? h.likelihood : m), null), broken = hs.filter((h) => eq(h.likelihood, lmax)).map((h) => h.id);
    if ([...broken].sort().join() !== [...g.ids].sort().join()) caught += 1;
  }
  console.log(`A2 falsifier: prior-blind argmax caught by the counting gold in ${caught}/${n}`);
  assert.ok(caught > 0);
});

test("typed refusals: a malformed rule, an empty observation, priors that do not sum to 1, duplicate ids", () => {
  assert.throws(() => explain({ rules: [{ head: "p" }], abducibles: [] }, "p"), TypeError);
  assert.throws(() => explain({ rules: [], abducibles: ["h"] }, []), TypeError);
  assert.throws(() => ibeVersusBayes([{ id: "a", prior: frac(1, 2), likelihood: frac(1, 2) }]), RangeError);
  assert.throws(() => ibeVersusBayes([{ id: "a", prior: frac(1, 2), likelihood: frac(1, 2) }, { id: "a", prior: frac(1, 2), likelihood: frac(1, 2) }]), TypeError);
});
