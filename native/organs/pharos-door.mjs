// native/organs/pharos-door.mjs — janus's own door onto the shared log (pharos), 2026-11-14.
// The ruling: no repo reports to another; each writes its own entries to the log
// directly and reads the others' entries from it. This file is the only place
// janus opens pharos. The library is the one handed in (PHAROS_LIB), held to a
// PIN: the pointer file says which bytes it must be ({ sha256 }). It loads no code
// the pointer names (a `lib` in it is not read), and knows no other repo at all.
//
//   pointer = opts.pointer, else $JANUS_PHAROS_JSON, else <this checkout>/pharos.json
//   log     = opts.log, else $PHAROS_LOG, else "fold"   (one shared log; a plain token)
//   writer  = "janus" (one file per writer inside the log's directory)
//
// No library, no pointer, or a library whose bytes do not match the pin: the door is OFF and
// says why. Nothing is written anywhere else in its place, and nothing throws:
// a caller keeps its own record and counts the miss. Writing here is additive,
// never blocking, the caller decides what a miss costs.
//
// COST, DISCLOSED: pharos's weave re-reads its view per call (measured in the
// pharos notes at about 0.2 s per call at 3,000 entries). Fine for a run of a
// few dozen claims; a bulk path is pharos's to add, not this file's.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const WRITER = "janus";
const TOKEN = /^[A-Za-z0-9._-]+$/;

/** openDoor({ pointer, log, dir, writer }) -> { on, why, log, weave, fold, ask, declare, counts, cellOf, cellsWhy }. Never throws. */
export async function openDoor({ pointer = null, log = null, dir = null, writer = WRITER } = {}) {
  const counts = { woven: 0, refused: 0, lastReason: null };
  const off = (why) => ({ on: false, why, log: null, counts, weave: () => { counts.refused += 1; counts.lastReason = why; return null; }, fold: () => null, ask: () => null, declare: () => null, cellOf: null });
  try {
    const name = log ?? process.env.PHAROS_LOG ?? "fold";
    if (!TOKEN.test(name)) return off(`log name must be a plain token: ${name}`);
    const ptrPath = pointer ?? process.env.JANUS_PHAROS_JSON ?? path.join(HERE, "..", "..", "pharos.json");
    if (!fs.existsSync(ptrPath)) return off(`no pharos pointer at ${ptrPath}`);
    const ptr = JSON.parse(fs.readFileSync(ptrPath, "utf8"));
    if (!process.env.PHAROS_LIB) return off("no log library: set PHAROS_LIB to its module");
    const lib = process.env.PHAROS_LIB.startsWith("file:") ? fileURLToPath(process.env.PHAROS_LIB) : path.resolve(process.env.PHAROS_LIB);
    const got = crypto.createHash("sha256").update(fs.readFileSync(lib)).digest("hex");
    if (got !== ptr.sha256) return off(`pharos lib at ${lib} is not the pinned one (${got.slice(0, 12)} vs ${String(ptr.sha256).slice(0, 12)})`);
    const P = await import(pathToFileURL(lib).href);
    // OPTIONAL fold layer: pharos's sig.mjs, used only if the pointer pins it ({ sig: { sha256 } }), from beside the library, and the bytes match. Without it nothing changes but speed.
    let SIG = null;
    if (ptr.sig?.sha256) { try { const sl = path.join(path.dirname(lib), "sig.mjs"); if (crypto.createHash("sha256").update(fs.readFileSync(sl)).digest("hex") === ptr.sig.sha256) SIG = await import(pathToFileURL(sl).href); } catch { SIG = null; } }
    // OPTIONAL cube: pharos's cells.mjs (the 27 cells as read-only data), used only if the pointer pins it ({ cells: { sha256 } }), from beside the library, and the bytes match. Janus reads the cube through this door and imports no other repo for it; a caller that needs a cell and finds cellOf null refuses, never guesses.
    let CELLS = null, cellsWhy = ptr.cells?.sha256 ? null : "no cells pin in the pointer";
    if (ptr.cells?.sha256) { try { const cl = path.join(path.dirname(lib), "cells.mjs"); const g = crypto.createHash("sha256").update(fs.readFileSync(cl)).digest("hex"); if (g === ptr.cells.sha256) CELLS = await import(pathToFileURL(cl).href); else cellsWhy = `cells lib at ${cl} is not the pinned one (${g.slice(0, 12)} vs ${String(ptr.cells.sha256).slice(0, 12)})`; } catch (e) { CELLS = null; cellsWhy = `could not load cells: ${e?.message ?? e}`; } }
    const h = P.open(name, { writer, ...(dir ? { dir } : {}) });
    const weave = (input) => {
      try { const e = P.weave(h, input); counts.woven += 1; return e; }
      catch (e) { counts.refused += 1; counts.lastReason = `${e?.code ?? "ERR"} ${e?.message ?? e}`; return null; }
    };
    const fold = (filter = {}) => { try { return P.fold(h, filter).entries; } catch (e) { counts.lastReason = String(e?.message ?? e); return null; } };
    /** ask(kinds) -> the live entries of just those kinds, in log order (a layer gets what it wants, not the whole log); null if the read failed. Through pharos's `kinds` fold when pinned, else a filter of the full fold: the same entries either way. */
    const ask = (kinds) => {
      try { if (SIG) return SIG.runFold("kinds", h, { kinds: [...kinds].sort() }); const want = new Set(kinds); return P.fold(h, {}).entries.filter((e) => want.has(e.kind)); }
      catch (e) { counts.lastReason = String(e?.message ?? e); return null; }
    };
    /** declare(name, cell, why): a kind is an entry, written once before its first mark. */
    const declare = (kind, cell, why) => {
      const have = (fold({ kind: "kind" }) ?? []).find((e) => e.body?.name === kind);
      if (have) return have;
      return weave({ cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell, why } });
    };
    return { on: true, why: "open", log: name, counts, weave, fold, ask, declare, sig: !!SIG, cellOf: CELLS?.cellOf ?? null, cellsWhy };
  } catch (e) { return off(`could not open pharos: ${e?.message ?? e}`); }
}
