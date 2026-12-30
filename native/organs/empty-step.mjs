#!/usr/bin/env node
// janus/native/organs/empty-step.mjs — JANUS'S STEP ON THE LOG FOR WHAT ISN'T THERE. One process; it is given the log's folder and nothing else, and it loads no other part. Three entries of the others reach it:
// khôra's `observation` (the reader's records: what is there), and panini's `panini.owed` (how strongly each slot of a doing is expected) and `panini.missed` (how often the reader shows nothing where something is).
// Expecting and being empty are two things, so they are two entries by two parts. What follows from the three is janus's:
//   janus.empty   (NUL·Ground)   one a document: for each doing, each slot with no filler in the record, its three amounts:
//        surprise   −log2(1 − e + e·m), in bits: how surprising it is that nothing was SEEN there (e: owed; m: missed)
//        missed     e·m / (1 − e + e·m): the chance that something is there and the reader did not show it
//        empty      (1 − e) / (1 − e + e·m): the chance that nothing is there. The two add to one
//      NO KIND AND NO VERDICT. Kinds of emptiness were looked for in five amounts over 64 languages and not found (Panini REGISTER.md, 2026-12-25). Every empty slot is in the entry, however little it surprises.
//      A slot whose expectation failed its own test is named under `untried` with panini's word for it, and is given no amounts.
//   No word in any entry: a doing is named by its place.
//   emptyOf({ records, owed, missed })          pure
//   node native/organs/empty-step.mjs <logdir>  env: PHAROS_LIB (the log library's module; no default)
// WHAT IS NOT KNOWN HERE: why a slot is empty (carried over, left open, held back). `missed` is a poor guide for sending the reader back: on dev, the most likely misses were misses 61 times in 100, against 40 at
// matched gaps taken blind, short of the mark set for it.
import { known, waiting } from "./link-step.mjs"; import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KINDS = Object.freeze({ "janus.empty": "NUL·Ground" }), GAPS = Object.freeze(["why_empty_unread", "reader_filled_it_wrongly_unseen"]);
const r4 = (x) => Math.round(x * 1e4) / 1e4, base = (d) => { const s = String(d ?? ""), i = s.indexOf(":"); return i < 0 ? s : s.slice(0, i); };
/** nothing was seen in a slot owed with share e, by a reader that misses it with share m */
export function notSeen(e, m) { const p = 1 - e + e * m; return { surprise: r4(-Math.log2(p)), missed: r4((e * m) / p), empty: r4((1 - e) / p) }; }
export function emptyOf({ records, owed, missed }) {
  const there = new Map(), miss = new Map((missed?.doings ?? []).map((d) => [d.place, d.slots])), said = owed?.said_by ?? {}, out = [], count = { doings: 0, filled: 0, empty: 0 };
  (records ?? []).forEach((rec, s) => { const id = new Map(Object.entries(rec.surface?.keyOfId ?? {}).map(([i, k]) => [k, i])); for (const a of rec.meaning?.arcs ?? []) { const slot = said[base(a.rel)]; if (!slot || !a.from) continue; const at = `s${s}t${id.get(a.from)}`; (there.get(at) ?? there.set(at, new Set()).get(at)).add(slot); } });
  for (const d of owed?.doings ?? []) { count.doings++; const slots = {}, untried = []; for (const [slot, o] of Object.entries(d.slots)) { if (there.get(d.place)?.has(slot)) { count.filled++; continue; } count.empty++; if (owed.standing?.[slot]) untried.push(slot); else slots[slot] = notSeen(o.share, miss.get(d.place)?.[slot] ?? 0); } out.push({ place: d.place, slots, untried }); }
  return { doings: out, count };
}
const newer = (m, k, e) => { if (!(m.get(k)?.at > e.at)) m.set(k, e); };
const heard = () => { const owed = new Map(), missed = new Map(), said = new Map(), seen = new Map(), due = new Set(); return { owed, missed, said, seen, due, take(e) {
  if (e.kind === "observation" && e.by === "khora") seen.set(e.id, e);
  else if (e.kind === "panini.owed" && e.by === "panini") { newer(owed, e.body.doc, e); due.add(e.body.doc); } else if (e.kind === "panini.missed" && e.by === "panini") { newer(missed, e.body.doc, e); if (owed.has(e.body.doc)) due.add(e.body.doc); }
  else if (e.by === WRITER && e.kind === "janus.empty") newer(said, e.addr, e); } }; };
/** says it of each document that something new was said about; the others are not gone through */
export function sayEmpty({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), out = [];
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const K = known(P, h, heard);
  for (const doc of waiting(K.due)) {
    const owed = K.owed.get(doc), missed = K.missed.get(doc) ?? null, obs = K.seen.get(owed.of?.find((id) => K.seen.has(id)));
    // what is owed was said of one observation: with that one gone, or its misses not said, nothing follows
    const gap = owed.body.gap ?? (!obs ? "observation_gone" : !missed || !missed.of?.includes(obs.id) ? "misses_unsaid" : null), x = gap ? { doings: [], count: null } : emptyOf({ records: obs.body.records, owed: owed.body, missed: missed.body });
    const body = { doc, table: owed.body.table ?? null, ...(gap ? { gap } : {}), ...x, gaps: [...GAPS] }, of = [obs?.id, owed.id, missed?.id].filter(Boolean), addr = `empty:${doc}`, prior = K.said.get(addr) ?? null;
    if (prior && P.canonical(prior.body) === P.canonical(body) && of.every((i) => prior.of.includes(i))) { out.push({ doc, wrote: 0 }); continue; }
    P.weave(h, { cell: KINDS["janus.empty"], kind: "janus.empty", addr, body, of: prior ? [...of, prior.id] : of }); out.push({ doc, wrote: 1, ...(gap ? { gap } : x.count) }); }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node native/organs/empty-step.mjs <logdir>, with PHAROS_LIB set to the log library's module"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); for (const o of sayEmpty({ P, dir: path.resolve(dir) })) console.log(JSON.stringify({ janus: "empty", ...o })); }
