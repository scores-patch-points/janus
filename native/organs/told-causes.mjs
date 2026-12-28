// janus/native/organs/told-causes.mjs — WHAT WOULD HAVE BEEN, FROM A CAUSE SOMEONE TOLD. A telling whose reading hangs a finite clause on its main one as cause (kāraka hetu) is that speaker's claim
// that the one brought about the other. A question that supposes that cause had not been ("would X have happened if Y had not?") is handed to causal-model.js as abduction, action, prediction.
// What else could bring the effect about was not told, so it is one unknown cause U, and the model is worked at both ends of what U may be. Where the two ends differ, the answer is not known.
// DECLARED: the form of the model (effect = the told cause OR something else) is assumed, not told. A doing is the same when its dictionary form and that of the one it is said of are the same;
// time and mood are not compared. A supposition that is not the plain denial of the told cause ("clear" for "not blocked") is not taken for it.
import { makeModel, counterfactual } from "./causal-model.js";
const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").normalize("NFC").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;

function graph(m) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), kids = (k) => m.arcs.filter((a) => a.from === k && node.has(a.to)), marks = (k) => (m.markers ?? []).filter((x) => x.attachedTo === k);
  return { node, kids, marks, head: m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key ?? null };
}
/** what is done, to or by whom, and whether denied: the three things two clauses are compared on */
function doing(g, k, denied) {
  const s = g.kids(k).find((a) => a.karaka === "kartṛ" || base(a.rel) === "nsubj" || a.rel === "nsubj:pass");
  return { verb: lo(g.node.get(k)?.lemma), one: s ? lo(g.node.get(s.to).lemma) : null, neg: denied(k) }; // whether a clause denies was settled where it was marked off (clauses.mjs)
}
const hung = (g, k, cues, sense) => g.kids(k).filter((a) => base(a.rel) === "advcl" && g.marks(a.to).some((x) => base(x.rel) === "mark" && (cues?.connectives?.get(lo(x.lemma)) ?? []).join() === sense));

/** linksOfTold(told: [{ id, meaning, denied(head) }], cues) → [{ id, cause, effect }] */
export function linksOfTold(told, cues) {
  return told.flatMap(({ id, meaning, denied }) => { const g = graph(meaning); if (!g.head) return []; return hung(g, g.head, cues, "cause").map((a) => ({ id, cause: doing(g, a.to, denied), effect: doing(g, g.head, denied) })); });
}

/** withoutTheCause({ meaning, told, cues }) → null (not such a question) | { gap, rests } */
export function withoutTheCause({ meaning, denied, told, cues }) {
  if (!meaning) return null;
  const q = graph(meaning), ifs = q.head ? hung(q, q.head, cues, "condition") : []; if (ifs.length !== 1) return null;
  const effect = doing(q, q.head, denied), supposed = doing(q, ifs[0].to, denied), links = linksOfTold(told, cues).filter((l) => l.effect.verb === effect.verb && l.effect.one === effect.one && !l.effect.neg);
  const same = links.filter((l) => l.cause.one === supposed.one), rests = [...new Set(same.map((l) => l.id))];
  if (!same.length) return null; // the supposition is of something else: not this organ's
  if (!same.some((l) => l.cause.verb === supposed.verb && l.cause.neg !== supposed.neg)) return { gap: "supposed_is_not_shown_to_deny_the_told_cause", rests };
  // the two ends of the unknown: nothing else brings it about, or something else surely does
  const ends = [[0n, 1n], [1n, 1n]].map((p) => counterfactual(makeModel({ exogenous: { W: [1n, 1n], U: p }, endogenous: [{ name: "B", parents: ["W"], f: (v) => v.W }, { name: "E", parents: ["B", "U"], f: (v) => v.B || v.U }] }) /* the cause is a variable with an equation: an intervention on a background one is ignored by causal-model.js */, { evidence: { B: 1, E: 1 }, do: { B: 0 }, event: { E: 1 } }).value);
  const fixed = ends[0][0] * ends[1][1] === ends[1][0] * ends[0][1];
  return { gap: fixed ? "settled_without_the_cause" : "other_causes_not_told", rests };
}
