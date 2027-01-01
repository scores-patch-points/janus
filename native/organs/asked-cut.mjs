#!/usr/bin/env node
// janus/native/organs/asked-cut.mjs — JANUS'S STEP FOR WHAT ANOTHER PART ASKS TO HAVE CUT INTO CLAIMS (owner, 2026-12-25: "repos should never call each other and all just write to an instances shared
// pharos"). A part that wanted a meaning cut, or its own thinking cut before it is weighed, used to load this repo's code from a checkout. Now it writes what it wants as an entry; this step does it with
// clauses.mjs, writes janus's own clauses where the ask says, and answers. One process, and it loads no other part.
//   <part>.to_cut → janus.cut   (SEG·Figure)   on the log named "cut": every ask with no answer is answered, by an entry that rests on it
//     ask     { as, asks, n }            `asks`: a blob, a JSON list
//     answer  { ask, as, n, answers }    `answers`: a blob, a JSON list in the same order, each { v } or { gap } (why this one was not cut);   or { ask, as, refused }: the whole ask could not be done
//             an ask that says pack: "br" has its list packed (brotli), and so is the answer, whose body says it too
//   as "clauses"   each { meaning, language }: an EOT meaning                                     → the clauses it holds, as clausesOf gives them (nothing else is written)
//      "kin"       each { word, p? }: an English noun, or a verb (p: "verb")                                        → { word, same, does, giver }: the words WordNet sets beside it and the doings that say it (word-kin.mjs)
//      "without"   each { supposed: { verb, year? }, doing: { verb, year?, otherCause? } }: a doing, and a thing supposed not to have been → { verdict: falls | stands | may, rule } (without-it.mjs)
//      "standing"  each { within, name, observations }: every observation on the log `name` in the folder `within` of this one that is not yet cut is cut, by an entry of janus's own
//                                                                                                 → for each of `observations`, the keys of the claims that stand
//      "mentions"  each { layer, reach } (a blob: khôra's mentions and the rows of their sentences) or { doc, reach } (one document as khôra left it on this folder's reading log)
//                                                                                                 → { links, offered }: the same-word and same-person links, and what each mention may be, for third person, first and second, and nouns
//                                                                                                   (mention-links.mjs). For a `doc` what each may be is also written there, as janus.possibilities, and `added` says how many were new
//      "posed"     each { layer } or { doc }, with written: true for the written mentions alone, agreement: false to leave number and gender out
//                                                                                                 → { placed, fired, anaphors, features }: the document laid out so that the reader can say what each anaphor points at (mention-links.mjs posed)
//      "linked"    each the same, and { pointed, rung, dials }: the reader's answer to that, and what gave it
//                                                                                                 → { links, unbound, possible? }, the presence lines among them. With write: "links" or "possible", and a `doc`, they are also written on the
//                                                                                                   reading log as janus's own (janus.mention_link, janus.possibilities), and `wrote` says what was new
//      "concepts"  each { held, text, of, language, things }: what one language says at the places of a text, laid to the concepts held   → { held, joined, born, open, once } (concepts-by-place.mjs); what is held is the asker's to keep
//      "referred"  each { records, mentions, joins }: records in EOT, khôra's mentions, who is held to be one with whom ([[from, { to, entry }], ...])
//                                                                                                 → for each record { clauses, unplaced }: the clauses cut from it once each word says whom it stands for (referents.mjs)
// usage: node native/organs/asked-cut.mjs <logdir> [--stay]    --stay: goes on answering until it is stopped, or until whoever started it with a pipe on its input is gone. Run again it adds nothing.
// env: PHAROS_LIB (the log library's module; no default). The reader's three measured tables are read off this log (`panini.table`, written by the reader's own step when it starts; clauses.mjs tablesOff): without one of them what
// was only wished would pass for what was done, or the other way about, and the asker would not know. So a way that cuts (NEEDS) is refused by the table's name while one is not there. With --stay it waits for the reader first, at
// most WAIT, for the reader's step may have been started a moment after this one. Run once, the command refuses and writes nothing. The answer names the tables it was cut by (`tables`: their entries).
import path from "node:path"; import { existsSync, fstatSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib"; import { clausesOf, currentClauses, openJanus, segment, tablesOff } from "./clauses.mjs"; import { kin } from "./word-kin.mjs"; import { layLanguage } from "./concepts-by-place.mjs"; import { withoutIt } from "./without-it.mjs"; import { depositLinks, depositPossibilities, layerOf, linksOf, offersOf, posed } from "./mention-links.mjs"; import { referentsOf } from "./referents.mjs";
export const ASKS = ".to_cut", ANSWER = "janus.cut", CELL = "SEG·Figure", LOG = "cut", WAIT = 120000; const NEEDS = new Set(["clauses", "standing", "referred"]);
const said = (e) => String(e?.message ?? e).slice(0, 200);
/** an ask that says pack: "br" has its list packed on the log, and its answer is packed too (its body says so): what is written stays small */
const tight = (x, pack) => { const b = Buffer.from(JSON.stringify(x)); return pack ? brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }) : b; }, loose = (b, pack) => { if (pack != null && pack !== "br") throw new Error(`no such way of packing: ${pack}`); return JSON.parse((pack ? brotliDecompressSync(b) : b).toString("utf8")); };
/** the entries of the tables in use: the newest of each name, as clauses.mjs takes them */
const tabledBy = (all) => Object.values(Object.fromEntries(all.filter((e) => e.kind === "panini.table" && e.by === "panini").map((e) => [e.body.name, e.id])));
/** openStep({ P, dir, wait }) → { lacks() → the reader's tables that are not on this log, answerAll() → how many were answered }. `wait`: for how long an ask is left standing while a table it needs is not there */
export function openStep({ P, dir, wait = 0 }) {
  const base = path.resolve(dir), h = P.open(LOG, { dir: base, writer: "janus", members: false, only: (k) => k === ANSWER || k.endsWith(ASKS) || k === "panini.table" /* of the log, what is asked and answered here, and no more */ }), done = new Set(), since = new Map(); if (!P.hasKind(h, ANSWER)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ANSWER}`, body: { name: ANSWER, cell: CELL } });
  const layerIn = ({ layer, doc, written }) => { const L = doc ? layerOf(P, P.open("reading", { dir: base, writer: "janus" }), doc) : JSON.parse(P.getBlob(h, layer).toString("utf8")); return written ? { ...L, mentions: L.mentions.filter((m) => m.kind === "written") } : L; };
  const WAYS = {
    clauses: ({ meaning, language }) => clausesOf(meaning, language),
    kin: ({ word, p }) => kin(word, p),
    without: (x) => withoutIt(x),
    concepts: ({ held = [], ...said }) => layLanguage(held, said),
    standing({ within, name, observations }) { const to = path.resolve(base, String(within)); if (!to.startsWith(base + path.sep)) throw new Error("the folder named leads out of this log"); const j = openJanus(to, name); segment(j); const by = new Map(observations.map((o) => [o, []])); for (const c of currentClauses(P.entries(j))) by.get(c.body.observation)?.push(c.body.key); return observations.map((o) => by.get(o)); },
    mentions({ layer, doc, reach }) { const L = layerIn({ layer, doc }), offered = ["third", "speech", "noun"].map((who) => [who, offersOf(L, { reach, who })]);
      return { links: linksOf(L).links, offered, ...(doc ? { added: depositPossibilities({ P, dir: base, doc }, offered.flatMap(([, list]) => list.filter((o) => o.candidates.length))).added } : {}) }; },
    posed({ agreement = true, ...of }) { const { placed, fired, anaphors, features } = posed(layerIn(of), { agreement }); return { placed, fired, anaphors, features }; },
    linked({ pointed, rung = null, dials = null, agreement = true, write = null, ...of }) { if (!pointed) throw new Error("what each anaphor points at was not given (`pointed`)"); if (write && !of.doc) throw new Error("only a document on the log is written to"); const out = linksOf(layerIn(of), { pointed, agreement }), at = { P, dir: base, doc: of.doc };
      if (!write) return out; if (write === "links") return { ...out, wrote: depositLinks(at, { ...out, rung, dials }) }; if (write === "possible" && out.possible) return { ...out, wrote: depositPossibilities(at, out.possible) }; throw new Error(`nothing of that name to write: ${write}`); },
    referred({ records, mentions, joins }) { return referentsOf(records, mentions, new Map(joins)).map((o, i) => ({ clauses: clausesOf(o.meaning, records[i].language), unplaced: o.unplaced })); },
  };
  function cut({ as, asks, pack }) { if (!Object.hasOwn(WAYS, String(as))) throw new Error(`no such way of cutting: ${as}`); const list = loose(P.getBlob(h, asks), pack); if (!Array.isArray(list)) throw new Error("the asks are not a list"); return list.map((x) => { try { return { v: WAYS[as](x) }; } catch (e) { return { gap: said(e) }; } }); }
  const lacks = () => tablesOff(P, h);
  function answerAll() { const all = P.entries(h), gone = P.takenBack(all); let n = 0, short = null; for (const e of all) if (e.kind === ANSWER && e.by === "janus" && !gone.has(e.id)) done.add(e.body.ask);
    for (const e of all) if (e.kind.endsWith(ASKS) && !gone.has(e.id) && !done.has(e.id)) { const free = P.claim ? P.claim(path.join(base, `.claim-cut-${e.id}`)) : () => {}; if (!free) continue; /* another of these cuts it now: once is enough */ if (P.entries(h).length > all.length && P.entries(h).some((x) => x.kind === ANSWER && x.by === "janus" && x.body.ask === e.id)) { free(); done.add(e.id); continue; } const as = String(e.body.as); let body; try { let tables; if (NEEDS.has(as)) { short ??= lacks(); if (short.length) { if (!since.has(e.id)) since.set(e.id, Date.now()); if (Date.now() - since.get(e.id) < wait) { free(); continue; } throw new Error(`the reader's table${short.length > 1 ? "s" : ""} ${short.join(", ")} ${short.length > 1 ? "are" : "is"} not on this log: what was wished cannot be told from what was done, so nothing is cut`); } tables = tabledBy(all); }
      const out = cut(e.body); const { pack } = e.body; body = { ask: e.id, as, n: out.length, ...(tables ? { tables } : {}), ...(pack ? { pack } : {}), answers: P.putBlob(h, tight(out, pack)) }; } catch (x) { body = { ask: e.id, as, refused: said(x) }; }
      P.weaveUnchained(h, { cell: CELL, kind: ANSWER, addr: `cut:${e.id}`, of: [e.id], body }); free(); done.add(e.id); n++; }
    return n; }
  return { lacks, answerAll };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir, stay, more] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir || more || (stay && stay !== "--stay")) refuse("usage: node native/organs/asked-cut.mjs <logdir> [--stay]"); if (!lib) refuse("set PHAROS_LIB to the log library's module; no default");
  let step, L; try { L = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); step = openStep({ P: L, dir, wait: stay ? WAIT : 0 }); } catch (e) { refuse(said(e)); }
  if (!stay && step.lacks().length) refuse(`the reader has not left its tables on this log (${step.lacks().join(", ")}): without them what was wished cannot be told from what was done, so nothing is cut`);
  const input = fstatSync(0); if (stay && (input.isFIFO() || input.isSocket())) { process.stdin.resume(); process.stdin.on("end", () => process.exit(0)); }
  let n = step.answerAll(); console.log(JSON.stringify({ janus: "cut", answered: n }));
  let idle = 0; while (stay) { await new Promise((r) => setTimeout(r, idle < 250 ? 10 : 200)); await L.giveWay?.(path.resolve(dir)); n = step.answerAll(); idle = n ? 0 : idle + 1; }
}
