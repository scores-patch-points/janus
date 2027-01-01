import { test } from "node:test";
import assert from "node:assert/strict";
import { clausesOf } from "./clauses.mjs";

const verb = { key: "n0", lemma: "go", upos: "VERB", feats: [{ name: "Mood", value: "Ind" }], markers: [] }, noun = (key, lemma) => ({ key, lemma, upos: "NOUN", feats: [], markers: [] });
const cut = (nodes, arcs) => clausesOf({ nodes, arcs: [{ from: null, to: "n0", rel: "root" }, ...arcs], markers: [] }, "eng")[0].key;
const chain = (deep, lemma = () => "house") => cut([verb, ...Array.from({ length: deep }, (_, i) => noun(`n${i + 1}`, lemma(i + 1)))], Array.from({ length: deep }, (_, i) => ({ from: `n${i}`, to: `n${i + 1}`, rel: "nmod" })));

test("the key grows with the claim, not with its depth: every level more costs the same, and nothing is quoted again", () => {
  const sizes = [2, 10, 20, 30, 300].map((d) => chain(d).length), step = (sizes[1] - sizes[0]) / 8;
  assert.deepEqual([sizes[2] - sizes[1], sizes[3] - sizes[2], sizes[4] - sizes[3]], [10 * step, 10 * step, 270 * step]); assert.ok(!chain(30).includes("\\"), "no quoting inside quoting");
});
test("a word with quotes, brackets or backslashes in it, in any script, is written once and cannot pass for structure", () => {
  const words = ['say "no"', "a\\b", '"],["', "maison", "дом", "家", "بيت", "घर", "🏠"]; assert.equal(new Set(words.map((w) => chain(3, (i) => (i === 3 ? w : "house")))).size, words.length);
  for (const w of words) assert.ok(JSON.stringify(JSON.parse(chain(3, () => w))).includes(JSON.stringify(w)));
});
test("the same claim has the same key whatever order or names it came with; another claim has another, however deep the difference", () => {
  const a = [noun("x", "cat"), noun("y", "hill")], ab = [{ from: "n0", to: "x", rel: "nsubj" }, { from: "n0", to: "y", rel: "obl" }], one = cut([verb, ...a], ab);
  assert.equal(cut([verb, ...[...a].reverse()], [...ab].reverse()), one); assert.equal(cut([verb, noun("p", "cat"), noun("q", "hill")], [{ from: "n0", to: "p", rel: "nsubj" }, { from: "n0", to: "q", rel: "obl" }]), one);
  assert.notEqual(cut([verb, noun("x", "hill"), noun("y", "cat")], ab), one); assert.notEqual(chain(40, (i) => (i === 40 ? "barn" : "house")), chain(40)); assert.notEqual(chain(40), chain(41));
  const under = cut([verb, ...a], [{ from: "n0", to: "x", rel: "nmod" }, { from: "x", to: "y", rel: "nmod" }]), beside = cut([verb, ...a], [{ from: "n0", to: "x", rel: "nmod" }, { from: "n0", to: "y", rel: "nmod" }]); assert.notEqual(under, beside, "where a thing hangs is part of the claim");
});
