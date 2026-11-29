// janus/native/organs/vagueness.js — a sorites series read two ways: supervaluation over admissible sharpenings, and Lukasiewicz degrees. No model, no reader.
// Givers (priors/reasoning-taxonomy.json): sep:vagueness «4. Many-valued Logic» (degrees of truth for a vague predicate, the Lukasiewicz conditional);
// sep:sorites-paradox «2. Different Formulations of the Paradox» (the conditional form: F(0), and for each i, if F(i) then F(i+1); therefore F(n)).
// Supervaluation (super-truth as truth on every admissible sharpening, penumbral connections) is RECEIVED from those entries' survey, not hashed here.
//
// A SERIES is { n, lo, hi } with 1 <= lo <= hi <= n: items 0..n, F clearly holds of items below lo and clearly fails of items at or above hi.
// A sharpening is a classical assignment of F to the items. ADMISSIBLE (penumbral: true, the default) means it agrees with the clear cases AND keeps the
// penumbral connection that F is downward closed (F(j) and i < j give F(i)): a cutoff k in [lo, hi], F(i) iff i < k. With penumbral: false every
// assignment of the penumbral items lo..hi-1 is admissible (2^(hi-lo) of them), so the effect of the penumbral connection is visible.
// A formula over the series is { F: i } | { not: f } | { and: [f...] } | { or: [f...] } | { imp: [f, g] }.
//   supervalue(S, f)  "super-true" (true on every admissible sharpening) | "super-false" (false on every one) | "indeterminate"
//   sorites(S)        per tolerance conditional, the universal tolerance premise, the sharp-boundary existential, and classical validity
//   degreeSorites(d)  degrees d_0..d_n (exact fractions): each conditional's Lukasiewicz value, and the degree chained modus ponens guarantees
// WHAT THIS IS NOT: not a reading of a vague word in a text (the series and the degrees are the caller's, declared); not a claim that either
// supervaluation or degree theory is the right account of vagueness (SEP surveys both and their objections; this computes what each says).
import { frac, add, sub, cmp, ONE, ZERO, show } from "./bayes.js";
import { entails, p as atom, not as mvNot, and as mvAnd, or as mvOr, MAX_ATOMS } from "./many-valued.js";
import { tnorm, residuum } from "./fuzzy-logic.js";

export const MAX_SHARPENINGS = 4096;   // declared bound on enumerated sharpenings (penumbral: false doubles per penumbral item)
export function series({ n, lo, hi }) {
  if (![n, lo, hi].every(Number.isInteger) || !(1 <= lo && lo <= hi && hi <= n)) throw new RangeError("vagueness: a series needs integers 1 <= lo <= hi <= n");
  return Object.freeze({ n, lo, hi });
}
/** every admissible sharpening, each an array of n + 1 booleans (F of item i). */
export function sharpenings(S, { penumbral = true } = {}) {
  const { n, lo, hi } = series(S), out = [];
  if (penumbral) { for (let k = lo; k <= hi; k += 1) out.push(Array.from({ length: n + 1 }, (_, i) => i < k)); return out; }
  const free = hi - lo; if (2 ** free > MAX_SHARPENINGS) throw new RangeError(`vagueness: 2^${free} sharpenings is over the declared bound ${MAX_SHARPENINGS}`);
  for (let m = 0; m < 2 ** free; m += 1) out.push(Array.from({ length: n + 1 }, (_, i) => (i < lo ? true : i >= hi ? false : !!((m >> (i - lo)) & 1))));
  return out;
}
export function truthAt(f, a) {
  if (f.F !== undefined) { if (!(Number.isInteger(f.F) && f.F >= 0 && f.F < a.length)) throw new RangeError("vagueness: F of an item outside the series"); return a[f.F]; }
  if (f.not) return !truthAt(f.not, a);
  if (f.and) return f.and.every((g) => truthAt(g, a));
  if (f.or) return f.or.some((g) => truthAt(g, a));
  if (f.imp) return !truthAt(f.imp[0], a) || truthAt(f.imp[1], a);
  throw new TypeError("vagueness: a formula is { F: i } | { not } | { and: [...] } | { or: [...] } | { imp: [f, g] }");
}
export function supervalue(S, f, opts) {
  const sh = sharpenings(S, opts), trueOn = sh.filter((a) => truthAt(f, a)).length;
  return { value: trueOn === sh.length ? "super-true" : trueOn === 0 ? "super-false" : "indeterminate", trueOn, of: sh.length };
}
export const F = (i) => ({ F: i });
export const tolerance = (i) => ({ imp: [F(i), F(i + 1)] });
export const boundary = (i) => ({ and: [F(i), { not: F(i + 1) }] });

/** the classical sorites: premises F(0) and tolerance(0..n-1), conclusion F(n). Validity by a checked modus ponens chain, and by enumeration when small. */
export function soritesClassical(n) {
  const proof = [{ step: 0, holds: "F(0)", by: "premise" }];
  for (let i = 0; i < n; i += 1) proof.push({ step: i + 1, holds: `F(${i + 1})`, by: `modus ponens on F(${i}) and tolerance(${i})` });
  let enumerated = null;
  if (n + 1 <= MAX_ATOMS) {
    const A = (i) => atom("F" + i), premises = [A(0), ...Array.from({ length: n }, (_, i) => mvOr(mvNot(A(i)), A(i + 1)))];
    enumerated = entails("classical", premises, A(n)).valid;
  }
  return { valid: true, proof, enumerated, gap: enumerated === null ? `enumeration_over_${MAX_ATOMS}_atoms` : null };
}
export function sorites(S, opts) {
  const { n } = series(S);
  const conditionals = Array.from({ length: n }, (_, i) => ({ i, ...supervalue(S, tolerance(i), opts) }));
  const universal = supervalue(S, { and: Array.from({ length: n }, (_, i) => tolerance(i)) }, opts);
  const sharpBoundary = supervalue(S, { or: Array.from({ length: n }, (_, i) => boundary(i)) }, opts);
  const instancesSuperTrue = Array.from({ length: n }, (_, i) => supervalue(S, boundary(i), opts)).filter((x) => x.value === "super-true").length;
  return {
    first: supervalue(S, F(0), opts).value, last: supervalue(S, F(n), opts).value, conditionals,
    counts: { superTrue: conditionals.filter((c) => c.value === "super-true").length, indeterminate: conditionals.filter((c) => c.value === "indeterminate").length, superFalse: conditionals.filter((c) => c.value === "super-false").length },
    universal: universal.value, sharpBoundary: sharpBoundary.value, boundaryInstancesSuperTrue: instancesSuperTrue,
    classical: soritesClassical(n),
  };
}

// ---- degrees ----
/** linear degrees d_i = (n - i) / n : item 0 fully F, item n not at all. */
export const linearDegrees = (n) => { if (!(Number.isInteger(n) && n >= 1)) throw new RangeError("vagueness: n >= 1"); return Array.from({ length: n + 1 }, (_, i) => frac(n - i, n)); };
/**
 * degreeSorites(d): conditional i has Lukasiewicz value d_i -> d_{i+1} = min(1, 1 - d_i + d_{i+1}); chained modus ponens guarantees
 * b_0 = d_0, b_{i+1} = b_i (x) c_i = max(0, b_i + c_i - 1). Returns the conditionals, the guarantees, the loss per step, and the Lukasiewicz bound
 * that the conclusion is at least 1 - sum(1 - premise) (the falsity of the premises adds up).
 */
export function degreeSorites(d) {
  if (!Array.isArray(d) || d.length < 2) throw new RangeError("vagueness: at least two degrees");
  const n = d.length - 1, cond = [], bound = [d[0]], loss = [];
  for (let i = 0; i < n; i += 1) { cond.push(residuum("lukasiewicz", d[i], d[i + 1])); bound.push(tnorm("lukasiewicz", bound[i], cond[i])); loss.push(sub(bound[i], bound[i + 1])); }
  let falsity = sub(ONE, d[0]); for (const c of cond) falsity = add(falsity, sub(ONE, c));
  const lower = cmp(falsity, ONE) >= 0 ? ZERO : sub(ONE, falsity);
  return { conditionals: cond, guaranteed: bound, lossPerStep: loss, conclusion: d[n], lukasiewiczLowerBound: lower, shown: { conditionals: cond.map(show), guaranteed: bound.map(show) } };
}
