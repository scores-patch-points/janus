#!/usr/bin/env node
// janus/native/organs/cut-held.mjs — JANUS'S STEP FOR CLAIMS WITH WHO WRITTEN IN. One process; it is given the log's folder and nothing of any other part. Each text khôra perceived (the log named
// "reading") is cut into claims, and every pronoun or name that Penelope holds to be somebody (`penelope.join`, read off the log) is written as that referent first (referents.mjs). Beside each claim goes
// its reading with words (`janus.worded`), so whoever holds beliefs reads it there. The reader's three tables for cutting are read off the log too (`panini.table`).
//   node native/organs/cut-held.mjs <logdir> [<source>]            every text not cut yet, or only the newest of that source
//   node native/organs/cut-held.mjs <logdir> --again [<source>]    who is who was told otherwise (`reading.difference`): only the sentences of the beings it touched are cut again, in the newest text, or the newest of
//                                                                  that source. A claim that comes out the same is left as it is; the others are superseded at the same address
// Run again on the same log it adds nothing. env: PHAROS_LIB (the log library's module; no default).
import path from "node:path"; import { existsSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { openJanus, resegment, segment, tablesOff } from "./clauses.mjs"; import { layerOf } from "./mention-links.mjs"; import { referentsOf } from "./referents.mjs"; import { wordClauses } from "./saying-step.mjs";
const newest = (list) => { const m = new Map(); for (const e of list) if (!(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); return [...m.values()]; };
/** cutHeld({ P, dir, source, again }) → what was done, in numbers */
export function cutHeld({ P, dir, source = null, again = false }) {
  tablesOff(P, P.open("khora", { dir, writer: "janus" })); const h = openJanus(dir, "reading"), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  const texts = live.filter((e) => e.kind === "observation" && e.body.doc && (!source || e.body.source === source)), last = texts.at(-1); if (!last) throw new Error(source ? `no text of ${source} on this log` : "no text on this log");
  const held = (doc) => new Map(newest(live.filter((e) => e.kind === "penelope.join" && e.body.doc === doc)).filter((e) => e.body.standing === "held").map((e) => [e.body.from, { to: e.body.to, entry: e.id }]));
  const refer = (o, only = null) => (o.body.doc ? referentsOf(o.body.records, layerOf(P, h, o.body.doc).mentions, held(o.body.doc), { only }) : null); let said;
  if (!again) { const wrote = segment(h, { refer: (o) => refer(o), only: source ? last.body.doc : null }); said = { janus: "clauses", wrote: wrote.length, asserted: wrote.filter((e) => e.body.asserted).length }; }
  else {
    const doc = last.body.doc, mark = live.filter((e) => e.kind === "reading.difference" && e.body.doc === doc).at(-1); if (!mark) throw new Error("nobody was told otherwise about this text"); const order = new Map(layerOf(P, h, doc).mentions.map((m) => [m.entry, m.order])), records = new Set(mark.body.touched.map((id) => order.get(id)));
    const joins = new Map(all.filter((e) => e.kind === "penelope.join").map((e) => [e.id, e])), stands = (a, b) => { const x = joins.get(a), y = joins.get(b); return a === b || Boolean(x && y && x.addr === y.addr && x.body.to === y.body.to); }, r = resegment(h, last, { records, refer, stands });
    said = { janus: "cut again", sentences: `${records.size} of ${last.body.records.length}`, clausesCut: r.cut, superseded: r.wrote.length, leftAsTheyWere: r.held };
  }
  wordClauses(P, h); return said;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const a = process.argv.slice(2), again = a.includes("--again"), [dir, source = null, more] = a.filter((x) => x !== "--again"), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir || more) refuse("usage: node native/organs/cut-held.mjs <logdir> [--again] [<source>]"); if (!lib) refuse("set PHAROS_LIB to the log library's module: janus holds no log library of its own");
  try { console.log(JSON.stringify(cutHeld({ P: await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), dir: path.resolve(dir), source, again }))); } catch (e) { refuse(String(e?.message ?? e)); }
}
