#!/usr/bin/env node
// step.mjs: JANUS'S STEP IN THE FROZEN READING CHECK. The reader leaves its reads of a fixed set of texts on a log (`panini.frozen_read`) with its three measured tables (`panini.table`); this cuts the
// clauses of each and writes them as `janus.frozen_probe` { read, probe: "claims", value: blob }, one for each read that asks for claims and has no answer. It loads no other part; the hub starts it.
//   node eval/frozen/step.mjs <logdir>          env: PHAROS_LIB (the log library's module; no default)
import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { clausesOf, tablesFrom } from "../../native/organs/clauses.mjs";
const dir = process.argv[2]; if (!dir || !process.env.PHAROS_LIB) { console.error("refused: set PHAROS_LIB, and name the log's folder"); process.exit(2); }
const P = await import(process.env.PHAROS_LIB), KIND = "janus.frozen_probe", h = P.open("khora", { dir: path.resolve(dir), writer: "janus", members: false }), all = P.entries(h), json = (b) => JSON.parse(P.getBlob(h, b).toString("utf8"));
if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "EVA·Figure" } });
tablesFrom(Object.fromEntries(all.filter((e) => e.kind === "panini.table" && e.by === "panini").map((e) => [e.body.name, json(e.body.table)]))); // the newest of each: the log's order
let commit = null; try { commit = execFileSync("git", ["-C", path.dirname(fileURLToPath(import.meta.url)), "rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* not a checkout with git: the entry names no commit */ }
const done = new Set(all.filter((e) => e.kind === KIND).map((e) => e.body.read)); let n = 0;
for (const e of all) { if (e.kind !== "panini.frozen_read" || !e.body.wanted.includes("claims") || done.has(e.id)) continue; let value;
  try { value = json(e.body.records).map((r) => clausesOf(r.meaning, r.language).map((c) => ({ ...c, identity: c.identity }))); } catch (x) { value = { threw: x?.name ?? "Error", code: x?.code ?? null, message: String(x?.message ?? x) }; }
  P.weave(h, { cell: "EVA·Figure", kind: KIND, addr: `frozen:${e.body.id}:claims`, of: [e.id], body: { read: e.id, probe: "claims", commit, value: P.putBlob(h, Buffer.from(JSON.stringify(value))) } }); n++; }
console.log(JSON.stringify({ janus: "claims", wrote: n }));
