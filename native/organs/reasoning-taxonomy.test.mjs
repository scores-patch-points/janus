// native/organs/reasoning-taxonomy.test.mjs — the stitch holds its own seams, and the controls that must fail do.
// Data: priors/reasoning-taxonomy.json (ReasoningTaxonomy@1). Run: node --test native/organs/reasoning-taxonomy.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standingOf } from "./nomos.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "priors", "reasoning-taxonomy.json"), "utf8"));
const giver = new Map(P.givers.map((g) => [g.id, g]));
const handles = new Set(P.archons.map((a) => a.handle));

/** The seams, as a function so a control can break one and watch it fire. */
export function seams(d) {
  const bad = [];
  const g = new Map(d.givers.map((x) => [x.id, x]));
  const hs = new Set(d.archons.map((a) => a.handle));
  for (const r of d.rows) {
    for (const a of r.sep) {
      const src = g.get(a.giver);
      if (!src) bad.push(`${r.id}: no giver ${a.giver}`);
      else if (!(src.toc ?? []).includes(a.heading)) bad.push(`${r.id}: "${a.heading}" is not a verbatim heading of ${a.giver}`);
    }
    for (const a of r.archons) if (!hs.has(a.handle)) bad.push(`${r.id}: no archon ${a.handle}`);
    if (r.standing !== "candidate") bad.push(`${r.id}: a stitch row is a candidate, not ${r.standing}`);
  }
  for (const [q, list] of Object.entries(d.quadrants)) for (const h of list) if (!hs.has(h)) bad.push(`quadrant ${q}: no archon ${h}`);
  return bad;
}

test("every SEP anchor is a verbatim heading of a hashed page, and every archon named exists in the Handle table", () => {
  assert.deepEqual(seams(P), []);
});

test("CONTROL: a mangled heading, a missing giver and a missing archon are each caught", () => {
  const m = structuredClone(P);
  m.rows.find((r) => r.sep.length).sep[0].heading += " (edited)";
  assert.ok(seams(m).some((x) => x.includes("not a verbatim heading")));
  const n = structuredClone(P); n.rows.find((r) => r.sep.length).sep[0].giver = "sep:nope";
  assert.ok(seams(n).some((x) => x.includes("no giver")));
  const o = structuredClone(P); o.rows.find((r) => r.archons.length).archons[0].handle = "Nobody";
  assert.ok(seams(o).some((x) => x.includes("no archon")));
});

test("standing: the givers are given or received with a hash where bytes were read; the stitch is a candidate", () => {
  for (const x of P.givers) {
    assert.ok(["given", "received"].includes(x.standing), x.id);
    if (x.standing === "given") assert.match(x.sha256, /^[0-9a-f]{64}$/, x.id + " carries a full sha256");
    else assert.equal(x.sha256, undefined, x.id + " is received: no bytes were read, so no hash is claimed");
  }
  // the house's own classifier agrees: a prior with a builder and a source but no giver is a candidate
  assert.equal(standingOf({ provenance: { builder: P.provenance.builder, source: P.provenance.source } }), "candidate");
});

test("the Wilber side: SEP has no entry on him (said, with the index hash), so his giver is secondary and a primary text is a named gap", () => {
  assert.match(giver.get("sep:contents").finding, /none matches 'wilber'/);
  assert.equal(giver.get("wikipedia:aqal").secondary, true);
  assert.deepEqual(P.wilber.elements, ["Four quadrants", "Levels or stages", "Lines, streams, or intelligences", "States", "Types", "Holons"]);
  assert.deepEqual(Object.keys(P.wilber.quadrants).sort(), ["LL", "LR", "UL", "UR"]);
});

test("the coverage numbers are recomputed from the rows, never trusted from the file", () => {
  const count = {}; for (const r of P.rows) count[r.status] = (count[r.status] ?? 0) + 1;
  assert.deepEqual(P.coverage.rows_by_status, count);
  assert.equal(P.rows.length, Object.values(count).reduce((a, b) => a + b, 0));
  assert.ok(P.rows.every((r) => ["TESTED", "OWN-TEST", "UNTESTED-ORGAN", "PARTIAL", "GAP"].includes(r.status)), "only the declared statuses");
  const tq = [...new Set(P.rows.filter((r) => r.status === "TESTED").flatMap((r) => r.wilber_quadrants))].sort();
  assert.deepEqual(tq, P.coverage.tested_rows_quadrants);
  assert.equal(P.coverage.archons_in_handle_table, handles.size);
});

test("every row that claims TESTED or OWN-TEST names its evidence", () => {
  for (const r of P.rows.filter((x) => x.status === "TESTED" || x.status === "OWN-TEST")) assert.ok(r.evidence && r.evidence.length > 10, r.id);
});

test("FINDING pinned (revised 2026-11-29 after the commons): the upper-left (belief, experience) has exactly one tested row, E2 dynamic epistemic update; the lower-left has E2, M2, M5 and T5", () => {
  const inQ = (q) => P.rows.filter((r) => r.status === "TESTED" && r.wilber_quadrants.includes(q)).map((r) => r.id).sort();
  assert.deepEqual(inQ("UL"), ["E2"]);
  assert.deepEqual(inQ("LL"), ["E2", "M2", "M5", "T5"]);   // T5 (the commons, 2026-11-29) is the first tested row placed in the lower-left by collective rules
});

test("a corrected row stays corrected: I1 (Bayes' rule) is tested by bayes.js, and no archon owns it, because prior-query.js says it is not a calibrated probability", () => {
  const i1 = P.rows.find((r) => r.id === "I1");
  assert.equal(i1.status, "TESTED"); assert.match(i1.evidence, /bayes\.test\.mjs/); assert.match(i1.evidence, /no archon owns Bayes/); assert.deepEqual(i1.archons, []);
});

test("every TESTED row built this session names a janus organ test that exists on disk", () => {
  const named = [];
  for (const r of P.rows) {
    const m = /janus (native\/organs\/[\w.-]+\.test\.mjs)/.exec(r.evidence ?? ""); if (!m) continue;
    assert.equal(r.status, "TESTED", r.id); assert.ok(fs.existsSync(path.join(HERE, "..", "..", m[1])), r.id + " names " + m[1]); named.push(r.id);
  }
  assert.deepEqual(named.sort(), ["B2", "E1", "E2", "I1", "P1", "P2", "T1", "T3", "T5"]);
});
