// follows.test.mjs — what follows from told forms, by proof-search.js. Run: node --test native/organs/follows.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { follows, formOf } from "./follows.mjs";
const P = (...forms) => forms.map((form, i) => ({ id: `p${i}`, form }));
const one = (who, pred, deny = false) => ({ one: who, pred, deny }), every = (kind, pred, deny = false) => ({ every: kind, pred, deny });
test("it follows, its denial follows, or neither: and the answer rests on the fewest premises that give it", () => {
  const a = follows(P(every("man", "mortal"), one("socrates", "man"), one("plato", "man")), one("socrates", "mortal"));
  assert.equal(a.verdict, "follows"); assert.deepEqual(a.used, ["p0", "p1"]); assert.equal(a.proof.at(-1).says, "mortal @ socrates");
  assert.equal(follows(P(every("man", "mortal"), one("zeus", "mortal", true)), one("zeus", "man")).verdict, "denied");
  assert.equal(follows(P(one("socrates", "man")), one("socrates", "mortal")).verdict, "open");
  assert.equal(follows(P(every("man", "mortal"), one("socrates", "mortal")), one("socrates", "man")).verdict, "open", "affirming the consequent proves nothing");
});
test("a condition, an unless, a chain of kinds, and what is asked of every one of a kind", () => {
  assert.equal(follows(P({ when: one("it", "rain"), then: one("the ground", "wet") }, one("it", "rain")), one("the ground", "wet")).verdict, "follows");
  assert.equal(follows(P({ when: one("it", "rain"), then: one("we", "walk"), unless: true }, one("it", "rain", true)), one("we", "walk")).verdict, "follows");
  assert.equal(follows(P(every("square", "rectangle"), every("rectangle", "polygon")), every("square", "polygon")).verdict, "follows");
  assert.equal(follows(P(every("square", "rectangle")), every("rectangle", "square")).verdict, "open");
  assert.equal(follows(P({ some: "cat", pred: "black", deny: false }, every("cat", "animal")), { some: "animal", pred: "black", deny: false }).verdict, "follows");
});
test("FALSIFIER: sayings that cannot all be true are reported as a clash, never used to prove whatever was asked", () => {
  const c = follows(P(every("bird", "fly"), one("tweety", "bird"), one("tweety", "fly", true), one("rex", "dog")), one("rex", "cat"));
  assert.equal(c.verdict, "clash"); assert.deepEqual(c.used, ["p0", "p1", "p2"]);
});
test("a clause's EOT meaning becomes a form by roles and features; an asking word, or a connective no table reads, is a gap", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
  const men = { nodes: [n("a", "man", "NOUN", { Number: "Plur" }), n("b", "mortal", "ADJ")], markers: [{ key: "m", lemma: "all", rel: "det", attachedTo: "a", feats: [{ name: "PronType", value: "Tot" }] }], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] };
  assert.deepEqual(formOf(men).form, { every: "man", pred: "mortal", deny: false });
  const zeus = { nodes: [n("a", "Zeus", "PROPN"), n("x", "not", "PART", { Polarity: "Neg" }), n("b", "mortal", "ADJ")], markers: [], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: "b", to: "x", rel: "advmod" }, { from: null, to: "b", rel: "root" }] };
  assert.deepEqual(formOf(zeus).form, { one: "zeus", pred: "mortal", deny: true });
  const who = { nodes: [n("a", "who", "PRON", { PronType: "Int" }), n("b", "come", "VERB")], markers: [], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] };
  assert.equal(formOf(who).gap, "asks_what_fills_a_place");
  const rain = { nodes: [n("i", "it", "PRON"), n("r", "rain", "VERB"), n("g", "ground", "NOUN"), n("w", "wet", "ADJ")], markers: [{ key: "m", lemma: "if", rel: "mark", attachedTo: "r", feats: [] }, { key: "d", lemma: "the", rel: "det", attachedTo: "g", feats: [{ name: "Definite", value: "Def" }] }], arcs: [{ from: "r", to: "i", rel: "nsubj", karaka: "kartṛ" }, { from: "w", to: "r", rel: "advcl", karaka: "hetu" }, { from: "w", to: "g", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "w", rel: "root" }] };
  assert.equal(formOf(rain).gap, "no_reasoning_cues");
  assert.deepEqual(formOf(rain, { cues: { connectives: new Map([["if", ["condition"]]]) } }).form, { when: { one: "it", pred: "rain", deny: false }, then: { one: "the ground", pred: "wet", deny: false }, unless: false });
  assert.equal(formOf(rain, { cues: { connectives: new Map([["if", ["cause"]]]) } }).gap, "connective_not_a_condition");
});
