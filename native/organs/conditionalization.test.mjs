// native/organs/conditionalization.test.mjs — the conditionalization organ against a gold that recounts a population and never divides a fraction.
// Gold: a seeded integer POPULATION over the worlds. Strict conditioning keeps the members inside E; Jeffrey's update rebuilds the population by giving
// each member of cell E_i the integer weight a_i . L / (b_i . n(E_i)) with L = prod_i b_i . n(E_i) (weights a_i/b_i); the organ's state times the total must
// equal those counts. EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/conditionalization.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as K from "./conditionalization.js";
import { frac, mul, eq, cmp, ZERO, ONE, show } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const holds = (A, w) => ((A >>> w) & 1) === 1;
const pop = (r, W) => { const c = Array.from({ length: W }, () => ri(r, 0, 5)); if (c.every((x) => x === 0)) c[0] = 1; return c.map(BigInt); };
const distOf = (c) => { const N = c.reduce((a, b) => a + b, 0n); return c.map((x) => frac(x, N)); };
const nOf = (c, A) => c.reduce((s, x, w) => (holds(A, w) ? s + x : s), 0n);
/** the state equals the population's proportions, by cross-multiplication */
const matches = (P, c) => { const N = c.reduce((a, b) => a + b, 0n); return P.every((x, w) => x[0] * N === c[w] * x[1]); };
const randPartition = (r, W) => { const k = ri(r, 2, Math.min(4, W)), cells = new Array(k).fill(0); for (let w = 0; w < W; w += 1) cells[w < k ? w : ri(r, 0, k - 1)] |= 1 << w; return cells; };
const randWeights = (r, k) => { const c = Array.from({ length: k }, () => ri(r, 0, 4)); if (c.every((x) => x === 0)) c[0] = 1; const N = c.reduce((a, b) => a + b, 0); return c.map((x) => frac(x, N)); };
function goldJeffrey(c, partition, weights) {
  const ne = partition.map((E) => nOf(c, E)); let L = 1n; partition.forEach((_, i) => { if (ne[i] > 0n) L *= weights[i][1] * ne[i]; });
  return c.map((x, w) => { const i = partition.findIndex((E) => holds(E, w)); return ne[i] === 0n ? 0n : (x * weights[i][0] * L) / (weights[i][1] * ne[i]); });
}

test("TEXTBOOK: a fair die conditioned on 'even' puts 1/3 on six; a constructed Jeffrey case (colour by candlelight) moves P(sold) from 2/5 to 39/80 by hand", () => {
  const die = Array(6).fill(frac(1, 6)), even = (1 << 1) | (1 << 3) | (1 << 5);
  assert.equal(show(K.strict(die, even)[5]), "1/3");
  // worlds: colour (green 0, blue 1, violet 2) x sold (bit 0 of the pair): w = 2*colour + sold
  const prior = [frac(3, 20), frac(3, 20), frac(3, 20), frac(3, 20), frac(3, 10), frac(1, 10)];   // P(sold | green) = P(sold | blue) = 1/2, P(sold | violet) = 1/4
  const colour = [0b000011, 0b001100, 0b110000], sold = 0b101010;
  assert.equal(show(K.prob(prior, sold)), "2/5");   // 3/20 + 3/20 + 1/10
  const post = K.jeffrey(prior, colour, [frac(7, 10), frac(1, 4), frac(1, 20)]);
  assert.equal(show(K.prob(post, sold)), "39/80"); assert.ok(K.rigid(prior, post, colour));
});

test("STRICT, 2,000 seeded: matches the recounted population; commutative, idempotent, and equal to one step on E and F; credence 0 is refused", () => {
  const r = lcg(91); let checked = 0, refused = 0;
  for (let i = 0; i < 2000; i += 1) {
    const W = 2 ** ri(r, 1, 3), c = pop(r, W), P = distOf(c), full = (2 ** W) - 1, E = ri(r, 1, full), F = ri(r, 1, full);
    if (nOf(c, E & F) === 0n) { if (nOf(c, E) === 0n) { assert.throws(() => K.strict(P, E), RangeError); refused += 1; } continue; }
    const PE = K.strict(P, E); assert.ok(matches(PE, c.map((x, w) => (holds(E, w) ? x : 0n))), "strict = recount inside E");
    const EF = K.run(P, [{ kind: "strict", E }, { kind: "strict", E: F }]).at(-1), FE = K.run(P, [{ kind: "strict", E: F }, { kind: "strict", E }]).at(-1);
    assert.ok(K.same(EF, FE) && K.same(EF, K.strict(P, E & F)), "commutative, and one step on E and F"); assert.ok(K.same(K.strict(PE, E), PE), "idempotent");
    checked += 1;
  }
  assert.ok(checked > 0 && refused > 0, `checked ${checked}, refused ${refused}`); console.log(`strict: ${checked} checked, ${refused} refused at credence 0`);
});

test("JEFFREY, 2,000 seeded: matches the rebuilt population; rigid; {0,1} weights are strict; weight-form updates fail to commute on some, factor-form updates always commute", () => {
  const r = lcg(92); let checked = 0, nonCommute = 0, commuteSame = 0, factorPairs = 0, strictCases = 0, example = null;
  for (let i = 0; i < 2000; i += 1) {
    const W = 2 ** ri(r, 2, 3), c = pop(r, W).map((x) => x + 1n), P = distOf(c);   // every world positive, so every cell has mass
    const p1 = randPartition(r, W), q1 = randWeights(r, p1.length), J = K.jeffrey(P, p1, q1);
    assert.ok(matches(J, goldJeffrey(c, p1, q1)), "Jeffrey = rebuilt population"); assert.ok(K.rigid(P, J, p1), "rigidity of conditionals on the partition");
    p1.forEach((E, k) => assert.ok(eq(K.prob(J, E), q1[k]), "each cell takes its new weight"));
    const p2 = randPartition(r, W), q2 = randWeights(r, p2.length);
    const pos = (Q) => q2.every((x, k) => cmp(x, ZERO) === 0 || cmp(K.prob(Q, p2[k]), ZERO) > 0), pos1 = (Q) => q1.every((x, k) => cmp(x, ZERO) === 0 || cmp(K.prob(Q, p1[k]), ZERO) > 0);
    const Q2 = K.jeffrey(P, p2, q2);
    if (pos(J) && pos1(Q2)) {
      const a = K.jeffrey(J, p2, q2), b = K.jeffrey(Q2, p1, q1);
      if (K.same(a, b)) commuteSame += 1; else { nonCommute += 1; example ??= { W, P: P.map(show), p1, q1: q1.map(show), p2, q2: q2.map(show), a: a.map(show), b: b.map(show) }; }
    }
    // Field: factors read off each update, applied in either order, agree
    const f1 = K.factorsOf(P, J, p1), f2 = K.factorsOf(P, Q2, p2);
    if (f1 && f2 && f1.some((x) => cmp(x, ZERO) > 0) && f2.some((x) => cmp(x, ZERO) > 0)) {
      assert.ok(K.same(K.byFactors(P, p1, f1), J), "the factor form reproduces the update");
      try { const a = K.byFactors(K.byFactors(P, p1, f1), p2, f2), b = K.byFactors(K.byFactors(P, p2, f2), p1, f1); assert.ok(K.same(a, b), "factor-form updates commute"); factorPairs += 1; } catch (e) { if (!(e instanceof RangeError)) throw e; }
    }
    const k01 = ri(r, 0, p1.length - 1), w01 = p1.map((_, k) => (k === k01 ? ONE : ZERO));
    assert.ok(K.same(K.jeffrey(P, p1, w01), K.strict(P, p1[k01])), "Jeffrey with weight 1 on one cell is strict"); strictCases += 1;
    checked += 1;
  }
  assert.ok(checked > 0 && nonCommute > 0 && commuteSame > 0 && factorPairs > 0 && strictCases > 0, "exercised");
  console.log(`jeffrey: ${checked} checked; weight form: ${nonCommute} pairs do not commute, ${commuteSame} do; factor form: ${factorPairs} pairs, all commute`);
  console.log("a non-commuting pair: " + JSON.stringify(example));
});

test("SEQUENCES: probabilism holds at every step of 500 seeded runs of mixed steps; a world at credence 0 stays at 0; a non-probability is refused at the start", () => {
  const r = lcg(93); let runs = 0, zeros = 0;
  for (let i = 0; i < 500; i += 1) {
    const W = 8, c = pop(r, W), P = distOf(c), steps = [];
    let cur = P; for (let s = 0; s < ri(r, 1, 5); s += 1) {
      const t = ri(r, 0, 2); let st;
      if (t === 0) { const E = ri(r, 1, 255); if (cmp(K.prob(cur, E), ZERO) === 0) continue; st = { kind: "strict", E }; }
      else if (t === 1) { const pa = randPartition(r, W), q = randWeights(r, pa.length); if (q.some((x, k) => cmp(x, ZERO) > 0 && cmp(K.prob(cur, pa[k]), ZERO) === 0)) continue; st = { kind: "jeffrey", partition: pa, weights: q }; }
      else { const pa = randPartition(r, W), f = pa.map(() => frac(ri(r, 1, 4), ri(r, 1, 4))); st = { kind: "factors", partition: pa, factors: f }; }
      cur = K.step(cur, st); steps.push(st);
    }
    const states = K.run(P, steps); states.forEach((Q) => assert.deepEqual(K.probabilism(Q), []));
    P.forEach((x, w) => { if (eq(x, ZERO)) { zeros += 1; states.forEach((Q) => assert.ok(eq(Q[w], ZERO), "credence 0 is never recovered")); } });
    runs += 1;
  }
  assert.throws(() => K.run([frac(1, 2), frac(1, 3)], []), RangeError); assert.throws(() => K.run([frac(3, 2), frac(-1, 2)], []), RangeError);
  assert.ok(runs > 0 && zeros > 0, `runs ${runs}, zero worlds ${zeros}`); console.log(`sequences: ${runs} runs, ${zeros} worlds at 0 stayed at 0`);
});

test("FALSIFIER: a wrong Jeffrey (spread each new weight evenly over its cell) breaks rigidity on some seeded cases; the check sees it", () => {
  const r = lcg(94); let broke = 0, tried = 0;
  for (let i = 0; i < 500; i += 1) {
    const W = 8, c = pop(r, W).map((x) => x + 1n), P = distOf(c), pa = randPartition(r, W), q = randWeights(r, pa.length);
    const bad = P.map((_, w) => { const k = pa.findIndex((E) => holds(E, w)); let size = 0; for (let v = 0; v < W; v += 1) if (holds(pa[k], v)) size += 1; return mul(q[k], frac(1, size)); });
    tried += 1; if (!K.rigid(P, bad, pa)) broke += 1;
  }
  assert.ok(broke > 0, `broke ${broke} of ${tried}`); console.log(`falsifier: the wrong update broke rigidity on ${broke} of ${tried}`);
});
