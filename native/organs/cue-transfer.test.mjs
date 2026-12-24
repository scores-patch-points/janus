// cue-transfer.test.mjs — what a function word of another language can mean, over a toy store. Run: node --test native/organs/cue-transfer.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { transferCues } from "./cue-transfer.mjs";
// a toy store: node ids by (language, word); translation links written only on the English entries, as most of the real store is
const NODES = { "en|if": 1, "en|or": 2, "en|stone": 3, "en|river": 4, "en|cloud": 5, "xx|zu": 11, "xx|vel": 12, "xx|petra": 13, "xx|nub": 15 }, LINKS = { 1: [11], 2: [12], 3: [13], 4: [], 5: [15] };
const store = { answer: (ask) => ask.op === "names" ? { surfaces: Object.fromEntries(ask.surfaces.map((w) => [w, { written: NODES[`${ask.lang}|${w}`] ? [{ kind: "lemma", node: NODES[`${ask.lang}|${w}`] }] : [] }])) }
  : ask.op === "relations" ? { links: (LINKS[ask.id] ?? []).map((to) => ({ kind: "link:translation", to })) } : null };
const source = { schema: "ReasoningCues@1", language: "eng", connectives: { if: ["condition"] }, coordinators: { or: ["disjunction"] } };
test("a word whose only tie is written on the English entry still inherits that entry's senses; a word with no tie is refused", () => {
  const r = transferCues({ store, source, target: "xx", candidates: { zu: "connectives", vel: "coordinators", qua: "connectives", petra: "connectives" }, nullPool: ["stone", "river", "cloud"] });
  assert.deepEqual(r.table.connectives, { zu: ["condition"] }); assert.deepEqual(r.table.coordinators, { vel: ["disjunction"] });
  assert.equal(r.table.standing, "derived"); assert.deepEqual(r.refused.map((x) => `${x.word}:${x.why}`).sort(), ["petra:no_cue_above_null", "qua:no_translation_links"]);
});
test("with no store the answer is a typed gap, never an empty table", () => { assert.equal(transferCues({ store: null, source, target: "xx", candidates: {} }).gap, "hyperlexicon-absent"); });
