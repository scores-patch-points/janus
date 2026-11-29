// janus/native/organs/linear-logic.js — a cut-free proof search for multiplicative-additive linear logic (MALL) on small one-sided sequents.
// Giver: Stanford Encyclopedia of Philosophy, "Substructural Logics" (sep:logic-substructural), §1 "Structural Rules";
// with Girard, "Linear logic", Theoretical Computer Science 50 (1987), and the entry "Linear Logic" (sep:logic-linear) for the one-sided calculus.
//
// A formula is { atom: "a" } | { dual: "a" } (the linear negation of an atom: negation is pushed to atoms) | { tensor: [A, B] } | { par: [A, B] } |
// { with: [A, B] } | { plus: [A, B] }. lneg(A) is the De Morgan dual; lolli(A, B) = lneg(A) par B. A two-sided sequent A1..An |- B1..Bm is the
// one-sided |- lneg(A1)..lneg(An), B1..Bm.
// Rules (one-sided, cut-free, no weakening, no contraction): axiom |- a, a-dual (exactly these two); par and with are invertible and applied first;
// tensor splits the remaining context every way between its two premises; plus picks a side. Each rule removes a connective, so search terminates.
// No exponentials (!, ?) and no units: a sequent here can neither copy nor discard a formula, which is the point of SEP §1.
// What it is NOT: a prover for full linear logic (no exponentials, so it is decidable here and PSPACE-complete in general; no units);
// not a resource planner for anything outside the formulas given; not a reader of sentences.
export const a = (x) => ({ atom: x });
export const na = (x) => ({ dual: x });
export const tensor = (A, B) => ({ tensor: [A, B] });
export const par = (A, B) => ({ par: [A, B] });
export const withF = (A, B) => ({ with: [A, B] });
export const plus = (A, B) => ({ plus: [A, B] });
const SHAPE = "linear-logic: a formula is { atom } | { dual } | { tensor } | { par } | { with } | { plus }";
export function lneg(f) {
  if (f === null || typeof f !== "object") throw new TypeError(SHAPE);
  if (f.atom !== undefined) return na(f.atom);
  if (f.dual !== undefined) return a(f.dual);
  if (f.tensor) return par(lneg(f.tensor[0]), lneg(f.tensor[1]));
  if (f.par) return tensor(lneg(f.par[0]), lneg(f.par[1]));
  if (f.with) return plus(lneg(f.with[0]), lneg(f.with[1]));
  if (f.plus) return withF(lneg(f.plus[0]), lneg(f.plus[1]));
  throw new TypeError(SHAPE);
}
export const lolli = (A, B) => par(lneg(A), B);
export function size(f) {
  if (f.atom !== undefined || f.dual !== undefined) return 1;
  const k = f.tensor || f.par || f.with || f.plus; if (!k) throw new TypeError(SHAPE);
  return 1 + size(k[0]) + size(k[1]);
}
/** occurrences(gamma): per atom, how often it occurs positively and as a dual, over a one-sided sequent */
export function occurrences(gamma) {
  const out = {}, walk = (f) => {
    if (f.atom !== undefined) { (out[f.atom] ??= { pos: 0, neg: 0 }).pos += 1; return; }
    if (f.dual !== undefined) { (out[f.dual] ??= { pos: 0, neg: 0 }).neg += 1; return; }
    const k = f.tensor || f.par || f.with || f.plus; if (!k) throw new TypeError(SHAPE); walk(k[0]); walk(k[1]);
  };
  gamma.forEach(walk); return out;
}
export const isMultiplicative = (f) => f.atom !== undefined || f.dual !== undefined || (!!(f.tensor || f.par) && isMultiplicative((f.tensor || f.par)[0]) && isMultiplicative((f.tensor || f.par)[1]));
export const MAX_SIZE = 24;

const key = (gamma) => gamma.map((f) => JSON.stringify(f)).sort().join("|");
function search(G, memo) {
  const k = key(G); if (memo.has(k)) return memo.get(k);
  memo.set(k, false);
  const r = step(G, memo); memo.set(k, r); return r;
}
function step(G, memo) {
  for (let i = 0; i < G.length; i += 1) {   // invertible rules first
    const f = G[i], rest = G.slice(0, i).concat(G.slice(i + 1));
    if (f.par) return search([...rest, f.par[0], f.par[1]], memo);
    if (f.with) return search([...rest, f.with[0]], memo) && search([...rest, f.with[1]], memo);
  }
  if (G.length === 2) {
    const [x, y] = G;
    if ((x.atom !== undefined && y.dual === x.atom) || (y.atom !== undefined && x.dual === y.atom)) return true;
  }
  for (let i = 0; i < G.length; i += 1) {
    const f = G[i], rest = G.slice(0, i).concat(G.slice(i + 1));
    if (f.plus && (search([...rest, f.plus[0]], memo) || search([...rest, f.plus[1]], memo))) return true;
    if (f.tensor) {
      for (let m = 0; m < 2 ** rest.length; m += 1) {
        const L = [], R = []; rest.forEach((g, j) => ((m >> j) & 1 ? L : R).push(g));
        if (search([...L, f.tensor[0]], memo) && search([...R, f.tensor[1]], memo)) return true;
      }
    }
  }
  return false;
}
/** provable(gamma): the one-sided sequent |- gamma has a cut-free MALL proof. */
export function provable(gamma) {
  const n = gamma.reduce((s, f) => s + size(f), 0);
  if (n > MAX_SIZE) throw new RangeError(`linear-logic: at most ${MAX_SIZE} symbols per sequent (tensor splits are enumerated)`);
  return search(gamma, new Map());
}
/** entails(left, right): the two-sided sequent left |- right, as |- lneg(left), right. */
export const entails = (left, right) => provable([...left.map(lneg), ...right]);
/** the classical reading of a formula: tensor and with as and, par and plus as or, a dual as a negated atom (to show what linearity refuses) */
export function classicalValue(f, v) {
  if (f.atom !== undefined) return v[f.atom];
  if (f.dual !== undefined) return !v[f.dual];
  if (f.tensor || f.with) { const [x, y] = f.tensor || f.with; return classicalValue(x, v) && classicalValue(y, v); }
  const [x, y] = f.par || f.plus; return classicalValue(x, v) || classicalValue(y, v);
}
