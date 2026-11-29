// native/organs/fuzzy-logic.test.mjs — the three t-norm logics against golds that reach the same degrees another way.
// Gold A (known table, SEP Fuzzy Logic and the t-norm literature it reports): excluded middle fails in all three; prelinearity, divisibility and
//   non-contradiction hold in all three (BL); contraction holds in Goedel only; double negation in Lukasiewicz only.
// Gold B (Goedel, order only): an evaluator on INTEGER RANKS (min, max, rank comparison), no fractions, over every weak order of the atoms;
//   and the organ on an IRREGULAR seeded chain of the same size must give the same verdict (validity depends only on order).
// Gold C (Lukasiewicz, integers): L_m evaluated on integers 0..m-1 (a (x) b = max(0, a+b-(m-1)), a -> b = min(m-1, m-1-a+b)); and L_m against a larger
//   L_m' with (m-1) | (m'-1): L_m is a subalgebra of L_m', so every L_m' tautology is an L_m tautology; the converse fails and is COUNTED, not hidden.
// Gold D: on {0, 1} all three are classical (plain booleans). Residuation a (x) c <= b iff c <= a -> b, exhaustively on a grid.
// FALSIFIER: a Lukasiewicz residuum with the sign flipped is caught by residuation and by the table.
// EXPLORATORY: seeded formulas, nothing held out. Run: node --test native/organs/fuzzy-logic.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "./fuzzy-logic.js";
import { frac, cmp, add, sub, ONE, ZERO } from "./bayes.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const CONN = ["not", "otimes", "wedge", "vee", "imp", "imp"];
function randomFormula(r, depth, atoms) {
  if (depth === 0 || r() < 0.2) { const x = r(); return x < 0.06 ? F.BOT : F.p(atoms[Math.floor(r() * atoms.length)]); }
  const c = CONN[Math.floor(r() * CONN.length)];
  return c === "not" ? F.not(randomFormula(r, depth - 1, atoms)) : { [c]: [randomFormula(r, depth - 1, atoms), randomFormula(r, depth - 1, atoms)] };
}
const LOG = ["lukasiewicz", "godel", "product"];

test("Gold A: the known tautology table, each verdict on the chain of 5 degrees and (for Goedel) on the whole of [0, 1]", () => {
  const table = {
    excludedMiddle: { lukasiewicz: false, godel: false, product: false }, prelinearity: { lukasiewicz: true, godel: true, product: true },
    contraction: { lukasiewicz: false, godel: true, product: false }, doubleNegation: { lukasiewicz: true, godel: false, product: false },
    nonContradiction: { lukasiewicz: true, godel: true, product: true }, divisibility: { lukasiewicz: true, godel: true, product: true },
  };
  for (const [law, want] of Object.entries(table)) for (const logic of LOG) {
    const got = F.validOnChain(logic, F.LAWS[law], 5);
    assert.equal(got.valid, want[logic], `${law} in ${logic}: ${JSON.stringify(got)}`);
    if (logic === "godel") assert.equal(F.godelValidReal(F.LAWS[law]).valid, want.godel, `${law} on [0,1] in Goedel`);
  }
  // the refutations are at 1/2, as the textbook gives them
  assert.equal(F.value("lukasiewicz", F.LAWS.excludedMiddle, { p: frac(1, 2) })[1], 2n);
  assert.deepEqual(F.value("product", F.LAWS.contraction, { p: frac(1, 2) }), frac(1, 2));
  assert.deepEqual(F.value("godel", F.LAWS.doubleNegation, { p: frac(1, 2) }), frac(1, 2));
});

test("Gold D: on {0, 1} every logic is classical, and residuation holds exhaustively on a grid of 9 degrees (729 triples per logic)", () => {
  const r = lcg(71), boolEval = (f, v) => f.atom !== undefined ? v[f.atom] : f.bot ? false : f.top ? true : f.not ? !boolEval(f.not, v) : f.otimes || f.wedge ? boolEval((f.otimes || f.wedge)[0], v) && boolEval((f.otimes || f.wedge)[1], v) : f.vee ? boolEval(f.vee[0], v) || boolEval(f.vee[1], v) : !boolEval(f.imp[0], v) || boolEval(f.imp[1], v);
  let n = 0;
  for (let i = 0; i < 600; i += 1) {
    const f = randomFormula(r, 3, ["p", "q", "r"]), atoms = [...F.atomsOf(f)];
    for (let m = 0; m < 2 ** atoms.length; m += 1) { const vb = {}, vf = {}; atoms.forEach((a, j) => { vb[a] = !!((m >> j) & 1); vf[a] = vb[a] ? ONE : ZERO; });
      for (const logic of LOG) { assert.deepEqual(F.value(logic, f, vf), boolEval(f, vb) ? ONE : ZERO); n += 1; } }
  }
  const G = F.chain(9); let res = 0;
  for (const logic of LOG) for (const a of G) for (const b of G) for (const c of G) { assert.equal(cmp(F.tnorm(logic, a, c), b) <= 0, cmp(c, F.residuum(logic, a, b)) <= 0, `${logic} residuation`); res += 1; }
  assert.ok(n > 0 && res > 0); console.log(`classical restriction: ${n} evaluations; residuation: ${res} triples`);
});

// Goedel on integer ranks: 0 is bottom, top is K; a valuation is a weak order of the atoms placed among 0..K.
const gRank = (f, v, K) => f.atom !== undefined ? v[f.atom] : f.bot ? 0 : f.top ? K : f.not ? (gRank(f.not, v, K) === 0 ? K : 0)
  : f.otimes || f.wedge ? Math.min(gRank((f.otimes || f.wedge)[0], v, K), gRank((f.otimes || f.wedge)[1], v, K)) : f.vee ? Math.max(gRank(f.vee[0], v, K), gRank(f.vee[1], v, K))
  : (() => { const a = gRank(f.imp[0], v, K), b = gRank(f.imp[1], v, K); return a <= b ? K : b; })();
function godelRankGold(f) {
  const atoms = [...F.atomsOf(f)], K = atoms.length + 1;
  for (let m = 0; m < (K + 1) ** atoms.length; m += 1) { const v = {}; let x = m; for (const a of atoms) { v[a] = x % (K + 1); x = Math.floor(x / (K + 1)); } if (gRank(f, v, K) !== K) return false; }
  return true;
}
test("Gold B (Goedel): 1-validity on [0, 1] equals the integer-rank gold, and an irregular seeded chain of k + 2 degrees gives the same verdict (order only)", () => {
  const r = lcg(72); let valid = 0, invalid = 0;
  for (let i = 0; i < 1200; i += 1) {
    const f = randomFormula(r, 3, ["p", "q", "r"]), k = F.atomsOf(f).size, want = godelRankGold(f);
    assert.equal(F.godelValidReal(f).valid, want, JSON.stringify(f));
    const pts = new Set(); while (pts.size < k) pts.add(1 + Math.floor(r() * 997));
    const irregular = [ZERO, ...[...pts].sort((a, b) => a - b).map((x) => frac(x, 999)), ONE];
    assert.equal(F.valid("godel", f, irregular).valid, want, "irregular chain " + JSON.stringify(f));
    want ? (valid += 1) : (invalid += 1);
  }
  assert.ok(valid > 0 && invalid > 0, `Goedel: ${valid} valid, ${invalid} invalid`); console.log(`Goedel order-only: ${valid} valid, ${invalid} invalid of 1200`);
});

const lInt = (f, v, M) => f.atom !== undefined ? v[f.atom] : f.bot ? 0 : f.top ? M : f.not ? M - lInt(f.not, v, M)
  : f.otimes ? Math.max(0, lInt(f.otimes[0], v, M) + lInt(f.otimes[1], v, M) - M) : f.wedge ? Math.min(lInt(f.wedge[0], v, M), lInt(f.wedge[1], v, M))
  : f.vee ? Math.max(lInt(f.vee[0], v, M), lInt(f.vee[1], v, M)) : Math.min(M, M - lInt(f.imp[0], v, M) + lInt(f.imp[1], v, M));
function lukIntGold(f, m) {
  const atoms = [...F.atomsOf(f)], M = m - 1;
  for (let x0 = 0; x0 < m ** atoms.length; x0 += 1) { const v = {}; let x = x0; for (const a of atoms) { v[a] = x % m; x = Math.floor(x / m); } if (lInt(f, v, M) !== M) return false; }
  return true;
}
test("Gold C (Lukasiewicz): L_m by fractions equals L_m by integers; L_3 against L_5 (2 | 4): every L_5 tautology is an L_3 tautology, the converse is counted", () => {
  const r = lcg(73); let both = 0, neither = 0, smallOnly = 0, largeOnly = 0;
  for (let i = 0; i < 1500; i += 1) {
    const f = randomFormula(r, 3, ["p", "q"]);
    const v3 = F.validOnChain("lukasiewicz", f, 3).valid, v5 = F.validOnChain("lukasiewicz", f, 5).valid;
    assert.equal(v3, lukIntGold(f, 3), "L_3 " + JSON.stringify(f)); assert.equal(v5, lukIntGold(f, 5), "L_5 " + JSON.stringify(f));
    if (v5) assert.equal(v3, true, "an L_5 tautology that L_3 refutes would break the subalgebra law: " + JSON.stringify(f));
    if (v3 && v5) both += 1; else if (!v3 && !v5) neither += 1; else if (v3) smallOnly += 1; else largeOnly += 1;
  }
  assert.equal(largeOnly, 0); assert.ok(both > 0 && neither > 0, `both ${both}, neither ${neither}, L_3-only ${smallOnly}`);
  console.log(`Lukasiewicz L_3 vs L_5 on 1500 seeded formulas: agree-valid ${both}, agree-invalid ${neither}, L_3-only tautologies ${smallOnly} (a finite chain is not complete: the gap is the finding), L_5-only ${largeOnly}`);
  // a witness that a finite chain is not the unit interval: p v not p v (p <-> not p) is an L_3 tautology (p = 1/2 makes the biconditional 1), refuted in L_5 at p = 1/4
  const P = F.p("p"), w = F.vee(F.vee(P, F.not(P)), F.wedge(F.imp(P, F.not(P)), F.imp(F.not(P), P)));
  assert.equal(F.validOnChain("lukasiewicz", w, 3).valid, true); assert.deepEqual(F.validOnChain("lukasiewicz", w, 5).counter, { p: "1/4" });
});

test("FALSIFIER: a Lukasiewicz residuum with the sign flipped (min(1, 1 + a - b)) breaks residuation and the value of p -> 0 at p = 1", () => {
  const broken = (a, b) => { const x = add(sub(ONE, b), a); return cmp(x, ONE) <= 0 ? x : ONE; };
  const G = F.chain(5); let caught = 0;
  for (const a of G) for (const b of G) for (const c of G) if ((cmp(F.tnorm("lukasiewicz", a, c), b) <= 0) !== (cmp(c, broken(a, b)) <= 0)) caught += 1;
  assert.ok(caught > 0, `the broken residuum breaks residuation on ${caught} of 125 triples`);
  const bv = (f, v) => f.atom !== undefined ? v[f.atom] : f.bot ? ZERO : f.not ? broken(bv(f.not, v), ZERO) : broken(bv(f.imp[0], v), bv(f.imp[1], v));
  const contra = F.imp(F.p("p"), F.BOT); // p -> 0 at p = 1 is 0 in Lukasiewicz; the broken residuum gives 1
  assert.deepEqual(F.value("lukasiewicz", contra, { p: ONE }), ZERO);
  assert.notDeepEqual(bv(contra, { p: ONE }), ZERO, "the gold value 0 catches the broken residuum");
});

test("refusals: a degree outside [0, 1], an unknown logic, and an enumeration over the declared bound", () => {
  assert.throws(() => F.tnorm("godel", frac(3, 2), ONE), /fuzzy-logic/);
  assert.throws(() => F.value("intuitionist", F.p("p"), { p: ONE }), /fuzzy-logic/);
  const many = F.p("a"); let f = many; for (const x of ["b", "c", "d", "e", "f", "g", "h"]) f = F.otimes(f, F.p(x));
  assert.throws(() => F.validOnChain("lukasiewicz", f, 6), /declared bound/);
});
