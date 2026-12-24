// janus/native/organs/abduction.js — ABDUCTION in two faces, no reader, no model; imports only ./bayes.js.
//   A1  the missing premise: over propositional Horn rules, every SUBSET-MINIMAL set E of abducible atoms such that facts + E + rules entail the observation
//       and violate no declared integrity constraint (what would license this conclusion).
//   A2  the best explanation against Bayesian confirmation: the same exclusive, exhaustive hypotheses ranked by a declared explanatory score (the likelihood
//       P(E|H) by default, or a score the caller declares, e.g. simplicity) and by the posterior P(H|E), in exact rationals; where the two choices part.
//
// Givers (priors/reasoning-taxonomy.json; the SEP entry id and the heading verbatim):
//   sep:abduction «1.1 Deduction, induction, abduction»   abduction as the inference that supplies a premise from which the observation would follow
//   sep:abduction «2. Explicating Abduction»               the explanation must be adequate (it entails the observation) and is chosen among rivals
//   sep:abduction «4. Abduction versus Bayesian Confirmation Theory»  whether IBE is a heuristic for, a rival to, or at odds with Bayesian updating
//
// Method (A1): ATMS-style label propagation (de Kleer's assumption-based truth maintenance, recalled, not read): each atom's LABEL is the antichain of minimal
// abducible sets that derive it, computed to a least fixpoint (so cyclic rules terminate); an observation's candidates are the minimal unions of one label set
// per observed atom; the NOGOODS are the same product over each integrity constraint, and a candidate containing a nogood is dropped. Because Horn closure is
// monotone, "minimal among consistent explanations" equals "minimal explanation that is consistent", so this order is exact. The test's gold is brute force
// over every subset of the abducibles with forward chaining.
//
// WHAT THIS IS NOT. It does not read prose: atoms, rules and constraints are structured objects a caller declares. A1 returns every minimal licence and
// never picks one (choosing is A2's question, and it is the caller's). A2 is not a calibration claim: priors, likelihoods and scores are the caller's,
// exactly as bayes.js says of itself; it shows what follows from them, and that IBE's choice and the posterior's can differ (the base rate), not which is
// right. Peirce's and Lipton's views are RECEIVED through the SEP headings above, not adjudicated here.
import { frac, add, mul, div, cmp, eq, ZERO, ONE } from "./bayes.js";

// ---- sets of atoms as sorted unique arrays ----
const uniqSorted = (xs) => [...new Set(xs)].sort();
const union = (a, b) => uniqSorted([...a, ...b]);
const subsetOf = (a, b) => { const B = new Set(b); return a.every((x) => B.has(x)); };
const keyOf = (s) => s.join("\u0001");
/** the minimal sets of a family (an antichain), canonically ordered */
export function minimize(family) {
  const seen = new Map(); for (const s of family) { const t = uniqSorted(s); seen.set(keyOf(t), t); }
  const all = [...seen.values()].sort((x, y) => x.length - y.length || (keyOf(x) < keyOf(y) ? -1 : keyOf(x) > keyOf(y) ? 1 : 0)), kept = [];
  for (const s of all) if (!kept.some((k) => subsetOf(k, s))) kept.push(s);
  return kept;
}
const labelKey = (L) => L.length + ":" + L.map(keyOf).join("\u0002");   // the count first: the empty label and the label holding only the empty set differ
/** the minimal unions taking one set from each family (the cross product of labels) */
function product(families) {
  let acc = [[]];
  for (const F of families) { const next = []; for (const a of acc) for (const b of F) next.push(union(a, b)); acc = minimize(next); if (acc.length === 0) return []; }
  return acc;
}

function check({ rules = [], facts = [], abducibles = [], constraints = [] }) {
  const isAtom = (a) => typeof a === "string" && a.length > 0;
  for (const r of rules) if (!r || !isAtom(r.head) || !Array.isArray(r.body) || !r.body.every(isAtom)) throw new TypeError("abduction: a rule is { head: atom, body: [atom...] }");
  for (const xs of [facts, abducibles]) if (!Array.isArray(xs) || !xs.every(isAtom)) throw new TypeError("abduction: facts and abducibles are arrays of atoms");
  for (const c of constraints) if (!Array.isArray(c) || c.length === 0 || !c.every(isAtom)) throw new TypeError("abduction: an integrity constraint is a non-empty array of atoms that may not all hold");
  return { rules, facts, abducibles, constraints };
}

/** forward chaining: the least model of facts + extra under the rules */
export function closure(theory, extra = []) {
  const { rules, facts } = check(theory), have = new Set([...facts, ...extra]);
  let grew = true; while (grew) { grew = false; for (const r of rules) if (!have.has(r.head) && r.body.every((b) => have.has(b))) { have.add(r.head); grew = true; } }
  return have;
}

/** each atom's label: the minimal abducible sets that derive it with the facts (least fixpoint) */
export function labels(theory) {
  const { rules, facts, abducibles, constraints } = check(theory), lab = new Map();
  const atoms = uniqSorted([...facts, ...abducibles, ...rules.flatMap((r) => [r.head, ...r.body]), ...constraints.flat()]);
  for (const a of atoms) lab.set(a, []);
  for (const h of abducibles) lab.set(h, [[h]]);
  for (const f of facts) lab.set(f, [[]]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of rules) {
      const got = product(r.body.map((b) => lab.get(b))); if (got.length === 0) continue;
      const merged = minimize([...lab.get(r.head), ...got]);
      if (labelKey(merged) !== labelKey(lab.get(r.head))) { lab.set(r.head, merged); changed = true; }
    }
  }
  return lab;
}

/**
 * explain(theory, observation) -> { explanations, nogoods, alreadyEntailed, inconsistentFacts }
 * theory = { rules, facts, abducibles, constraints }; observation = an atom or an array of atoms (a conjunction).
 * explanations: every subset-minimal set of abducibles that, with the facts, entails every observed atom and contains no nogood. [[]] means the facts already do.
 */
export function explain(theory, observation) {
  const obs = uniqSorted(Array.isArray(observation) ? observation : [observation]);
  if (obs.length === 0 || !obs.every((a) => typeof a === "string" && a.length)) throw new TypeError("abduction: an observation is an atom or a non-empty array of atoms");
  const t = check(theory), lab = labels(t), get = (a) => lab.get(a) ?? [];
  const nogoods = minimize(t.constraints.flatMap((c) => product(c.map(get))));
  const candidates = product(obs.map(get));
  const explanations = candidates.filter((E) => !nogoods.some((n) => subsetOf(n, E)));
  return { explanations, nogoods, alreadyEntailed: explanations.length === 1 && explanations[0].length === 0, inconsistentFacts: nogoods.some((n) => n.length === 0) };
}
/** A1 by its row's name: the premises (from the abducibles) whose addition would license the conclusion */
export const missingPremises = explain;

// =================================================================================== A2: IBE against the posterior
const isProb = (x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "bigint" && cmp(x, ZERO) >= 0 && cmp(x, ONE) <= 0;
const argmaxIds = (rows, val) => { let best = null, ids = []; for (const r of rows) { const v = val(r), c = best === null ? 1 : cmp(v, best); if (c > 0) { best = v; ids = [r.id]; } else if (c === 0) ids.push(r.id); } return ids; };
const rankIds = (rows, val) => [...rows].sort((a, b) => cmp(val(b), val(a)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map((r) => r.id);

/**
 * ibeVersusBayes(hypotheses, { by }) -> { posterior, ibe, bayes, agree, overlap, rankIBE, rankBayes }
 * hypotheses: [{ id, prior, likelihood, score? }], mutually exclusive and exhaustive (the priors sum to exactly 1, else refused). by: "likelihood" (default:
 * P(E|H) as the explanatory score) or "score" (a declared fraction per hypothesis). ibe and bayes are the SETS of top ids (ties kept); agree when the sets
 * are equal; overlap when they share an id. A zero total P(E) is refused: there is nothing to condition on.
 */
export function ibeVersusBayes(hypotheses, { by = "likelihood" } = {}) {
  if (!Array.isArray(hypotheses) || hypotheses.length === 0) throw new TypeError("abduction: hypotheses is a non-empty array");
  const ids = new Set(); for (const h of hypotheses) { if (ids.has(h.id)) throw new TypeError("abduction: hypothesis ids are unique"); ids.add(h.id); if (!isProb(h.prior) || !isProb(h.likelihood)) throw new RangeError("abduction: prior and likelihood are probabilities in [0, 1]"); if (by === "score" && !(Array.isArray(h.score) && typeof h.score[0] === "bigint")) throw new TypeError("abduction: by score needs a declared fraction score on every hypothesis"); }
  if (by !== "likelihood" && by !== "score") throw new TypeError("abduction: by is likelihood or score");
  const total = hypotheses.reduce((s, h) => add(s, h.prior), ZERO); if (!eq(total, ONE)) throw new RangeError("abduction: the priors of exclusive, exhaustive hypotheses sum to 1");
  const pE = hypotheses.reduce((s, h) => add(s, mul(h.prior, h.likelihood)), ZERO); if (eq(pE, ZERO)) throw new RangeError("abduction: P(E) is zero, so no posterior is defined");
  const posterior = Object.fromEntries(hypotheses.map((h) => [h.id, div(mul(h.prior, h.likelihood), pE)]));
  const sc = (h) => (by === "score" ? h.score : h.likelihood), po = (h) => posterior[h.id];
  const ibe = argmaxIds(hypotheses, sc), bayes = argmaxIds(hypotheses, po);
  const agree = ibe.length === bayes.length && ibe.every((x) => bayes.includes(x)), overlap = ibe.some((x) => bayes.includes(x));
  return { posterior, pE, ibe, bayes, agree, overlap, rankIBE: rankIds(hypotheses, sc), rankBayes: rankIds(hypotheses, po), by };
}
/** a declared simplicity score for an abductive explanation: 1 / (1 + |E|) (fewer assumed premises scores higher). A dial, not a measured virtue. */
export const simplicity = (E) => frac(1, 1 + E.length);
