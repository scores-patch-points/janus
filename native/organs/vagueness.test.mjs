// native/organs/vagueness.test.mjs — the sorites under supervaluation and under Lukasiewicz degrees, against golds that do not enumerate the same way.
// Gold A (closed form, counts): with cutoffs k in [lo, hi] there are hi - lo + 1 sharpenings; F(i) is super-true iff i < lo, super-false iff i >= hi;
//   tolerance(i) fails on exactly the sharpening k = i + 1, so it is indeterminate iff lo <= i + 1 <= hi (super-false when that is the only one);
//   the universal tolerance premise is super-false, the sharp-boundary existential super-true, and no boundary instance is super-true unless lo = hi.
//   Without the penumbral connection: 2^(hi - lo) sharpenings, and tolerance(i) fails on total x P(F(i)) x P(not F(i+1)), coordinates independent.
// Gold B (bit-parallel): each F(i) as a bitmask over the sharpening index, a formula evaluated bitwise; super-true = all bits, super-false = none.
// Gold C (degrees, closed form): b_k = max(0, d_0 - sum of the positive drops before k); on the linear series each conditional is 1 - 1/n and b_k = 1 - k/n.
// Gold D (classical validity): plain booleans over every valuation of F(0..n), n <= 6.
// FALSIFIERS: subvaluation (true on SOME sharpening) passed off as super-truth; the Goedel residuum passed off as the Lukasiewicz conditional.
// EXPLORATORY: seeded series, nothing held out. Run: node --test native/organs/vagueness.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as V from "./vagueness.js";
import { frac, add, sub, cmp, eq, ONE, ZERO } from "./bayes.js";
import { residuum, tnorm } from "./fuzzy-logic.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const randomSeries = (r) => { const n = ri(r, 1, 9), lo = ri(r, 1, n), hi = ri(r, lo, n); return { n, lo, hi }; };

test("the SEP conditional sorites on a 10-item series: every tolerance premise is super-true or indeterminate, the universal premise super-false, a sharp boundary super-true with no super-true instance, and the argument classically valid", () => {
  const S = { n: 10, lo: 3, hi: 7 }, rep = V.sorites(S);
  assert.equal(rep.first, "super-true"); assert.equal(rep.last, "super-false");
  assert.deepEqual(rep.counts, { superTrue: 5, indeterminate: 5, superFalse: 0 });
  assert.equal(rep.universal, "super-false"); assert.equal(rep.sharpBoundary, "super-true"); assert.equal(rep.boundaryInstancesSuperTrue, 0);
  assert.equal(rep.classical.valid, true); assert.equal(rep.classical.proof.length, 11); assert.equal(rep.classical.gap, "enumeration_over_7_atoms");
  assert.equal(V.soritesClassical(6).enumerated, true);
});

test("Gold A: supervalues of atoms, tolerance conditionals, the universal and the boundary against the closed-form counts on 800 seeded series (both penumbral settings)", () => {
  const r = lcg(81); let ind = 0, st = 0, sf = 0, nonPen = 0;
  for (let t = 0; t < 800; t += 1) {
    const S = randomSeries(r), { n, lo, hi } = S, total = hi - lo + 1;
    assert.equal(V.sharpenings(S).length, total);
    for (let i = 0; i <= n; i += 1) assert.equal(V.supervalue(S, V.F(i)).value, i < lo ? "super-true" : i >= hi ? "super-false" : "indeterminate");
    const rep = V.sorites(S);
    for (const c of rep.conditionals) {
      const inPen = lo <= c.i + 1 && c.i + 1 <= hi, want = !inPen ? "super-true" : total === 1 ? "super-false" : "indeterminate";
      assert.equal(c.value, want, JSON.stringify({ S, c })); assert.equal(c.trueOn, inPen ? total - 1 : total);
      want === "indeterminate" ? (ind += 1) : want === "super-true" ? (st += 1) : (sf += 1);
    }
    assert.equal(rep.universal, "super-false"); assert.equal(rep.sharpBoundary, "super-true"); assert.equal(rep.boundaryInstancesSuperTrue, lo === hi ? 1 : 0);
    if (hi - lo <= 8) {
      const T = 2 ** (hi - lo), pT2 = (i) => (i < lo ? 2 : i >= hi ? 0 : 1);   // twice P(F(i)), an integer
      assert.equal(V.sharpenings(S, { penumbral: false }).length, T);
      for (let i = 0; i < n; i += 1) { const fails = (T * pT2(i) * (2 - pT2(i + 1))) / 4; assert.equal(V.supervalue(S, V.tolerance(i), { penumbral: false }).trueOn, T - fails); }
      if (hi - lo >= 2) { const viol = { and: [V.F(lo + 1), { not: V.F(lo) }] }; assert.equal(V.supervalue(S, viol).value, "super-false"); assert.equal(V.supervalue(S, viol, { penumbral: false }).value, "indeterminate"); nonPen += 1; }
    }
  }
  assert.ok(ind > 0 && st > 0 && sf > 0 && nonPen > 0, `conditionals: ${st} super-true, ${ind} indeterminate, ${sf} super-false; penumbral-connection cases ${nonPen}`);
  console.log(`supervaluation closed form: ${st} super-true, ${ind} indeterminate, ${sf} super-false tolerance conditionals; ${nonPen} series show the penumbral connection`);
});

function randomFormula(r, depth, n) {
  if (depth === 0 || r() < 0.25) return V.F(ri(r, 0, n));
  const k = ri(r, 0, 3);
  return k === 0 ? { not: randomFormula(r, depth - 1, n) } : k === 1 ? { and: [randomFormula(r, depth - 1, n), randomFormula(r, depth - 1, n)] } : k === 2 ? { or: [randomFormula(r, depth - 1, n), randomFormula(r, depth - 1, n)] } : { imp: [randomFormula(r, depth - 1, n), randomFormula(r, depth - 1, n)] };
}
test("Gold B: supervalues of 2,000 seeded formulas equal a bit-parallel evaluation over the cutoff index", () => {
  const r = lcg(82), tally = { "super-true": 0, "super-false": 0, indeterminate: 0 };
  for (let t = 0; t < 2000; t += 1) {
    const S = randomSeries(r), f = randomFormula(r, 3, S.n), W = S.hi - S.lo + 1, ALL = (1n << BigInt(W)) - 1n;
    const atomMask = (i) => { let m = 0n; for (let j = 0; j < W; j += 1) if (i < S.lo + j) m |= 1n << BigInt(j); return m; };
    const bits = (g) => g.F !== undefined ? atomMask(g.F) : g.not ? ALL ^ bits(g.not) : g.and ? g.and.map(bits).reduce((a, b) => a & b, ALL) : g.or ? g.or.map(bits).reduce((a, b) => a | b, 0n) : (ALL ^ bits(g.imp[0])) | bits(g.imp[1]);
    const m = bits(f), want = m === ALL ? "super-true" : m === 0n ? "super-false" : "indeterminate", got = V.supervalue(S, f).value;
    assert.equal(got, want, JSON.stringify({ S, f })); tally[got] += 1;
  }
  assert.ok(Object.values(tally).every((x) => x > 0), JSON.stringify(tally)); console.log("bit-parallel supervalues:", JSON.stringify(tally));
});

test("Gold D: the conditional sorites is classically valid for n = 1..6 by plain booleans (and the organ's enumeration agrees)", () => {
  for (let n = 1; n <= 6; n += 1) {
    let counter = 0;
    for (let m = 0; m < 2 ** (n + 1); m += 1) { const v = (i) => !!((m >> i) & 1); let prem = v(0); for (let i = 0; i < n; i += 1) prem = prem && (!v(i) || v(i + 1)); if (prem && !v(n)) counter += 1; }
    assert.equal(counter, 0); assert.equal(V.soritesClassical(n).enumerated, true);
  }
});

test("degrees: on the linear series each conditional is 1 - 1/n, chained modus ponens loses exactly 1/n a step, and the Lukasiewicz bound reaches 0 at F(n)", () => {
  for (const n of [1, 2, 5, 10, 100]) {
    const R = V.degreeSorites(V.linearDegrees(n));
    R.conditionals.forEach((c) => assert.deepEqual(c, sub(ONE, frac(1, n))));
    R.guaranteed.forEach((b, k) => assert.deepEqual(b, frac(n - k, n)));
    R.lossPerStep.forEach((l) => assert.deepEqual(l, frac(1, n)));
    assert.deepEqual(R.conclusion, ZERO); assert.deepEqual(R.lukasiewiczLowerBound, ZERO);
  }
});

test("Gold C: on 1,500 seeded degree series (not all monotone) the guarantee equals max(0, d_0 - sum of positive drops), never exceeds the conclusion, nor falls below the Lukasiewicz bound", () => {
  const r = lcg(83); let mono = 0, rough = 0, tight = 0;
  for (let t = 0; t < 1500; t += 1) {
    const n = ri(r, 1, 8), den = ri(r, 1, 12), d = Array.from({ length: n + 1 }, () => frac(ri(r, 0, den), den));
    const isMono = d.every((x, i) => i === 0 || cmp(d[i - 1], x) >= 0); isMono ? (mono += 1) : (rough += 1);
    const R = V.degreeSorites(d); let drop = ZERO;
    for (let k = 0; k <= n; k += 1) {
      if (k > 0 && cmp(d[k - 1], d[k]) > 0) drop = add(drop, sub(d[k - 1], d[k]));
      const want = cmp(d[0], drop) > 0 ? sub(d[0], drop) : ZERO; assert.ok(eq(R.guaranteed[k], want), JSON.stringify({ d: d.map(String), k }));
    }
    assert.ok(cmp(R.guaranteed[n], R.conclusion) <= 0, "modus ponens is sound: the guarantee never exceeds F(n)");
    assert.ok(cmp(R.guaranteed[n], R.lukasiewiczLowerBound) >= 0, "the chained guarantee is at least the summed-falsity bound");
    if (eq(R.guaranteed[n], R.conclusion)) tight += 1;
  }
  assert.ok(mono > 0 && rough > 0 && tight > 0, `monotone ${mono}, non-monotone ${rough}, tight ${tight}`);
  console.log(`degree sorites: ${mono} monotone, ${rough} non-monotone series; guarantee tight at F(n) in ${tight} of 1500`);
});

test("FALSIFIERS: subvaluation passed off as super-truth, and the Goedel residuum passed off as the Lukasiewicz conditional, are caught by the golds", () => {
  const S = { n: 10, lo: 3, hi: 7 }, sub_ = (f) => V.sharpenings(S).some((a) => V.truthAt(f, a)) ? "super-true" : "super-false";
  const caught = Array.from({ length: S.n }, (_, i) => i).filter((i) => sub_(V.tolerance(i)) !== V.supervalue(S, V.tolerance(i)).value).length;
  assert.ok(caught > 0, `subvaluation misreads ${caught} tolerance conditionals that Gold A calls indeterminate`);
  const d = V.linearDegrees(10), godelCond = d.slice(0, -1).map((x, i) => residuum("godel", x, d[i + 1]));
  const wrong = godelCond.filter((c) => !eq(c, sub(ONE, frac(1, 10)))).length;
  assert.ok(wrong > 0, `the Goedel residuum gives ${wrong} of 10 conditionals a value other than 1 - 1/n`);
  // under Goedel the chain of modus ponens loses nothing it did not already lose: min(b, c) = d_{i+1}; the falsifier is in the CONDITIONAL, not the chain
  assert.deepEqual(tnorm("godel", d[0], godelCond[0]), d[1]);
});

test("refusals: a malformed series, F of an item outside it, too many free sharpenings", () => {
  assert.throws(() => V.series({ n: 5, lo: 0, hi: 3 }), /vagueness/);
  assert.throws(() => V.supervalue({ n: 3, lo: 1, hi: 2 }, V.F(9)), /outside/);
  assert.throws(() => V.sharpenings({ n: 20, lo: 1, hi: 20 }, { penumbral: false }), /declared bound/);
});
