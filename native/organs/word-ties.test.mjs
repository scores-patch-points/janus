// word-ties.test.mjs — the offers and their ids, with the dictionary, grammar and WordNet given by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeWordTies, wordnetTies } from "./word-ties.mjs";

const defs = { doctor: [{ pos: "noun", senses: [{ gloss: "A physician." }] }], pilot: [{ pos: "noun", senses: [{ gloss: "A licensed driver." }] }], automobiles: [{ pos: "noun", senses: [{ of: "automobile" }] }] };
const rowsOf = (t) => { const w = t.replace(/^an? /i, "").split(" "); return w.map((x, i) => ({ id: i + 1, form: x, lemma: x.toLowerCase(), upos: "NOUN", head: i === w.length - 1 ? 0 : w.length, deprel: i === w.length - 1 ? "root" : "amod" })); }; // regex-ok: a hand-made test grammar
const T = makeWordTies({ grammar: { rowsOf }, lexicon: { get: (w) => defs[w], want: async () => {} }, wordnet: { "noun|automobile|car": { r: "same", synset: "car, automobile" }, "noun|book|novel": { r: "broader", synset: "novel -> book" } } });

test("a definition that is just the other word offers a tie with an id", () => {
  const s = T.slot("doctor", "physician", "noun");
  assert.equal(s.v, "SAME-IF"); assert.match(s.options[0].ask, /Do you take “doctor” to mean just “physician”\?/); // regex-ok: a hand-made question in a test assert.deepEqual(s.options[0].ids, ["meaning:doctor:wiktionary-1:physician"]);
});
test("a definition that adds a difference is a kind, one way", () => { assert.deepEqual([T.slot("pilot", "driver", "noun").v, T.slot("pilot", "driver", "noun").dir], ["KIND", "narrower"]); });
test("a WordNet synset is offered in either order with one id; hypernym keeps its direction; nothing is OPEN, never different", () => {
  assert.deepEqual(T.slot("car", "automobile", "noun").options[0].ids, T.slot("automobile", "car", "noun").options[0].ids);
  assert.equal(T.slot("novel", "book", "noun").dir, "narrower"); assert.equal(T.slot("book", "novel", "noun").dir, "broader");
  assert.equal(T.slot("cow", "moth", "noun").v, "OPEN");
});
test("same word and listed form", () => { assert.equal(T.slot("car", "car", "noun").v, "SAME"); assert.equal(T.slot("automobiles", "automobile", "noun").v, "SAME"); });
test("without a WordNet zip the refusal says how to get it", () => { assert.throws(() => wordnetTies([["noun", "a", "b"]], { zip: "" }), /WORDNET_ZIP/); });
test("WordNet from the local zip, when set", { skip: !process.env.WORDNET_ZIP }, () => { assert.equal(wordnetTies([["noun", "automobile", "car"]])["noun|automobile|car"].r, "same"); });
// adjectives are held too: "taller than" and "shorter than" are one order read both ways
test("WordNet lists adjective opposites", { skip: !process.env.WORDNET_ZIP }, () => {
  const t = wordnetTies([["adj", "tall", "short"], ["adj", "old", "young"], ["adj", "big", "large"]]);
  assert.deepEqual([t["adj|tall|short"].r, t["adj|old|young"].r, t["adj|big|large"].r], ["opposite", "opposite", "same"]);
});
