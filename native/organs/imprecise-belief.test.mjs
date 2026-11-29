// native/organs/imprecise-belief.test.mjs — credal sets and ranking functions against golds that reach the same numbers another way.
// Gold A (brute force over the hull, not over vertices only): every mixture of the vertices on a lattice of weights (denominator 4) is a member; the
//   organ's lower/upper must be attained among them and no member may fall outside. Conjugacy: upper P(A) = 1 - lower P(not A).
// Gold B (generalized Bayes rule): mu = lower P(A|B) solves lowerE[ I_B (I_A - mu) ] = 0 exactly, with the sign positive just below and negative just above.
// Gold C (dilation): the received coin case dilates [1/2, 1/2] to [0, 1] on both cells; a single precise vertex never dilates (total probability).
// Gold D (ranking laws by direct recomputation over every event): negation, disjunction, conjunction kappa(A n B) = kappa(A) + kappa(B|A); beliefs are
//   exactly the supersets of the core kappa^-1(0) (so consistent and closed); conditionalization gives each cell its rank and keeps every rank inside it
//   (rigidity); A -> n sets the two-sided rank to n; A ^ n raises it by n.
// FALSIFIERS: the naive ratio lower P(A n B) / lower P(B); conditionalization that forgets to subtract kappa(E); a conditional rank without the subtraction.
// EXPLORATORY: seeded cases, nothing held out. Run: node --test native/organs/imprecise-belief.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as IB from "./imprecise-belief.js";
import { frac, add, mul, div, sub, cmp, eq, ZERO, ONE } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
function randomVector(r, states, den, positive = false) {
  const lo = positive ? 1 : 0, parts = states.map(() => ri(r, lo, den));
  if (parts.every((x) => x === 0)) parts[0] = 1;
  return Object.fromEntries(states.map((w, i) => [w, frac(parts[i], parts.reduce((a, b) => a + b, 0))]));
}
function randomCredal(r) { const n = ri(r, 2, 4), states = ["a", "b", "c", "d"].slice(0, n); return IB.credal({ states, vertices: Array.from({ length: ri(r, 1, 4) }, () => randomVector(r, states, 6, r() < 0.5)) }); }
const randomEvent = (r, states) => states.filter(() => r() < 0.5);
function mixtures(C, N = 4) {
  const V = C.vertices.length, out = [];
  const go = (i, left, w) => { if (i === V - 1) { const ws = [...w, left]; out.push(Object.fromEntries(C.states.map((s) => [s, ws.reduce((acc, k, j) => add(acc, mul(frac(k, N), C.vertices[j][s])), ZERO)]))); return; } for (let k = 0; k <= left; k += 1) go(i + 1, left - k, [...w, k]); };
  go(0, N, []); return out;
}
const pr = (v, A) => A.reduce((s, w) => add(s, v[w]), ZERO);

test("Gold A: on 600 seeded credal sets lower/upper probability and expectation are attained on the hull lattice and no member falls outside; conjugacy holds", () => {
  const r = lcg(101); let wide = 0, precise = 0;
  for (let t = 0; t < 600; t += 1) {
    const C = randomCredal(r), A = randomEvent(r, C.states), M = mixtures(C), P = IB.probability(C, A);
    const vals = M.map((v) => pr(v, A));
    assert.ok(vals.every((x) => cmp(x, P.lower) >= 0 && cmp(x, P.upper) <= 0), "a member outside [lower, upper]");
    assert.ok(vals.some((x) => eq(x, P.lower)) && vals.some((x) => eq(x, P.upper)), "the bounds are attained");
    const notA = C.states.filter((w) => !A.includes(w)); assert.ok(eq(P.upper, sub(ONE, IB.probability(C, notA).lower)), "conjugacy");
    const f = Object.fromEntries(C.states.map((w) => [w, frac(ri(r, -5, 5), ri(r, 1, 3))])), E = IB.expectation(C, f), ev = M.map((v) => C.states.reduce((s, w) => add(s, mul(v[w], f[w])), ZERO));
    assert.ok(ev.every((x) => cmp(x, E.lower) >= 0 && cmp(x, E.upper) <= 0) && ev.some((x) => eq(x, E.lower)) && ev.some((x) => eq(x, E.upper)));
    eq(P.lower, P.upper) ? (precise += 1) : (wide += 1);
  }
  assert.ok(wide > 0 && precise > 0, `intervals: ${wide} wide, ${precise} point`); console.log(`credal probability: ${wide} wide intervals, ${precise} point intervals of 600`);
});

test("Gold A and Gold B for conditioning: lower P(A|B) is the hull lattice's minimum and solves the generalized Bayes rule; FALSIFIER: the naive ratio of lowers", () => {
  const r = lcg(102); let n = 0, refused = 0, naiveWrong = 0;
  for (let t = 0; t < 800; t += 1) {
    const C = randomCredal(r), A = randomEvent(r, C.states), B = randomEvent(r, C.states);
    if (B.length === 0 || C.vertices.some((v) => eq(pr(v, B), ZERO))) { assert.throws(() => IB.condition(C, B), (e) => e.gap === "lower_probability_of_condition_zero"); refused += 1; continue; }
    const AB = A.filter((w) => B.includes(w)), P = IB.conditionalProbability(C, A, B);
    const ratios = mixtures(C).map((v) => div(pr(v, AB), pr(v, B)));
    assert.ok(ratios.every((x) => cmp(x, P.lower) >= 0 && cmp(x, P.upper) <= 0) && ratios.some((x) => eq(x, P.lower)) && ratios.some((x) => eq(x, P.upper)), "conditional bounds on the hull");
    const gbr = (mu) => IB.expectation(C, Object.fromEntries(C.states.map((w) => [w, B.includes(w) ? sub(A.includes(w) ? ONE : ZERO, mu) : ZERO]))).lower, h = frac(1, 1000);
    assert.ok(eq(gbr(P.lower), ZERO), "GBR: lowerE[I_B (I_A - mu)] = 0 at mu = lower P(A|B)");
    assert.ok(cmp(gbr(add(P.lower, h)), ZERO) < 0 && cmp(gbr(sub(P.lower, h)), ZERO) > 0, "GBR: the root is unique");
    const lB = IB.probability(C, B).lower, naive = div(IB.probability(C, AB).lower, lB); if (!eq(naive, P.lower)) naiveWrong += 1; n += 1;
  }
  assert.ok(n > 0 && refused > 0 && naiveWrong > 0, `conditioned ${n}, refused ${refused}, naive ratio wrong on ${naiveWrong}`);
  console.log(`conditioning: ${n} checked, ${refused} refused (a member gives B probability 0), the naive ratio of lowers is wrong on ${naiveWrong}`);
});

test("Gold C: the coin and the unknown proposition dilate P(heads) from [1/2, 1/2] to [0, 1] on both cells; a precise probability never dilates (500 seeded)", () => {
  const { C, A, cells } = IB.dilationExample(), D = IB.dilation(C, A, cells);
  assert.deepEqual(D.prior, [frac(1, 2), frac(1, 2)]); assert.deepEqual(D.cells, [[ZERO, ONE], [ZERO, ONE]]); assert.equal(D.dilates, true);
  const r = lcg(103); let n = 0, someDilate = 0;
  for (let t = 0; t < 500; t += 1) {
    const states = ["a", "b", "c", "d"], v = randomVector(r, states, 6, true), A2 = randomEvent(r, states), cut = ri(r, 1, 3), cells2 = [states.slice(0, cut), states.slice(cut)];
    assert.equal(IB.dilation(IB.credal({ states, vertices: [v] }), A2, cells2).dilates, false); n += 1;
    const C2 = IB.credal({ states, vertices: [v, randomVector(r, states, 6, true), randomVector(r, states, 6, true)] }); if (IB.dilation(C2, A2, cells2).dilates) someDilate += 1;
  }
  assert.ok(n > 0); console.log(`dilation: ${n} precise cases never dilate; ${someDilate} of 500 seeded three-vertex sets dilate`);
});

function randomRanking(r) {
  const n = ri(r, 2, 6), worlds = ["w0", "w1", "w2", "w3", "w4", "w5"].slice(0, n), kappa = {};
  worlds.forEach((w) => { kappa[w] = r() < 0.1 ? Infinity : ri(r, 0, 4); }); kappa[worlds[ri(r, 0, n - 1)]] = 0;
  return IB.ranking({ worlds, kappa });
}
const subsets = (W) => Array.from({ length: 2 ** W.length }, (_, m) => W.filter((_, i) => (m >> i) & 1));
const directRank = (K, A) => A.reduce((m, w) => (K.kappa[w] < m ? K.kappa[w] : m), Infinity);

test("Gold D: the ranking laws by direct recomputation over every event of 400 seeded ranking functions", () => {
  const r = lcg(104); let pairs = 0, believed = 0, notBelieved = 0;
  for (let t = 0; t < 400; t += 1) {
    const K = randomRanking(r), S = subsets(K.worlds), core = K.worlds.filter((w) => K.kappa[w] === 0);
    for (const A of S) {
      const nA = K.worlds.filter((w) => !A.includes(w));
      assert.equal(IB.rank(K, A), directRank(K, A)); assert.equal(Math.min(IB.rank(K, A), IB.rank(K, nA)), 0, "law of negation");
      assert.equal(IB.believes(K, A), core.every((w) => A.includes(w)), "belief is containing the core"); IB.believes(K, A) ? believed++ : notBelieved++;
      assert.ok(!(IB.believes(K, A) && IB.believes(K, nA)), "beliefs are consistent");
      for (const B of S) {
        const AuB = K.worlds.filter((w) => A.includes(w) || B.includes(w)), AnB = A.filter((w) => B.includes(w));
        assert.equal(IB.rank(K, AuB), Math.min(directRank(K, A), directRank(K, B)), "law of disjunction");
        if (directRank(K, A) !== Infinity) assert.equal(directRank(K, AnB), directRank(K, A) + IB.condRank(K, B, A), "law of conjunction");
        if (IB.believes(K, A) && IB.believes(K, B)) assert.ok(IB.believes(K, AnB), "closed under conjunction");
        pairs += 1;
      }
    }
  }
  assert.ok(believed > 0 && notBelieved > 0, `events believed ${believed}, not ${notBelieved}, pairs ${pairs}`); console.log(`ranking laws: ${pairs} event pairs; ${believed} beliefs, ${notBelieved} non-beliefs`);
});

test("Gold D: conditionalization gives each cell its rank and keeps every conditional rank inside a cell (rigidity); A -> n and A ^ n set and raise the two-sided rank", () => {
  const r = lcg(105); let n = 0, arrows = 0, shifts = 0;
  for (let t = 0; t < 400; t += 1) {
    const K = randomRanking(r), W = K.worlds, cut = ri(r, 1, W.length - 1); const perm = [...W]; for (let i = perm.length - 1; i > 0; i -= 1) { const j = ri(r, 0, i); [perm[i], perm[j]] = [perm[j], perm[i]]; } const cells = [perm.slice(0, cut), perm.slice(cut)];
    if (cells.some((E) => directRank(K, E) === Infinity)) continue;
    const ranks = r() < 0.5 ? [0, ri(r, 0, 5)] : [ri(r, 0, 5), 0], K2 = IB.conditionalize(K, cells, ranks); n += 1;
    cells.forEach((E, i) => { assert.equal(directRank(K2, E), ranks[i]); for (const B of subsets(W)) assert.equal(IB.condRank(K2, B, E), IB.condRank(K, B, E), "rigidity"); });
    const A = cells[0], m = ri(r, 0, 5); assert.equal(IB.twoSided(IB.arrow(K, A, m), A), m); arrows += 1;
    const s = ri(r, 0, 5); assert.equal(IB.twoSided(IB.shift(K, A, s), A), IB.twoSided(K, A) + s); shifts += 1;
    if (m > 0) assert.equal(IB.believes(IB.arrow(K, A, m), A), true);
  }
  assert.ok(n > 0 && arrows > 0 && shifts > 0, `conditionalized ${n}, arrows ${arrows}, shifts ${shifts}`);
});

test("a worked ranking: the core decides belief; flies believed with two-sided rank 1; learning penguin with firmness 3 flips it", () => {
  // worlds: (bird, penguin, flies); a penguin that flies is the most surprising
  const K = IB.ranking({ worlds: ["bF", "bf", "pF", "pf"], kappa: { bF: 0, bf: 2, pF: 4, pf: 1 } }); // b = bird not penguin, p = penguin; F flies, f does not
  const flies = ["bF", "pF"], penguin = ["pF", "pf"];
  assert.equal(IB.believes(K, flies), true); assert.equal(IB.twoSided(K, flies), 1); assert.equal(IB.condRank(K, ["bf", "pf"], penguin), 0);
  const K2 = IB.arrow(K, penguin, 3); assert.equal(IB.believes(K2, penguin), true); assert.equal(IB.believes(K2, flies), false); assert.equal(IB.believes(K2, ["bf", "pf"]), true);
});

test("FALSIFIERS (ranking): conditionalization without subtracting kappa(E), and a conditional rank without the subtraction, are caught by Gold D", () => {
  const r = lcg(106); let caughtCond = 0, caughtRank = 0;
  for (let t = 0; t < 300; t += 1) {
    const K = randomRanking(r), W = K.worlds, cells = [W.slice(0, 1), W.slice(1)]; if (cells.some((E) => directRank(K, E) === Infinity)) continue;
    const ranks = [0, 2], bad = {}; cells.forEach((E, i) => E.forEach((w) => { bad[w] = K.kappa[w] + ranks[i]; }));
    if (cells.some((E, i) => directRank({ kappa: bad }, E) !== ranks[i])) caughtCond += 1;
    for (const A of subsets(W)) for (const B of subsets(W)) { const a = directRank(K, A); if (a === Infinity) continue; const AnB = A.filter((w) => B.includes(w)); if (directRank(K, AnB) !== a + directRank(K, AnB)) { caughtRank += 1; break; } }
  }
  assert.ok(caughtCond > 0 && caughtRank > 0, `broken conditionalization caught ${caughtCond}, broken conditional rank caught ${caughtRank}`);
});

test("refusals: a vertex that does not sum to 1, a ranking with no rank-0 world, a partition that does not cover", () => {
  assert.throws(() => IB.credal({ states: ["a", "b"], vertices: [{ a: frac(1, 2), b: frac(1, 3) }] }), /sums to 1/);
  assert.throws(() => IB.ranking({ worlds: ["a", "b"], kappa: { a: 1, b: 2 } }), /rank 0/);
  const K = IB.ranking({ worlds: ["a", "b", "c"], kappa: { a: 0, b: 1, c: 2 } }); assert.throws(() => IB.conditionalize(K, [["a"], ["b"]], [0, 1]), /partition/);
});
