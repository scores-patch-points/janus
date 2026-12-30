// What a joining word of another language can mean, by the dictionary's own definition of it (made by Panini's scripts/build-cues-by-definition.mjs).
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import { cueTable } from "./reasoning-flow.js";
const L = JSON.parse(fs.readFileSync(new URL("../data/reasoning-cues-by-definition.json", import.meta.url), "utf8")).languages;
test("or, and, if: unlike languages, one way", () => {
  for (const [l, w] of [["deu", "oder"], ["rus", "или"], ["spa", "o"], ["fra", "ou"], ["fin", "tai"], ["tur", "veya"], ["pol", "lub"], ["heb", "או"], ["swh", "au"], ["hin", "या"]]) assert.deepEqual(L[l].coordinators[w], ["disjunction"], `${l} ${w}`);
  for (const [l, w] of [["deu", "und"], ["rus", "и"], ["ell", "και"], ["arb", "و"]]) assert.deepEqual(L[l].coordinators[w], ["conjunction"], `${l} ${w}`);
  for (const [l, w] of [["deu", "falls"], ["fin", "jos"], ["rus", "если"], ["tur", "eğer"], ["cmn", "如果"]]) assert.deepEqual(L[l].connectives[w], ["condition"], `${l} ${w}`);
});
test("a word that says if-not is no plain if; and-or is neither; English keeps its received table", () => { assert.notDeepEqual(L.fin.connectives.ellemme, ["condition"]); assert.equal(L.deu.coordinators["und/oder"], undefined); assert.equal(L.eng, undefined); });
test("read as a table it is derived, never received", () => { const t = cueTable({ schema: "ReasoningCues@1", language: "deu", standing: "derived", ...L.deu }); assert.equal(t.giver, "derived"); assert.deepEqual(t.coordinators.get("oder"), ["disjunction"]); });
