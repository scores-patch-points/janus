// native/organs/dutch-book.test.mjs — the Dutch book organ against a gold that never solves an LP.
// Gold: SEARCH every integer stake vector in [-K..K]^m (K = 2) and evaluate the net of the book in EVERY world, in integers (everything times the common
// denominator). A book the search finds proves incoherence; the organ must then say incoherent. Every certificate the organ returns is re-checked here world
// by world (its book loses everywhere; its extension is a probability that gives every credence its value). On the full algebra the axiom check is a third
// method and must agree with the LP. EXPLORATORY: seeded fixtures, nothing held out. Run: node --test native/organs/dutch-book.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as D from "./dutch-book.js";
import { frac, add, sub, eq, cmp, ZERO, ONE, show } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const holds = (A, w) => ((A >>> w) & 1) === 1;
const randDist = (r, W) => { const c = Array.from({ length: W }, () => ri(r, 0, 4)); if (c.every((x) => x === 0)) c[ri(r, 0, W - 1)] = 1; const N = c.reduce((a, b) => a + b, 0); return c.map((x) => frac(x, N)); };
const credOf = (q, A) => { let s = ZERO; q.forEach((x, w) => { if (holds(A, w)) s = add(s, x); }); return s; };

/** GOLD: an integer stake vector in [-K..K]^m that loses in every world, or null */
function searchBook(creds, W, K = 2) {
  const L = creds.reduce((a, c) => { const g = (x, y) => { while (y) [x, y] = [y, x % y]; return x; }; return (a / g(a, c.p[1])) * c.p[1]; }, 1n);
  const pay = creds.map((c) => Array.from({ length: W }, (_, w) => Number((holds(c.prop, w) ? L : 0n) - (c.p[0] * L) / c.p[1])));   // L.(1_A(w) - p): an integer
  const m = creds.length, s = new Array(m).fill(-K);
  for (;;) {
    let lose = s.some((x) => x !== 0); for (let w = 0; lose && w < W; w += 1) { let t = 0; for (let i = 0; i < m; i += 1) t += s[i] * pay[i][w]; if (t >= 0) lose = false; }
    if (lose) return [...s];
    let i = 0; while (i < m && s[i] === K) { s[i] = -K; i += 1; } if (i === m) return null; s[i] += 1;
  }
}

test("TEXTBOOK (SEP dutch-book §1.1): P(A) + P(not A) = 6/5 is booked by buying both; 4/5 by selling both; 1/2 + 1/2 is coherent", () => {
  const W = D.worldsOf(1), A = D.atom(1, 0), nA = D.neg(A, W);
  const hi = D.coherence([{ prop: A, p: frac(3, 5) }, { prop: nA, p: frac(3, 5) }], W);
  assert.equal(hi.coherent, false); assert.ok(hi.book.every((s) => cmp(s, ZERO) > 0), "buy both: " + hi.book.map(show));
  assert.ok(D.checkBook([{ prop: A, p: frac(3, 5) }, { prop: nA, p: frac(3, 5) }], hi.book, W).sureLoss);
  const lo = D.coherence([{ prop: A, p: frac(2, 5) }, { prop: nA, p: frac(2, 5) }], W);
  assert.equal(lo.coherent, false); assert.ok(lo.book.every((s) => cmp(s, ZERO) < 0), "sell both: " + lo.book.map(show));
  const ok = D.coherence([{ prop: A, p: frac(1, 2) }, { prop: nA, p: frac(1, 2) }], W); assert.equal(ok.coherent, true);
  // a credence outside [0,1] alone is incoherent; P(A and B) > P(A) is incoherent
  assert.equal(D.coherence([{ prop: A, p: frac(3, 2) }], W).coherent, false);
  const W2 = D.worldsOf(2), a = D.atom(2, 0), b = D.atom(2, 1);
  assert.equal(D.coherence([{ prop: a, p: frac(1, 3) }, { prop: D.meet(a, b), p: frac(1, 2) }], W2).coherent, false);
});

test("PARTIAL assignments, 1,500 seeded: the LP verdict agrees with the integer book search, every certificate checks world by world (the converse theorem: a coherent set admits no sure-loss book)", () => {
  const r = lcg(71); let coherentByConstruction = 0, coherentFound = 0, incoherent = 0, searchHits = 0, beyondSearch = 0;
  for (let k = 0; k < 1500; k += 1) {
    const n = ri(r, 1, 3), W = D.worldsOf(n), m = ri(r, 1, 4), fromQ = r() < 0.5, q = randDist(r, W);
    const creds = Array.from({ length: m }, () => { const prop = ri(r, 0, D.ALL(W)); if (fromQ) return { prop, p: credOf(q, prop) }; const d = ri(r, 1, 6); return { prop, p: frac(ri(r, 0, d), d) }; });
    const got = D.coherence(creds, W), gold = searchBook(creds, W);
    if (gold) { searchHits += 1; assert.equal(got.coherent, false, `the search found a book ${gold} for ${JSON.stringify(creds.map((c) => [c.prop, show(c.p)]))}`); }
    if (got.coherent) { assert.ok(D.checkExtension(creds, got.extension, W)); assert.equal(gold, null, "converse: a coherent set admits no integer sure-loss book"); coherentFound += 1; }
    else { assert.ok(D.checkBook(creds, got.book, W).sureLoss, "the organ's book loses in every world"); incoherent += 1; if (!gold) beyondSearch += 1; }
    if (fromQ) { assert.equal(got.coherent, true, "credences read off a probability are coherent"); coherentByConstruction += 1; }
  }
  assert.ok(coherentByConstruction > 0 && coherentFound > 0 && incoherent > 0 && searchHits > 0, `exercised`);
  console.log(`partial: ${coherentFound} coherent (${coherentByConstruction} by construction), ${incoherent} incoherent; the K=2 search found ${searchHits}; ${beyondSearch} books need stakes outside [-2,2] (the organ's own book checked)`);
});

test("FULL ALGEBRA, 300 seeded (n = 1, 2 atoms): the axiom check (Kolmogorov, finitely additive) and the LP agree on every assignment", () => {
  const r = lcg(72); let agreeCoh = 0, agreeInc = 0;
  for (let k = 0; k < 300; k += 1) {
    const n = ri(r, 1, 2), W = D.worldsOf(n), q = randDist(r, W), assign = D.algebraOf(q).slice();
    const mode = ri(r, 0, 2);
    if (mode === 1) { const A = ri(r, 0, assign.length - 1); assign[A] = add(assign[A], frac(ri(r, -2, 2), ri(r, 3, 6))); }
    if (mode === 2) { const A = ri(r, 1, assign.length - 2), B = D.neg(A, W); assign[A] = frac(ri(r, 0, 5), 5); assign[B] = frac(ri(r, 0, 5), 5); }
    const viol = D.axioms(assign, W), creds = assign.map((p, prop) => ({ prop, p })), got = D.coherence(creds, W);
    assert.equal(got.coherent, viol.length === 0, `axioms ${JSON.stringify(viol.slice(0, 2))} vs LP ${got.coherent}`);
    if (got.coherent) agreeCoh += 1; else { agreeInc += 1; assert.ok(D.checkBook(creds, got.book, W).sureLoss); }
  }
  assert.ok(agreeCoh > 0 && agreeInc > 0, `coherent ${agreeCoh}, incoherent ${agreeInc}`);
  console.log(`full algebra: ${agreeCoh} coherent, ${agreeInc} incoherent, axioms = LP on all 300`);
});

test("FALSIFIER: a book with one stake negated no longer loses everywhere; an organ that drops one credence changes some verdicts (the test can see it)", () => {
  const W = D.worldsOf(1), A = D.atom(1, 0), creds = [{ prop: A, p: frac(3, 5) }, { prop: D.neg(A, W), p: frac(3, 5) }];
  const { book } = D.coherence(creds, W), bad = [sub(ZERO, book[0]), book[1]];
  assert.equal(D.checkBook(creds, bad, W).sureLoss, false, "the world-by-world check rejects a corrupted book");
  const r = lcg(73); let flips = 0, tried = 0;
  for (let k = 0; k < 300; k += 1) {
    const W2 = D.worldsOf(2), m = ri(r, 2, 4), creds2 = Array.from({ length: m }, () => { const d = ri(r, 1, 5); return { prop: ri(r, 0, 15), p: frac(ri(r, 0, d), d) }; });
    tried += 1; if (D.coherence(creds2, W2).coherent !== D.coherence(creds2.slice(1), W2).coherent) flips += 1;
  }
  assert.ok(flips > 0, `dropping a credence flipped ${flips} of ${tried} verdicts`);
  console.log(`falsifier: a dropped credence flips ${flips} of ${tried} verdicts`);
});
