import { test } from "node:test";
import assert from "node:assert/strict";
import { referentsOf, referentIds } from "./referents.mjs";

// a record the shape EOT gives: content nodes, absorbed markers, arcs between nodes
const rec = (nodes, arcs, markers = []) => ({ surface: { keyOfId: Object.fromEntries(nodes.concat(markers).map((n) => [n.row, n.key])) },
  meaning: { nodes: nodes.map(({ row, ...n }) => ({ feats: [], markers: [], ...n })), markers: markers.map(({ row, ...m }) => ({ feats: [], ...m })), arcs } });
const records = [
  rec([{ row: 1, key: "a", lemma: "Maria", upos: "PROPN" }, { row: 2, key: "b", lemma: "Lopez", upos: "PROPN" }, { row: 3, key: "c", lemma: "run", upos: "VERB" }], [{ from: null, to: "c", rel: "root" }, { from: "c", to: "a", rel: "nsubj" }, { from: "a", to: "b", rel: "flat" }]),
  rec([{ row: 1, key: "d", lemma: "she", upos: "PRON" }, { row: 2, key: "e", lemma: "hire", upos: "VERB" }, { row: 4, key: "f", lemma: "brother", upos: "NOUN" }], [{ from: null, to: "e", rel: "root" }, { from: "e", to: "d", rel: "nsubj" }, { from: "e", to: "f", rel: "obj" }]),
];
const mentions = [{ entry: "m1", order: 0, row: "1", kind: "written" }, { entry: "m2", order: 1, row: "1", kind: "written" }, { entry: "m3", order: 1, row: "4", kind: "written" }];

test("a joined pronoun is written as the name, and the join it used is returned", () => {
  const out = referentsOf(records, mentions, new Map([["m2", { to: "m1", entry: "j1" }]]));
  assert.equal(out[0].meaning.nodes[0].lemma, "Maria Lopez");
  assert.equal(out[0].meaning.nodes.length, 2);
  assert.equal(out[1].meaning.nodes[0].lemma, "Maria Lopez");
  assert.deepEqual(out[1].of, ["j1"]);
  assert.deepEqual(out[1].rewritten, [{ was: "she", is: "Maria Lopez" }]);
});

test("with nothing held the pronoun stays, and the input records are not changed", () => {
  const out = referentsOf(records, mentions, new Map());
  assert.equal(out[1].meaning.nodes[0].lemma, "she");
  assert.equal(records[0].meaning.nodes[0].lemma, "Maria");
});

test("a common noun keeps its own word, and a being with no name rewrites nothing", () => {
  const out = referentsOf(records, mentions, new Map([["m3", { to: "m1", entry: "j2" }]]));
  assert.equal(out[1].meaning.nodes[2].lemma, "brother");
  const none = referentsOf(records, mentions, new Map([["m2", { to: "m3", entry: "j3" }]]));
  assert.equal(none[1].meaning.nodes[0].lemma, "she");
});

test("every mention carries the address of its referent, named or not, and keeps its own word", () => {
  const out = referentsOf(records, mentions, new Map([["m3", { to: "m2", entry: "j4" }]]));
  assert.equal(out[0].meaning.nodes[0].referent, "m1");
  assert.equal(out[1].meaning.nodes[0].referent, "m2");
  assert.equal(out[1].meaning.nodes[2].referent, "m2"); // "brother", told here to be the one "she" names
  assert.equal(out[1].meaning.nodes[2].lemma, "brother");
  assert.deepEqual(out[1].of, ["j4"]);
  assert.equal(records[1].meaning.nodes[0].referent, undefined);
});

test("when a join is gone the mention is its own referent again, and a subject carried by a verb is marked on the verb", () => {
  const unwritten = [...mentions, { entry: "u1", order: 1, row: "2", kind: "unwritten" }];
  const held = referentsOf(records, unwritten, new Map([["u1", { to: "m1", entry: "j5" }]]));
  assert.equal(held[1].meaning.nodes[1].unwritten, "m1");
  const gone = referentsOf(records, unwritten, new Map());
  assert.equal(gone[1].meaning.nodes[1].unwritten, "u1");
  assert.notEqual(referentIds(held[1].meaning), referentIds(gone[1].meaning));
});
