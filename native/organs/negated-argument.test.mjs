// negated-argument.test.mjs — a clause is denied by a negative word on one of its core arguments ("No one shall be held", "Nobody came", "gave no book"),
// read off UD features and relation names, never a word list; not by one on an adjunct ("gave it with no fuss").
//   no env needed: a finite predicate asks no table and opens no log
import { test } from "node:test";
import assert from "node:assert/strict";
const { clausesOf } = await import("./clauses.mjs");

const NEG = [{ name: "PronType", value: "Neg" }];
const n = (key, lemma, upos, feats = [], markers = []) => ({ key, lemma, upos, feats, markers });
const det = (key, host, feats = NEG) => ({ key, lemma: "no", upos: "DET", rel: "det", feats, attachedTo: host });
const arc = (to, rel, panini = null, from = "v") => ({ from, to, rel, cell: null, panini });
const cut = (args, nodes, markers = []) => clausesOf({ nodes: [n("v", "hold", "VERB", [{ name: "Mood", value: "Ind" }, { name: "VerbForm", value: "Fin" }]), ...nodes], markers, arcs: [arc("v", "root", "kriyā", null), ...args] }, "eng")[0];

test("a negative determiner on the passive subject denies", () => {
  assert.equal(cut([arc("a", "nsubj:pass", "karman")], [n("a", "one", "PRON", [], ["d"])], [det("d", "a")]).polarity, "deny");
});
test("a negative pronoun as subject or object denies", () => {
  for (const [rel, role] of [["nsubj", "kartṛ"], ["obj", "karman"]]) assert.equal(cut([arc("a", rel, role)], [n("a", "nobody", "PRON", NEG)]).polarity, "deny", rel);
});
test("a negative determiner on an adjunct does not", () => {
  assert.equal(cut([arc("a", "obl", "karaṇa")], [n("a", "fuss", "NOUN", [], ["d"])], [det("d", "a")]).polarity, "affirm");
});
test("an ordinary subject with an ordinary determiner affirms", () => {
  assert.equal(cut([arc("a", "nsubj", "kartṛ")], [n("a", "man", "NOUN", [], ["d"])], [det("d", "a", [{ name: "PronType", value: "Art" }])]).polarity, "affirm");
});
