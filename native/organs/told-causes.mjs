// janus/native/organs/told-causes.mjs — WHAT WOULD HAVE BEEN, FROM A CAUSE SOMEONE TOLD. A telling whose reading hangs a finite clause on its main one as cause (kāraka hetu) is that speaker's claim
// that the one brought about the other. A question that supposes that cause had not been ("would X have happened if Y had not?") is handed to causal-model.js as abduction, action, prediction.
// The cause supposed present answers by the told link itself. What else could bring the effect about was not told, so for a denied cause it is one unknown cause U, worked at both ends; where the ends differ, the answer is not known.
// A telling that hangs a clause by a temporal connective ("after") says only order, not cause, and is answered as that. An unrelated effect, or a different thing supposed, is answered as not told.
// DECLARED: the form of the model (effect = the told cause OR something else) is assumed, not told. A doing is the same when its dictionary form and that of the one it is said of are the same;
// time and mood are not compared. A supposition that is neither the cause nor its denial ("clear" for "not blocked") is not taken for either.
import { makeModel, counterfactual } from "./causal-model.js";
const base = (r) => String(r ?? "").split(":")[0], lo = (s) => String(s ?? "").normalize("NFC").toLowerCase(), feat = (x, n) => x?.feats?.find((f) => f.name === n)?.value ?? null;
const sensesOf = (cues, x) => cues?.connectives?.get(lo(x.lemma)) ?? [], one = (a) => [...new Set(a)].sort().join();

function graph(m) {
  const node = new Map(m.nodes.map((n) => [n.key, n])), kids = (k) => m.arcs.filter((a) => a.from === k && node.has(a.to)), marks = (k) => (m.markers ?? []).filter((x) => x.attachedTo === k);
  return { node, kids, marks, head: m.nodes.find((n) => !m.arcs.some((a) => a.to === n.key && node.has(a.from)))?.key ?? null };
}
/** what is done, to or by whom, and whether denied: the three things two clauses are compared on */
function doing(g, k, denied) {
  const s = g.kids(k).find((a) => a.karaka === "kartṛ" || base(a.rel) === "nsubj" || a.rel === "nsubj:pass");
  return { verb: lo(g.node.get(k)?.lemma), one: s ? lo(g.node.get(s.to).lemma) : null, neg: denied(k) }; // whether a clause denies was settled where it was marked off (clauses.mjs)
}
const hung = (g, k, cues, sense) => g.kids(k).filter((a) => base(a.rel) === "advcl" && g.marks(a.to).some((x) => base(x.rel) === "mark" && one(sensesOf(cues, x)) === sense));
const conditionals = (g, k, cues) => g.kids(k).flatMap((a) => { const s = g.marks(a.to).filter((x) => base(x.rel) === "mark").map((x) => one(sensesOf(cues, x))); return s.includes("condition") && !s.includes("condition_negative") ? [{ arc: a, neg: false }] : s.includes("condition_negative") && !s.includes("condition") ? [{ arc: a, neg: true }] : []; });
const linksBy = (told, cues, sense) => told.flatMap(({ id, meaning, denied }) => { const g = graph(meaning); if (!g.head) return []; return hung(g, g.head, cues, sense).map((a) => ({ id, cause: doing(g, a.to, denied), effect: doing(g, g.head, denied) })); });
const sameEffect = (l, effect) => l.effect.verb === effect.verb && l.effect.one === effect.one && !l.effect.neg;
const sameDoing = (a, b) => a.verb === b.verb && a.one === b.one;
const restsOf = (ls) => [...new Set(ls.map((l) => l.id))];

/** linksOfTold(told: [{ id, meaning, denied(head) }], cues) → [{ id, cause, effect }] */
export function linksOfTold(told, cues) { return linksBy(told, cues, "cause"); }

/** whereTheyDiffer({ meaning, told }) → null | { gap: "no_case_without_it", with: [ids] } | { gap: "nothing_told_differs", ... } | { differ: { with, without }, same, rests }
 *  WHY IT HAPPENED, WHEN NO REASON WAS TOLD: what was told of the ones it happened to is set beside what was told of the ones it did not (Mill, A System of Logic, III.viii, the method of difference: where an
 *  instance in which the thing occurs and one in which it does not have every circumstance in common save one, that one is the cause or an indispensable part of it). It gives no cause. What it gives is what the
 *  tellings show to differ, which is what a test would change by itself, and what they show to be the same; a circumstance told of one side alone may be true of the other and only not said.
 *  told: toldFrom's (open-place.mjs). An instance is a telling of the asked doing of the same kind of thing; a telling with the doing denied is one it did not happen to ("the plants in the window did not die").
 *  A circumstance is what singles the thing out ("in the window"), what goes with the doing, or another telling of the very same thing ("the plants in the window had water"). DECLARED: two descriptions are of the
 *  same thing when their words are the same; that the opposite of a doing may be said by another word ("lived") is not known here. */
export function whereTheyDiffer({ meaning, told }) {
  const q = graph(meaning); if (!q.head) return null; const e = doing(q, q.head, () => false); if (!e.one || !q.kids(q.head).some((a) => a.karaka === "hetu" && String(feat(q.node.get(a.to), "PronType") ?? "").split(",").some((v) => v === "Int" || v === "Rel"))) return null;
  const subject = (g, k) => g.kids(k).find((a) => a.karaka === "kartṛ" || base(a.rel) === "nsubj")?.to ?? null, under = (g, k, s = new Set()) => { s.add(k); for (const a of g.kids(k)) if (!s.has(a.to)) under(g, a.to, s); return s; };
  // "Both had water": said of every one of those told of. The word is a total one (PronType=Tot) and either stands where the one it is said of would, or that place is empty and it hangs on the doing
  const everyOne = (g, k, s) => { const tot = (n) => feat(n, "PronType") === "Tot", on = [...g.kids(k).map((a) => g.node.get(a.to)), ...g.marks(k)]; return s ? tot(g.node.get(s)) : on.some(tot); };
  const all = told.filter((t) => t.main && t.asserted).map((t) => { const g = graph(t.meaning), s = subject(g, t.key); return { t, g, s, all: everyOne(g, t.key, s), thing: s ? lo(t.words([...under(g, s)])) : null, neg: (t.all.get(t.key)?.polarity ?? "affirm") === "deny", verb: lo(g.node.get(t.key)?.lemma), one: s ? lo(g.node.get(s).lemma) : null }; });
  const hit = all.filter((x) => x.verb === e.verb && x.one === e.one), yes = hit.filter((x) => !x.neg), denied = hit.filter((x) => x.neg); if (!yes.length) return null;
  // none was told of as spared: others of the same kind, of which something else was told and never this, are TAKEN for spared, and it is said that they were taken so ("the plants near the window grew")
  const others = denied.length ? [] : all.filter((x) => x.one === e.one && x.thing && !yes.some((y) => y.thing === x.thing) && x.g.kids(x.s).length), no = denied.length ? denied : others; if (!no.length) return { gap: "no_case_without_it", with: yes.map((x) => x.t.id) };
  const traits = (cases) => { const out = new Map(), put = (w, id) => { const k = lo(w); if (w && !out.has(k)) out.set(k, { words: w, id }); };
    for (const x of cases) { for (const a of x.g.kids(x.s)) if (x.g.node.get(a.to).upos !== "PUNCT") put(x.t.words([...under(x.g, a.to)]), x.t.id); for (const a of x.g.kids(x.t.key)) if (["obl", "advcl"].includes(base(a.rel))) put(x.t.words([...under(x.g, a.to)]), x.t.id);
      for (const y of all) if (((y.thing === x.thing && y.thing) || y.all) && !hit.includes(y) && !(others.includes(y) && !y.g.kids(y.t.key).some((a) => a.to !== y.s && y.g.node.get(a.to).upos !== "PUNCT"))) { const drop = y.s ? under(y.g, y.s) : new Set(y.g.kids(y.t.key).filter((a) => feat(y.g.node.get(a.to), "PronType") === "Tot").map((a) => a.to)); put(y.t.words([...under(y.g, y.t.key)].filter((k) => !drop.has(k))), y.t.id); } } return out; };
  const A = traits(yes), B = traits(no), only = (p, r) => [...p].filter(([k]) => !r.has(k)).map(([, v]) => v), a = only(A, B), b = only(B, A), rests = [...new Set([...yes, ...no].map((x) => x.t.id).concat([...a, ...b, ...A.values()].map((v) => v.id)))];
  const same = [...A].filter(([k]) => B.has(k)).map(([, v]) => v.words); return a.length || b.length ? { differ: { with: a.map((v) => v.words), without: b.map((v) => v.words) }, same, rests, ...(others.length ? { taken: others.map((x) => x.t.id) } : {}) } : { gap: "nothing_told_differs", same, rests };
}

/** testAsked(meaning, { answers }) → true when a saying asks HOW THE ASKER MIGHT TEST what was just spoken of ("How could I test that?"): an asking adverb, the asker the doer, a pointing word what it is done to, and a
 *  doing that is testing. DECLARED: "test" and "truth" are typed in, as the giver's English: a doing is testing when it is "test", or a verb one of whose definitions holds one of the two as a word ("check", "verify", "prove"). */
const TESTS = ["test", "truth"];
export function testAsked(m, { answers = null } = {}) {
  const g = m ? graph(m) : null, n = g?.node.get(g.head); if (!n || n.upos !== "VERB") return false; const at = g.kids(g.head).map((a) => ({ a, x: g.node.get(a.to) })), pron = (x, v) => x.upos === "PRON" && String(feat(x, "PronType") ?? "").split(",").includes(v);
  if (!at.some(({ x }) => x.upos === "ADV" && String(feat(x, "PronType") ?? "").split(",").includes("Int")) || !at.some(({ a, x }) => base(a.rel) === "nsubj" && pron(x, "Prs") && feat(x, "Person") === "1") || !at.some(({ a, x }) => base(a.rel) === "obj" && (pron(x, "Dem") || (pron(x, "Prs") && feat(x, "Person") === "3")))) return false;
  const v = lo(n.lemma); return TESTS.includes(v) || (answers?.get(v) ?? []).some((s) => s.pos === "verb" && (s.glosses ?? []).some((d) => lo(d).split(/[^\p{L}]+/u).some((w) => TESTS.includes(w)))); // regex-ok: a definition cut into its words, in any script
}
/** withoutTheCause({ meaning, denied, told, cues }) → null (not such a question) | { gap, rests } | { follows, rests } */
export function withoutTheCause({ meaning, denied, told, cues }) {
  if (!meaning) return null;
  const q = graph(meaning), conds = q.head ? conditionals(q, q.head, cues) : []; if (conds.length !== 1) return null;
  const effect = doing(q, q.head, denied), raw = doing(q, conds[0].arc.to, denied), supposed = { ...raw, neg: raw.neg !== conds[0].neg }, causal = linksBy(told, cues, "cause"), temporal = linksBy(told, cues, "temporal");
  if (!causal.length && !temporal.length) return null;
  const aboutEffect = causal.filter((l) => sameEffect(l, effect)), temporalEffect = temporal.filter((l) => sameEffect(l, effect));
  if (!aboutEffect.length) {
    if (temporalEffect.length) return { gap: "told_relation_is_temporal_not_cause", rests: restsOf(temporalEffect) };
    const byCause = causal.filter((l) => l.cause.one === supposed.one), use = byCause.length ? byCause : causal;
    return { gap: "effect_not_told_from_cause", rests: restsOf(use.length ? use : temporal) };
  }
  const bySubject = aboutEffect.filter((l) => l.cause.one === supposed.one), sound = bySubject.filter((l) => l.cause.verb === supposed.verb);
  if (!sound.length) {
    const timeOnly = temporalEffect.filter((l) => l.cause.one === supposed.one && l.cause.verb === supposed.verb);
    if (timeOnly.length) return { gap: "told_relation_is_temporal_not_cause", rests: restsOf(timeOnly) };
    return { gap: "supposed_cause_not_told_of_effect", rests: restsOf(bySubject.length ? bySubject : aboutEffect) };
  }
  const signs = new Set(sound.map((l) => l.cause.neg)); if (signs.size > 1) return { gap: "told_causes_pull_both_ways", rests: restsOf(sound) };
  const toldNeg = sound[0].cause.neg, causeTruth = supposed.neg === toldNeg ? 1 : 0, other = aboutEffect.some((l) => !(sameDoing(l.cause, supposed) && l.cause.neg === toldNeg));
  const rests = restsOf(causeTruth === 1 ? sound : aboutEffect);
  // the two ends of the unknown: nothing else brings it about, or something else surely does
  const ends = [[0n, 1n], [1n, 1n]].map((p) => counterfactual(makeModel({ exogenous: { W: [1n, 1n], U: p }, endogenous: [{ name: "B", parents: ["W"], f: (v) => v.W }, { name: "E", parents: ["B", "U"], f: (v) => v.B || v.U || other }] }) /* the cause is a variable with an equation: an intervention on a background one is ignored by causal-model.js */, { evidence: { B: 1, E: 1 }, do: { B: causeTruth }, event: { E: effect.neg ? 0 : 1 } }).value);
  const fixed = ends[0][0] * ends[1][1] === ends[1][0] * ends[0][1];
  if (!fixed) return { gap: "other_causes_not_told", rests };
  const [num, den] = ends[0];
  if (num === 0n) return { follows: false, rests };
  if (num === den) return { follows: true, rests };
  return { gap: "other_causes_not_told", rests };
}
