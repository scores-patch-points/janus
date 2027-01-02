import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { segment } from "./seg.mjs";
import { bond } from "./con.mjs";
import { compose } from "./syn.mjs";
import { flow, cueTable, structureOf, cuesOf, readingsOf } from "../native/organs/reasoning-flow.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
// the cue table is data janus does not hold: the priors folder handed in (KHORA_PRIORS_DIR), or its own where it was put there
const cuesPath = [process.env.KHORA_PRIORS_DIR, path.join(HERE, "..", "priors")].filter(Boolean).map((d) => path.join(d, "reasoning-cues-eng.json")).find((f) => fs.existsSync(f)) ?? "";
const CUES = fs.existsSync(cuesPath) ? cueTable(JSON.parse(fs.readFileSync(cuesPath, "utf8"))) : null;
const SKIP = CUES === null ? "priors absent (data lives in Zenodotus)" : false;

const N = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
const M = (key, lemma, upos, rel, attachedTo, feats = {}) => ({ key, lemma, upos, rel, attachedTo, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const A = (from, to, rel) => ({ from, to, rel });
const rec = (nodes, markers, arcs) => ({ schema: "EOTRich@1", language: "eng", meaning: { nodes, markers, arcs } });
// "If the dam had broken, the town would have flooded." — counterfactual: if + would + a past antecedent
const counterfactual = () => rec([N("t", "town", "NOUN"), N("f", "flood", "VERB", { VerbForm: "Part" }), N("d", "dam", "NOUN"), N("b", "break", "VERB", { VerbForm: "Part" })],
  [M("i", "if", "SCONJ", "mark", "b"), M("h1", "have", "AUX", "aux", "b", { Tense: "Past" }), M("w", "would", "AUX", "aux", "f"), M("h2", "have", "AUX", "aux", "f")], [A(null, "f", "root"), A("f", "t", "nsubj"), A("f", "b", "advcl"), A("b", "d", "nsubj")]);

test("SEG: the record resplit into clauses and cues (context, boundaries, intent)", { skip: SKIP }, () => {
  const { clauses, cues } = segment(counterfactual(), { cuesTable: CUES });
  assert.ok(clauses.length >= 2, `two clauses (root + advcl), got ${clauses.length}`);
  assert.ok(cues.some((c) => c.kind === "mark:if"), "the if-cue is segmented");
  assert.ok(cues.some((c) => c.kind.startsWith("arc:")), "the clausal arc is segmented");
});

test("CON: every cue bonded to the readings that can take it (references, roles, route)", { skip: SKIP }, () => {
  const S = structureOf(counterfactual());
  const cues = cuesOf(S, CUES, null);
  const readings = bond(S, cues);
  assert.ok(readings.some((r) => r.kind === "counterfactual"), "the counterfactual reading is bonded");
  assert.ok(readings.every((r) => r.row && r.organ), "every reading declares its taxonomy row and organ");
});

test("SYN: the least-surprise path composed (evidence, reason, record) — staged equals flow()", { skip: SKIP }, () => {
  const S = structureOf(counterfactual());
  const cues = cuesOf(S, CUES, null);
  const readings = bond(S, cues);
  const s = compose(S, cues, readings);
  assert.equal(s.least.status.cell, "SYN·Figure");
  assert.ok(s.least.readings.some((r) => r.kind === "counterfactual"));
  assert.ok(s.margin > 0);
  const f = flow(counterfactual(), { cues: CUES });
  assert.deepEqual(s.least.readings.map((r) => r.id).sort(), f.least.readings.map((r) => r.id).sort(), "staged SYN agrees with flow()");
  assert.equal(s.margin, f.margin);
});

test("the spine runs SEG -> CON -> SYN in order (Relate as Structure)", { skip: SKIP }, () => {
  const record = counterfactual();
  const { cues } = segment(record, { cuesTable: CUES });
  const S = structureOf(record);
  const readings = bond(S, cues);
  const s = compose(S, cues, readings);
  assert.equal(s.least.status.cell, "SYN·Figure");
  assert.ok(s.least.readings.length > 0);
});
