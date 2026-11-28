// native/organs/bayes.test.mjs — Bayes' rule and Simpson's reversal against golds that never use a fraction.
// Gold (Bayes): build an explicit integer POPULATION whose size is the product of the input denominators, count the worlds (H and E, H and not E, ...), and
// condition by counting; compare with the organ's rational by cross-multiplication. Gold (Simpson): expand every count into individual records and tally.
// EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/bayes.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { frac, posterior, posteriorOdds, oddsToProb, sequential, simpson, eq, mul, ONE, ZERO, show } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const randProb = (r) => { const d = ri(r, 1, 12); return [ri(r, 0, d), d]; }; // [numerator, denominator]
const F = ([n, d]) => frac(n, d);
function countingGold({ prior: [a, b], like: [c, d], likeNot: [e, f] }) {
  const N = BigInt(b) * BigInt(d) * BigInt(f);
  const H = N * BigInt(a) / BigInt(b), notH = N - H;
  const HE = H * BigInt(c) / BigInt(d), nHE = notH * BigInt(e) / BigInt(f);
  return HE + nHE === 0n ? null : [HE, HE + nHE]; // P(H|E) = HE / E
}

test("the ratio form agrees with explicit counting on 2,000 seeded priors and likelihoods; a zero P(E) is refused", () => {
  const r = lcg(31); let defined = 0, refused = 0, extreme = 0;
  for (let i = 0; i < 2000; i += 1) {
    const prior = randProb(r), like = randProb(r), likeNot = randProb(r), g = countingGold({ prior, like, likeNot });
    if (g === null) { assert.throws(() => posterior({ prior: F(prior), likelihood: F(like), likelihoodNot: F(likeNot) }), RangeError); refused += 1; continue; }
    const got = posterior({ prior: F(prior), likelihood: F(like), likelihoodNot: F(likeNot) });
    assert.equal(got[0] * g[1], g[0] * got[1], JSON.stringify({ prior, like, likeNot, got: show(got), want: g.join("/") })); defined += 1;
    if (got[0] === 0n || got[0] === got[1]) extreme += 1;
  }
  assert.ok(defined > 1500 && refused > 0 && extreme > 0, `exercised: ${defined} defined, ${refused} refused, ${extreme} at 0 or 1`);
});
test("the odds form gives the same posterior as the ratio form (SEP Inductive Logic §1.4 and §1.5), and sequential updating is order-free and equals one batch step", () => {
  const r = lcg(32); let odds = 0, batch = 0;
  for (let i = 0; i < 1000; i += 1) {
    const prior = F([ri(r, 1, 11), 12]), ev = Array.from({ length: ri(r, 1, 4) }, () => ({ likelihood: F([ri(r, 1, 9), 10]), likelihoodNot: F([ri(r, 1, 9), 10]) }));
    const seq = sequential({ prior, evidence: ev });
    const rev = sequential({ prior, evidence: [...ev].reverse() }); assert.ok(eq(seq, rev), "order of independent evidence does not matter");
    const bl = ev.reduce((a, e) => mul(a, e.likelihood), ONE), bn = ev.reduce((a, e) => mul(a, e.likelihoodNot), ONE);
    assert.ok(eq(seq, posterior({ prior, likelihood: bl, likelihoodNot: bn })), "conditioning one at a time equals one step on the product likelihoods"); batch += 1;
    const one = ev[0]; assert.ok(eq(oddsToProb(posteriorOdds({ prior, ...one })), posterior({ prior, ...one }))); odds += 1;
  }
  assert.equal(odds + batch, 2000);
});
test("Simpson's reversal agrees with a record-by-record tally on 3,000 seeded stratified tables, and reversals actually occur", () => {
  const r = lcg(33); let reversals = 0, ties = 0;
  const tally = (strata) => { // expand to individuals
    const rows = []; strata.forEach((s, k) => { for (const g of ["a", "b"]) for (let i = 0; i < s[g].n; i += 1) rows.push({ k, g, y: i < s[g].yes ? 1 : 0 }); });
    const rate = (sel) => { const x = rows.filter(sel); return [x.reduce((a, q) => a + q.y, 0), x.length]; };
    const win = (A, B) => (A[0] * B[1] > B[0] * A[1] ? "a" : A[0] * B[1] < B[0] * A[1] ? "b" : "tie");
    const per = strata.map((_, k) => win(rate((q) => q.k === k && q.g === "a"), rate((q) => q.k === k && q.g === "b")));
    const pooled = win(rate((q) => q.g === "a"), rate((q) => q.g === "b"));
    const unanimous = per.every((w) => w === per[0]) && per[0] !== "tie" ? per[0] : null;
    return { per, pooled, reversal: unanimous !== null && pooled !== "tie" && pooled !== unanimous };
  };
  for (let i = 0; i < 3000; i += 1) {
    const strata = Array.from({ length: ri(r, 1, 3) }, () => { const na = ri(r, 1, 30), nb = ri(r, 1, 30); return { a: { yes: ri(r, 0, na), n: na }, b: { yes: ri(r, 0, nb), n: nb } }; });
    const got = simpson(strata), want = tally(strata);
    assert.deepEqual(got.strata, want.per); assert.equal(got.pooled, want.pooled); assert.equal(got.reversal, want.reversal);
    if (got.reversal) reversals += 1; if (got.pooled === "tie") ties += 1;
  }
  assert.ok(reversals > 20, "reversals were exercised: " + reversals);
});
test("the widely quoted kidney-stone counts reverse (recalled counts; this test checks only the arithmetic)", () => {
  const r = simpson([{ a: { yes: 81, n: 87 }, b: { yes: 234, n: 270 } }, { a: { yes: 192, n: 263 }, b: { yes: 55, n: 80 } }]);
  assert.deepEqual(r.strata, ["a", "a"]); assert.equal(r.pooled, "b"); assert.equal(r.reversal, true);
  assert.equal(simpson([{ a: { yes: 1, n: 2 }, b: { yes: 1, n: 3 } }]).reversal, false, "one stratum cannot reverse");
});
test("CONTROL: an analyst who reads only the pooled table misses the reversal, so the gold can tell", () => {
  const strata = [{ a: { yes: 81, n: 87 }, b: { yes: 234, n: 270 } }, { a: { yes: 192, n: 263 }, b: { yes: 55, n: 80 } }];
  assert.notEqual(simpson(strata).pooled, simpson(strata).unanimous);
});
test("typed refusals: a probability outside [0, 1], a zero P(E), infinite odds, and an empty group", () => {
  assert.throws(() => posterior({ prior: frac(3, 2), likelihood: frac(1, 2), likelihoodNot: frac(1, 2) }), RangeError);
  assert.throws(() => posterior({ prior: frac(1, 2), likelihood: ZERO, likelihoodNot: ZERO }), RangeError);
  assert.throws(() => posteriorOdds({ prior: ONE, likelihood: frac(1, 2), likelihoodNot: frac(1, 2) }), RangeError);
  assert.throws(() => simpson([{ a: { yes: 0, n: 0 }, b: { yes: 1, n: 2 } }]), RangeError);
});
