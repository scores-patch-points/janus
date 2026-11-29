// native/organs/cue-transfer.test.mjs — carrying cue senses across languages over a FIXTURE hyperlexicon store (the real store is not in reach here:
// the door at 127.0.0.1:11450 is not running and no store directory exists, so this pins the mechanism, not the language). EXPLORATORY.
// Fixture: English and French lemma nodes, each translation-linked to concept nodes; French "puisque" shares since's and because's translations,
// "pendant" shares while's (temporal) translations, "lorsque" shares when's; a decoy shares one node with everything. Null words have balls of
// similar size and share nothing systematic. Run: node --test native/organs/cue-transfer.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transferCues } from "./cue-transfer.mjs";
import { cueTable } from "./reasoning-flow.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENG = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "priors", "reasoning-cues-eng.json"), "utf8"));

function fixtureStore() {
  const lemmas = { en: {}, fr: {} }, links = {};
  const lemma = (lang, w, to) => { const id = `${lang}:${w}`; lemmas[lang][w] = id; links[id] = to.map((x) => ({ kind: "link:translation", to: x })); };
  // concept nodes stand for translations into third languages
  lemma("en", "since", ["c:seit", "c:poiche", "c:desde", "c:hub"]); lemma("en", "because", ["c:weil", "c:poiche", "c:porque", "c:hub"]);
  lemma("en", "while", ["c:waehrend", "c:mentre", "c:hub"]); lemma("en", "when", ["c:wenn", "c:quando", "c:hub"]); lemma("en", "if", ["c:wenn2", "c:se", "c:hub"]);
  for (let i = 0; i < 60; i += 1) lemma("en", `null${i}`, [`c:n${i}a`, `c:n${i}b`, `c:n${(i + 7) % 60}a`, "c:hub"]);
  lemma("fr", "puisque", ["c:seit", "c:poiche", "c:weil", "c:porque", "en:since", "c:hub"]); lemma("fr", "pendant", ["c:waehrend", "c:mentre", "c:hub"]);
  lemma("fr", "lorsque", ["c:wenn", "c:quando", "en:when", "c:hub"]); lemma("fr", "truc", ["c:hub", "c:n3a"]); lemma("fr", "seul", []);
  return { answer(ask) {
    if (ask.op === "names") { const w = ask.surfaces[0], id = lemmas[ask.lang]?.[w]; return { surfaces: { [w]: { written: id ? [{ kind: "lemma", node: id }] : [] } } }; }
    if (ask.op === "relations") return { links: links[ask.id] ?? [] };
    return { gap: "unknown_op" };
  } };
}
const NULLS = Array.from({ length: 60 }, (_, i) => `null${i}`);

test("with no store, the table is a typed gap, never an empty table and never English", () => {
  const r = transferCues({ store: null, source: ENG, target: "fr", candidates: { puisque: "connectives" } });
  assert.equal(r.gap, "hyperlexicon-absent");
});

test("a French subordinator inherits the senses of the English cues whose translations it shares above the null, with its evidence", () => {
  const r = transferCues({ store: fixtureStore(), source: ENG, target: "fr", candidates: { puisque: "connectives", pendant: "connectives", lorsque: "connectives", truc: "connectives", seul: "connectives" }, nullPool: NULLS, head: "fixture" });
  assert.deepEqual([...r.table.connectives.puisque].sort(), ["cause", "temporal"], "puisque passes since and because: both of their senses, to be contested by the flow");
  assert.deepEqual(r.table.connectives.pendant, ["temporal", "concession"], "pendant passes while");
  assert.deepEqual([...r.table.connectives.lorsque].sort(), ["condition", "temporal"]);
  assert.ok(r.table.entries.puisque.evidence.every((e) => e.shared > e.nullP95 && e.nullN > 0));
  assert.equal(r.table.standing, "derived"); assert.equal(r.table.givers[0].id, "hyperlexicon:link:translation");
  assert.deepEqual(r.refused.map((x) => x.word).sort(), ["seul", "truc"], "a word sharing only the hub (as every word does) is refused against the null; a word with no links is refused");
  assert.ok(cueTable(r.table), "the derived table is a table the flow reads");
});

test("FALSIFIER: with the null removed (every count passes), the decoy is wrongly given senses; the null is what stops it", () => {
  const r = transferCues({ store: fixtureStore(), source: ENG, target: "fr", candidates: { truc: "connectives" }, nullPool: [] });
  assert.ok(r.refused.some((x) => x.word === "truc"), "with no null words there is no p95, so nothing passes: the organ refuses rather than accept a bare count");
  const rigged = transferCues({ store: fixtureStore(), source: ENG, target: "fr", candidates: { truc: "connectives" }, nullPool: ["since"] });
  assert.ok(rigged.refused.some((x) => x.word === "truc") || !rigged.table.connectives.truc?.length, "a null made of the cue itself cannot lift the decoy either");
});
