import test from "node:test";
import assert from "node:assert/strict";
import { kindAsked } from "./open-place.mjs";

const f = (o) => Object.entries(o).map(([name, value]) => ({ name, value, dim: name }));
// "what is a wug?" as the reader marks it: the asking pronoun the subject of the noun
const asking = (ask, noun, det) => ({ nodes: [{ key: "n", upos: "NOUN", lemma: "wug", feats: f(noun) }, { key: "w", upos: "PRON", lemma: "x", feats: f({ PronType: "Int", ...ask }) }], markers: det ? [{ key: "d", attachedTo: "n", rel: "det", upos: "DET", feats: f(det) }] : [], arcs: [{ from: null, rel: "root", to: "n" }, { from: "n", rel: "nsubj", karaka: "kartṛ", to: "w" }] });

test("a thing asked of a kind, under an indefinite article or bare and plural", () => {
  assert.equal(kindAsked(asking({ Animacy: "Nhum" }, { Number: "Sing" }, { Definite: "Ind" })), "n");
  assert.equal(kindAsked(asking({ Animacy: "Nhum" }, { Number: "Plur" }, null)), "n");
  assert.equal(kindAsked(asking({ Animacy: "Inan" }, { Number: "Plur" }, null)), "n", "a treebank that says not living (Russian, Czech)");
  assert.equal(kindAsked(asking({ Animacy: "Anim" }, { Number: "Plur" }, null)), null);
});

test("asked after a person, or of one definite thing, no kind is asked", () => {
  assert.equal(kindAsked(asking({ Animacy: "Hum" }, { Number: "Sing" }, { Definite: "Ind" })), null);
  assert.equal(kindAsked(asking({ Animacy: "Nhum" }, { Number: "Sing" }, { Definite: "Def" })), null);
  assert.equal(kindAsked(asking({}, { Number: "Sing" }, { Definite: "Ind" })), null);
});
