#!/usr/bin/env node
// janus/native/organs/reason-step.mjs — JANUS'S REASONING AS ONE STEP ON THE LOG: a process given the log's folder and nothing of any other part. It marks off the claims and writes how
// one clause follows another (clauses.mjs), and answers what is asked (follows.mjs, whose kinds of question and methods are reasoning-library.js's). Nothing is decided here.
//   PHAROS_LIB=<the log library> node reason-step.mjs --log <folder> [--name <log>] [--cues <reasoning cue table>] [--joins-only]
// prints one line of JSON: what it wrote, by kind. --joins-only leaves what is asked unanswered (for whoever needs only the clauses and how they follow).
// NOT DONE: with no dictionary handed in, a number written as a word is not read here (follows.mjs `number`), so a count is not worked.
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { segment, openJanus, tablesOff, writeFollowsOn } from "./clauses.mjs"; import { answer } from "./follows.mjs"; import { cueTable } from "./reasoning-flow.js"; import { mathjsInstrument } from "./instruments.mjs";
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, dir = arg("--log"); if (!dir) { console.error("refused: --log <folder of the log> is needed"); process.exit(2); }
const P = await import(process.env.PHAROS_LIB), h = openJanus(dir, arg("--name") ?? "khora"), file = arg("--cues"), cues = file ? cueTable(JSON.parse(fs.readFileSync(file, "utf8"))) : null, before = P.entries(h).length;
let engines = []; try { engines = [mathjsInstrument(createRequire(import.meta.url)(path.join(path.dirname(fileURLToPath(import.meta.url)), "../vendor/mathjs/math.js")))]; } catch { /* no engine: a sum is a gap and says so */ }
tablesOff(P, h); segment(h); if (process.argv.includes("--joins-only")) writeFollowsOn(h, { P, cues }); else await answer(h, { P, engines, cues });
const wrote = {}; for (const e of P.entries(h).slice(before)) if (e.kind !== "kind") wrote[e.kind] = (wrote[e.kind] ?? 0) + 1; console.log(JSON.stringify({ wrote, ...(cues ? {} : { gap: "no_cue_table: joining words are not read" }) }));
