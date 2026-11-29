// native/organs/linear-logic.test.mjs — MALL proof search against two necessary conditions and one exact count, each reached without the prover.
// Gold A (balance): every provable multiplicative (MLL) sequent has each atom as often positively as dual (each axiom link uses one of each).
// Gold B (classical soundness): every provable MALL sequent is a classical tautology when read with and/or (the two-sided, one-sided duality).
// Gold C (resource counting, exact): for tensors of positive atoms, A1, .., An |- B is provable exactly when the multiset of atoms on the left equals
//   the multiset on the right; computed here by counting, not by proof.
// Gold D: SEP "Substructural Logics" §1: contraction (A |- A tensor A) and weakening (A tensor B |- A) fail, though classically valid.
// EXPLORATORY: seeded formulas, nothing held out. Run: node --test native/organs/linear-logic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { provable, entails, lneg, lolli, occurrences, isMultiplicative, classicalValue, a, na, tensor, par, withF, plus, MAX_SIZE } from "./linear-logic.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function rf(r, depth, atoms, kinds) {
  if (depth === 0 || r() < 0.3) { const x = atoms[Math.floor(r() * atoms.length)]; return r() < 0.5 ? a(x) : na(x); }
  const k = kinds[Math.floor(r() * kinds.length)], A = rf(r, depth - 1, atoms, kinds), B = rf(r, depth - 1, atoms, kinds);
  return k === "t" ? tensor(A, B) : k === "p" ? par(A, B) : k === "w" ? withF(A, B) : plus(A, B);
}
const classicalTautology = (gamma) => {
  const atoms = Object.keys(occurrences(gamma));
  for (let m = 0; m < 2 ** atoms.length; m += 1) { const v = {}; atoms.forEach((x, i) => { v[x] = !!((m >> i) & 1); }); if (!gamma.some((f) => classicalValue(f, v))) return false; }
  return true;
};
const balanced = (gamma) => Object.values(occurrences(gamma)).every((o) => o.pos === o.neg);

test("MLL: on 1,500 seeded sequents every proved one is balanced and a classical tautology", () => {
  const r = lcg(51); let proved = 0, refused = 0, balancedRefused = 0;
  for (let i = 0; i < 1500; i += 1) {
    const G = Array.from({ length: 1 + Math.floor(r() * 3) }, () => rf(r, 2, ["a", "b"], ["t", "p"]));
    assert.ok(G.every(isMultiplicative));
    if (provable(G)) { assert.ok(balanced(G), "unbalanced proof: " + JSON.stringify(G)); assert.ok(classicalTautology(G), JSON.stringify(G)); proved += 1; }
    else { refused += 1; if (balanced(G)) balancedRefused += 1; }
  }
  console.log(`MLL seeded: ${proved} proved (all balanced), ${refused} refused (${balancedRefused} of them balanced: balance is necessary, not sufficient)`);
  assert.ok(proved > 0 && refused > 0 && balancedRefused > 0);
});
test("MALL: on 1,500 seeded sequents with additives every proved one is a classical tautology; some proofs are unbalanced (additives may drop an atom)", () => {
  const r = lcg(52); let proved = 0, unbalanced = 0, refused = 0;
  for (let i = 0; i < 1500; i += 1) {
    const G = Array.from({ length: 1 + Math.floor(r() * 3) }, () => rf(r, 2, ["a", "b"], ["t", "p", "w", "o"]));
    if (provable(G)) { assert.ok(classicalTautology(G), JSON.stringify(G)); proved += 1; if (!balanced(G)) unbalanced += 1; } else refused += 1;
  }
  console.log(`MALL seeded: ${proved} proved (${unbalanced} unbalanced), ${refused} refused`);
  assert.ok(proved > 0 && refused > 0 && unbalanced > 0);
});
// ---- gold C: resource counting ----
const tensorOf = (xs) => xs.map(a).reduce((acc, f) => tensor(acc, f));
const sameMultiset = (x, y) => JSON.stringify([...x].sort()) === JSON.stringify([...y].sort());
function randomBag(r) { return Array.from({ length: 1 + Math.floor(r() * 3) }, () => ["a", "b", "c"][Math.floor(r() * 3)]); }
test("resource counting: on 800 seeded tensor-only sequents, provable exactly when the atoms balance as multisets", () => {
  const r = lcg(53); let yes = 0, no = 0;
  for (let i = 0; i < 800; i += 1) {
    const left = Array.from({ length: 1 + Math.floor(r() * 2) }, () => randomBag(r)), right = randomBag(r);
    if (left.flat().length + right.length > 8) continue;
    const want = sameMultiset(left.flat(), right), got = entails(left.map(tensorOf), [tensorOf(right)]);
    assert.equal(got, want, JSON.stringify({ left, right })); want ? (yes += 1) : (no += 1);
  }
  console.log(`tensor-only: ${yes} balanced and proved, ${no} unbalanced and refused`);
  assert.ok(yes > 0 && no > 0);
});
test("SEP §1: contraction and weakening fail in linear logic though classically valid; the additives keep what they can", () => {
  const A = a("a"), B = a("b"), C = a("c");
  assert.equal(entails([A], [tensor(A, A)]), false, "contraction A |- A tensor A");
  assert.equal(entails([tensor(A, B)], [A]), false, "weakening A tensor B |- A");
  assert.equal(entails([A, B], [A]), false, "weakening on the left: A, B |- A");
  assert.ok(classicalTautology([lneg(A), tensor(A, A)]) && classicalTautology([lneg(tensor(A, B)), A]), "both are classical tautologies");
  assert.equal(entails([withF(A, B)], [A]), true, "with projects: A & B |- A");
  assert.equal(entails([A], [plus(A, B)]), true, "A |- A + B");
  assert.equal(entails([A], [withF(A, A)]), true, "A |- A & A: the additive copy is not a contraction");
  assert.equal(entails([A, lolli(A, B)], [B]), true, "linear modus ponens");
  assert.equal(entails([lolli(A, B), lolli(B, C)], [lolli(A, C)]), true, "composition");
  assert.equal(entails([A, lolli(A, B)], [tensor(B, A)]), false, "the A is spent once it is used");
  assert.equal(provable([A, na("a")]), true); assert.equal(provable([A, na("a"), B]), false, "no weakening at the axiom");
  assert.equal(entails([tensor(A, B)], [tensor(B, A)]), true, "exchange stays");
});
test("FALSIFIER: a tensor rule that copies the context to both premises (contraction smuggled in) proves A |- A tensor A; resource counting catches it", () => {
  const leaky = (G) => {
    for (let i = 0; i < G.length; i += 1) { const f = G[i], rest = G.filter((_, j) => j !== i); if (f.par) return leaky([...rest, f.par[0], f.par[1]]); }
    if (G.some((f) => f.atom !== undefined && G.some((g) => g.dual === f.atom))) return true;   // also an axiom that tolerates extras
    for (let i = 0; i < G.length; i += 1) { const f = G[i], rest = G.filter((_, j) => j !== i); if (f.tensor && leaky([...rest, f.tensor[0]]) && leaky([...rest, f.tensor[1]])) return true; }
    return false;
  };
  const A = a("a");
  assert.equal(leaky([lneg(A), tensor(A, A)]), true, "the leaky prover derives contraction");
  assert.equal(sameMultiset(["a"], ["a", "a"]), false, "the count says it is unbalanced");
  const r = lcg(54); let caught = 0;
  for (let i = 0; i < 300; i += 1) { const left = randomBag(r), right = randomBag(r); if (left.length + right.length > 6) continue;
    if (leaky([lneg(tensorOf(left)), tensorOf(right)]) !== sameMultiset(left, right)) caught += 1; }
  console.log(`leaky tensor disagreed with resource counting on ${caught} seeded sequents`); assert.ok(caught > 0);
});
test("bounds and typed refusals", () => {
  const big = Array.from({ length: MAX_SIZE }, (_, i) => a("x" + i)).reduce((acc, f) => tensor(acc, f));
  assert.throws(() => provable([big]), RangeError); assert.throws(() => lneg({ bang: a("a") }), TypeError);
  assert.deepEqual(lneg(lneg(tensor(a("a"), plus(na("b"), a("c"))))), tensor(a("a"), plus(na("b"), a("c"))), "negation is an involution");
});
