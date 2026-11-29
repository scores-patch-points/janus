// janus/native/organs/confirmation.js — CONFIRMATION: when evidence supports a hypothesis. Instance confirmation (Nicod, and Hempel's equivalence condition),
// hypothetico-deductive confirmation and the tacking problem, and five Bayesian relevance measures, in EXACT rationals (./bayes.js). No model, no reader.
//
// Giver (priors/reasoning-taxonomy.json, row B4; a hashed SEP page, the headings verbatim):
//   sep:confirmation «1. Confirmation by instances»   a positive instance confirms a generalization (Nicod); equivalent hypotheses are confirmed alike
//                                                      (the equivalence condition), and the two together give the ravens paradox
//   sep:confirmation «2. Hypothetico-deductivism»     E confirms H relative to K when H and K are jointly consistent, H and K entail E, and K alone does not;
//                                                      the irrelevant conjunction (tacking): if H entails E so does H and X
//   (measures named in the same page's «3.4 Differences, ratios, and partial entailment»; used here, not claimed as row B4's headings)
//
// The frame. A joint distribution is an array of exact fractions over W worlds (probabilism checked); a proposition is a bitmask of worlds (a Number).
// Measures, each with its neutral point (all require 0 < P(H) < 1 and 0 < P(E) < 1, else a RangeError, never a silent number):
//   d  = P(H|E) - P(H)                         neutral 0
//   r  = P(H|E) / P(H)        (log r ~ 0)       neutral 1
//   l  = P(E|H) / P(E|not H)  (log l ~ 0)       neutral 1; INFINITE (returned as { infinite: true }) when P(E|not H) = 0
//   k  = (P(E|H) - P(E|not H)) / (P(E|H) + P(E|not H))   Kemeny-Oppenheim, neutral 0
//   s  = P(H|E) - P(H|not E)                   Christensen, neutral 0
// They agree on the SIGN (confirm +1, disconfirm -1, neutral 0) of every (H, E); they need not agree on ORDER. For one fixed H, d, r, l and k are all
// increasing in P(H|E) and so rank any two pieces of evidence alike; d and r part across hypotheses, l and k never part (k = (l-1)/(l+1)), s parts from d
// even at a fixed H. The organ states these orderings; it does not choose a measure.
//
// WHAT THIS IS NOT. It does not say which measure is right (SEP §3.4 surveys the dispute), it does not read hypotheses or evidence from language, and it does
// not decide the ravens paradox: it shows where Nicod's criterion and the equivalence condition part. Probabilities are a caller's declaration.
import { frac, add, mul, div, sub, eq, cmp, ZERO, ONE } from "./bayes.js";

const holds = (A, w) => ((A >>> w) & 1) === 1;
export function checkDist(P) { if (!Array.isArray(P) || !P.length || P.some((x) => cmp(x, ZERO) < 0) || !eq(P.reduce(add, ZERO), ONE)) throw new RangeError("confirmation: a distribution is nonnegative fractions summing to 1"); return P; }
export const prob = (P, A) => P.reduce((s, x, w) => (holds(A, w) ? add(s, x) : s), ZERO);
export const all = (P) => (2 ** P.length) - 1;
export const cond = (P, A, B) => { const pb = prob(P, B); if (eq(pb, ZERO)) throw new RangeError("confirmation: conditioning on a zero-probability proposition"); return div(prob(P, A & B), pb); };

export const NEUTRAL = Object.freeze({ d: ZERO, r: ONE, l: ONE, k: ZERO, s: ZERO });
export const MEASURES = Object.freeze(["d", "r", "l", "k", "s"]);

/** the five measures of the support E gives H under P */
export function measures(P, H, E) {
  checkDist(P); const pH = prob(P, H), pE = prob(P, E), U = all(P), nH = U & ~H, nE = U & ~E;
  if (!(cmp(pH, ZERO) > 0 && cmp(pH, ONE) < 0 && cmp(pE, ZERO) > 0 && cmp(pE, ONE) < 0)) throw new RangeError("confirmation: the measures need 0 < P(H) < 1 and 0 < P(E) < 1");
  const hE = cond(P, H, E), hnE = cond(P, H, nE), eH = cond(P, E, H), enH = cond(P, E, nH);
  return {
    d: sub(hE, pH), r: div(hE, pH),
    l: eq(enH, ZERO) ? { infinite: true } : div(eH, enH),
    k: div(sub(eH, enH), add(eH, enH)),
    s: sub(hE, hnE),
  };
}
/** compare two values of one measure (an infinite l is above every finite one, and equal to another infinite one) */
export function cmpValue(a, b) { const ia = !Array.isArray(a), ib = !Array.isArray(b); if (ia || ib) return ia && ib ? 0 : ia ? 1 : -1; return cmp(a, b); }
export const sign = (m, v) => cmpValue(v, NEUTRAL[m]);
/** the verdict of every measure: { d: +1|-1|0, ... } and whether they all agree */
export function verdicts(P, H, E) { const v = measures(P, H, E), out = {}; for (const m of MEASURES) out[m] = sign(m, v[m]); return { ...out, agree: MEASURES.every((m) => out[m] === out.d), values: v }; }
/** how one measure orders two (H, E) pairs: +1 the first is confirmed more, -1 less, 0 equal */
export function order(m, P, [H1, E1], [H2, E2]) { return cmpValue(measures(P, H1, E1)[m], measures(P, H2, E2)[m]); }

// ---- hypothetico-deductivism (SEP §2), on world sets: A entails B iff A is a subset of B ----
export const entails = (A, B) => (A & ~B) === 0;
/** E HD-confirms H relative to background K: H and K consistent, H and K entail E, K alone does not */
export function hdConfirms(H, E, K) { const HK = H & K; return HK !== 0 && entails(HK, E) && !entails(K, E); }
/** the tacking problem: if E HD-confirms H then it HD-confirms H and X for any X consistent with H and K */
export function tack(H, X) { return H & X; }

// ---- instance confirmation (SEP §1) ----
// A generalization "every object with literal A has literal C" is { if: { attr, val }, then: { attr, val } }; an object is a map attr -> boolean.
/** Nicod's criterion: +1 a positive instance (A and C), -1 a counterinstance (A and not C), 0 irrelevant (not A) */
export function nicod(gen, obj) { const a = obj[gen.if.attr] === gen.if.val, c = obj[gen.then.attr] === gen.then.val; return a ? (c ? 1 : -1) : 0; }
/** the contrapositive: every object with not C has not A (logically equivalent) */
export const contrapositive = (gen) => ({ if: { attr: gen.then.attr, val: !gen.then.val }, then: { attr: gen.if.attr, val: !gen.if.val } });
/** Hempel's clash: Nicod gives the object one verdict for the generalization and another for its logical equivalent (the equivalence condition fails) */
export function equivalenceClash(gen, obj) { const a = nicod(gen, obj), b = nicod(contrapositive(gen), obj); return { direct: a, contrapositive: b, clash: a !== b }; }
