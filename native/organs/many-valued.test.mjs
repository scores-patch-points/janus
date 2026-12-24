// native/organs/many-valued.test.mjs — gaps, gluts and explosion, against gold that reaches the same entailments a different way.
// Gold A (FDE, algebraic): in Belnap's lattice, with truth order F < N, B < T (N and B incomparable), A entails B iff v(A) <= v(B) for EVERY valuation (Dunn);
//   for several premises, the meet of the premises. The organ instead checks that designation is preserved, so the two are different routes.
// Gold B (classical): ordinary booleans. Gold C (duality): A entails_LP B iff (not B) entails_K3 (not A).
// Gold D: the textbook table of which classical laws survive in which logic, as stated in the SEP entries "Many-Valued Logic" §2.2-2.3 and "Paraconsistent Logic" §1.
// EXPLORATORY: seeded formulas, nothing held out. Run: node --test native/organs/many-valued.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { entails, valueName, atomsOf, p, not, and, or, MAX_ATOMS, LOGICS } from "./many-valued.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function randomFormula(r, depth, atoms = ["p", "q", "r"]) {
  if (depth === 0 || r() < 0.25) return p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * 3);
  return k === 0 ? not(randomFormula(r, depth - 1, atoms)) : k === 1 ? and(randomFormula(r, depth - 1, atoms), randomFormula(r, depth - 1, atoms)) : or(randomFormula(r, depth - 1, atoms), randomFormula(r, depth - 1, atoms));
}
// ---- gold A: Belnap lattice, written without pairs, as an explicit table ----
const LE = { F: ["F", "N", "B", "T"], N: ["N", "T"], B: ["B", "T"], T: ["T"] }; // x -> every y with x <= y
const leq = (x, y) => LE[x].includes(y);
const NOT = { T: "F", F: "T", B: "B", N: "N" };
const JOIN = (x, y) => (x === y ? x : leq(x, y) ? y : leq(y, x) ? x : "T"); // N and B are incomparable, their join is T
const MEET = (x, y) => (x === y ? x : leq(x, y) ? x : leq(y, x) ? y : "F");
function latticeValue(f, v) {
  if (f.atom !== undefined) return v[f.atom];
  if (f.not) return NOT[latticeValue(f.not, v)];
  if (f.and) return MEET(latticeValue(f.and[0], v), latticeValue(f.and[1], v));
  return JOIN(latticeValue(f.or[0], v), latticeValue(f.or[1], v));
}
function fdeGold(premises, conclusion) {
  const atoms = [...new Set([...premises, conclusion].flatMap((f) => [...atomsOf(f)]))].sort(), V = ["T", "F", "B", "N"];
  for (let m = 0; m < 4 ** atoms.length; m += 1) {
    const v = {}; let x = m; for (const a of atoms) { v[a] = V[x % 4]; x = Math.floor(x / 4); }
    const meet = premises.map((f) => latticeValue(f, v)).reduce((acc, y) => MEET(acc, y), "T");
    if (!leq(meet, latticeValue(conclusion, v))) return false;
  }
  return true;
}
const boolEval = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? !boolEval(f.not, v) : f.and ? boolEval(f.and[0], v) && boolEval(f.and[1], v) : boolEval(f.or[0], v) || boolEval(f.or[1], v);
function classicalGold(premises, conclusion) {
  const atoms = [...new Set([...premises, conclusion].flatMap((f) => [...atomsOf(f)]))].sort();
  for (let m = 0; m < 2 ** atoms.length; m += 1) {
    const v = {}; atoms.forEach((a, i) => { v[a] = !!((m >> i) & 1); });
    if (premises.every((f) => boolEval(f, v)) && !boolEval(conclusion, v)) return false;
  }
  return true;
}

test("FDE agrees with the lattice-order gold on 1,500 seeded premise sets (0 to 2 premises) and every verdict kind appears", () => {
  const r = lcg(21); let valid = 0, invalid = 0;
  for (let i = 0; i < 1500; i += 1) {
    const premises = Array.from({ length: Math.floor(r() * 3) }, () => randomFormula(r, 2)), conclusion = randomFormula(r, 2);
    const got = entails("FDE", premises, conclusion).valid, want = fdeGold(premises, conclusion);
    assert.equal(got, want, JSON.stringify({ premises, conclusion }));
    got ? (valid += 1) : (invalid += 1);
  }
  assert.ok(valid > 100 && invalid > 100, `both verdicts exercised: ${valid} valid, ${invalid} invalid`);
});
test("classical agrees with plain booleans on 1,500 seeded premise sets", () => {
  const r = lcg(22);
  for (let i = 0; i < 1500; i += 1) {
    const premises = Array.from({ length: Math.floor(r() * 3) }, () => randomFormula(r, 2)), conclusion = randomFormula(r, 2);
    assert.equal(entails("classical", premises, conclusion).valid, classicalGold(premises, conclusion), JSON.stringify({ premises, conclusion }));
  }
});
test("LP and K3 are dual: A entails B in LP exactly when not-B entails not-A in K3 (1,000 seeded pairs)", () => {
  const r = lcg(23); let agree = 0;
  for (let i = 0; i < 1000; i += 1) {
    const A = randomFormula(r, 2), B = randomFormula(r, 2);
    assert.equal(entails("LP", [A], B).valid, entails("K3", [not(B)], not(A)).valid, JSON.stringify({ A, B })); agree += 1;
  }
  assert.equal(agree, 1000);
});
test("the textbook laws: which classical principles survive in which logic (SEP Many-Valued Logic §2.2-2.3)", () => {
  const P = p("p"), Q = p("q");
  const lem = [[], or(P, not(P))], explosion = [[and(P, not(P))], Q], ds = [[P, or(not(P), Q)], Q], identity = [[P], P];
  const verdict = (logic, [prem, conc]) => entails(logic, prem, conc).valid;
  const table = { classical: { lem: true, explosion: true, ds: true, identity: true }, K3: { lem: false, explosion: true, ds: true, identity: true },
    LP: { lem: true, explosion: false, ds: false, identity: true }, FDE: { lem: false, explosion: false, ds: false, identity: true } };
  for (const [logic, want] of Object.entries(table)) {
    assert.equal(verdict(logic, lem), want.lem, logic + " excluded middle");
    assert.equal(verdict(logic, explosion), want.explosion, logic + " explosion (ex contradictione quodlibet)");
    assert.equal(verdict(logic, ds), want.ds, logic + " disjunctive syllogism");
    assert.equal(verdict(logic, identity), want.identity, logic + " identity");
  }
});
test("a paraconsistent logic keeps reasoning past a contradiction: from p, not-p and q, FDE still derives q and p-or-r, and still refuses an unrelated r", () => {
  const P = p("p"), Q = p("q"), R = p("r"), prem = [P, not(P), Q];
  assert.equal(entails("FDE", prem, Q).valid, true);
  assert.equal(entails("FDE", prem, or(P, R)).valid, true);
  assert.equal(entails("FDE", prem, R).valid, false, "the contradiction does not license everything");
  assert.equal(entails("classical", prem, R).valid, true, "classically it does: explosion");
  assert.deepEqual(Object.keys(entails("FDE", prem, R).counter).sort(), ["p", "q", "r"]);
});
test("CONTROL: treating B as just 'true' (a classical-with-a-glut-label shortcut) breaks the textbook table, so the table can tell", () => {
  const lpAsClassical = (prem, conc) => classicalGold(prem, conc);
  const P = p("p"), Q = p("q");
  assert.equal(lpAsClassical([and(P, not(P))], Q), true, "the shortcut keeps explosion");
  assert.equal(entails("LP", [and(P, not(P))], Q).valid, false, "the real LP refuses it");
});
test("declared bounds and typed refusals: an unknown logic, a malformed formula, and too many atoms", () => {
  assert.throws(() => entails("intuitionistic", [], p("p")), TypeError);
  assert.throws(() => entails("FDE", [{ nand: [1, 2] }], p("p")), TypeError);
  const many = Array.from({ length: MAX_ATOMS + 1 }, (_, i) => p("a" + i)).reduce((acc, f) => and(acc, f));
  assert.throws(() => entails("FDE", [many], p("a0")), RangeError);
  assert.deepEqual(Object.keys(LOGICS), ["classical", "K3", "LP", "FDE"]);
});

test("the exported four-value order, meet, join and negation equal the independent lattice tables on all 16 pairs", async () => {
  const { leq: L, meet: M, join: J, negate: N, VALUES } = await import("./many-valued.js");
  let n = 0;
  for (const x of VALUES) for (const y of VALUES) { assert.equal(L(x, y), leq(x, y), `leq ${x} ${y}`); assert.equal(M(x, y), MEET(x, y), `meet ${x} ${y}`); assert.equal(J(x, y), JOIN(x, y), `join ${x} ${y}`); n += 1; }
  for (const x of VALUES) assert.equal(N(x), NOT[x]);
  assert.equal(n, 16);
  assert.equal(L("N", "B"), false); assert.equal(L("B", "N"), false, "neither and both are incomparable");
  assert.equal(M("N", "B"), "F"); assert.equal(J("N", "B"), "T");
  assert.throws(() => L("T", "maybe"), TypeError);
});
