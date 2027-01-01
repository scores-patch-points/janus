// What is reasoned over has no word in it, and two words are one only by a tie that says what it rests on (nameless.mjs).
import test from "node:test"; import assert from "node:assert/strict"; import { nameless } from "./nameless.mjs"; import { formOf, follows } from "./follows.mjs";
const D = { spa: { perro: [["noun", "dog"]], animal: [["adj", "animal"], ["noun", "animal"]], pinza: [["noun", ""], ["noun", "dog"]], pan: [["noun", "bread"]], banco: [["noun", "bank, a place for money"]] }, deu: { hund: [["noun", "dog, hound"]], tier: [["noun", "animal"]] } }, answersIn = (l) => (D[l] ? { get: (w) => (D[l][w] ?? []).map(([pos, g]) => ({ pos, glosses: [g] })) } : null);
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const isA = (one, kind, every = false) => ({ nodes: [n("s", one, every ? "NOUN" : "PROPN"), n("k", kind, "NOUN")], markers: [...(every ? [{ ...n("d", "x", "DET", { PronType: "Tot" }), rel: "det", attachedTo: "s" }] : []), { ...n("c", "x", "AUX"), rel: "cop", attachedTo: "k" }], arcs: [{ from: null, to: "k", rel: "root" }, { from: "k", to: "s", rel: "nsubj", karaka: "kartṛ" }] });
test("told in Spanish, asked in English and in German: one mark each, and it follows", () => {
  for (const [l, animal] of [["eng", "animal"], ["deu", "Tier"]]) { const N = nameless({ answersIn }), f = (m, lang) => formOf(N.meaning(m, lang)).form;
    const told = [f(isA("perro", "animal", true), "spa"), f(isA("Fido", "perro"), "spa")].map((form, i) => ({ id: `t${i}`, form })), r = follows(told, f(isA("Fido", animal), l)); assert.equal(r.verdict, "follows", l); assert.ok(!/fido|perro|dog|animal|tier/i.test(JSON.stringify([told, r])), "no word is in what was reasoned"); assert.match(JSON.stringify(N.back(r, l)), /fido/); }
});
test("a false friend and a stranger are not tied; a name is itself in any language; the tie says what it rests on", () => {
  const N = nameless({ answersIn }); assert.notEqual(N.mark("pan", "spa", "NOUN"), N.mark("pan", "eng", "NOUN")); assert.equal(N.mark("Mia", "spa", "PROPN"), N.mark("mia", "deu", "PROPN")); assert.equal(N.mark("banco", "spa", "NOUN"), N.mark("bank", "eng", "NOUN"));
  assert.equal(N.mark("animal", "spa", "ADJ"), N.mark("animal", "eng", "NOUN"), "the reader's class does not part them"); assert.notEqual(N.mark("pinza", "spa", "NOUN"), N.mark("dog", "eng", "NOUN"), "a blank first meaning is not made up for by the second");
  const M = nameless({ answersIn }); assert.equal(M.mark("perro", "spa", "NOUN"), M.mark("Hund", "deu", "NOUN")); assert.deepEqual(M.tiesOf(["perro", "hund"]), [{ a: "perro", a_language: "spa", b: "hund", b_language: "deu", basis: "same-meaning", given_by: "dog" }]);
});
test("where the dictionary's reader dropped a bracket the meaning stops at it; where nothing was dropped the whole explanation is the meaning", () => {
  const A = { deu: new Map([["arbeiten", [{ pos: "verb", glosses: ["to work to do a specific task by physical, mental or other powers"], gaps: 1 }]], ["zubettgehen", [{ pos: "verb", glosses: ["to go to bed"] }]]]), spa: new Map([["trabajar", [{ pos: "verb", glosses: ["to work"] }]], ["ir", [{ pos: "verb", glosses: ["to go"] }]]]) }, N = nameless({ answersIn: (l) => A[l] });
  assert.equal(N.mark("arbeiten", "deu", "VERB"), N.mark("trabajar", "spa", "VERB")); assert.notEqual(N.mark("zubettgehen", "deu", "VERB"), N.mark("ir", "spa", "VERB"));
});
test("a meaning said twice over, in either order, is one meaning; two that only share a later word are not", () => {
  const v = (g) => [{ pos: "verb", glosses: [g] }], A = { deu: new Map([["weinen", v("to weep, cry")], ["rufen", v("to call, shout, cry")]]), spa: new Map([["llorar", v("to cry, to weep")], ["gritar", v("to scream, to shout")]]) }, N = nameless({ answersIn: (l) => A[l] });
  assert.equal(N.mark("weinen", "deu", "VERB"), N.mark("llorar", "spa", "VERB")); assert.notEqual(N.mark("rufen", "deu", "VERB"), N.mark("gritar", "spa", "VERB"));
});
test("a bracket in a bracket is an aside too, and what stands after it is no meaning of the word", () => {
  const v = (g) => [{ pos: "verb", glosses: [g] }], A = { deu: new Map([["trinken", v("to drink (to drink liquids (in bottles, glasses, etc.) by mouth)")]]), spa: new Map([["beber", v("to drink")], ["bocar", v("by mouth")]]) }, N = nameless({ answersIn: (l) => A[l] });
  assert.equal(N.mark("trinken", "deu", "VERB"), N.mark("beber", "spa", "VERB")); assert.notEqual(N.mark("trinken", "deu", "VERB"), N.mark("bocar", "spa", "VERB"));
});
test("a meaning that needs something done-to is passed over where nothing is: the first meaning the use allows is the one tied by", () => {
  const A = { spa: new Map([["esperar", [{ pos: "verb", glosses: ["to hope"], tags: ["transitive", "catenative"] }, { pos: "verb", glosses: ["to wait, wait (for)"], tags: ["intransitive", "transitive"] }]]]), ita: new Map([["aspettare", [{ pos: "verb", glosses: ["to wait for, await, wait"], tags: ["ambitransitive"] }]]]) };
  const alone = { doneTo: false }, N = nameless({ answersIn: (l) => A[l] }); assert.equal(N.mark("esperar", "spa", "VERB", alone), N.mark("aspettare", "ita", "VERB", alone)); assert.equal(N.mark("esperar", "spa", "VERB", alone), N.mark("wait", "eng", "VERB", alone));
  const M = nameless({ answersIn: (l) => A[l] }); assert.equal(M.mark("esperar", "spa", "VERB", { doneTo: true }), M.mark("hope", "eng", "VERB")); assert.notEqual(M.mark("esperar", "spa", "VERB"), M.mark("wait", "eng", "VERB"), "with something done-to, the first meaning stands");
  const C = { deu: new Map([["kochen", [{ pos: "verb", glosses: ["to cook"], tags: ["transitive"] }, { pos: "verb", glosses: ["to boil"], tags: ["intransitive"] }]]]) }, K = nameless({ answersIn: (l) => C[l] }); assert.equal(K.mark("kochen", "deu", "VERB", alone), K.mark("cook", "eng", "VERB", alone), "the first meanings are tried first, whatever the use");
  const U = nameless({ answersIn: (l) => A[l] }); assert.equal(U.mark("esperar", "spa", "VERB"), U.mark("hope", "eng", "VERB"), "the use not known: the first, as before");
  const m = U.meaning({ nodes: [{ key: "v", lemma: "aspettare", upos: "VERB" }, { key: "a", lemma: "Ana", upos: "PROPN" }], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "a", rel: "nsubj", karaka: "kartṛ" }] }, "ita"); assert.match(m.nodes[0].lemma, /^⟦\d+⟧$/);
});
