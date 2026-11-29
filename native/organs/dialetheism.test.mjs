// native/organs/dialetheism.test.mjs — LP's verdicts on inconsistent theories, against gold reached without many-valued's pair arithmetic.
// Gold A (independent evaluator): LP as the three-element chain F < B < T (and = min, or = max, not swaps T and F), every valuation enumerated here.
//   From it: the models, the glut sets, "inconsistent" (some atom is B in every model) and "trivial" (every literal designated in every model).
// Gold B (classical): a theory has a glut-free LP model iff it is classically satisfiable (plain truth table); and on a classically consistent theory
//   LPm consequence is classical consequence (Priest 1991).
// Gold C: SEP "Dialetheism" §1 and Priest: {p, not p, q} is inconsistent and non-trivial; {p, not p or q} LPm-entails q but does not LP-entail it.
// EXPLORATORY: seeded theories, nothing held out. Run: node --test native/organs/dialetheism.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyse, models, lpm } from "./dialetheism.js";
import { p, not, and, or, atomsOf, entails } from "./many-valued.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function rf(r, depth, atoms = ["p", "q", "r"]) {
  if (depth === 0 || r() < 0.3) return p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * 3);
  return k === 0 ? not(rf(r, depth - 1, atoms)) : k === 1 ? and(rf(r, depth - 1, atoms), rf(r, depth - 1, atoms)) : or(rf(r, depth - 1, atoms), rf(r, depth - 1, atoms));
}
const RANK = { F: 0, B: 1, T: 2 }, BY = ["F", "B", "T"], SWAP = { T: "F", F: "T", B: "B" };
const chain = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? SWAP[chain(f.not, v)] : f.and ? BY[Math.min(RANK[chain(f.and[0], v)], RANK[chain(f.and[1], v)])] : BY[Math.max(RANK[chain(f.or[0], v)], RANK[chain(f.or[1], v)])];
const des = (x) => x !== "F";
function goldModels(theory) {
  const atoms = [...new Set(theory.flatMap((f) => [...atomsOf(f)]))].sort(), out = [];
  for (let m = 0; m < 3 ** atoms.length; m += 1) { const v = {}; let x = m; for (const a of atoms) { v[a] = BY[x % 3]; x = Math.floor(x / 3); } if (theory.every((f) => des(chain(f, v)))) out.push(v); }
  return { atoms, out };
}
const boolOf = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? !boolOf(f.not, v) : f.and ? boolOf(f.and[0], v) && boolOf(f.and[1], v) : boolOf(f.or[0], v) || boolOf(f.or[1], v);
function classicalModels(fs) { const atoms = [...new Set(fs.flatMap((f) => [...atomsOf(f)]))].sort(), out = []; for (let m = 0; m < 2 ** atoms.length; m += 1) { const v = {}; atoms.forEach((a, i) => { v[a] = !!((m >> i) & 1); }); if (fs.every((f) => boolOf(f, v))) out.push(v); } return out; }

test("on 600 seeded theories the organ's models, inconsistency and triviality equal the chain-evaluator gold; every theory has a model", () => {
  const r = lcg(61); let incNonTriv = 0, consistent = 0, trivial = 0;
  for (let i = 0; i < 600; i += 1) {
    const T = Array.from({ length: 1 + Math.floor(r() * 3) }, () => rf(r, 2)), got = analyse(T), { atoms, out } = goldModels(T);
    assert.equal(got.models, out.length); assert.ok(got.models > 0, "the all-glut valuation designates everything, so every LP theory has a model");
    const inc = atoms.filter((a) => out.every((v) => v[a] === "B"));
    assert.deepEqual(got.entailedContradictions, inc, JSON.stringify(T));
    const triv = atoms.every((a) => out.every((v) => v[a] === "B"));
    assert.equal(got.trivial, triv); assert.equal(got.inconsistentButNonTrivial, inc.length > 0 && !triv);
    assert.equal(got.classicallyConsistent, classicalModels(T).length > 0, "glut-free LP model iff classically satisfiable");
    assert.equal(got.fewestGluts === 0, got.classicallyConsistent);
    if (got.inconsistentButNonTrivial) incNonTriv += 1; if (got.classicallyConsistent) consistent += 1; if (got.trivial) trivial += 1;
  }
  console.log(`seeded theories: ${consistent} classically consistent, ${incNonTriv} inconsistent but non-trivial, ${trivial} LP-trivial over their own language`);
  assert.ok(consistent > 0 && incNonTriv > 0);
});
test("Priest: on a classically consistent theory, LPm consequence is classical consequence (600 seeded theory/conclusion pairs)", () => {
  const r = lcg(62); let checked = 0, lpmGains = 0;
  for (let i = 0; i < 2000 && checked < 600; i += 1) {
    const T = Array.from({ length: 1 + Math.floor(r() * 2) }, () => rf(r, 2)), c = rf(r, 2);
    if (!classicalModels(T).length) continue;
    const classicalExact = classicalModels([...T, not(c)]).length === 0;   // gold: no truth-table model of T with c false
    assert.equal(lpm(T, c).valid, classicalExact, JSON.stringify({ T, c })); checked += 1;
    if (classicalExact && !entails("LP", T, c).valid) lpmGains += 1;
  }
  console.log(`consistent theories: ${checked} checked; ${lpmGains} classical inferences LP refuses and LPm restores`);
  assert.ok(checked > 0 && lpmGains > 0);
});
test("SEP §1 and Priest 1991: textbook theories", () => {
  const P = p("p"), Q = p("q");
  const a = analyse([P, not(P), Q]);
  assert.equal(a.inconsistent, true); assert.deepEqual(a.entailedContradictions, ["p"]); assert.equal(a.trivial, false); assert.equal(a.inconsistentButNonTrivial, true);
  assert.deepEqual(a.unentailedLiterals, [not(Q)], "the contradiction about p does not spread to q");
  assert.deepEqual(a.glutWitness.gluts, ["p"]); assert.equal(a.fewestGluts, 1);
  assert.equal(entails("classical", [P, not(P), Q], not(Q)).valid, true, "classically the same theory explodes");
  assert.equal(entails("LP", [P, or(not(P), Q)], Q).valid, false, "LP drops disjunctive syllogism");
  assert.equal(lpm([P, or(not(P), Q)], Q).valid, true, "LPm restores it where there is no contradiction");
  assert.equal(lpm([P, not(P), or(not(P), Q)], Q).valid, false, "and not where the contradiction sits");
  const liar = analyse([and(P, not(P))]); assert.equal(liar.trivial, true, "a theory whose only atom is a glut entails every literal of its language");
  assert.equal(liar.inconsistentButNonTrivial, false); assert.equal(entails("LP", [and(P, not(P))], Q).valid, false, "yet a fresh atom is never entailed");
  const two = analyse([or(and(P, not(P)), and(Q, not(Q)))]);
  assert.equal(two.inconsistent, false, "a disjunction of contradictions entails neither"); assert.equal(two.fewestGluts, 1);
  assert.deepEqual([...new Set(two.minimalModels.map((m) => m.gluts.join(",")))].sort(), ["p", "q"], "two minimal glut sets, neither contained in the other");
  assert.equal(two.minimalModels.length, 4, "each minimal glut set leaves the other atom free in {T, F}");
});
test("FALSIFIER: a minimal-model finder that keeps every model (it is just LP) breaks Priest's consistent-case theorem, and the gold catches it", () => {
  const brokenLpm = (T, c) => entails("LP", T, c).valid;
  const P = p("p"), Q = p("q");
  assert.equal(brokenLpm([P, or(not(P), Q)], Q), false); assert.equal(entails("classical", [P, or(not(P), Q)], Q).valid, true);
  const r = lcg(63); let caught = 0;
  for (let i = 0; i < 500; i += 1) { const T = [rf(r, 2), rf(r, 2)], c = rf(r, 2); if (classicalModels(T).length && brokenLpm(T, c) !== entails("classical", T, c).valid) caught += 1; }
  console.log(`broken LPm disagreed with classical consequence on ${caught} of 500 seeded pairs`); assert.ok(caught > 0);
  // and a gap logic in place of LP leaves the theory {p, not p} with no model at all, which the every-theory-has-a-model gold refuses
  assert.equal(entails("K3", [P, not(P)], Q).valid, true, "K3 explodes: it has no model of p and not p");
  assert.ok(models([P, not(P)]).length > 0);
});
