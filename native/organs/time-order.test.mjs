// Which of two came first: "before" and "after" are one order from its two ends, "first" and "last" its ends (follows.mjs). Meanings are made by hand in the shapes the reader gave for real sentences; the table is the real one.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import { formOf, follows } from "./follows.mjs";
const T = JSON.parse(fs.readFileSync(new URL("../data/time-order.json", import.meta.url), "utf8")).languages, feats = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
const W = (key, lemma, upos, f = {}) => ({ key, lemma, upos, feats: feats(f), markers: [] }), M = (attachedTo, lemma, rel, upos) => ({ key: `${attachedTo}~${lemma}`, attachedTo, lemma, rel, upos, feats: [] }), A = (from, to, rel, karaka = null) => ({ from, to, rel, karaka, panini: karaka });
const cues = (l) => ({ times: { get: (w) => (Object.hasOwn(T[l], w) ? T[l][w] : null) } }), who = W("a", "who", "PRON", { PronType: "Int" }), past = { Tense: "Past", VerbForm: "Fin" };
const clause = (l, doer, rest, polarity) => { const f = formOf({ nodes: [W("v", "sleep", "VERB", past), typeof doer === "string" ? W("a", doer, "PROPN") : doer, ...(rest.nodes ?? [])], markers: rest.markers ?? [], arcs: [A(null, "v", "root"), A("v", "a", "nsubj", "kartṛ"), ...(rest.arcs ?? [])] }, { cues: cues(l), polarity }); assert.ok(f.form, JSON.stringify(f)); return f.form; };
const tie = (l, a, w, b) => clause(l, a, { nodes: [W("b", b, "PROPN")], markers: [M("b", w, "case", "ADP")], arcs: [A("v", "b", "obl", "adhikaraṇa")] }), end = (l, a, w) => clause(l, a, { nodes: [W("e", w, "ADV")], arcs: [A("v", "e", "advmod")] });
/** "antes que Eva": the word of order an adverb of the doing, the other one hung on it */
const tieByAdverb = (l, a, w, mark, b) => clause(l, a, { nodes: [W("t", w, "ADV"), W("b", b, "PROPN")], markers: [M("b", mark, "mark", "SCONJ")], arcs: [A("v", "t", "advmod"), A("t", "b", "obl")] });
const P = (...forms) => forms.map((form, i) => ({ id: `p${i}`, form })), names = (r) => (r.fillers ?? []).map((f) => f.who);

test("before carries over, after is before turned round, and first and last are the two ends", () => {
  const told = P(tie("eng", "dan", "before", "eve"), tie("eng", "fay", "after", "eve"), tie("eng", "gus", "before", "dan"));
  assert.equal(follows(told, tie("eng", "gus", "before", "fay")).verdict, "follows"); assert.equal(follows(told, tie("eng", "fay", "after", "gus")).verdict, "follows");
  assert.equal(follows(told, tie("eng", "fay", "before", "gus")).verdict, "denied"); assert.equal(follows(told, tie("eng", "dan", "after", "fay")).verdict, "denied");
  assert.deepEqual(names(follows(told, end("eng", who, "first"))), ["gus"]); assert.deepEqual(names(follows(told, end("eng", who, "last"))), ["fay"]);
});
test("told in one language and asked in another, by each language's own words", () => {
  const told = P(tie("deu", "dan", "vor", "eve"), tie("deu", "fay", "nach", "eve"));
  assert.deepEqual(names(follows(told, end("deu", who, "zuerst"))), ["dan"]); assert.deepEqual(names(follows(told, end("spa", who, "primero"))), ["dan"]); assert.equal(follows(told, tieByAdverb("spa", "dan", "antes", "que", "fay")).verdict, "follows");
});
test("what was not told stays open", () => {
  const two = P(tie("eng", "dan", "before", "eve"), tie("eng", "fay", "before", "eve"));
  assert.equal(follows(two, end("eng", who, "first")).verdict, "open", "FALSIFIER: which of the two was first was not told"); assert.equal(follows(two, tie("eng", "dan", "before", "fay")).verdict, "open");
  const eve = clause("eng", "eve", {}); assert.equal(follows(P(tie("eng", "dan", "before", "eve")), eve).verdict, "open", "FALSIFIER: that Eve slept was not said");
  assert.equal(follows(P(tie("eng", "dan", "beside", "eve")), tie("eng", "dan", "before", "eve")).verdict, "open", "a word of place is no word of order");
  assert.equal(follows(P(tie("eng", "dan", "before", "eve")), clause("eng", "dan", {})).verdict, "follows", "that Dan slept was said");
});
test("tellings that go round cannot all be true", () => assert.equal(follows(P(tie("eng", "dan", "before", "eve"), tie("eng", "eve", "before", "dan")), tie("eng", "dan", "before", "eve")).verdict, "clash"));
test("the table: read off the dictionary, one stray meaning does not make a word one of order, and none goes both ways", () => {
  for (const [l, w, v] of [["deu", "vor", "earlier"], ["deu", "nach", "later"], ["spa", "después de", "later"], ["fra", "avant", "earlier"], ["por", "antes", "earlier"], ["nld", "na", "later"], ["rus", "после", "later"]]) assert.ok(T[l][w]?.includes(v), `${l} ${w}`);
  assert.equal(T.deu["für"], undefined); for (const t of Object.values(T)) for (const v of Object.values(t)) assert.ok(!(v.includes("earlier") && v.includes("later")) && !(v.includes("first") && v.includes("last")));
});
test("the words the order was read from are named, so an answer is not held for want of a telling that says \"last\" or \"antes\"", () => {
  assert.deepEqual(end("eng", who, "last").byOrder, ["e"]); assert.deepEqual(tieByAdverb("spa", "dan", "antes", "que", "fay").byOrder, ["t"]); assert.deepEqual(tie("eng", "dan", "before", "eve").byOrder, [], "the case word is no word of its own");
});
test("a word that only makes it a question is no part of what is asked", () => {
  const q = clause("fra", "dan", { nodes: [W("b", "eve", "PROPN"), W("e", "est-ce que", "PART", { PartType: "Int" }), W("c", "ce", "PART")], markers: [M("b", "avant", "case", "ADP")], arcs: [A("v", "b", "obl", "adhikaraṇa"), A("v", "e", "discourse"), A("e", "c", "fixed")] });
  assert.equal(follows(P(tie("fra", "dan", "avant", "eve")), q).verdict, "follows"); assert.equal(follows(P(tie("fra", "eve", "avant", "dan")), q).verdict, "denied");
});
