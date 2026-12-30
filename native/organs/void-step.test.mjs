import test from "node:test"; import assert from "node:assert/strict";
import { develop, NO_STANDING } from "./void-step.mjs";
// made records, not of any language: the step reads roles and features only
const n = (key, feats = []) => ({ key, lemma: key, upos: "X", feats });
const rec = (nodes, arcs) => ({ meaning: { nodes, arcs: arcs.map(([from, to, karaka]) => ({ from, to, karaka })) }, surface: { keyOfId: Object.fromEntries(nodes.map((x, i) => [i + 1, x.key])) } });
const link = (doc, order, r, doing, slots) => { const at = (k) => `sha256:${doc}#s${order}t${r.meaning.nodes.findIndex((x) => x.key === k) + 1}`;
  return { id: `${doc}${order}${doing}`, addr: `link:${at(doing)}`, body: { doc, sentence: order, doing: { place: at(doing), alias_key: doing }, slots: slots.map(([k, karaka, referent]) => ({ karaka, referent, mention: `${at(k)}:written` })) } }; };
const told = (doc) => { const a = rec([n("close"), n("mill"), n("dry"), n("river")], [[null, "close"], ["close", "mill", "kartṛ"], ["close", "dry", "hetu"], ["dry", "river", "kartṛ"]]);
  const b = rec([n("dry"), n("river"), n("build"), n("dam")], [[null, "dry"], ["dry", "river", "kartṛ"], ["dry", "build", "hetu"], ["build", "dam", "karman"]]);
  return { records: [a, b], links: [link(doc, 0, a, "close", [["mill", "kartṛ", "M"]]), link(doc, 0, a, "dry", [["river", "kartṛ", "R"]]), link(doc, 1, b, "dry", [["river", "kartṛ", "R"]]), link(doc, 1, b, "build", [["dam", "karman", "D"]])] }; };
const ask = (doc, order, mill) => { const q = rec([n("close"), n("mill"), n("why", [{ name: "PronType", value: "Int" }])], [[null, "close"], ["close", "mill", "kartṛ"], ["close", "why", "hetu"]]); return { q, l: link(doc, order, q, "close", [["mill", "kartṛ", mill]]) }; };

test("a why opens the why of its cause, on the same loop, and stops where nothing is told", () => {
  const t = told("w"), a = ask("w", 2, "M");
  const out = develop({ works: [{ doc: "w", records: [...t.records, a.q], links: [...t.links, a.l] }] });
  assert.deepEqual(out.meets.map((m) => m.sentence), [0, 1]);
  assert.equal(out.voids.length, 3);
  assert.equal(out.voids.filter((v) => !out.meets.some((m) => m.void === v.id)).length, 1);
});
test("another work is gathered only by penelope.standing, never by the word", () => {
  const t = told("book"), a = ask("asker", 0, "Q");
  const works = [{ doc: "book", ...t }, { doc: "asker", records: [a.q], links: [a.l] }];
  const out = develop({ works });
  assert.equal(out.meets.length, 0);
  assert.ok(out.gaps.includes(NO_STANDING));
  assert.equal(develop({ works, standing: [{ one: "M", referents: ["M", "Q"] }] }).meets[0].doc, "book");
});
test("a sentence not said as a statement is never gathered as told", () => {
  const t = told("w"), a = ask("w2", 0, "M");
  const out = develop({ works: [{ doc: "w", act: "question", ...t }, { doc: "w2", records: [a.q], links: [a.l] }], standing: [{ one: "M", referents: ["M"] }] });
  assert.equal(out.meets.length, 0);
});
// "is the mill old?" and, later, "the mill is old": no word asks, the doing and who it is of are the same
const says = (doc, doing, who, act, polarity = null) => { const r = rec([n(doing), n("x")], [[null, doing], [doing, "x", "kartṛ"]]), l = link(doc, 0, r, doing, [["x", "kartṛ", who]]); l.body.doing.polarity = polarity; return { doc, giver: "a", act, records: [r], links: [l] }; };
test("a question where no word asks opens a whether, and only the same doing of the same referent meets it", () => {
  const q = says("q", "old", "M", "question"), v = (...more) => develop({ works: [q, ...more], only: new Set(["q"]) });
  assert.deepEqual(v().voids.map((x) => [x.want, x.refs]), [["whether", ["M"]]]); assert.equal(v().meets.length, 0);
  assert.equal(v(says("t", "old", "M", "statement")).meets.length, 1); assert.equal(v(says("t", "old", "M", "statement", "Neg")).meets[0].filler.polarity, "Neg", "a denial fills it as well");
  assert.equal(v(says("t", "old", "N", "statement")).meets.length, 0, "another referent"); assert.equal(v(says("t", "tall", "M", "statement")).meets.length, 0, "another doing"); assert.equal(v(says("t", "old", "M", "question")).meets.length, 0, "asked again is not told");
});
test("a statement opens no whether", () => { assert.equal(develop({ works: [says("t", "old", "M", "statement")] }).voids.length, 0); });
test("what is only reported is gathered, and says so", () => {
  const q = says("q", "old", "M", "question"), r = rec([n("say"), n("old"), n("x")], [[null, "say"], ["say", "old", "karman"], ["old", "x", "kartṛ"]]), t = { doc: "t", giver: "a", act: "statement", records: [r], links: [link("t", 0, r, "old", [["x", "kartṛ", "M"]])] };
  assert.equal(develop({ works: [q, t] }).meets[0].reported, true); assert.equal(develop({ works: [q, says("t", "old", "M", "statement")] }).meets[0].reported, undefined);
  r.meaning.arcs[1].rel = "conj"; assert.equal(develop({ works: [q, t] }).meets[0].reported, undefined, "a joined doing is told outright");
});
