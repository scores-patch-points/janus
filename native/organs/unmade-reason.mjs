// janus/native/organs/unmade-reason.mjs — WHAT JANUS CAN SAY ABOUT A SPAN THE READINGS LEAVE UNMADE (unmade-step.mjs finds the spans; this reasons over one).
// Four faces, each from an organ of janus's that already stands, and no new reasoning of its own. Pure: no reader, no model, no file IO, no network.
//   same      is this one thing named twice? The tie between the two ends, as a dictionary and WordNet offer it (word-ties.mjs), HANDED IN: SAME or
//             SAME-IF makes the span no span at all, and KIND makes it a thing and a kind of it. Without ties handed in it is the gap `tie_unasked`.
//   licence   what would have to hold for the span to follow from the two sides: abduction.js A1 (missingPremises) over a Horn theory whose abducibles
//             are the bridge carrying from one side to the other, and whose constraint is that a bridge that is itself an end carries nothing. Every
//             minimal licence is returned; none is chosen (A1 never picks: the choosing is Penelope's).
//   rival     the bridge as a COMMON CAUSE of both ends instead of a path between them: causal-model.js builds the two graphs and asks whether the ends
//             are d-separated by the bridge. Separated, the bridge alone accounts for their standing together and the span adds nothing (explained away);
//             not separated, a span between them is not ruled out by the bridge. STRUCTURE ONLY: no prior, no likelihood, no probability is invented here.
//   ask       what would refute it: the critical questions of the Walton scheme the span instantiates (argument-schemes.js), each with the burden that
//             scheme declares, and the argument's own type by its structure (classify: a span held on two sides it would explain is abductive).
// WHAT THIS IS NOT. It says nothing of whether the span holds, is true, or is worth an experiment: it says what would license it, what would explain it
// away, and what question would undercut it. The forms of the Horn theory and of the two graphs are DECLARED here and named on the result (`declared`),
// not read off any text. A span is not a direction: which end is the doer is not kept by unmade-step, so cause and effect are not assigned.
import { missingPremises } from "./abduction.js";
import { makeModel, dSeparated } from "./causal-model.js";
import { SCHEMES, classify, undercuts } from "./argument-schemes.js";

/** the shapes this organ declares, so a reader of the entry can see what was assumed rather than read */
export const DECLARED = Object.freeze({
  theory: "facts: each side as stated; rule: both sides and the bridge carrying between them give the span; abducible: the bridge carries; constraint: a bridge that is an end of the span carries nothing",
  graphs: "chain (one end, the bridge, the other in a line) against common cause (the bridge into both ends); each end also has an unshared cause of its own, so neither graph forces the ends together",
  scheme: "CAUSE_TO_EFFECT: a span offered between two things the readings tie only through a third",
});
export const GAPS = Object.freeze(["tie_unasked", "direction_unkept", "worth_unjudged"]);
const SAME_TIES = Object.freeze(["SAME", "SAME-IF"]), KIND_TIES = Object.freeze(["KIND", "KIND-NARROWER", "KIND-BROADER"]);

/** one thing named twice, or a thing and a kind of it, as the ties handed in say. `ties`: Map or object, key `a\u0001c` (ends sorted) → { tie } or a tie word */
export function sameOf(ends, ties) {
  if (!ties) return { gap: "tie_unasked" };
  const [a, c] = [...ends].sort(), k = `${a}\u0001c`.replace("c", c), got = ties instanceof Map ? ties.get(k) : ties[k];
  const tie = typeof got === "string" ? got : got?.tie ?? null; if (!tie) return { tie: null, oneThing: false, kind: false };
  const up = String(tie).toUpperCase();
  return { tie: up, oneThing: SAME_TIES.includes(up), kind: KIND_TIES.includes(up) };
}

/** what would license the span: abduction A1 over the declared Horn theory. Returns every minimal set of premises, and the bridges whose carrying is abducible */
export function licenceOf({ ends, bridges }) {
  const [a, c] = ends, atoms = [], rules = [], abducibles = [], constraints = [];
  for (const { through: b } of bridges) {
    const left = `tie:${a}\u0001${b}`, right = `tie:${b}\u0001${c}`, carries = `carries:${b}`;
    atoms.push(left, right); abducibles.push(carries);
    rules.push({ head: `span:${a}\u0001${c}`, body: [left, right, carries] });
    if (b === a || b === c) constraints.push([carries]);   // a bridge that is itself an end carries nothing: it is the span, not a path to it
  }
  const theory = { facts: [...new Set(atoms)].sort(), rules, abducibles: [...new Set(abducibles)].sort(), constraints };
  const { explanations, nogoods, alreadyEntailed } = missingPremises(theory, `span:${ends[0]}\u0001${ends[1]}`);
  return { licences: explanations.map((E) => [...E].sort()), nogoods: nogoods.map((n) => [...n].sort()), alreadyEntailed, declared: DECLARED.theory };
}

/** the bridge as a common cause instead of a path: are the ends d-separated by it? Structure only, no probability */
export function rivalOf({ ends, bridge }) {
  const [a, c] = ends, half = [1n, 2n], or2 = [0, 1, 1, 1];
  const chain = makeModel({ exogenous: { ub: half, ua: half, uc: half }, endogenous: [
    { name: "b", parents: ["ub"], table: [0, 1] }, { name: "a", parents: ["b", "ua"], table: or2 }, { name: "c", parents: ["a", "uc"], table: or2 } ] });
  const common = makeModel({ exogenous: { ub: half, ua: half, uc: half }, endogenous: [
    { name: "b", parents: ["ub"], table: [0, 1] }, { name: "a", parents: ["b", "ua"], table: or2 }, { name: "c", parents: ["b", "uc"], table: or2 } ] });
  const sepChain = dSeparated(chain, ["a"], ["c"], ["b"]), sepCommon = dSeparated(common, ["a"], ["c"], ["b"]);
  return { ends: [a, c], through: bridge, explainedAwayByTheBridge: sepCommon && !sepChain, separated: { chain: sepChain, commonCause: sepCommon }, declared: DECLARED.graphs };
}

/** what would refute it: the scheme's critical questions, each with its burden and whether it undercuts while open */
export function askOf({ scheme = "CAUSE_TO_EFFECT" } = {}) {
  const S = SCHEMES[scheme]; if (!S) throw new TypeError(`unmade-reason: no scheme ${scheme}`);
  return { scheme, premises: [...S.premises], questions: S.cqs.map((q) => ({ id: q.id, burden: q.burden, undercutsWhileOpen: undercuts(q.burden, "open") })), declared: DECLARED.scheme };
}

/** the type of the argument by its structure: a span that would explain the two sides, while the sides do not entail it, is abductive */
export function typeOf({ ends, bridges }) {
  const [a, c] = ends, b = bridges[0]?.through ?? "b";
  const span = { atom: `span:${a}:${c}` }, left = { atom: `tie:${a}:${b}` }, right = { atom: `tie:${b}:${c}` };
  // the span would explain the sides: declared as "if the span holds, each side is what the readings show". The sides do not entail the span, which is what makes it abductive and not a proof.
  const background = [{ or: [{ not: span }, left] }, { or: [{ not: span }, right] }];
  try { return { type: classify({ premises: [left, right], conclusion: span, background }) }; } catch (e) { return { gap: "type_unclassified", detail: String(e?.message ?? e).slice(0, 120) }; }
}

/** reasonOf(pair, { ties, scheme }) → every face above for one unmade span */
export function reasonOf(pair, { ties = null, scheme = "CAUSE_TO_EFFECT" } = {}) {
  const same = sameOf(pair.ends, ties), licence = licenceOf(pair);
  const rivals = pair.bridges.map(({ through }) => rivalOf({ ends: pair.ends, bridge: through }));
  return { ends: pair.ends, same, licence, rivals, ask: askOf({ scheme }), ...typeOf(pair), gaps: [...GAPS] };
}
