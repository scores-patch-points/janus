// janus/native/organs/fuzzy-logic.js — t-norm based fuzzy logics (Lukasiewicz, Goedel, Product) over EXACT rationals, no model, no reader.
// Giver: Stanford Encyclopedia of Philosophy, "Fuzzy Logic" (priors/reasoning-taxonomy.json, giver sep:logic-fuzzy), «3. Łukasiewicz logic»
// (the Lukasiewicz t-norm and its residuum, the finite chains L_n); the Goedel and Product t-norms and their residua are the same entry's
// family of t-norm logics, RECEIVED from that entry, not re-derived here.
//
// A truth degree is a reduced BigInt fraction in [0, 1] (./bayes.js). Nothing is a float.
//   lukasiewicz  a (x) b = max(0, a + b - 1)    a -> b = min(1, 1 - a + b)        not a = 1 - a
//   godel        a (x) b = min(a, b)            a -> b = 1 if a <= b, else b       not a = 1 if a = 0, else 0
//   product      a (x) b = a b                  a -> b = 1 if a <= b, else b / a   not a = 1 if a = 0, else 0
// In all three, not a = a -> 0, wedge = min, vee = max (the lattice operations), and the residuum is the one fixed by
// a (x) c <= b  iff  c <= a -> b  (residuation; checked exhaustively in the test).
// A formula is { atom } | { bot: true } | { top: true } | { not: f } | { otimes: [f, g] } | { wedge: [f, g] } | { vee: [f, g] } | { imp: [f, g] }.
//
// 1-VALIDITY. valid(logic, f, values) enumerates every assignment of the given degrees to the atoms and asks for degree 1 everywhere.
// A refutation on any set of degrees is a refutation in [0, 1]. A pass is a pass ON THAT SET, nothing more, except:
//   godelValidReal(f): Goedel's operations commute with every order automorphism of [0, 1] fixing 0 and 1, so the chain of k + 2 points
//   (k atoms) realises every order type and a pass there IS validity on [0, 1].
// WHAT THIS IS NOT: not a decision procedure for Lukasiewicz or Product validity on [0, 1] (a pass on L_n is reported as a pass on L_n; the
// McNaughton bound that would close it is not computed); not a reading of vague words (degrees are the caller's, declared).
import { frac, add, mul, div, sub, cmp, ZERO, ONE, show } from "./bayes.js";

export const MAX_ASSIGNMENTS = 250000;   // declared bound: valid() enumerates values^atoms assignments, and refuses beyond this
const min = (a, b) => (cmp(a, b) <= 0 ? a : b);
const max = (a, b) => (cmp(a, b) >= 0 ? a : b);
export const degree = (x) => { if (!Array.isArray(x) || typeof x[0] !== "bigint" || cmp(x, ZERO) < 0 || cmp(x, ONE) > 0) throw new RangeError("fuzzy-logic: a truth degree is a fraction in [0, 1]"); return x; };

export const LOGICS = Object.freeze({
  lukasiewicz: Object.freeze({ t: (a, b) => max(ZERO, sub(add(a, b), ONE)), r: (a, b) => min(ONE, add(sub(ONE, a), b)) }),
  godel: Object.freeze({ t: min, r: (a, b) => (cmp(a, b) <= 0 ? ONE : b) }),
  product: Object.freeze({ t: mul, r: (a, b) => (cmp(a, b) <= 0 ? ONE : div(b, a)) }),
});
const L = (logic) => { const x = LOGICS[logic]; if (!x) throw new TypeError("fuzzy-logic: logic is one of " + Object.keys(LOGICS).join(", ")); return x; };
export const tnorm = (logic, a, b) => L(logic).t(degree(a), degree(b));
export const residuum = (logic, a, b) => L(logic).r(degree(a), degree(b));
export const negation = (logic, a) => L(logic).r(degree(a), ZERO);

export function atomsOf(f, acc = new Set()) {
  if (f.atom !== undefined) acc.add(f.atom);
  else if (f.bot || f.top) { /* a constant */ }
  else if (f.not) atomsOf(f.not, acc);
  else { const k = f.otimes || f.wedge || f.vee || f.imp; if (!k) throw new TypeError("fuzzy-logic: a formula is { atom } | { bot } | { top } | { not } | { otimes | wedge | vee | imp: [f, g] }"); atomsOf(k[0], acc); atomsOf(k[1], acc); }
  return acc;
}
/** value(logic, f, v): the degree of f when each atom a has degree v[a]. */
export function value(logic, f, v) {
  const O = L(logic);
  const go = (g) => {
    if (g.atom !== undefined) { if (!(g.atom in v)) throw new TypeError("fuzzy-logic: no degree for atom " + g.atom); return degree(v[g.atom]); }
    if (g.bot) return ZERO; if (g.top) return ONE;
    if (g.not) return O.r(go(g.not), ZERO);
    if (g.otimes) return O.t(go(g.otimes[0]), go(g.otimes[1]));
    if (g.wedge) return min(go(g.wedge[0]), go(g.wedge[1]));
    if (g.vee) return max(go(g.vee[0]), go(g.vee[1]));
    if (g.imp) return O.r(go(g.imp[0]), go(g.imp[1]));
    throw new TypeError("fuzzy-logic: an unknown connective");
  };
  return go(f);
}
/** the finite chain of m degrees {0, 1/(m-1), ..., 1} (L_m when the logic is Lukasiewicz). */
export const chain = (m) => { if (!(Number.isInteger(m) && m >= 2)) throw new RangeError("fuzzy-logic: a chain has at least two degrees"); return Array.from({ length: m }, (_, k) => frac(k, m - 1)); };

/** valid(logic, f, values) -> { valid, counter, checked } : 1-validity over every assignment of `values` to the atoms of f. */
export function valid(logic, f, values) {
  L(logic); values.forEach(degree);
  const atoms = [...atomsOf(f)].sort(), k = values.length, n = k ** atoms.length;
  if (n > MAX_ASSIGNMENTS) throw new RangeError(`fuzzy-logic: ${n} assignments is over the declared bound ${MAX_ASSIGNMENTS}`);
  for (let m = 0; m < n; m += 1) {
    const v = {}; let x = m; for (const a of atoms) { v[a] = values[x % k]; x = Math.floor(x / k); }
    const d = value(logic, f, v);
    if (cmp(d, ONE) !== 0) return { valid: false, counter: Object.fromEntries(atoms.map((a) => [a, show(v[a])])), degree: show(d), checked: m + 1 };
  }
  return { valid: true, counter: null, checked: n };
}
export const validOnChain = (logic, f, m) => valid(logic, f, chain(m));
/** Goedel 1-validity on the whole of [0, 1]: the chain of k + 2 points realises every order type of k atoms with 0 and 1. */
export const godelValidReal = (f) => validOnChain("godel", f, atomsOf(f).size + 2);

export const p = (a) => ({ atom: a });
export const BOT = Object.freeze({ bot: true }), TOP = Object.freeze({ top: true });
export const not = (f) => ({ not: f });
export const otimes = (f, g) => ({ otimes: [f, g] });
export const wedge = (f, g) => ({ wedge: [f, g] });
export const vee = (f, g) => ({ vee: [f, g] });
export const imp = (f, g) => ({ imp: [f, g] });

// The laws the test holds against the known table (each a formula in p, q).
export const LAWS = Object.freeze({
  excludedMiddle: vee(p("p"), not(p("p"))),
  prelinearity: vee(imp(p("p"), p("q")), imp(p("q"), p("p"))),
  contraction: imp(p("p"), otimes(p("p"), p("p"))),
  doubleNegation: imp(not(not(p("p"))), p("p")),
  nonContradiction: not(otimes(p("p"), not(p("p")))),
  divisibility: imp(wedge(p("p"), p("q")), otimes(p("p"), imp(p("p"), p("q")))),
});
