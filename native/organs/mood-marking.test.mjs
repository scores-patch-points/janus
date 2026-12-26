// mood-marking.test.mjs — where a language never writes the indicative, an unmooded predicate is stated and says it was assumed; anything marked otherwise,
// non-finite, no predicate, or a language that does write it, is as before.
//   a finite predicate asks no table and opens no log
import { test } from "node:test";
import assert from "node:assert/strict";
import { clausesOf, tablesFrom } from "./clauses.mjs";

tablesFrom({ "mood-marking": { languages: { jpn: { neverIndicative: true } } } });

const said = (upos, feats = []) => ({ nodes: [{ key: "n1", lemma: "x", upos, feats: feats.map(([name, value]) => ({ name, value })), markers: [] }], markers: [], arcs: [{ from: null, to: "n1", rel: "root", cell: null, panini: "kriyā" }] });
const read = (language, upos, feats) => clausesOf(said(upos, feats), language)[0];

test("unmooded predicate in a language that never writes the indicative: stated, and said to be assumed", () => {
  const c = read("jpn", "VERB"); assert.equal(c.asserted, true); assert.ok(c.gaps.some((g) => g.gap === "assertion_assumed"));
});
test("a mood, a non-finite form, a bare noun, or a language that does write it: not assumed", () => {
  for (const [language, upos, feats] of [["jpn", "VERB", [["Mood", "Imp"]]], ["jpn", "VERB", [["VerbForm", "Conv"]]], ["jpn", "NOUN", []], ["eng", "VERB", []]]) {
    const c = read(language, upos, feats); assert.equal(c.asserted, false, `${language} ${upos} ${JSON.stringify(feats)}`); assert.ok(!c.gaps.some((g) => g.gap === "assertion_assumed"));
  }
  assert.equal(read("eng", "VERB", [["Mood", "Ind"], ["VerbForm", "Fin"]]).asserted, true);
});
