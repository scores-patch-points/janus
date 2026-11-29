// janus/native/organs/logical-pluralism.js — one argument judged by several consequence relations side by side, with their declared inclusion order.
// Giver: Stanford Encyclopedia of Philosophy, "Logical Pluralism" (sep:logical-pluralism), §1 "Case-Based Logical Pluralism" (Beall and Restall:
// an argument is valid iff in every case where the premises are true the conclusion is true, and the cases may be taken more than one way).
//
// The cases, one per logic (each answered by its organ):
//   classical       complete consistent valuations                      ./many-valued.js  entails("classical")
//   K3              valuations that may leave a gap (N)                  ./many-valued.js  entails("K3")
//   LP              valuations that may hold a glut (B)                  ./many-valued.js  entails("LP")
//   FDE             gaps and gluts                                       ./many-valued.js  entails("FDE")
//   intuitionistic  constructions: the G4ip calculus, Kripke stages      ./intuitionistic.js  prove
//   relevant        points of the M0 matrix (premises conjoined -> conclusion must be designated everywhere)   ./relevance-logic.js  relevantEntails
// A formula is { atom } | { not } | { and } | { or } | { imp }. The four many-valued logics have no implication of their own: imp is read there as the
// material conditional not A or B (declared, the usual K3 and LP conditional); intuitionistic and relevant read imp as their own arrow.
// INCLUSIONS (theorems of the literature, re-checked by the test on seeded arguments): FDE in K3, FDE in LP, K3 in classical, LP in classical,
//   intuitionistic in classical, relevant in classical (M0's {-1,+1} is the two-element Boolean algebra); and FDE in relevant on first-degree arguments
//   with at least one premise (a tautological entailment is a theorem of R, and M0 verifies R); there the two coincide on every seeded argument (no gap).
// What it is NOT: an argument that pluralism is true or that one logic is the right one; a verdict is relative to the logic named beside it.
// Not a reader of sentences: an argument is a structured object.
import { entails as mvEntails } from "./many-valued.js";
import { prove } from "./intuitionistic.js";
import { relevantEntails } from "./relevance-logic.js";

export const JUDGES = Object.freeze(["classical", "K3", "LP", "FDE", "intuitionistic", "relevant"]);
const SHAPE = "logical-pluralism: a formula is { atom } | { not } | { and } | { or } | { imp }";
/** material(f): imp read as not A or B, for the logics with no arrow of their own */
export function material(f) {
  if (f === null || typeof f !== "object") throw new TypeError(SHAPE);
  if (f.atom !== undefined) return f;
  if (f.not) return { not: material(f.not) };
  if (f.and) return { and: [material(f.and[0]), material(f.and[1])] };
  if (f.or) return { or: [material(f.or[0]), material(f.or[1])] };
  if (f.imp) return { or: [{ not: material(f.imp[0]) }, material(f.imp[1])] };
  throw new TypeError(SHAPE);
}
const hasImp = (f) => !!f.imp || (f.not ? hasImp(f.not) : f.and || f.or ? hasImp((f.and || f.or)[0]) || hasImp((f.and || f.or)[1]) : false);
export const firstDegree = ({ premises, conclusion }) => ![...premises, conclusion].some(hasImp);
/** judgeWith(logic, argument) -> boolean */
export function judgeWith(logic, { premises, conclusion }) {
  if (["classical", "K3", "LP", "FDE"].includes(logic)) return mvEntails(logic, premises.map(material), material(conclusion)).valid;
  if (logic === "intuitionistic") return prove(premises, conclusion);
  if (logic === "relevant") return relevantEntails(premises, conclusion).valid;
  throw new TypeError("logical-pluralism: a judge is one of " + JUDGES.join(", "));
}
/** judge(argument) -> { classical, K3, LP, FDE, intuitionistic, relevant } */
export function judge(argument) {
  return Object.fromEntries(JUDGES.map((l) => [l, judgeWith(l, argument)]));
}
/** the declared inclusions: [narrower, wider, scope]; every argument valid in the narrower is valid in the wider */
export const INCLUSIONS = Object.freeze([
  ["FDE", "K3", "all"], ["FDE", "LP", "all"], ["K3", "classical", "all"], ["LP", "classical", "all"],
  ["intuitionistic", "classical", "all"], ["relevant", "classical", "all"], ["FDE", "relevant", "first-degree, at least one premise"],
]);
export const inScope = (scope, argument) => scope === "all" || (firstDegree(argument) && argument.premises.length > 0);
/** inclusionViolations(argument) -> the declared inclusions this argument breaks (none, if the organs and the theorems agree) */
export function inclusionViolations(argument, verdicts = judge(argument)) {
  return INCLUSIONS.filter(([n, w, s]) => inScope(s, argument) && verdicts[n] && !verdicts[w]).map(([n, w]) => `${n} valid, ${w} not`);
}
