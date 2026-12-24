// janus/native/organs/decision.js — expected-utility choice in exact rationals, no model, no reader. Imports only the exact-fraction helpers of bayes.js.
// Giver: Stanford Encyclopedia of Philosophy, "Decision Theory" §2.3 "The von Neumann and Morgenstern (vNM) representation theorem" and §3.1 "Savage's theory"
// (priors/reasoning-taxonomy.json, giver sep:decision-theory). The probabilities and the utilities are the CALLER's, declared: this organ does not elicit or
// calibrate either, and says which actions maximize expected utility given them.
import { frac, add, mul, cmp, eq, ZERO, ONE } from "./bayes.js";
const sum = (xs) => xs.reduce((a, x) => add(a, x), ZERO);

/** states: [{ id, p }] with p fractions summing to 1; actions: [{ id, u: { stateId: fraction } }] with a utility for every state. */
export function expectedUtilities({ states, actions }) {
  if (!Array.isArray(states) || !states.length || !Array.isArray(actions) || !actions.length) throw new TypeError("decision: states and actions are non-empty lists");
  for (const s of states) if (cmp(s.p, ZERO) < 0 || cmp(s.p, ONE) > 0) throw new RangeError("decision: a state probability is in [0, 1]");
  if (!eq(sum(states.map((s) => s.p)), ONE)) throw new RangeError("decision: the state probabilities must sum to 1");
  for (const a of actions) for (const s of states) if (!Array.isArray(a.u?.[s.id])) throw new TypeError(`decision: action ${a.id} has no utility for state ${s.id}`);
  const eu = Object.fromEntries(actions.map((a) => [a.id, sum(states.map((s) => mul(s.p, a.u[s.id])))]));
  let top = null; for (const a of actions) if (top === null || cmp(eu[a.id], top) > 0) top = eu[a.id];
  const maximal = actions.filter((a) => eq(eu[a.id], top)).map((a) => a.id);
  // strictly dominated: another action is strictly better in EVERY state
  const dominated = actions.filter((a) => actions.some((b) => b !== a && states.every((s) => cmp(b.u[s.id], a.u[s.id]) > 0))).map((a) => a.id);
  return { eu, maximal, dominated };
}
export { frac };
