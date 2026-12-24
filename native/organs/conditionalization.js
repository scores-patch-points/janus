// janus/native/organs/conditionalization.js — the Bayesian norms over SEQUENCES of belief states: probabilism at every step, strict conditionalization,
// Jeffrey conditionalization over a partition, and Jeffrey's update re-stated by Bayes factors (Field). EXACT rationals (./bayes.js); no model, no reader.
//
// Giver (priors/reasoning-taxonomy.json, row B5; a hashed SEP page, the heading verbatim):
//   sep:epistemology-bayesian «1.2 Two Core Norms»   Probabilism (credences obey the probability axioms) and the Principle of Conditionalization (on learning E
//                                                    and nothing stronger, the new credence is the old one conditional on E)
//   (Jeffrey conditionalization, rigidity and non-commutativity are the same page's generalization of the second norm; the heading cited is 1.2 only)
//
// The frame. A belief state is an array of exact fractions over W worlds; a proposition is a bitmask of worlds (a Number); a partition is an array of
// pairwise-disjoint nonempty bitmasks covering every world. Steps:
//   { kind: "strict", E }                         P'(w) = P(w) / P(E) for w in E, 0 elsewhere          refused (RangeError) when P(E) = 0
//   { kind: "jeffrey", partition, weights }       P'(w) = q_i P(w) / P(E_i) for w in E_i               refused when some P(E_i) = 0 has q_i > 0
//   { kind: "factors", partition, factors }       P'(w) proportional to f_i P(w) for w in E_i          (Field's re-statement: the update named by its Bayes factors)
// run(P0, steps) checks probabilism before and after every step and returns the whole sequence.
// Properties the tests check, not assume: strict conditionalization is commutative and idempotent (and equals one step on E and F); Jeffrey keeps every
// conditional credence P(A | E_i) fixed (RIGIDITY); Jeffrey with weights in {0,1} is strict; Jeffrey in weight form does NOT commute in general; the same
// updates stated by Bayes factors do commute; a world at credence 0 stays at 0 under every step (no step of these kinds can recover it).
//
// WHAT THIS IS NOT. It does not argue for the norms (the diachronic Dutch book is SEP dutch-book §4, not built here), does not pick weights or factors (a
// caller's experience fixes them), and reads no language. "Nothing stronger than E" is the caller's declaration.
import { frac, add, mul, div, sub, eq, cmp, ZERO, ONE } from "./bayes.js";

const holds = (A, w) => ((A >>> w) & 1) === 1;
export const prob = (P, A) => P.reduce((s, x, w) => (holds(A, w) ? add(s, x) : s), ZERO);
export const condProb = (P, A, B) => { const pb = prob(P, B); if (eq(pb, ZERO)) throw new RangeError("conditionalization: P(B) = 0"); return div(prob(P, A & B), pb); };

/** probabilism on a finite space: every world nonnegative, total 1. Returns the violations (empty: the state is a probability). */
export function probabilism(P) { const out = []; P.forEach((x, w) => { if (cmp(x, ZERO) < 0) out.push({ world: w, negative: true }); }); if (!eq(P.reduce(add, ZERO), ONE)) out.push({ total: true }); return out; }
const assertProb = (P, where) => { const v = probabilism(P); if (v.length) throw new RangeError(`conditionalization: probabilism fails ${where}: ${JSON.stringify(v)}`); };

export function isPartition(partition, W) { const full = (2 ** W) - 1; let seen = 0; for (const E of partition) { if (E === 0 || (E & seen) !== 0 || (E & ~full) !== 0) return false; seen |= E; } return seen === full; }

export function strict(P, E) { const pE = prob(P, E); if (eq(pE, ZERO)) throw new RangeError("conditionalization: conditioning on a proposition of credence 0"); return P.map((x, w) => (holds(E, w) ? div(x, pE) : ZERO)); }

export function jeffrey(P, partition, weights) {
  if (!isPartition(partition, P.length)) throw new RangeError("conditionalization: not a partition of the worlds");
  if (weights.length !== partition.length || weights.some((q) => cmp(q, ZERO) < 0) || !eq(weights.reduce(add, ZERO), ONE)) throw new RangeError("conditionalization: Jeffrey weights are a probability on the partition");
  const pe = partition.map((E) => prob(P, E));
  pe.forEach((p, i) => { if (eq(p, ZERO) && !eq(weights[i], ZERO)) throw new RangeError("conditionalization: a positive new weight on a cell of credence 0"); });
  return P.map((x, w) => { const i = partition.findIndex((E) => holds(E, w)); return eq(pe[i], ZERO) ? ZERO : mul(weights[i], div(x, pe[i])); });
}

/** Field's form: each cell's credence multiplied by a nonnegative Bayes factor, then renormalized */
export function byFactors(P, partition, factors) {
  if (!isPartition(partition, P.length)) throw new RangeError("conditionalization: not a partition of the worlds");
  if (factors.length !== partition.length || factors.some((f) => cmp(f, ZERO) < 0)) throw new RangeError("conditionalization: factors are nonnegative, one per cell");
  const raw = P.map((x, w) => mul(x, factors[partition.findIndex((E) => holds(E, w))])), tot = raw.reduce(add, ZERO);
  if (eq(tot, ZERO)) throw new RangeError("conditionalization: the factors leave no credence");
  return raw.map((x) => div(x, tot));
}
/** the Bayes factors that take P to Q on a partition (relative to cell 0 with positive mass in both); null if some cell is 0 in one state and not in the other */
export function factorsOf(P, Q, partition) {
  const pe = partition.map((E) => prob(P, E)), qe = partition.map((E) => prob(Q, E));
  if (pe.some((p, i) => eq(p, ZERO) !== eq(qe[i], ZERO))) return null;
  return pe.map((p, i) => (eq(p, ZERO) ? ZERO : div(qe[i], p)));
}

export function step(P, s) { if (s.kind === "strict") return strict(P, s.E); if (s.kind === "jeffrey") return jeffrey(P, s.partition, s.weights); if (s.kind === "factors") return byFactors(P, s.partition, s.factors); throw new RangeError("conditionalization: unknown step kind " + s.kind); }
/** run a sequence; probabilism is checked at every state */
export function run(P0, steps) { assertProb(P0, "at the start"); const states = [P0]; steps.forEach((s, i) => { const Q = step(states[states.length - 1], s); assertProb(Q, `after step ${i + 1}`); states.push(Q); }); return states; }

export const same = (P, Q) => P.length === Q.length && P.every((x, w) => eq(x, Q[w]));
/** rigidity: P'(A | E_i) = P(A | E_i) for every A (every world singleton suffices) and every cell with P'(E_i) > 0 */
export function rigid(P, Q, partition) {
  for (const E of partition) { if (eq(prob(Q, E), ZERO)) continue; if (eq(prob(P, E), ZERO)) return false; for (let w = 0; w < P.length; w += 1) if (holds(E, w) && !eq(condProb(P, 1 << w, E), condProb(Q, 1 << w, E))) return false; }
  return true;
}
