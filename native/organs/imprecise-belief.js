// janus/native/organs/imprecise-belief.js — two partial-belief representations: credal sets (imprecise probability) and Spohn ranking functions.
// No model, no reader. Exact fractions (./bayes.js) for probabilities; ranks are non-negative safe integers or Infinity (the rank of the empty set).
// Giver: Stanford Encyclopedia of Philosophy, "Formal Representations of Belief" (priors/reasoning-taxonomy.json, giver sep:formal-belief),
// «3.2 Imprecise Probability Theory» (a set of probability functions; lower and upper probability; updating each member) and «3.5 Ranking Theory»
// (Spohn: ranks of disbelief, kappa(A) = min over the worlds of A, belief in A iff kappa(not A) > 0, conditional ranks, conditionalization).
// Dilation (Seidenfeld and Wasserman 1993; the coin-and-unknown-proposition case) is RECEIVED from the imprecise-probability literature, not hashed here.
//
// CREDAL SET: { states: [id...], vertices: [{ id: frac }...] }, each vertex a probability vector; the set is the convex hull of the vertices.
// A linear functional (a probability, an expectation) takes its minimum and maximum over a hull at a vertex, so lower/upper are vertex scans.
// Conditioning on B (generalized, every member conditioned): defined when the LOWER probability of B is positive; the conditioned set is the hull of
// the conditioned vertices (a linear-fractional image), so lower P(A|B) is again a vertex scan, and it solves the generalized Bayes rule
// lowerE[ I_B (I_A - mu) ] = 0 (checked in the test). With lower P(B) = 0 the organ REFUSES (typed: `lower_probability_of_condition_zero`).
// RANKING FUNCTION: { worlds: [id...], kappa: { id: rank } }, min rank 0.
//   rank(K, A) = min kappa over A (Infinity on the empty set); condRank(K, B, A) = rank(A n B) - rank(A); believes(K, A) iff rank(not A) > 0.
//   conditionalize(K, cells, ranks): Spohn's result-oriented conditionalization on a partition; kappa'(w) = kappa(w) - kappa(E_i) + n_i for w in E_i.
//   arrow(K, A, n) = A -> n (the partition {A, not A} with ranks {0, n}); shift(K, A, n) = A ^ n (evidence-oriented: the two-sided rank rises by n).
// WHAT THIS IS NOT: not elicitation (the vertices and ranks are the caller's, declared); not a claim that either representation is the right one.
import { frac, add, mul, div, sub, cmp, eq, ZERO, ONE } from "./bayes.js";

const min = (a, b) => (cmp(a, b) <= 0 ? a : b), max = (a, b) => (cmp(a, b) >= 0 ? a : b);
export function credal({ states, vertices }) {
  if (!Array.isArray(states) || states.length === 0 || new Set(states).size !== states.length) throw new TypeError("imprecise-belief: states are distinct ids");
  if (!Array.isArray(vertices) || vertices.length === 0) throw new TypeError("imprecise-belief: a credal set needs at least one vertex");
  for (const v of vertices) {
    let s = ZERO; for (const w of states) { const x = v[w]; if (!Array.isArray(x) || cmp(x, ZERO) < 0) throw new RangeError("imprecise-belief: every vertex gives each state a probability >= 0"); s = add(s, x); }
    if (!eq(s, ONE)) throw new RangeError("imprecise-belief: a vertex sums to 1");
    if (Object.keys(v).some((k) => !states.includes(k))) throw new TypeError("imprecise-belief: a vertex names a state outside the set");
  }
  return Object.freeze({ states: [...states], vertices });
}
const setOf = (C, A) => { const s = new Set(A); for (const w of s) if (!C.states.includes(w)) throw new TypeError("imprecise-belief: an event names a state outside the set"); return s; };
export const prob = (v, A) => [...A].reduce((s, w) => add(s, v[w]), ZERO);
export const expect = (v, f, states) => states.reduce((s, w) => add(s, mul(v[w], f[w] ?? ZERO)), ZERO);
const scan = (vals) => ({ lower: vals.reduce(min), upper: vals.reduce(max), argLower: vals.findIndex((x) => eq(x, vals.reduce(min))), argUpper: vals.findIndex((x) => eq(x, vals.reduce(max))) });
export function probability(C, A) { credal(C); const S = setOf(C, A); return scan(C.vertices.map((v) => prob(v, S))); }
export function expectation(C, f) { credal(C); for (const w of C.states) if (f[w] !== undefined && !Array.isArray(f[w])) throw new TypeError("imprecise-belief: a gamble gives each state a fraction"); return scan(C.vertices.map((v) => expect(v, f, C.states))); }
export function condition(C, B) {
  credal(C); const S = setOf(C, B), pB = C.vertices.map((v) => prob(v, S));
  if (pB.some((x) => eq(x, ZERO))) { const e = new RangeError("imprecise-belief: lower_probability_of_condition_zero (some member gives the condition probability 0; generalized conditioning is undefined)"); e.gap = "lower_probability_of_condition_zero"; throw e; }
  return credal({ states: C.states, vertices: C.vertices.map((v, i) => Object.fromEntries(C.states.map((w) => [w, S.has(w) ? div(v[w], pB[i]) : ZERO]))) });
}
export const conditionalProbability = (C, A, B) => probability(condition(C, B), A);
/** dilation(C, A, cells): B dilates A when every cell strictly widens the interval on both sides (Seidenfeld and Wasserman). */
export function dilation(C, A, cells) {
  credal(C); const cover = cells.flat(); if (new Set(cover).size !== cover.length || cover.length !== C.states.length || !C.states.every((w) => cover.includes(w))) throw new TypeError("imprecise-belief: the cells partition the states");
  const prior = probability(C, A), per = cells.map((E) => conditionalProbability(C, A, E));
  return { prior: [prior.lower, prior.upper], cells: per.map((x) => [x.lower, x.upper]), dilates: per.every((x) => cmp(x.lower, prior.lower) < 0 && cmp(x.upper, prior.upper) > 0) };
}
/** the received case: a fair coin (H or T) and a proposition G about which nothing is known; the credal set is every independent P with P(H) = 1/2,
 *  whose vertices are P(G) = 0 and P(G) = 1. Prior P(H) = 1/2 exactly; conditioned on either cell of {H <-> G, H <-> not G} it is [0, 1]. */
export function dilationExample() {
  const half = frac(1, 2), mk = (q) => ({ HG: mul(half, q), HN: mul(half, sub(ONE, q)), TG: mul(half, q), TN: mul(half, sub(ONE, q)) });
  const C = credal({ states: ["HG", "HN", "TG", "TN"], vertices: [mk(ZERO), mk(ONE)] });
  return { C, A: ["HG", "HN"], cells: [["HG", "TN"], ["HN", "TG"]] };
}

// ---- ranking functions ----
export function ranking({ worlds, kappa }) {
  if (!Array.isArray(worlds) || worlds.length === 0 || new Set(worlds).size !== worlds.length) throw new TypeError("imprecise-belief: worlds are distinct ids");
  for (const w of worlds) { const k = kappa[w]; if (!(k === Infinity || (Number.isSafeInteger(k) && k >= 0))) throw new RangeError("imprecise-belief: a rank is a non-negative integer or Infinity"); }
  if (Math.min(...worlds.map((w) => kappa[w])) !== 0) throw new RangeError("imprecise-belief: some world has rank 0 (a ranking function is normalized)");
  return Object.freeze({ worlds: [...worlds], kappa: Object.freeze({ ...kappa }) });
}
const inW = (K, A) => { const s = new Set(A); for (const w of s) if (!K.worlds.includes(w)) throw new TypeError("imprecise-belief: an event names a world outside the set"); return s; };
export const complement = (K, A) => { const s = inW(K, A); return K.worlds.filter((w) => !s.has(w)); };
export const rank = (K, A) => { const s = inW(K, A); return s.size ? Math.min(...[...s].map((w) => K.kappa[w])) : Infinity; };
export function condRank(K, B, A) { const a = rank(K, A); if (a === Infinity) throw new RangeError("imprecise-belief: a condition of infinite rank"); const s = inW(K, B); return rank(K, [...inW(K, A)].filter((w) => s.has(w))) - a; }
export const believes = (K, A) => rank(K, complement(K, A)) > 0;
export const twoSided = (K, A) => rank(K, complement(K, A)) - rank(K, A);   // tau(A): positive iff A is believed, and then it is the firmness
export function conditionalize(K, cells, ranks) {
  ranking(K); const cover = cells.flat();
  if (new Set(cover).size !== cover.length || cover.length !== K.worlds.length || !K.worlds.every((w) => cover.includes(w))) throw new TypeError("imprecise-belief: the cells partition the worlds");
  if (ranks.length !== cells.length || ranks.some((n) => !(Number.isSafeInteger(n) && n >= 0)) || Math.min(...ranks) !== 0) throw new RangeError("imprecise-belief: one non-negative integer rank per cell, the least 0");
  const kappa = {};
  cells.forEach((E, i) => { const kE = rank(K, E); if (kE === Infinity) throw new RangeError("imprecise-belief: a cell of infinite rank cannot be given a finite one"); for (const w of E) kappa[w] = K.kappa[w] === Infinity ? Infinity : K.kappa[w] - kE + ranks[i]; });
  return ranking({ worlds: K.worlds, kappa });
}
export const arrow = (K, A, n) => conditionalize(K, [[...inW(K, A)], complement(K, A)], [0, n]);
export function shift(K, A, n) { const t = twoSided(K, A) + n; return t >= 0 ? conditionalize(K, [[...inW(K, A)], complement(K, A)], [0, t]) : conditionalize(K, [[...inW(K, A)], complement(K, A)], [-t, 0]); }
