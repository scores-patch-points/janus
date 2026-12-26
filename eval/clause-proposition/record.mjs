#!/usr/bin/env node
// record.mjs: how recorded.json was made. Three steps, with the reader's own commands between them; this file loads no other part.
//   0  the reader's pharos-member.mjs as the one member of the log (PHAROS_MEMBERS names a roster with it), and `node <pharos>/lib/members-run.mjs <logdir> reading`: it joins the log
//   1  node eval/clause-proposition/record.mjs ask <logdir> <rowsfile>     puts each sentence on the log named "reading" as a `text` entry, and writes the hand-corrected parses as a rows file
//      then members-run.mjs again: the reader answers each text with `panini.read`; and in its checkout   node chain/entity-read.mjs <logdir> "clause-proposition, corrected by hand" <rowsfile> en   for the corrected parses
//   2  node eval/clause-proposition/record.mjs keep <logdir>               copies those `panini.read` entries, with their EOT records, into recorded.json
// env: PHAROS_LIB (the log library's module); no default.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { CASES } from "./run.mjs";
const ASKER = "clause-proposition", HAND = "clause-proposition, corrected by hand", gold = JSON.parse(fs.readFileSync(new URL("./gold.json", import.meta.url)));
const [what, dir, rowsfile] = process.argv.slice(2), lib = process.env.PHAROS_LIB;
if (!lib || !dir || !["ask", "keep"].includes(what) || (what === "ask" && !rowsfile)) { console.error("refused: set PHAROS_LIB, and say `ask <logdir> <rowsfile>` or `keep <logdir>`"); process.exit(2); }
const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), h = P.open("reading", { dir: path.resolve(dir), writer: ASKER, members: false });
if (what === "ask") {
  if (!P.hasKind(h, "text")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:text", body: { name: "text", cell: "NUL·Ground" } });
  for (const [i, [text]] of CASES.entries()) P.weave(h, { cell: "NUL·Ground", kind: "text", addr: `clause-proposition:${i + 1}`, body: { text, language: "en" } });
  const rows = (conllu) => conllu.trim().split("\n").map((l) => l.split("\t")).map(([id, form, lemma, upos, , feats, head, deprel]) => ({ id: +id, form, lemma, upos, feats, head: +head, deprel }));
  fs.writeFileSync(rowsfile, JSON.stringify(Object.values(gold).map(rows)));
} else {
  const all = P.entries(h), asked = new Map(all.filter((e) => e.kind === "text" && e.by === ASKER).map((e) => [e.id, e])), out = { machine: {}, hand: {} };
  for (const e of all) { if (e.kind !== "panini.read" || e.by !== "panini") continue;
    const entry = { id: e.id, by: e.by, kind: e.kind, cell: e.cell, addr: e.addr, body: e.body }, records = JSON.parse(P.getBlob(h, e.body.records).toString("utf8")), ask = asked.get(e.of?.[0]);
    if (ask) out.machine[ask.addr.split(":")[1]] = { entry, records }; else if (e.body.source === HAND) Object.keys(gold).forEach((n, i) => { out.hand[n] = { entry, records: [records[i]] }; }); }
  const missing = [...CASES.keys()].map((i) => i + 1).filter((n) => !out.machine[n]), hand = Object.keys(gold).filter((n) => !out.hand[n]);
  if (missing.length || hand.length) { console.error(`refused: no answer of the reader's on this log for ${[...missing, ...hand.map((n) => `corrected ${n}`)].join(", ")}`); process.exit(2); }
  fs.writeFileSync(new URL("./recorded.json", import.meta.url), JSON.stringify(out) + "\n");
}
