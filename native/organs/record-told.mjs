#!/usr/bin/env node
// janus/native/organs/record-told.mjs — WHAT JANUS WRITES FOR A FEW TOLD CLAIMS, RECORDED, so that a part that reads janus's entries can be tested on them without loading janus (owner, 2026-12-25: "repos should never call
// each other and all just write to an instances shared pharos"). A list of tellings goes in; the entries janus's own code makes of them come out, a group for each telling, exactly as they stand on the log.
//   node native/organs/record-told.mjs < tellings.json > told.json       env: PHAROS_LIB (the log library's module; no default)
//     tellings  [ { tell: { source, observation, record, polarity, asserted, key, meaning } }          a claim, cut into referents and roles (writeClause), and its reading with words beside it (wordClauses)
//               | { same: { a: [observation, node key], b: [...], by, polarity? } } ]                  somebody holds two of those referents to be one (sameReferent)
//     told      { made, tellings: the sha256 of what went in, groups: [[ { id, cell, kind, addr, of, body }, ... ], ...] }      `made`: this command. No time stands in it, and an id is only a name for an entry within it
import { mkdtempSync, readFileSync, rmSync } from "node:fs"; import { createHash } from "node:crypto"; import { tmpdir } from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { writeClause, sameReferent } from "./aliases.mjs"; import { wordClauses } from "./saying-step.mjs";
const lib = process.env.PHAROS_LIB; if (!lib) { console.error("refused: set PHAROS_LIB to the log library's module; no default"); process.exit(2); }
const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), raw = readFileSync(0), dir = mkdtempSync(path.join(tmpdir(), "told-")), h = P.open("reading", { dir, writer: "janus" }), seen = new Set(P.entries(h).map((e) => e.id)), told = new Map(), groups = [], names = new Map();
P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
const at = ([observation, key]) => told.get(observation).body.claim.nodes.find((n) => n.key === key).referent, named = (v) => { let s = JSON.stringify(v); for (const [id, name] of names) s = s.replaceAll(id, name); return JSON.parse(s); };
for (const { tell, same } of JSON.parse(raw)) {
  if (tell) { told.set(tell.observation, writeClause(P, h, tell, { cell: "SEG·Figure", kind: "clause", addr: `clause:${tell.observation}:${tell.record}:0`, of: [] })); wordClauses(P, h); } else sameReferent(P, h, { ...same, a: at(same.a), b: at(same.b) });
  groups.push(P.entries(h).filter((e) => !seen.has(e.id)).map((e) => { seen.add(e.id); names.set(e.id, `entry-${names.size + 1}`); return named({ id: e.id, cell: e.cell, kind: e.kind, addr: e.addr, of: e.of, body: e.body }); }));
}
rmSync(dir, { recursive: true, force: true });
console.log(`{"made":"node native/organs/record-told.mjs (janus)","tellings":"${createHash("sha256").update(raw).digest("hex")}","groups":[\n${groups.map((g) => JSON.stringify(g)).join(",\n")}\n]}`);
