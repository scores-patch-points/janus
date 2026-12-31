// asked-again.test.mjs — a question left open is asked again when its asker tells something more, and never written twice. The records are written by hand; no reader is run.
import { test } from "node:test"; import assert from "node:assert/strict"; import { answer } from "./follows.mjs";
const needs = { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB was not given" };
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, markers: [], feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const IS = (key) => ({ key: `c${key}`, lemma: "be", upos: "AUX", rel: "cop", attachedTo: key, feats: [{ name: "Tense", value: "Pres" }, { name: "VerbForm", value: "Fin" }] }), EVERY = (key) => ({ key: `d${key}`, lemma: "every", upos: "DET", rel: "det", attachedTo: key, feats: [{ name: "PronType", value: "Tot" }] });
const says = (what, whom, every = false) => ({ nodes: [n("p", what, what === "dog" ? "NOUN" : "ADJ"), n("s", whom, every ? "NOUN" : "PROPN", { Number: "Sing" })], markers: [IS("p"), ...(every ? [EVERY("s")] : [])], arcs: [{ from: null, to: "p", rel: "root" }, { from: "p", to: "s", rel: "nsubj", karaka: "kartṛ" }] });
function log() {
  const all = []; let k = 0; const P = { entries: () => [...all], hasKind: () => true, weave: (_, e) => { const x = { id: `e${++k}`, of: [], ...e }; all.push(x); return x; } };
  const say = (meaning, act = "statement", { source = "asker:t", language = "eng" } = {}) => { const o = P.weave(null, { kind: "observation", addr: `obs:${k}`, body: { source, language, records: [{ language, meaning, surface: { text: "", lines: [], keyOfId: {} } }] } });
    return P.weave(null, { kind: "clause", addr: `clause:${o.id}:0:0`, body: { source, language, observation: o.id, record: 0, relation: "root", polarity: "affirm", act, asserted: act === "statement", key: JSON.stringify([meaning.nodes.map((x) => x.lemma)]), gaps: [], meaning } }).id; };
  return { say, go: () => answer({}, { P }), of: (q) => all.filter((e) => ["inference", "unanswered"].includes(e.kind) && e.body.asked === q) };
}
test("open, then answered once what is told settles it", needs, async () => {
  const L = log(); L.say(says("dog", "Rex")); const q = L.say(says("loyal", "Rex"), "question"); await L.go(); assert.deepEqual(L.of(q).map((e) => [e.kind, e.body.verdict]), [["unanswered", "open"]]);
  await L.go(); assert.equal(L.of(q).length, 1, "nothing told since: nothing written");
  L.say(says("loyal", "dog", true)); await L.go(); const got = L.of(q); assert.deepEqual(got.map((e) => e.kind), ["unanswered", "inference"]); assert.equal(got[1].body.polarity, "affirm"); assert.equal(got[1].body.rests.length, 2);
  L.say(says("small", "Rex")); await L.go(); assert.equal(L.of(q).length, 2, "answered is answered");
});
test("FALSIFIER: what does not settle it, another's telling, and a talk gone on in another language leave it open and add nothing", needs, async () => {
  for (const [what, opts] of [[says("small", "dog", true), {}], [says("loyal", "dog", true), { source: "asker:other" }], [says("loyal", "dog", true), { language: "spa" }]]) {
    const L = log(); L.say(says("dog", "Rex")); const q = L.say(says("loyal", "Rex"), "question"); await L.go(); L.say(what, "statement", opts); await L.go(); assert.deepEqual(L.of(q).map((e) => e.kind), ["unanswered"]); }
});
