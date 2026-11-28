#!/usr/bin/env node
// scripts/binding-run.mjs [--window N] [--kinds pronoun,definite-description]     janus's step on the trail (2026-11-28)
//
// A thin runner: it opens the shared log through janus's own door (log name $PHAROS_LOG, directory $PHAROS, pointer $JANUS_PHAROS_JSON),
// reads `text-reading` (the reader's rows) and `text-referents` (the beings and where each is mentioned) BY KIND, whoever wrote them, and
// for every text that has both writes one `binding` entry per anaphor (native/organs/binding-evidence.mjs: every candidate, the facts about
// each pairing, no choice), `of` the two entries read and with `doc` the text's own address, so penelope's runner finds them by kind.
// It reads no text and calls no reader. One pass, then exit. A second pass over an unchanged log writes nothing: an anaphor whose live
// entry already has this body is counted `already`, so the trace left the first time is the work not done the second.
// A text with rows and no referents entry (or the reverse) is a typed gap, counted, never a guess.
import { openDoor } from "../native/organs/pharos-door.mjs";
import { bindingsOf, bindingEntries, KIND, CELL } from "../native/organs/binding-evidence.mjs";
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const window = arg("--window") != null ? Number(arg("--window")) : undefined, kinds = arg("--kinds") ? arg("--kinds").split(",") : undefined;
const door = await openDoor({});
if (!door.on) { console.error(`janus's pharos door is off: ${door.why}`); process.exit(1); }
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v));
const last = (es) => { const m = new Map(); for (const e of es ?? []) m.set(e.addr, e); return m; };
const es = door.ask(["text-reading", "text-referents", KIND]); if (!es) { console.error(`could not read the log: ${door.counts.lastReason}`); process.exit(1); }
const readings = last(es.filter((e) => e.kind === "text-reading")), referents = last(es.filter((e) => e.kind === "text-referents")), have = last(es.filter((e) => e.kind === KIND));
const out = { log: door.log, texts: 0, anaphors: 0, woven: 0, already: 0, refused: 0, gaps: [] };
door.declare(KIND, CELL, "janus's structure: every candidate bond an anaphor could have, with the facts about each pairing; no choice made");
for (const [addr, rd] of readings) {
  const sha = addr.slice("reading:".length), rf = referents.get(`referents:${sha}`);
  if (!rf) { out.gaps.push({ text: sha, gap: "no_referents_entry" }); continue; }
  const rows = rd.body?.rows; if (!Array.isArray(rows)) { out.gaps.push({ text: sha, gap: "no_rows" }); continue; }
  const beings = (rf.body?.referents ?? []).flatMap((r) => (r.spans ?? []).map(([at, end]) => ({ being: r.ref, at, end })));
  const result = bindingsOf(rows, beings, { ...(window !== undefined ? { window } : {}), ...(kinds ? { kinds } : {}) });
  out.texts += 1;
  for (const e of bindingEntries(result, { doc: `text:${sha}` })) {
    out.anaphors += 1; const prev = have.get(e.addr);
    if (prev && canon(prev.body) === canon(e.body)) { out.already += 1; continue; }
    if (door.weave({ ...e, of: [rd.id, rf.id] })) out.woven += 1; else out.refused += 1;
  }
}
for (const addr of referents.keys()) if (!readings.has(`reading:${addr.slice("referents:".length)}`)) out.gaps.push({ text: addr.slice("referents:".length), gap: "no_reading_entry" });
console.log(JSON.stringify(out)); process.exit(out.refused ? 1 : 0);
