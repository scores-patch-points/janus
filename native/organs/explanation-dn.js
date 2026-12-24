// janus/native/organs/explanation-dn.js — THE DEDUCTIVE-NOMOLOGICAL MODEL of explanation over propositional laws, with its two best-known failures detected.
// No reader, no model, no imports. Entailment and consistency by propositional RESOLUTION (a given-clause saturation with subsumption, complete for
// propositional clauses); the test's gold is brute force over every truth assignment. A second engine may be injected ({ entails, consistent }).
//
// Giver (priors/reasoning-taxonomy.json; the SEP entry id and the heading verbatim):
//   sep:scientific-explanation-20th «2. The DN Model»   Hempel and Oppenheim: an explanation is a sound deduction of the explanandum from an explanans of
//       laws and particular conditions, the laws essential to the derivation; the counterexamples of irrelevance and of asymmetry (the flagpole and its shadow)
//
// Shapes. A literal is an atom id ("p") or its negation, written with a leading minus ("-p"): a FORMAT of declared ids, never language. A law is
// { id, rules: [{ head: lit, body: [lit...] }] }: each rule is the material conditional body -> head, and one law may hold several directions at once
// (the trigonometric law of the flagpole: height and angle give the shadow, the shadow and angle give the height). Conditions are literals.
//
// dnExplains: (R1) the explanans entails the explanandum; (R2) at least one law is ESSENTIAL (with it removed the entailment fails, so the conditions
// alone do not suffice); and the explanans is consistent (an inconsistent explanans entails everything, which is no explanation).
// irrelevance: the premises (laws or conditions) whose removal, with any declared background laws added, leaves the explanandum still entailed: the
// birth-control-pills and hexed-salt cases, where a premise does no work. asymmetry: the conditions c for which the explanandum, swapped in for c,
// DN-explains c: the derivation runs both ways, so DN alone cannot say which is the explanation (the flagpole explains the shadow, not the reverse).
//
// WHAT THIS IS NOT. It does not read prose: laws and conditions are structured objects a caller declares. It does not test Hempel's (R3) empirical
// content or (R4) truth of the explanans: those need the world, and are out of reach here (declared, never assumed). It does not say which direction
// of an asymmetric pair is the explanation: that is exactly what SEP records DN cannot do, and causal-model.js is the rival the row points to.

export const neg = (l) => (l.startsWith("-") ? l.slice(1) : "-" + l);
export const atomOf = (l) => (l.startsWith("-") ? l.slice(1) : l);
const isLit = (l) => typeof l === "string" && atomOf(l).length > 0 && !atomOf(l).startsWith("-");
/** a clause as a sorted unique literal array, or null for a tautology (p and -p both present) */
export function normClause(lits) { const s = [...new Set(lits)].sort(); for (const l of s) if (s.includes(neg(l))) return null; return s; }
const ckey = (c) => c.join("\u0001");
const subsumes = (a, b) => a.length <= b.length && a.every((x) => b.includes(x));

/** propositional satisfiability by resolution (given-clause saturation with forward subsumption): false iff the empty clause is derived */
export function resolutionSatisfiable(clauses) {
  const passive = [], seen = new Set();
  for (const c of clauses) { const n = normClause(c); if (n === null) continue; if (n.length === 0) return false; const k = ckey(n); if (!seen.has(k)) { seen.add(k); passive.push(n); } }
  const active = [];
  while (passive.length) {
    let bi = 0; for (let i = 1; i < passive.length; i += 1) if (passive[i].length < passive[bi].length) bi = i;
    const g = passive.splice(bi, 1)[0];
    if (active.some((a) => subsumes(a, g))) continue;
    for (let i = active.length - 1; i >= 0; i -= 1) if (subsumes(g, active[i])) active.splice(i, 1);
    for (const a of active) for (const l of g) if (a.includes(neg(l))) {
      const r = normClause([...g.filter((x) => x !== l), ...a.filter((x) => x !== neg(l))]); if (r === null) continue;
      if (r.length === 0) return false;
      const k = ckey(r); if (!seen.has(k)) { seen.add(k); passive.push(r); }
    }
    active.push(g);
  }
  return true;
}
export const RESOLUTION = Object.freeze({ consistent: (cs) => resolutionSatisfiable(cs), entails: (cs, lit) => !resolutionSatisfiable([...cs, [neg(lit)]]) });

function check({ laws = [], conditions = [] }) {
  const ids = new Set();
  for (const L of laws) {
    if (!L || typeof L.id !== "string" || ids.has(L.id) || !Array.isArray(L.rules) || L.rules.length === 0) throw new TypeError("explanation-dn: a law is { id (unique), rules: [{ head, body }...] }");
    ids.add(L.id); for (const r of L.rules) if (!isLit(r.head) || !Array.isArray(r.body) || !r.body.every(isLit)) throw new TypeError("explanation-dn: a rule is { head: literal, body: [literal...] }");
  }
  if (!Array.isArray(conditions) || !conditions.every(isLit)) throw new TypeError("explanation-dn: conditions are literals");
  return { laws, conditions };
}
export const lawClauses = (L) => L.rules.map((r) => [...r.body.map(neg), r.head]);
/** the explanans as clauses: every rule of every law, and each condition as a unit clause */
export const clausesOf = ({ laws = [], conditions = [] }) => [...laws.flatMap(lawClauses), ...conditions.map((c) => [c])];

/** dnExplains(explanans, explanandum, engine?) -> { explains, entails, consistent, essentialLaws, conditionsAlone, failed: [reason ids] } */
export function dnExplains(explanans, explanandum, engine = RESOLUTION) {
  const E = check(explanans); if (!isLit(explanandum)) throw new TypeError("explanation-dn: the explanandum is a literal");
  const all = clausesOf(E), consistent = engine.consistent(all), entails = engine.entails(all, explanandum);
  const essentialLaws = E.laws.filter((L) => !engine.entails(clausesOf({ laws: E.laws.filter((M) => M !== L), conditions: E.conditions }), explanandum)).map((L) => L.id);
  const conditionsAlone = engine.entails(clausesOf({ laws: [], conditions: E.conditions }), explanandum);
  const failed = [];
  if (!entails) failed.push("R1_not_entailed"); if (entails && essentialLaws.length === 0) failed.push("R2_no_essential_law"); if (!consistent) failed.push("explanans_inconsistent");
  return { explains: failed.length === 0, entails, consistent, essentialLaws, conditionsAlone, failed, outOfReach: ["R3_empirical_content", "R4_truth"] };
}

/** irrelevance(explanans, explanandum, background?, engine?) -> the premises { kind, id } whose removal (background laws added) keeps the explanandum entailed */
export function irrelevance(explanans, explanandum, background = [], engine = RESOLUTION) {
  const E = check(explanans); check({ laws: background });
  if (!engine.entails(clausesOf(E), explanandum)) return [];
  const bg = background.flatMap(lawClauses), out = [];
  for (const L of E.laws) if (engine.entails([...clausesOf({ laws: E.laws.filter((M) => M !== L), conditions: E.conditions }), ...bg], explanandum)) out.push({ kind: "law", id: L.id });
  E.conditions.forEach((c, i) => { if (engine.entails([...clausesOf({ laws: E.laws, conditions: E.conditions.filter((_, j) => j !== i) }), ...bg], explanandum)) out.push({ kind: "condition", id: c }); });
  return out;
}

/** asymmetry(explanans, explanandum, engine?) -> the conditions c such that { laws, conditions minus c plus the explanandum } DN-explains c */
export function asymmetry(explanans, explanandum, engine = RESOLUTION) {
  const E = check(explanans); if (!dnExplains(E, explanandum, engine).explains) return [];
  return E.conditions.filter((c, i) => c !== explanandum && dnExplains({ laws: E.laws, conditions: [...E.conditions.filter((_, j) => j !== i), explanandum] }, c, engine).explains);
}
