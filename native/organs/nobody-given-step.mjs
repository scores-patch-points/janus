#!/usr/bin/env node
// janus/native/organs/nobody-given-step.mjs — JANUS'S STEP ON THE LOG FOR A WORD THAT ASKS FOR SOMEBODY NOBODY GAVE ("Who ran away?" "They."). One process; it is given the log's folder and nothing else, and it loads
// no other part. Two entries of the reader's reach it, each about the same read: `panini.given_owed` (how strongly each word that could point back is owed an earlier one, said without looking for it) and
// `panini.word_links` (what each word may be on, with the weight left on nobody). Being owed and being there are two things, so they are two entries; what follows from both is janus's:
//   janus.nobody_given   (NUL·Ground)   one a read: for each word { s, row, kind, nobody, surprise, amount }
//        nobody     the reader's own weight on "none of the earlier ones"
//        surprise   −log2(1 − owed), in bits: how surprising it is, if nobody was given, that such a word was used
//        amount     nobody × surprise: the bits to expect. Every word is there, however small its amount: NO LINE IS DRAWN, no kind and no verdict
//   No word in the entry: a word is named by its sentence, row and kind.
//   nobodyGiven({ owed, links })                       pure
//   node native/organs/nobody-given-step.mjs <logdir>  env: PHAROS_LIB (the log library's module; no default)
// WHAT IS NOT KNOWN HERE: whether the one was never told, was told before this text began, is there for all to see ("the sun"), or was told and the reader missed the tie. Said on the entry as gaps.
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.nobody_given", CELL = "NUL·Ground", GAPS = Object.freeze(["why_nobody_unread", "missed_tie_unseen"]);
const r4 = (x) => Math.round(x * 1e4) / 1e4, key = (x) => `${x.s}|${x.row}|${x.kind}`;
/** a word the reader weighed and said nothing owed of, or the other way round, is counted as unmatched and given no amount */
export function nobodyGiven({ owed, links }) {
  const at = new Map((links ?? []).map((l) => [key(l), l])), words = []; let unmatched = 0;
  for (const o of owed ?? []) { const l = at.get(key(o)); if (!l || !(o.share < 1)) { unmatched++; continue; } const surprise = -Math.log2(1 - o.share); words.push({ s: o.s, row: o.row, kind: o.kind, nobody: r4(l.nothing), surprise: r4(surprise), amount: r4(l.nothing * surprise) }); }
  return { words, unmatched };
}
export function sayNobodyGiven({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id)), newest = (f) => live.filter(f).reduce((a, e) => (a && a.at > e.at ? a : e), null), out = [], blob = (id) => { const b = id ? P.getBlob(h, id) : null; return b ? JSON.parse(b.toString("utf8")) : null; };
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  for (const read of new Set(live.filter((e) => e.kind === "panini.given_owed" && e.by === "panini").map((e) => e.body.read))) {
    const o = newest((e) => e.kind === "panini.given_owed" && e.by === "panini" && e.body.read === read), l = newest((e) => e.kind === "panini.word_links" && e.by === "panini" && e.body.read === read), r = live.find((e) => e.kind === "panini.read" && o.of?.includes(e.id));
    // both must have been said of the same read: with one of them missing or older, nothing follows
    const O = blob(o.body.owed), L = l ? blob(l.body.links) : null, gap = o.body.gap ?? (!r ? "read_gone" : !l || !l.of?.includes(r.id) ? "links_unsaid" : !O || !L ? "amounts_not_in_the_log" : l.body.table === null ? "no_weights_on_nobody" : null), x = gap ? { words: [], unmatched: 0 } : nobodyGiven({ owed: O, links: L });
    const body = { read, source: o.body.source ?? null, counted: o.body.counted ?? null, ...(gap ? { gap } : {}), ...x, gaps: [...GAPS] }, of = [r?.id, o.id, l?.id].filter(Boolean), addr = `nobody_given:${read}`, prior = newest((e) => e.addr === addr && e.by === WRITER);
    if (prior && P.canonical(prior.body) === P.canonical(body) && of.every((i) => prior.of.includes(i))) { out.push({ read, wrote: 0 }); continue; }
    P.weave(h, { cell: CELL, kind: KIND, addr, body, of: prior ? [...of, prior.id] : of }); out.push({ read, wrote: 1, ...(gap ? { gap } : { words: x.words.length, unmatched: x.unmatched }) }); }
  return out;
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node native/organs/nobody-given-step.mjs <logdir>, with PHAROS_LIB set to the log library's module"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); for (const o of sayNobodyGiven({ P, dir: path.resolve(dir) })) console.log(JSON.stringify({ janus: "nobody_given", ...o })); }
