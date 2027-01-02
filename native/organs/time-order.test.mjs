// Which of two came first: "before" and "after" are one order from its two ends, "first" and "last" its ends (follows.mjs). Which way a word goes is marked by the reader (`time_order` on its record: { doing, at, way, than, words });
// here the marks are made by hand, as the reader makes them (its own time-order test holds each word and shape below to its mark), and no word of order is known to janus. The words are left in the meanings to show they are not looked at.
import test from "node:test"; import assert from "node:assert/strict"; import { formOf, follows } from "./follows.mjs";
const feats = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
const W = (key, lemma, upos, f = {}) => ({ key, lemma, upos, feats: feats(f), markers: [] }), M = (attachedTo, lemma, rel, upos) => ({ key: `${attachedTo}~${lemma}`, attachedTo, lemma, rel, upos, feats: [] }), A = (from, to, rel, karaka = null) => ({ from, to, rel, karaka, panini: karaka });
const who = W("a", "who", "PRON", { PronType: "Int" }), past = { Tense: "Past", VerbForm: "Fin" }, mark = (way, at, than = null, words = []) => [{ doing: "v", at, way, than, words }];
const read = (doer, rest, order) => formOf({ nodes: [W("v", "sleep", "VERB", past), typeof doer === "string" ? W("a", doer, "PROPN") : doer, ...(rest.nodes ?? [])], markers: rest.markers ?? [], arcs: [A(null, "v", "root"), A("v", "a", "nsubj", "kartṛ"), ...(rest.arcs ?? [])] }, { order });
const clause = (doer, rest = {}, order = null) => { const f = read(doer, rest, order); assert.ok(f.form, JSON.stringify(f)); return f.form; };
const between = (w, b) => ({ nodes: [W("b", b, "PROPN")], markers: [M("b", w, "case", "ADP")], arcs: [A("v", "b", "obl", "adhikaraṇa")] });
const tie = (a, w, way, b) => clause(a, between(w, b), way && mark(way, "b", "b")), end = (a, w, way) => clause(a, { nodes: [W("e", w, "ADV")], arcs: [A("v", "e", "advmod")] }, mark(way, "e", null, ["e"]));
const before = (a, b) => tie(a, "before", "earlier", b), after = (a, b) => tie(a, "after", "later", b), first = (a) => end(a, "first", "first"), last = (a) => end(a, "last", "last");
/** "antes que Eva": the word of order an adverb of the doing, the other one hung on it */
const tieByAdverb = (a, w, join, way, b) => clause(a, { nodes: [W("t", w, "ADV"), W("b", b, "PROPN")], markers: [M("b", join, "mark", "SCONJ")], arcs: [A("v", "t", "advmod"), A("t", "b", "obl")] }, mark(way, "t", "b", ["t"]));
const P = (...forms) => forms.map((form, i) => ({ id: `p${i}`, form })), names = (r) => (r.fillers ?? []).map((f) => f.who);

test("before carries over, after is before turned round, and first and last are the two ends", () => {
  const told = P(before("dan", "eve"), after("fay", "eve"), before("gus", "dan"));
  assert.equal(follows(told, before("gus", "fay")).verdict, "follows"); assert.equal(follows(told, after("fay", "gus")).verdict, "follows");
  assert.equal(follows(told, before("fay", "gus")).verdict, "denied"); assert.equal(follows(told, after("dan", "fay")).verdict, "denied");
  assert.deepEqual(names(follows(told, first(who))), ["gus"]); assert.deepEqual(names(follows(told, last(who))), ["fay"]);
});
test("told in one language and asked in another: the marks are the same", () => {
  const told = P(tie("dan", "vor", "earlier", "eve"), tie("fay", "nach", "later", "eve"));
  assert.deepEqual(names(follows(told, end(who, "zuerst", "first"))), ["dan"]); assert.deepEqual(names(follows(told, end(who, "primero", "first"))), ["dan"]); assert.equal(follows(told, tieByAdverb("dan", "antes", "que", "earlier", "fay")).verdict, "follows");
});
test("what was not told stays open", () => {
  const two = P(before("dan", "eve"), before("fay", "eve"));
  assert.equal(follows(two, first(who)).verdict, "open", "FALSIFIER: which of the two was first was not told"); assert.equal(follows(two, before("dan", "fay")).verdict, "open");
  assert.equal(follows(P(before("dan", "eve")), clause("eve")).verdict, "open", "FALSIFIER: that Eve slept was not said");
  assert.equal(follows(P(tie("dan", "beside", null, "eve")), before("dan", "eve")).verdict, "open", "a word the reader marks with no order is none");
  assert.equal(follows(P(before("dan", "eve")), clause("dan")).verdict, "follows", "that Dan slept was said");
});
test("tellings that go round cannot all be true", () => assert.equal(follows(P(before("dan", "eve"), before("eve", "dan")), before("dan", "eve")).verdict, "clash"));
test("the words the order was read from are named, so an answer is not held for want of a telling that says \"last\" or \"antes\"", () => {
  assert.deepEqual(last(who).byOrder, ["e"]); assert.deepEqual(tieByAdverb("dan", "antes", "que", "earlier", "fay").byOrder, ["t"]); assert.deepEqual(before("dan", "eve").byOrder, [], "the case word is no word of its own");
});
test("a word that only makes it a question is no part of what is asked", () => {
  const b = between("avant", "eve"), q = clause("dan", { nodes: [...b.nodes, W("e", "est-ce que", "PART", { PartType: "Int" }), W("c", "ce", "PART")], markers: b.markers, arcs: [...b.arcs, A("v", "e", "discourse"), A("e", "c", "fixed")] }, mark("earlier", "b", "b"));
  assert.equal(follows(P(tie("dan", "avant", "earlier", "eve")), q).verdict, "follows"); assert.equal(follows(P(tie("eve", "avant", "earlier", "dan")), q).verdict, "denied");
});
test("only the reader's mark is gone by: with none, a word of order is a word like any other; one that does not tell which way says so; one on another doing is not this one's", () => {
  assert.equal(clause("dan", between("before", "eve")).order, undefined); assert.equal(read("dan", between("before", "eve"), mark(null, "b", "b")).gap, "which_came_first_is_not_told");
  assert.equal(clause("dan", between("before", "eve"), [{ doing: "w", at: "b", way: "earlier", than: "b", words: [] }]).order, undefined);
});
test("the order is not of language: events from a clock, told by their timestamps, go through the same reasoning with no word and no meaning tree", () => {
  // three machines, each hearing some of the events: what each saw is an order between neighbours by its own clock; the events are numbers
  const seen = [[[7, 1767000000120], [3, 1767000000450]], [[3, 1767000001000], [9, 1767000001007], [4, 1767000002500]]], told = [];
  for (const log of seen) for (let i = 1; i < log.length; i++) { const [[a, at], [b, bt]] = [log[i], log[i - 1]]; told.push({ one: a, order: "clock", than: b, turned: at > bt, deny: false }); }
  const T = P(...told), asked = (one, than, turned = false) => follows(T, { one, order: "clock", than, turned, deny: false }), all = { who: true, order: "clock", most: true, deny: false };
  assert.equal(asked(7, 4).verdict, "follows", "no machine saw both"); assert.equal(asked(4, 7).verdict, "denied"); assert.equal(asked(4, 7, true).verdict, "follows"); assert.equal(asked(7, 4).used.length, 3, "it rests on the three ties between them");
  assert.deepEqual(names(follows(T, all)), [7]); assert.deepEqual(names(follows(T, { ...all, turned: true })), [4]);
  assert.equal(follows(T.slice(1), all).fillers[0].who, 3); assert.equal(follows(P(told[0], told[2]), { one: 7, order: "clock", than: 4, deny: false }).verdict, "open", "FALSIFIER: with one tie gone nothing joins the two");
  assert.equal(follows(P(...told, { one: 4, order: "clock", than: 7, deny: false }), { one: 7, order: "clock", than: 3, deny: false }).verdict, "clash", "a clock that runs back is found out");
});

test("an order said of what is no name and no definite thing is not dropped: the saying is not read, and says so", () => {
  for (const [doer, more] of [[W("a", "claro", "ADJ"), {}], [W("a", "dog", "NOUN", { Number: "Plur" }), {}], [W("a", "dog", "NOUN"), {}]]) { const r = read(doer, { ...between("before", "eve"), ...more }, mark("earlier", "b", "b")); assert.equal(r.gap, "an_order_said_of_no_one_named", JSON.stringify(r)); assert.equal(r.word, doer.lemma); }
  assert.ok(read(W("a", "dog", "NOUN", { Number: "Plur" }), between("before", "eve"), null).form, "with no order marked it is read as before");
});

// ON THE LOG: the marks stand on the reader's record and reach the reasoning by the record alone. Needs PHAROS_LIB.
const LOG = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needsLog = { skip: LOG ? false : "PHAROS_LIB was not given" };
test("the marks are taken off the reader's record on the log; the same talk without them is not answered", needsLog, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { segment } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs"), { cueTable } = await import("./reasoning-flow.js");
  const cues = cueTable(JSON.parse(fs.readFileSync(new URL("../data/reasoning-cues-eng.json", import.meta.url), "utf8")));
  const N_ = (x) => W("a", x, "PROPN"), two = [[N_("dan"), "before", "earlier", "eve"], [N_("eve"), "before", "earlier", "fay"]], run = async (marked, told = two) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-order-")), k = LOG.open("reading", { dir, writer: "khora" }), j = LOG.open("reading", { dir, writer: "janus" }); let n = 0;
    LOG.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } }); LOG.weave(j, { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
    const say = (doer, rest, order, act) => { const nodes = [W("v", "sleep", "VERB", { ...past, Mood: "Ind" }), doer, ...rest.nodes]; LOG.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n}`, body: { source: "a", act, language: "eng", gaps: [], records: [{ language: "eng", surface: { text: `s${n++}`, keyOfId: Object.fromEntries(nodes.map((x, i) => [i + 1, x.key])), lines: nodes.map((x, i) => `${i + 1}\t${x.lemma}`) },
      meaning: { nodes, markers: rest.markers ?? [], arcs: [A(null, "v", "root"), A("v", "a", "nsubj", "kartṛ"), ...rest.arcs] }, ...(marked ? { time_order: order } : {}) }] } }); };
    for (const [doer, w, way, b] of told) say(doer, between(w, b), mark(way, "b", "b"), "statement"); say(who, { nodes: [W("e", "first", "ADV")], arcs: [A("v", "e", "advmod")] }, mark("first", "e", null, ["e"]), "question");
    segment(j); await answer(j, { P: LOG, cues }); const got = LOG.entries(j).findLast((e) => e.kind === "inference" || e.kind === "unanswered"); fs.rmSync(dir, { recursive: true, force: true }); return got; };
  const got = await run(true); assert.equal(got.kind, "inference", JSON.stringify(got.body)); assert.deepEqual(got.body.fillers.map((f) => f.who), ["dan"]);
  assert.equal((await run(false)).kind, "unanswered");
  // "Clara slept before Marta. Emil slept after Marta. Who slept first?", with Clara read as an adjective: Marta was given, the first telling having lost its order without a word
  const emil = [N_("emil"), "after", "later", "marta"], lost = await run(true, [[W("a", "claro", "ADJ"), "before", "earlier", "marta"], emil]); assert.equal(lost.kind, "unanswered", JSON.stringify(lost.body.fillers)); assert.ok(lost.body.gaps.some((g) => g.gap === "not_understood_whole"), "the telling that was not read holds the answer");
  assert.deepEqual((await run(true, [[N_("clara"), "before", "earlier", "marta"], emil])).body.fillers.map((f) => f.who), ["clara"], "read as a name, she is the first");
});

test("one thing with nothing on it that says which is one in an order, and the same word said as a name is the same one; a kind is still refused", () => {
  const thing = (w, f = { Number: "Sing" }) => W("a", w, "NOUN", f), told = P(clause(thing("greta"), between("before", "alba"), mark("earlier", "b", "b")), before("alba", "ines"));
  assert.equal(follows(told, before("greta", "ines")).verdict, "follows"); assert.deepEqual(names(follows(told, first(who))), ["greta"]);
  assert.equal(read(thing("dogs", { Number: "Plur" }), between("before", "alba"), mark("earlier", "b", "b")).gap, "an_order_said_of_no_one_named");
  const owned = formOf({ nodes: [W("v", "sleep", "VERB", past), thing("dog"), W("o", "ana", "PROPN"), W("b", "alba", "PROPN")], markers: [M("b", "before", "case", "ADP")], arcs: [A(null, "v", "root"), A("v", "a", "nsubj", "kartṛ"), A("a", "o", "nmod"), A("v", "b", "obl", "adhikaraṇa")] }, { order: mark("earlier", "b", "b") }); assert.equal(owned.gap, "an_order_said_of_no_one_named", "a word hung on it: not looked at here");
});
test("the one an order is tied to, hung on the doing beside the word of order (\"depois de Oscar\" as some readings give it), is part of the order and no other place of the doing", () => {
  const beside = (a, w, way, b) => clause(a, { nodes: [W("t", w, "ADV"), W("b", b, "PROPN")], markers: [M("b", "de", "case", "ADP")], arcs: [A("v", "t", "advmod"), A("v", "b", "obl", "apādāna")] }, mark(way, "t", "b", ["t"]));
  assert.equal(follows(P(beside("irma", "depois", "later", "oscar"), before("irma", "helena")), before("oscar", "helena")).verdict, "follows");
});

test("a word hung on the doing that the reader names as saying only the order (\"het\" of \"het eerst\") is no other place of the doing", () => {
  const asked = clause(who, { nodes: [W("e", "eerst", "ADJ"), W("h", "het", "DET")], arcs: [A("v", "e", "xcomp"), A("v", "h", "fixed", "samāsa")] }, mark("first", "e", null, ["e", "h"]));
  assert.deepEqual(names(follows(P(before("mona", "tariq")), asked)), ["mona"]);
});

