// janus/native/organs/without-it.mjs — WHAT RESTED ON A THING, WHEN THE THING IS SUPPOSED AWAY. (The owner, 2026-12-30, of "What would have happened if Kepler had not met Tycho?": "things happened because people met;
// if they had not met, those things MAY not have happened".) told-causes.mjs answers this for a cause somebody told with "because". Here nobody said "because": it is told only that a thing was done by, to or with the two,
// and that is less. Each doing told is worked as E = the supposed thing OR something else, U, unknown, at both ends of U (causal-model.js):
//   falls    it is the very doing that is supposed away
//   stands   it was over before the supposed thing was (both dated), or something else is told to have brought it about
//   may      the two ends differ: it may not have happened. Nothing told settles it
// Never "would not have" for what merely rested on it. DECLARED: that a doing told of both rests on their having met is assumed, as is the form of the model; years are compared, nothing finer.
import { makeModel, counterfactual } from "./causal-model.js";
const lo = (s) => String(s ?? "").normalize("NFC").toLowerCase();
/** withoutIt({ supposed: { verb, year? }, doing: { verb, year?, otherCause? } }) → { verdict: "falls" | "stands" | "may", rule, ends? } */
export function withoutIt({ supposed, doing }) {
  if (!supposed?.verb || !doing?.verb) throw new Error("what is supposed away, and what was done, are each named by their doing");
  if (lo(doing.verb) === lo(supposed.verb)) return { verdict: "falls", rule: "it_is_what_is_supposed_away" };
  if (Number.isInteger(supposed.year) && Number.isInteger(doing.year) && doing.year < supposed.year) return { verdict: "stands", rule: "over_before_it" };
  const other = !!doing.otherCause, ends = [[0n, 1n], [1n, 1n]].map((p) => { const [n, d] = counterfactual(makeModel({ exogenous: { W: [1n, 1n], U: p }, endogenous: [{ name: "B", parents: ["W"], f: (v) => v.W }, { name: "E", parents: ["B", "U"], f: (v) => v.B || v.U || other }] }), { evidence: { B: 1, E: 1 }, do: { B: 0 }, event: { E: 1 } }).value; return n === 0n ? 0 : n === d ? 1 : null; });
  return ends[0] === 1 && ends[1] === 1 ? { verdict: "stands", rule: "another_cause_is_told", ends } : { verdict: "may", rule: "other_causes_not_told", ends };
}
