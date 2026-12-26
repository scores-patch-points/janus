// janus/native/organs/link-fold.mjs — THE READER'S LINK DATA IS FOLDED OFF THE LOG INTO JANUS'S OWN ENTRIES (owner, 2026-12-25: "repos should never call each other and
// all just write to an instances shared pharos"). The reader used to load janus's link-gate and call it from inside a read. Now the reader writes what it computed as an
// entry of its own (`panini.link_data { doc, karaka, bindings }` or `{ doc, identity }`, by writer `panini`), and janus, in its own process, writes the karaka, binding and
// identity entries from it with the same link-gate (link-gate.mjs: same cell, kind, address and body as before). Only entries by writer `panini` are folded.
//   foldLinks({ P, dir, log })   every link-data entry not yet folded; then one `janus.link_fold { data: [ids] }` resting on them, so a second fold adds nothing
// COST: only two writer files are read, the reader's and janus's own (the log library's fileEntries), never the whole view of the log; and the reader's file is read
// again only when it has grown since this process last folded it.
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto";
import { weaveIdentityLinks, weaveKarakaEdges, weaveBindings } from "./link-gate.mjs";
export const FOLD_KIND = Object.freeze({ "janus.link_fold": "REC·Ground" });
const SIZE = new Map();
export function foldLinks({ P, dir, log = "khora" }) {
  const theirs = path.join(dir, "panini.phb"), mine = path.join(dir, "janus.phb"); if (!fs.existsSync(theirs)) return 0;
  const size = fs.statSync(theirs).size; if (SIZE.get(dir) === size) return 0;
  const data = P.fileEntries(theirs).entries.filter((e) => e.kind === "panini.link_data" && (e.by ?? e.writer) === "panini");
  const folded = new Set(fs.existsSync(mine) ? P.fileEntries(mine).entries.filter((e) => e.kind === "janus.link_fold").flatMap((e) => e.body.data ?? []) : []), fresh = data.filter((e) => !folded.has(e.id));
  if (fresh.length) {
    for (const e of fresh) { const b = e.body;
      if (b.identity) weaveIdentityLinks({ P, pharosDir: dir, log, doc: b.doc, edges: b.identity });
      if (b.karaka) weaveKarakaEdges({ P, pharosDir: dir, log, doc: b.doc, edges: b.karaka });
      if (b.bindings) weaveBindings({ P, pharosDir: dir, log, doc: b.doc, bindings: b.bindings }); }
    const h = P.open(log, { dir, writer: "janus" }); for (const [name, cell] of Object.entries(FOLD_KIND)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
    const ids = fresh.map((e) => e.id).sort(), x = { cell: FOLD_KIND["janus.link_fold"], kind: "janus.link_fold", addr: `link_fold:${createHash("sha256").update(ids.join("\n")).digest("hex").slice(0, 32)}`, body: { data: ids } };
    if (typeof P.weaveMany === "function") P.weaveMany(h, [x]); else P.weave(h, x);
  }
  SIZE.set(dir, size); return fresh.length;
}
