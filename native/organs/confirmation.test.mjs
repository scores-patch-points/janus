// native/organs/confirmation.test.mjs — the confirmation organ against a gold that counts a population and never forms a probability.
// Gold: a seeded integer POPULATION over 8 worlds (three atoms); every measure's sign and every ordering is decided by cross-multiplying counts (n(HE).N
// against n(H).n(E), and so on), written here from the definitions, not from the organ. EXPLORATORY: seeded fixtures, nothing held out.
// Run: node --test native/organs/confirmation.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "./confirmation.js";
import { frac, sub, ZERO, show } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const W = 8, U = 255;
const holds = (A, w) => ((A >>> w) & 1) === 1;
const atom = (k) => { let m = 0; for (let w = 0; w < W; w += 1) if ((w >> k) & 1) m |= 1 << w; return m; };
const popOf = (r, zero = 0) => { const c = Array.from({ length: W }, (_, w) => (holds(zero, w) ? 0 : ri(r, 0, 6))); if (c.every((x) => x === 0)) c[0] = 1; return c; };
const distOf = (c) => { const N = c.reduce((a, b) => a + b, 0); return c.map((x) => frac(x, N)); };
const n = (c, A) => BigInt(c.reduce((s, x, w) => (holds(A, w) ? s + x : s), 0));

/** GOLD values from counts: each a [num, den] BigInt pair with den > 0, or null for an infinite l */
function goldValues(c, H, E) {
  const N = n(c, U), nH = n(c, H), nE = n(c, E), nHE = n(c, H & E), nHnE = nH - nHE, nnHE = nE - nHE;
  return {
    d: [nHE * N - nH * nE, nE * N], r: [nHE * N, nE * nH],
    l: nnHE === 0n ? null : [nHE * (N - nH), nH * nnHE],
    k: [nHE * (N - nH) - nH * nnHE, nHE * (N - nH) + nH * nnHE],
    s: [nHE * (N - nE) - nHnE * nE, nE * (N - nE)],
  };
}
const NEUT = { d: [0n, 1n], r: [1n, 1n], l: [1n, 1n], k: [0n, 1n], s: [0n, 1n] };
const gcmp = (a, b) => { if (a === null || b === null) return a === null && b === null ? 0 : a === null ? 1 : -1; const x = a[0] * b[1], y = b[0] * a[1]; return x < y ? -1 : x > y ? 1 : 0; };
const defined = (c, H, E) => { const N = n(c, U), h = n(c, H), e = n(c, E); return h > 0n && h < N && e > 0n && e < N; };

test("SIGN: on 4,000 seeded populations all five measures agree with the counting gold and with each other (confirm, disconfirm, neutral all occur)", () => {
  const r = lcg(81); const seen = { 1: 0, [-1]: 0, 0: 0 }; let infiniteL = 0, refused = 0;
  for (let i = 0; i < 4000; i += 1) {
    const c = popOf(r), P = distOf(c), H = ri(r, 1, U - 1), E = ri(r, 1, U - 1);
    if (!defined(c, H, E)) { assert.throws(() => C.measures(P, H, E), RangeError); refused += 1; continue; }
    const v = C.verdicts(P, H, E), g = goldValues(c, H, E);
    for (const m of C.MEASURES) assert.equal(v[m], gcmp(g[m], NEUT[m]), `${m} sign against counting`);
    assert.ok(v.agree, "all five measures agree on the sign"); seen[v.d] += 1; if (g.l === null) infiniteL += 1;
  }
  assert.ok(seen[1] > 0 && seen[-1] > 0 && seen[0] > 0 && infiniteL > 0 && refused > 0, JSON.stringify(seen));
  console.log(`sign: confirm ${seen[1]}, disconfirm ${seen[-1]}, neutral ${seen[0]}, infinite l ${infiniteL}, refused (P(H) or P(E) at 0 or 1) ${refused}`);
});

test("ORDER: d and r rank (H1,E1) against (H2,E2) differently in some seeded pairs; l and k never part; at one fixed H, d, r, l, k agree and s parts from them (counting gold)", () => {
  const r = lcg(82); const cnt = { dr: 0, lk: 0, rl: 0, fixedDR: 0, fixedDL: 0, fixedDS: 0, pairs: 0, fixedPairs: 0 }; let example = null;
  for (let i = 0; i < 3000; i += 1) {
    const c = popOf(r), P = distOf(c), H1 = ri(r, 1, U - 1), E1 = ri(r, 1, U - 1), H2 = ri(r, 1, U - 1), E2 = ri(r, 1, U - 1);
    if (defined(c, H1, E1) && defined(c, H2, E2)) {
      const g1 = goldValues(c, H1, E1), g2 = goldValues(c, H2, E2), o = {};
      for (const m of C.MEASURES) { o[m] = C.order(m, P, [H1, E1], [H2, E2]); assert.equal(o[m], gcmp(g1[m], g2[m]), `${m} order against counting`); }
      cnt.pairs += 1; if (o.d * o.r < 0) { cnt.dr += 1; example ??= { c, H1, E1, H2, E2, d: [show(C.measures(P, H1, E1).d), show(C.measures(P, H2, E2).d)], r: [show(C.measures(P, H1, E1).r), show(C.measures(P, H2, E2).r)] }; }
      if (o.l !== o.k) cnt.lk += 1; if (o.r * o.l < 0) cnt.rl += 1;
    }
    if (defined(c, H1, E1) && defined(c, H1, E2)) {
      cnt.fixedPairs += 1; const o = {}; for (const m of C.MEASURES) o[m] = C.order(m, P, [H1, E1], [H1, E2]);
      if (o.d !== o.r) cnt.fixedDR += 1; if (o.d !== o.l || o.d !== o.k) cnt.fixedDL += 1; if (o.d * o.s < 0) cnt.fixedDS += 1;
    }
  }
  assert.ok(cnt.dr > 0, "d and r part on some pair"); assert.equal(cnt.lk, 0, "k = (l-1)/(l+1): never parts from l"); assert.ok(cnt.rl > 0, "r and l part on some pair");
  assert.equal(cnt.fixedDR, 0, "at a fixed H, d and r are both increasing in P(H|E)"); assert.equal(cnt.fixedDL, 0, "at a fixed H, l and k are increasing in P(H|E)"); assert.ok(cnt.fixedDS > 0, "s parts from d even at a fixed H");
  console.log(`order: ${cnt.pairs} pairs: d/r reverse ${cnt.dr}, r/l reverse ${cnt.rl}, l/k differ ${cnt.lk}; ${cnt.fixedPairs} fixed-H pairs: d/r differ ${cnt.fixedDR}, d/l,k differ ${cnt.fixedDL}, d/s reverse ${cnt.fixedDS}`);
  console.log("an example of d and r reversing: " + JSON.stringify(example));
});

test("HD and TACKING (SEP §2): if H entails E then H and X is HD-confirmed too; the ratio r gives H and X exactly r(H,E) = 1/P(E), while d and l depend on X", () => {
  const r = lcg(83); const a = atom(0), E = atom(1), X = atom(2), H = a & E; let cases = 0, dDep = 0, lDep = 0, rSame = 0;
  for (let i = 0; i < 2000; i += 1) {
    const c = popOf(r), P = distOf(c), HX = C.tack(H, X);
    assert.ok(C.hdConfirms(H, E, U) && C.hdConfirms(HX, E, U), "HD confirms both H and H and X");
    if (!defined(c, H, E) || n(c, HX) === 0n) continue; cases += 1;
    const m1 = C.measures(P, H, E), m2 = C.measures(P, HX, E), g1 = goldValues(c, H, E), g2 = goldValues(c, HX, E);
    assert.equal(gcmp(g1.r, [n(c, U), n(c, E)]), 0, "gold: r(H,E) = 1/P(E) when H entails E"); assert.equal(C.cmpValue(m1.r, m2.r), 0, "r is the same for H and H and X"); rSame += 1;
    assert.equal(C.cmpValue(m1.d, m2.d), gcmp(g1.d, g2.d));
    if (n(c, HX) < n(c, H)) { assert.equal(C.cmpValue(m2.d, m1.d), -1, "d(H and X) < d(H) when X cuts P(H)"); dDep += 1; if (C.cmpValue(m1.l, m2.l) !== 0) lDep += 1; }
  }
  assert.ok(cases > 0 && dDep > 0 && lDep > 0 && rSame === cases, `cases ${cases}`);
  // HD refuses: H inconsistent with K, or K alone entails E
  assert.equal(C.hdConfirms(H, E, U & ~a), false); assert.equal(C.hdConfirms(H, E, E), false);
  console.log(`tacking: ${cases} cases; r identical for H and H&X in all ${rSame}; d strictly lower for H&X in ${dDep}; l differs in ${lDep}`);
});

test("INSTANCES (SEP §1): Nicod's criterion and the equivalence condition part on the non-black non-raven (the ravens paradox)", () => {
  const ravensBlack = { if: { attr: "raven", val: true }, then: { attr: "black", val: true } };
  assert.equal(C.nicod(ravensBlack, { raven: true, black: true }), 1); assert.equal(C.nicod(ravensBlack, { raven: true, black: false }), -1);
  const shoe = C.equivalenceClash(ravensBlack, { raven: false, black: false }); assert.deepEqual([shoe.direct, shoe.contrapositive, shoe.clash], [0, 1, true]);
  const crow = C.equivalenceClash(ravensBlack, { raven: true, black: true }); assert.deepEqual([crow.direct, crow.contrapositive, crow.clash], [1, 0, true]);
  const white = C.equivalenceClash(ravensBlack, { raven: true, black: false }); assert.equal(white.clash, false, "a counterinstance refutes both");
});

test("FALSIFIER: a wrong d (P(H|E) - P(E)) disagrees in sign with the counting gold on some seeded populations, so the sign test can see a broken measure", () => {
  const r = lcg(84); let wrong = 0, tried = 0;
  for (let i = 0; i < 1000; i += 1) {
    const c = popOf(r), P = distOf(c), H = ri(r, 1, U - 1), E = ri(r, 1, U - 1); if (!defined(c, H, E)) continue; tried += 1;
    const bad = sub(C.cond(P, H, E), C.prob(P, E)); if (C.cmpValue(bad, ZERO) !== gcmp(goldValues(c, H, E).d, NEUT.d)) wrong += 1;
  }
  assert.ok(wrong > 0, `a broken measure was caught ${wrong} of ${tried}`); console.log(`falsifier: a broken d caught on ${wrong} of ${tried}`);
});
