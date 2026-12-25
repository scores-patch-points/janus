#!/usr/bin/env node
// janus/native/organs/relate-mentions.mjs — JANUS'S STEP ON THE LOG FOR WHO MAY BE ONE. One process; it is given the log's folder and nothing else. It loads no other
// part: khôra's sentences and mentions reach it as her entries on that log (mention-links.mjs layerOf), and what follows from structure leaves it as janus's:
//   janus.mention_link    the same word again; one being per speaking person. Proposed, never believed here.
//   janus.possibilities   for every third-person pointing word (a pronoun, a determiner standing as a participant, a subject its verb carries): every earlier
//                         mention within reach, none chosen and none weighed. Where janus stops. How much each bears is the reader's to say; the call is Penelope's.
//   janus.link_run        what the run did and did not do. No presence rung is handed in, so no anaphor is bound, and the run says so.
//   relateMentions({ P, dir, reach })              every document khôra has observed on the log; run again on the same log it adds nothing
//   node native/organs/relate-mentions.mjs <logdir> [reach]   the same, as janus's own step: started by whoever runs the instance, after khôra's step
// env for the command: PHAROS_LIB (the log library's module, a path or a file URL; no default).
// TYPED GAP: reach, how many sentences back a pointing word is offered mentions from, is 8: typed in, not measured.
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { layerOf, linksOf, offersOf, depositLinks, depositPossibilities } from "./mention-links.mjs";

export const REACH = 8;

/** relateMentions({ P, dir, reach }) → [{ doc, links: { type: n }, added, withdrawn, pointing, offers, reach, unbound }], one for each document on the log */
export function relateMentions({ P, dir, reach = REACH }) {
  const h = P.open("reading", { dir, writer: "janus" }), docs = [...new Set(P.entries(h).filter((e) => e.kind === "observation" && e.body.doc).map((e) => e.body.doc))], out = [];
  for (const doc of docs) {
    const layer = layerOf(P, h, doc), full = linksOf(layer), wrote = depositLinks({ P, dir, doc }, { ...full, quiet: true });
    const offers = offersOf(layer, { reach, who: "third" }).map((x) => ({ ...x, who: "third" })), made = depositPossibilities({ P, dir, doc }, offers), types = {};
    for (const l of full.links) types[l.type] = (types[l.type] ?? 0) + 1;
    out.push({ doc, links: types, added: wrote.added, withdrawn: wrote.withdrawn, pointing: offers.length, offers: made.added, reach, unbound: full.unbound });
  }
  return out;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir, reachArg] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir) refuse("usage: node native/organs/relate-mentions.mjs <logdir> [reach]");
  if (!lib) refuse("set PHAROS_LIB to the log library's module: janus holds no log library of its own");
  const reach = reachArg === undefined ? REACH : Number(reachArg); if (!Number.isInteger(reach) || reach < 0) refuse("reach is a whole number of sentences");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  for (const o of relateMentions({ P, dir: path.resolve(dir), reach })) console.log(JSON.stringify({ janus: "related", ...o }));
}
