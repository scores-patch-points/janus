// native/organs/relevance-logic.test.mjs — tautological entailment and relevant implication, each against gold reached another way.
// Gold A (first degree): many-valued.js FDE entailment (designation preserved over the four Belnap values); the organ uses normal forms and no valuation.
// Gold B (the matrix): M0 is checked here, independently of the organ's evaluator, to be a De Morgan monoid (commutative, associative, identity +0,
//   square-increasing, antilogism a o b <= c iff a o not c <= not b, distributive lattice); every De Morgan monoid verifies R (Dunn), and the test also
//   checks the R axiom schemata and modus ponens and adjunction directly on all element triples.
// Gold C (variable sharing): the subalgebra argument as a theorem (every {-1,+1} -> {-2,+2} value is -3), then the property on seeded valid implications.
// Gold D: SEP "Relevance Logic" §1 and Anderson-Belnap: the paradoxes of material implication fail; RM3 fails variable sharing on (p and not p) -> (q or not q).
// EXPLORATORY: seeded formulas, nothing held out. Run: node --test native/organs/relevance-logic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { tautologicallyEntails, dnf, cnf, MATRICES, valid, variableSharing, sharesAtom, relevantEntails, atomsOf, evaluate, p, not, and, or, imp, MAX_ATOMS } from "./relevance-logic.js";
import { entails } from "./many-valued.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function rf(r, depth, atoms, withImp) {
  if (depth === 0 || r() < 0.25) return p(atoms[Math.floor(r() * atoms.length)]);
  const k = Math.floor(r() * (withImp ? 4 : 3));
  return k === 0 ? not(rf(r, depth - 1, atoms, withImp)) : k === 1 ? and(rf(r, depth - 1, atoms, withImp), rf(r, depth - 1, atoms, withImp))
    : k === 2 ? or(rf(r, depth - 1, atoms, withImp), rf(r, depth - 1, atoms, withImp)) : imp(rf(r, depth - 1, atoms, withImp), rf(r, depth - 1, atoms, withImp));
}

test("(a) tautological entailment by normal forms coincides with FDE entailment on 2,000 seeded first-degree pairs", () => {
  const r = lcg(31); let yes = 0, no = 0;
  for (let i = 0; i < 2000; i += 1) {
    const A = rf(r, 3, ["p", "q", "r"], false), B = rf(r, 3, ["p", "q", "r"], false);
    const got = tautologicallyEntails(A, B).valid, want = entails("FDE", [A], B).valid;
    assert.equal(got, want, JSON.stringify({ A, B })); got ? (yes += 1) : (no += 1);
  }
  console.log(`tautological entailment = FDE: ${yes} valid, ${no} invalid of 2000`);
  assert.ok(yes > 0 && no > 0, `both verdicts exercised: ${yes} valid, ${no} invalid`);
});
test("(a) the normal forms are equivalent to the formula (classical truth table), so the comparison is on the right objects", () => {
  const r = lcg(32), boolOf = (f, v) => f.atom !== undefined ? v[f.atom] : f.not ? !boolOf(f.not, v) : f.and ? boolOf(f.and[0], v) && boolOf(f.and[1], v) : boolOf(f.or[0], v) || boolOf(f.or[1], v);
  const litTrue = (l, v) => (l[0] === "-" ? !v[l.slice(1)] : v[l.slice(1)]);
  for (let i = 0; i < 500; i += 1) {
    const A = rf(r, 3, ["p", "q", "r"], false);
    for (let m = 0; m < 8; m += 1) {
      const v = { p: !!(m & 1), q: !!(m & 2), r: !!(m & 4) };
      assert.equal(dnf(A).some((d) => d.every((l) => litTrue(l, v))), boolOf(A, v));
      assert.equal(cnf(A).every((c) => c.some((l) => litTrue(l, v))), boolOf(A, v));
    }
  }
});
test("(a) textbook first-degree cases (Anderson-Belnap §15): explosion and disjunctive syllogism are not tautological entailments; De Morgan and distribution are", () => {
  const P = p("p"), Q = p("q"), R = p("r");
  assert.equal(tautologicallyEntails(and(P, not(P)), Q).valid, false);
  assert.equal(tautologicallyEntails(P, or(Q, not(Q))).valid, false);
  assert.equal(tautologicallyEntails(and(P, or(not(P), Q)), Q).valid, false);
  assert.equal(tautologicallyEntails(not(and(P, Q)), or(not(P), not(Q))).valid, true);
  assert.equal(tautologicallyEntails(and(P, or(Q, R)), or(and(P, Q), and(P, R))).valid, true);
  assert.deepEqual(tautologicallyEntails(and(P, not(P)), Q).witness, { disjunct: ["+p", "-p"], conjunct: ["+q"] });
  assert.throws(() => tautologicallyEntails(imp(P, Q), Q), TypeError);
});

// ---- gold B: M0 as a De Morgan monoid, checked from its own tables ----
const M0 = MATRICES.M0, E = M0.values, des = (x) => M0.designated.includes(x);
test("(b) M0 is a De Morgan monoid on a distributive lattice (commutative, associative, identity +0, square-increasing, antilogism)", () => {
  const f = M0.fuse, L = M0.leq; let triples = 0;
  for (const a of E) { assert.equal(f("+0", a), a); assert.ok(L(a, f(a, a)), "square-increasing at " + a); assert.equal(M0.neg(M0.neg(a)), a); }
  for (const a of E) for (const b of E) { assert.equal(f(a, b), f(b, a)); for (const c of E) {
    assert.equal(f(a, f(b, c)), f(f(a, b), c), "associative");
    assert.equal(L(f(a, b), c), L(f(a, M0.neg(c)), M0.neg(b)), `antilogism ${a} ${b} ${c}`);
    assert.equal(M0.and(a, M0.or(b, c)), M0.or(M0.and(a, b), M0.and(a, c)), "distributive"); triples += 1; } }
  assert.equal(triples, 512);
});
test("(b) M0 verifies the axiom schemata of R on all 512 element triples and keeps modus ponens and adjunction", () => {
  const I = M0.imp, A_ = M0.and, O = M0.or, N = M0.neg; let checked = 0;
  for (const A of E) for (const B of E) for (const C of E) {
    const ax = { identity: I(A, A), suffixing: I(I(A, B), I(I(B, C), I(A, C))), assertion: I(A, I(I(A, B), B)), contraction: I(I(A, I(A, B)), I(A, B)),
      andElim: I(A_(A, B), A), orIntro: I(A, O(A, B)), andIntro: I(A_(I(A, B), I(A, C)), I(A, A_(B, C))), orElim: I(A_(I(A, C), I(B, C)), I(O(A, B), C)),
      distribution: I(A_(A, O(B, C)), O(A_(A, B), A_(A, C))), doubleNeg: I(N(N(A)), A), contraposition: I(I(A, N(B)), I(B, N(A))) };
    for (const [k, x] of Object.entries(ax)) { assert.ok(des(x), `${k} fails at ${A} ${B} ${C}`); checked += 1; }
    if (des(A) && des(I(A, B))) assert.ok(des(B), "modus ponens"); if (des(A) && des(B)) assert.ok(des(A_(A, B)), "adjunction");
  }
  console.log(`R axiom instances designated in M0: ${checked}`);
});
test("(b) variable sharing in M0: the subalgebra theorem, then every seeded valid implication shares an atom", () => {
  const [S1, S2] = M0.subalgebras;
  for (const S of [S1, S2]) for (const a of S) { assert.ok(S.includes(M0.neg(a))); for (const b of S) for (const g of [M0.and, M0.or, M0.imp]) assert.ok(S.includes(g(a, b)), "closed"); }
  for (const a of S1) for (const b of S2) assert.equal(M0.imp(a, b), "-3", "every value from {-1,+1} into {-2,+2} is undesignated");
  const r = lcg(33); let validN = 0, invalidN = 0, sharingValid = 0;
  for (let i = 0; i < 1500; i += 1) {
    const A = rf(r, 2, ["p", "q", "r"], true), B = rf(r, 2, ["p", "q", "r"], true), res = variableSharing("M0", imp(A, B));
    assert.ok(res.holds, "M0 valid without a shared atom: " + JSON.stringify({ A, B }));
    res.valid ? (validN += 1, sharingValid += res.shares ? 1 : 0) : (invalidN += 1);
  }
  console.log(`M0 seeded implications: ${validN} valid (all ${sharingValid} share an atom), ${invalidN} invalid`);
  assert.ok(validN > 0 && invalidN > 0);
});
test("(b) the paradoxes of material implication fail in M0 (SEP Relevance Logic §1), while identity, LEM and double negation hold", () => {
  const P = p("p"), Q = p("q");
  for (const [name, f] of [["positive paradox p -> (q -> p)", imp(P, imp(Q, P))], ["explosion (p and not p) -> q", imp(and(P, not(P)), Q)], ["q -> (p or not p)", imp(Q, or(P, not(P)))],
    ["negative paradox not p -> (p -> q)", imp(not(P), imp(P, Q))], ["disjunctive syllogism (p and (not p or q)) -> q", imp(and(P, or(not(P), Q)), Q)],
    ["mingle p -> (p -> p)", imp(P, imp(P, P))], ["Peirce", imp(imp(imp(P, Q), P), P)]]) {
    const res = valid("M0", f); assert.equal(res.valid, false, name); assert.ok(!M0.designated.includes(evaluate(M0, f, res.counter)), name + " counter refutes");
  }
  for (const f of [imp(P, P), or(P, not(P)), imp(not(not(P)), P), imp(and(P, Q), P)]) assert.equal(valid("M0", f).valid, true);
  assert.equal(relevantEntails([and(P, not(P))], Q).valid, false); assert.equal(relevantEntails([P, Q], P).valid, true);
});
test("NEGATIVE (a known one): RM3 fails the variable-sharing property; Meyer's weaker form holds on seeded cases", () => {
  const P = p("p"), Q = p("q"), mingle = imp(and(P, not(P)), or(Q, not(Q)));
  const res = variableSharing("RM3", mingle); assert.equal(res.valid, true); assert.equal(res.shares, false); assert.equal(res.holds, false);
  assert.equal(valid("M0", mingle).valid, false, "M0 refutes it");
  const r = lcg(34); let unshared = 0;
  for (let i = 0; i < 1500; i += 1) {
    const A = rf(r, 2, ["p", "q"], true), B = rf(r, 2, ["r", "s"], true);
    if (valid("RM3", imp(A, B)).valid) { unshared += 1; assert.ok(valid("RM3", not(A)).valid && valid("RM3", B).valid, "Meyer: not A and B are both RM3-valid " + JSON.stringify({ A, B })); }
  }
  console.log(`RM3 valid implications with no shared atom among 1500 disjoint pairs: ${unshared} (each with not A and B both valid)`);
  assert.ok(unshared > 0);
});
test("FALSIFIER: the material-implication matrix (two values, a -> b = not a or b) would pass for a relevant matrix only if variable sharing were not checked; the check catches it", () => {
  const MAT = { values: [0, 1], designated: [1], neg: (a) => 1 - a, and: Math.min, or: Math.max, imp: (a, b) => Math.max(1 - a, b), leq: (a, b) => a <= b };
  const P = p("p"), Q = p("q");
  assert.equal(variableSharing(MAT, imp(and(P, not(P)), Q)).holds, false, "explosion valid with no shared atom");
  assert.equal(valid(MAT, imp(P, imp(Q, P))).valid, true, "the positive paradox is materially valid");
  const r = lcg(35); let caught = 0; for (let i = 0; i < 500; i += 1) { const A = rf(r, 2, ["p", "q"], true), B = rf(r, 2, ["r", "s"], true); if (!variableSharing(MAT, imp(A, B)).holds) caught += 1; }
  console.log(`material matrix: ${caught} of 500 disjoint implications valid with no shared atom`); assert.ok(caught > 0);
});
test("declared bounds and typed refusals", () => {
  assert.throws(() => valid("E", p("p")), TypeError); assert.throws(() => atomsOf({ nand: [] }), TypeError);
  assert.throws(() => variableSharing("M0", p("p")), TypeError);
  const many = Array.from({ length: MAX_ATOMS + 1 }, (_, i) => p("a" + i)).reduce((acc, f) => and(acc, f));
  assert.throws(() => valid("M0", imp(many, p("a0"))), RangeError);
  assert.equal(sharesAtom(p("p"), or(p("q"), p("p"))), true);
});
test("(a)+(b) the two halves meet: on 1,500 seeded first-degree pairs, A -> B valid in M0 agrees with FDE (observed here, not assumed)", () => {
  const r = lcg(36); let yes = 0, no = 0;
  for (let i = 0; i < 1500; i += 1) {
    const A = rf(r, 2, ["p", "q", "r"], false), B = rf(r, 2, ["p", "q", "r"], false), got = valid("M0", imp(A, B)).valid;
    assert.equal(got, entails("FDE", [A], B).valid, JSON.stringify({ A, B })); got ? (yes += 1) : (no += 1);
  }
  console.log(`M0 first-degree = FDE: ${yes} valid, ${no} invalid`); assert.ok(yes > 0 && no > 0);
});
