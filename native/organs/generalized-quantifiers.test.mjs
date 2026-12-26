// native/organs/generalized-quantifiers.test.mjs — the properties of type <1,1> quantifiers, against a gold that enumerates models a DIFFERENT way
// (explicit arrays of named elements, every universe up to four elements, every pair of subsets, every bijection onto a fresh universe) and
// against the number triangle (van Benthem) for the CONS + EXT + ISOM quantifiers; the textbook table of SEP «Generalized Quantifiers» §4.
// Cited, not tested: MOST is not first-order definable (Barwise & Cooper 1981): a finite brute force cannot show non-definability.
// FALSIFIER: the controls ONLY, RESCHER (not conservative), MOST_OF_M (not extensional) and FIRST_IN (not closed under isomorphism) fail exactly
// the property they were built to fail, with a witness model that the gold confirms.
// EXPLORATORY: every small model enumerated, nothing sampled or held out. Run: node --test native/organs/generalized-quantifiers.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { EVERY, SOME, NOQ, NOT_EVERY, MOST, ATLEAST, ATMOST, EXACTLY, FEW, ONLY, RESCHER, MOST_OF_M, FIRST_IN, properties, triangle, triangleProperties, PROPERTIES, MAX_UNIVERSE } from "./generalized-quantifiers.js";

const FEW_REASON = "test sweep: the property claims must hold for every proportion given, so several are tried";
const NATURAL = [EVERY, SOME, NOQ, NOT_EVERY, MOST, ATLEAST(1), ATLEAST(2), ATMOST(1), ATMOST(2), EXACTLY(1), EXACTLY(2), ...[[1, 4], [1, 3], [1, 2], [2, 3]].map((t) => FEW(t, FEW_REASON))];
const CONTROLS = [ONLY, RESCHER, MOST_OF_M, FIRST_IN];

// ---- gold: models as arrays of element names; a quantifier is evaluated by converting to the organ's bitmask only at the call ----
const ELEMS = ["e0", "e1", "e2", "e3"];
const powerset = (xs) => xs.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
const mask = (S) => S.reduce((m, x) => m | (1 << ELEMS.indexOf(x)), 0);
const holds = (Q, M, A, B) => Q.rel(mask(M), mask(A), mask(B));
const inter = (A, B) => A.filter((x) => B.includes(x)), within = (A, B) => A.every((x) => B.includes(x));
const perms = (xs) => xs.length ? xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])) : [[]];
function gold(Q) {
  const out = Object.fromEntries(PROPERTIES.map((p) => [p, true]));
  for (const M of powerset(ELEMS)) {
    const subs = powerset(M);
    for (const A of subs) for (const B of subs) {
      const v = holds(Q, M, A, B);
      if (v !== holds(Q, M, A, inter(A, B))) out.CONS = false;
      if (v !== holds(Q, M, B, A)) out.SYM = false;
      for (const M2 of powerset(ELEMS)) if (within(M, M2) && holds(Q, M2, A, B) !== v) out.EXT = false;
      for (const img of perms(ELEMS)) { const f = (S) => S.map((x) => img[ELEMS.indexOf(x)]); if (holds(Q, f(M), f(A), f(B)) !== v) out.ISOM = false; }
      for (const X of subs) {
        if (within(B, X) && v && !holds(Q, M, A, X)) out.RIGHT_UP = false;
        if (within(X, B) && v && !holds(Q, M, A, X)) out.RIGHT_DOWN = false;
        if (within(A, X) && v && !holds(Q, M, X, B)) out.LEFT_UP = false;
        if (within(X, A) && v && !holds(Q, M, X, B)) out.LEFT_DOWN = false;
      }
    }
  }
  return out;
}
const strip = (r) => Object.fromEntries(PROPERTIES.map((p) => [p, r[p]]));

test("every quantifier (natural and control): the organ's brute force agrees with the gold on every model with at most four elements", () => {
  const seen = Object.fromEntries(PROPERTIES.map((p) => [p, { holds: 0, fails: 0 }]));
  for (const Q of [...NATURAL, ...CONTROLS]) {
    const got = strip(properties(Q, 4)), want = gold(Q); assert.deepEqual(got, want, Q.code);
    for (const p of PROPERTIES) seen[p][got[p] ? "holds" : "fails"] += 1;
  }
  console.log("generalized quantifiers: per property, quantifiers that hold / fail", seen);
  for (const p of PROPERTIES) assert.ok(seen[p].holds > 0 && seen[p].fails > 0, `${p}: both outcomes exercised ${JSON.stringify(seen[p])}`);
});

test("the number triangle (a second route) gives the same monotonicity and symmetry as the brute force for every CONS + EXT + ISOM quantifier, at n = 5", () => {
  let checked = 0;
  for (const Q of NATURAL) { const b = properties(Q, 5); assert.ok(b.CONS && b.EXT && b.ISOM, Q.code);
    const t = triangleProperties(triangle(Q, 5), 5); for (const p of Object.keys(t)) assert.equal(t[p], b[p], `${Q.code} ${p}`); checked += 1; }
  assert.ok(checked > 0);
});

const T = true, F = false;
const TABLE = {   // SEP «Generalized Quantifiers» §4 and the standard monotonicity table (Barwise & Cooper 1981; Peters & Westerstahl 2006)
  EVERY: { RIGHT_UP: T, RIGHT_DOWN: F, LEFT_UP: F, LEFT_DOWN: T, SYM: F }, SOME: { RIGHT_UP: T, RIGHT_DOWN: F, LEFT_UP: T, LEFT_DOWN: F, SYM: T },
  NOQ: { RIGHT_UP: F, RIGHT_DOWN: T, LEFT_UP: F, LEFT_DOWN: T, SYM: T }, NOT_EVERY: { RIGHT_UP: F, RIGHT_DOWN: T, LEFT_UP: T, LEFT_DOWN: F, SYM: F },
  MOST: { RIGHT_UP: T, RIGHT_DOWN: F, LEFT_UP: F, LEFT_DOWN: F, SYM: F }, ATLEAST_2: { RIGHT_UP: T, RIGHT_DOWN: F, LEFT_UP: T, LEFT_DOWN: F, SYM: T },
  ATMOST_1: { RIGHT_UP: F, RIGHT_DOWN: T, LEFT_UP: F, LEFT_DOWN: T, SYM: T }, EXACTLY_1: { RIGHT_UP: F, RIGHT_DOWN: F, LEFT_UP: F, LEFT_DOWN: F, SYM: T },
  EXACTLY_2: { RIGHT_UP: F, RIGHT_DOWN: F, LEFT_UP: F, LEFT_DOWN: F, SYM: T },
};
test("the textbook table at n = 5: every listed natural determiner is conservative, extensional and isomorphism-closed; MOST is right-upward and not left-monotone; FEW (any declared proportion) is right-downward only", () => {
  for (const Q of NATURAL) { const r = properties(Q, 5); assert.ok(r.CONS && r.EXT && r.ISOM, `${Q.code} is CONS, EXT, ISOM`);
    if (TABLE[Q.code]) for (const [p, v] of Object.entries(TABLE[Q.code])) assert.equal(r[p], v, `${Q.code} ${p}`);
    if (Q.code.startsWith("FEW_")) assert.deepEqual({ RU: r.RIGHT_UP, RD: r.RIGHT_DOWN, LU: r.LEFT_UP, LD: r.LEFT_DOWN, SYM: r.SYM }, { RU: F, RD: T, LU: F, LD: F, SYM: F }, Q.code); }
  const most = properties(MOST, 5); assert.ok(most.witness.LEFT_UP && most.witness.LEFT_DOWN, "MOST's failures of left monotonicity carry witness models");
  assert.deepEqual(strip(properties(EXACTLY(0), 5)), strip(properties(NOQ, 5)), "EXACTLY 0 behaves as NOQ");
});
test("theorem check (SEP §4): a conservative symmetric quantifier is intersective (its value depends only on the set A and B); with ISOM, only on |A and B|", () => {
  const n = { intersective: 0, byCardinality: 0 };
  for (const Q of [...NATURAL, ...CONTROLS]) { const r = properties(Q, 4); if (!(r.CONS && r.SYM)) continue; n.intersective += 1; if (r.ISOM) n.byCardinality += 1;
    const bySet = new Map(), byCount = new Map();
    for (const M of powerset(ELEMS)) for (const A of powerset(M)) for (const B of powerset(M)) { const v = holds(Q, M, A, B), ks = `${mask(inter(A, B))}|${mask(M)}`, kc = `${inter(A, B).length}|${M.length}`;
      if (bySet.has(ks)) assert.equal(bySet.get(ks), v, Q.code); else bySet.set(ks, v);
      if (r.ISOM) { if (byCount.has(kc)) assert.equal(byCount.get(kc), v, Q.code); else byCount.set(kc, v); } } }
  console.log("intersective checks", n);
  assert.ok(n.intersective > n.byCardinality && n.byCardinality > 0, `both readings exercised (FIRST_IN is intersective but not ISOM): ${JSON.stringify(n)}`);
});

test("FALSIFIER: each control fails the one closure property it was built to fail, with a witness the gold confirms", () => {
  const want = { ONLY: "CONS", RESCHER: "CONS", MOST_OF_M: "EXT", FIRST_IN: "ISOM" };
  for (const Q of CONTROLS) {
    const r = properties(Q, 4), bad = ["CONS", "EXT", "ISOM"].filter((p) => !r[p]);
    assert.deepEqual(bad, [want[Q.code]], Q.code); const w = r.witness[want[Q.code]]; assert.ok(w, `${Q.code}: a witness model`);
    if (want[Q.code] === "CONS") assert.notEqual(Q.rel(w.M, w.A, w.B), Q.rel(w.M, w.A, w.A & w.B));
    if (want[Q.code] === "EXT") assert.notEqual(Q.rel(w.M, w.A, w.B), Q.rel(w.M2, w.A, w.B));
  }
  assert.throws(() => FEW([1, 3]), TypeError, "FEW without a reason is refused: its proportion is a declared dial");
  assert.throws(() => FEW([0, 3], "x"), TypeError); assert.throws(() => properties(MOST, MAX_UNIVERSE + 1), RangeError); assert.throws(() => ATLEAST(-1), TypeError);
});

test("howMany: what a counting quantifier allows, read off its own rel; byCode names them", async () => {
  const { howMany, byCode, MOST } = await import("./generalized-quantifiers.js"); assert.deepEqual(howMany(byCode(["EXACTLY", 2]), 5), [2, 2]); assert.deepEqual(howMany(byCode(["ATLEAST", 2]), 5), [2, 5]); assert.deepEqual(howMany(byCode(["ATMOST", 2]), 1), [0, 1]); assert.equal(howMany(byCode(["EXACTLY", 2]), 1), null); assert.deepEqual(howMany(byCode(["NOQ"]), 9), [0, 0]); assert.deepEqual(howMany(MOST, 5), [3, 5]);
  assert.throws(() => howMany({ rel: (M, A, B) => B === 0 || B === M }, 3), RangeError); assert.throws(() => byCode(["LOTS"]), TypeError);
});
