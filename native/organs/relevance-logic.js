// janus/native/organs/relevance-logic.js — relevant entailment two ways: tautological entailment by normal forms, and implication judged in a finite relevant matrix.
// Giver: Stanford Encyclopedia of Philosophy, "Relevance Logic" (sep:logic-relevance), §1 "Semantics for Relevant Implication";
// with Anderson & Belnap, Entailment vol. 1 (1975), §15 (tautological entailments) and §22.1.3 (the matrix M0 and the variable-sharing property).
//
// (a) First degree. A and B are built from atoms with not, and, or (no imp). A tautologically entails B iff every disjunct of a disjunctive normal form
//     of A shares a literal (an atom with its sign) with every conjunct of a conjunctive normal form of B (Anderson-Belnap). It is a proof-free,
//     valuation-free route; the many-valued organ's FDE entailment is the independent gold (Dunn: the two coincide).
// (b) Implication. A formula may carry { imp: [f, g] }. It is judged in a finite matrix by enumerating every assignment of matrix values to atoms;
//     a formula is valid when it is designated under every assignment.
//     M0   the eight-element De Morgan monoid -3, -2, -1, -0, +0, +1, +2, +3 (Belnap's M0 shape). Lattice: -3 bottom, +3 top, -1 < +1, -2 < +2,
//          -1, -2 < -0, +0 < +1, +2, and +0, -0 incomparable; negation flips the sign. Fusion: -3 annihilates, +0 is the identity, on {-1,+1} and on
//          {-2,+2} it is the meet, every other product is +3. a -> b = not (a o not b); designated = { x : +0 <= x }. {-1,+1} and {-2,+2} are
//          subalgebras and every a -> b from the first into the second is -3, so a valid A -> B shares an atom (the variable-sharing property):
//          give A's atoms values in {-1,+1} and B's in {-2,+2}. M0 verifies the axioms of R and keeps modus ponens and adjunction (the test checks this).
//     RM3  the three-element Sugihara matrix -1, 0, +1 (R-mingle): not x = -x, and = min, or = max, x -> y = max(-x, y) if x <= y else min(-x, y);
//          designated {0, +1}. RM lacks the variable-sharing property: (p and not p) -> (q or not q) is RM3-valid (Meyer's weaker form holds instead).
//
// What it is NOT: a proof system for R, E or T (matrix validity is a NECESSARY condition: a formula refuted in M0 is not a theorem of R, but M0-valid
// does not mean R-provable); not a Routley-Meyer frame semantics; not a reader of sentences (formulas are structured objects, never text).
export const MAX_ATOMS = 5;

export function atomsOf(f, acc = new Set()) {
  if (f === null || typeof f !== "object") throw new TypeError("relevance-logic: a formula is { atom } | { not } | { and } | { or } | { imp }");
  if (f.atom !== undefined) acc.add(f.atom);
  else if (f.not) atomsOf(f.not, acc);
  else if (f.and) { atomsOf(f.and[0], acc); atomsOf(f.and[1], acc); }
  else if (f.or) { atomsOf(f.or[0], acc); atomsOf(f.or[1], acc); }
  else if (f.imp) { atomsOf(f.imp[0], acc); atomsOf(f.imp[1], acc); }
  else throw new TypeError("relevance-logic: a formula is { atom } | { not } | { and } | { or } | { imp }");
  return acc;
}
export const p = (a) => ({ atom: a });
export const not = (f) => ({ not: f });
export const and = (f, g) => ({ and: [f, g] });
export const or = (f, g) => ({ or: [f, g] });
export const imp = (f, g) => ({ imp: [f, g] });
export const sharesAtom = (A, B) => { const a = atomsOf(A); return [...atomsOf(B)].some((x) => a.has(x)); };

// ---- (a) tautological entailment by normal forms ----
const firstDegree = (f) => { if (f.imp) throw new TypeError("relevance-logic: tautological entailment is for first-degree formulas (no imp)"); return f; };
// a literal is "+p" or "-p"; a clause is a sorted array of distinct literals
const lit = (a, neg) => (neg ? "-" : "+") + a;
function normal(f, neg, wantDnf) {   // returns a list of clauses: for DNF a disjunction of conjunctions, for CNF a conjunction of disjunctions
  firstDegree(f);
  if (f.atom !== undefined) return [[lit(f.atom, neg)]];
  if (f.not) return normal(f.not, !neg, wantDnf);
  const [x, y] = f.and || f.or, isAnd = !!f.and !== neg;   // De Morgan: a negated and is an or
  const L = normal(x, neg, wantDnf), R = normal(y, neg, wantDnf);
  // in DNF, an or concatenates and an and distributes; in CNF the other way round
  if (isAnd !== wantDnf) return [...L, ...R];
  const out = []; for (const a of L) for (const b of R) out.push([...new Set([...a, ...b])].sort()); return out;
}
export const dnf = (f) => normal(f, false, true);
export const cnf = (f) => normal(f, false, false);
/** tautologicallyEntails(A, B) -> { valid, witness }: witness is a disjunct of DNF(A) and a conjunct of CNF(B) that share no literal. */
export function tautologicallyEntails(A, B) {
  const D = dnf(A), C = cnf(B);
  for (const d of D) for (const c of C) if (!d.some((l) => c.includes(l))) return { valid: false, witness: { disjunct: d, conjunct: c } };
  return { valid: true, witness: null };
}

// ---- (b) finite relevant matrices ----
function buildM0() {
  const E = ["-3", "-2", "-1", "-0", "+0", "+1", "+2", "+3"];
  const neg = (a) => (a[0] === "+" ? "-" : "+") + a[1];
  const le = new Set(), add = (a, b) => { le.add(a + b); le.add(neg(b) + neg(a)); };
  for (const x of E) { add("-3", x); add(x, x); }
  for (const [a, b] of [["-1", "+1"], ["-2", "+2"], ["-1", "-0"], ["-2", "-0"], ["+0", "+1"], ["+0", "+2"]]) add(a, b);
  for (let grew = true; grew;) { grew = false; for (const a of E) for (const b of E) for (const c of E) if (le.has(a + b) && le.has(b + c) && !le.has(a + c)) { le.add(a + c); grew = true; } }
  const leq = (a, b) => le.has(a + b);
  const meet = (a, b) => { const c = E.filter((x) => leq(x, a) && leq(x, b)); return c.find((x) => c.every((y) => leq(y, x))); };
  const join = (a, b) => { const c = E.filter((x) => leq(a, x) && leq(b, x)); return c.find((x) => c.every((y) => leq(x, y))); };
  const S1 = ["-1", "+1"], S2 = ["-2", "+2"];
  const fuse = (a, b) => {
    if (a === "-3" || b === "-3") return "-3";
    if (a === "+0") return b; if (b === "+0") return a;
    if ((S1.includes(a) && S1.includes(b)) || (S2.includes(a) && S2.includes(b))) return meet(a, b);
    return "+3";
  };
  return { values: E, designated: E.filter((x) => leq("+0", x)), neg, and: meet, or: join, imp: (a, b) => neg(fuse(a, neg(b))), leq, fuse, subalgebras: [S1, S2] };
}
function buildRM3() {
  const E = [-1, 0, 1];
  return { values: E, designated: [0, 1], neg: (a) => -a, and: Math.min, or: Math.max, imp: (a, b) => (a <= b ? Math.max(-a, b) : Math.min(-a, b)), leq: (a, b) => a <= b };
}
export const MATRICES = Object.freeze({ M0: Object.freeze(buildM0()), RM3: Object.freeze(buildRM3()) });

export function evaluate(M, f, v) {
  if (f.atom !== undefined) { if (!(f.atom in v)) throw new TypeError("relevance-logic: no value for atom " + f.atom); return v[f.atom]; }
  if (f.not) return M.neg(evaluate(M, f.not, v));
  if (f.and) return M.and(evaluate(M, f.and[0], v), evaluate(M, f.and[1], v));
  if (f.or) return M.or(evaluate(M, f.or[0], v), evaluate(M, f.or[1], v));
  if (f.imp) return M.imp(evaluate(M, f.imp[0], v), evaluate(M, f.imp[1], v));
  throw new TypeError("relevance-logic: a formula is { atom } | { not } | { and } | { or } | { imp }");
}
const matrixOf = (name) => { const M = typeof name === "string" ? MATRICES[name] : name; if (!M) throw new TypeError("relevance-logic: matrix is one of " + Object.keys(MATRICES).join(", ")); return M; };
/** valid(matrix, f) -> { valid, counter }: counter is an assignment of matrix values under which f is not designated. */
export function valid(matrix, f) {
  const M = matrixOf(matrix), atoms = [...atomsOf(f)].sort();
  if (atoms.length > MAX_ATOMS) throw new RangeError(`relevance-logic: at most ${MAX_ATOMS} atoms (every assignment is enumerated)`);
  const k = M.values.length, des = new Set(M.designated);
  for (let m = 0; m < k ** atoms.length; m += 1) {
    const v = {}; let x = m; for (const a of atoms) { v[a] = M.values[x % k]; x = Math.floor(x / k); }
    if (!des.has(evaluate(M, f, v))) return { valid: false, counter: v };
  }
  return { valid: true, counter: null };
}
/** variableSharing(matrix, f): for f = A -> B, { valid, shares, holds }; holds is false exactly when f is valid and A, B share no atom. */
export function variableSharing(matrix, f) {
  if (!f.imp) throw new TypeError("relevance-logic: the variable-sharing property is about an implication A -> B");
  const ok = valid(matrix, f).valid, shares = sharesAtom(f.imp[0], f.imp[1]);
  return { valid: ok, shares, holds: !ok || shares };
}
const conj = (fs) => fs.reduce((acc, f) => and(acc, f));
/** relevantEntails(premises, conclusion): the entailment reading, the conjunction of the premises -> the conclusion, judged in M0 (no premises: the conclusion itself). */
export function relevantEntails(premises, conclusion) {
  const f = premises.length ? imp(conj(premises), conclusion) : conclusion;
  return valid("M0", f);
}
