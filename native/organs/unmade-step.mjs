#!/usr/bin/env node
// janus/native/organs/unmade-step.mjs — JANUS'S STEP ON THE LOG FOR A CONNECTION THE TEXTS LEAVE UNMADE. One process; it is given the log's folder and nothing else, and it loads no other part.
// It reads janus's own `janus.link` (a doing with each kāraka slot filled by a REFERENT id) where the log holds it, and the reader's `panini.link_data` (which WORD stands in
// which place of which doing) only where it does not; the entry says which layer it read, and names a gap when it was the words. It writes one `janus.unmade` a log:
//   pairs   each two things no reading ties, where a reading ties the first to a third and another reading ties that third to the second: the bridges, how many readings say each side,
//           and the readings themselves. NOTHING SAYS IT IS TRUE, or worth trying: only that the texts here have the two sides and not the span across them.
//   A connection is CON·Ground: the field of connections the readings leave open, never a connection that holds (CON·Figure, `bond`).
// WHAT TIES TWO THINGS: both stand in a place of one doing, in one reading. Which places count is handed in (`through`, the kārakas of the doer, the done-to, the one given to and the means),
//   so no place is typed here as the only one. A doing is not a thing: a word that heads a doing is in no pair of its own.
// THE SAME LOG GIVES THE SAME ENTRY: things are ordered by their own words, pairs by how much carries them, then by their words; no clock and no draw.
// WHAT IS NOT KNOWN HERE (said on the entry): two words for one thing are two things (the readings' `same` is not read, and no dictionary is asked), so a pair may be one thing named twice;
//   which side of a pair is the doer is not kept, so a pair is not a direction; nothing says a reading is a paper, nor when it was read; a tie is not a cause.
//   tiesOf({ links, through })               pure: what ties two things, the one rule
//   unmadeOf({ links, through })            pure
//   node native/organs/unmade-step.mjs <logdir>  env: PHAROS_LIB (the log library's module; no default)
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.unmade", CELL = "CON·Ground";
export const WORD_LAYER_GAP = "read_from_the_reader's_words_not_from_referents";
/** the one kind janus reads for cross-work identity, and never writes: Penelope says which per-work referents are one thing ({ one, referents: [...] }). Without it a span cannot cross works. */
export const STANDING_KIND = "penelope.standing";
export const NO_STANDING_GAP = "no_penelope.standing_on_this_log_so_no_span_crosses_works";
export const GAPS = Object.freeze(["two_beings_of_one_name_in_two_readings_are_one", "one_thing_named_twice_unread", "direction_of_a_pair_unkept", "when_a_reading_was_made_unread", "a_tie_is_not_a_cause"]);
/** the places through which two things of one doing are tied: the doer, the done-to, the one given to, the means. Handed in, never read off the words */
export const THROUGH = Object.freeze(["kartṛ", "karman", "sampradāna", "karaṇa"]);
const pairKey = (a, b) => (a < b ? `${a}\u0001${b}` : `${b}\u0001${a}`);

/** linksFromJanus(entries) → the links of `tiesOf`'s shape, read from `janus.link`: a doing with each kāraka slot filled by a REFERENT id (link-step.mjs). An open
 *  pointing word fills no slot here: nothing is chosen. A referent is Penelope's loan inside ONE work, so two readings' referents are two things until somebody says
 *  they are one — that is `standing`, and nothing in the suite writes it yet. Read this way a span across works waits on that; read from the reader's `panini.link_data`
 *  it does not, because those args are words, which is the weaker thing and is said on the entry. */
export const linksFromJanus = (entries) => entries.map((e) => ({ doc: e.body.doc, karaka: (e.body.slots ?? []).filter((s) => s.referent && !s.open).map((s) => ({ arg: s.referent, head: e.body.doing?.place ?? e.addr, role: s.karaka })) }));

/** tiesOf({ links, through }) → { tiedIn: Map(pair → Set(readings)), seen: Map(thing → Set(readings)), heads: Set(doings) }
 *  links: [{ doc, karaka: [{ arg, head, role }] }] as panini writes them. Two args of one head, each in one of `through`, are tied in that reading.
 *  THE ONE RULE for what ties two things: whoever asks what is tied and whoever asks what is unmade read it from here, so neither can drift from the other. */
export function tiesOf({ links, through = THROUGH, standing = null }) {
  const ok = new Set(through), tiedIn = new Map(), heads = new Set(), seen = new Map();
  // A THING IS A BEING, NOT A WORD (2026-12-28): where the log gives standing, a word is taken only as the being it stands for, and a word the reader gave no being
  // (a pronoun on loan, a bare qualifier) is no end of a span. With no standing handed in every arg stands, and the entry says so.
  const stands = (w) => (standing ? standing.get(w) ?? null : w);
  for (const { doc, karaka } of links ?? []) {
    const byHead = new Map();
    for (const k of karaka ?? []) { if (!k?.arg || !k?.head) continue; heads.add(String(k.head)); if (!ok.has(k.role)) continue; const a = stands(String(k.arg)); if (!a) continue; const h = `${doc}\u0001${k.head}`; (byHead.get(h) ?? byHead.set(h, new Set()).get(h)).add(a); }
    for (const args of byHead.values()) { const xs = [...args].sort(); for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { const k = pairKey(xs[i], xs[j]); (tiedIn.get(k) ?? tiedIn.set(k, new Set()).get(k)).add(doc); (seen.get(xs[i]) ?? seen.set(xs[i], new Set()).get(xs[i])).add(doc); (seen.get(xs[j]) ?? seen.set(xs[j], new Set()).get(xs[j])).add(doc); } }
  }
  // a word that heads a doing somewhere is a doing, not a thing: it carries no pair of its own
  const headStands = new Set([...heads].map((x) => stands(x) ?? x));
  for (const k of [...tiedIn.keys()]) { const [a, b] = k.split("\u0001"); if (headStands.has(a) || headStands.has(b)) tiedIn.delete(k); }
  return { tiedIn, seen, heads };
}

/** unmadeOf({ links, through }) → { pairs, count }: the spans across two sides the readings state and never join */
export function unmadeOf({ links, through = THROUGH, standing = null }) {
  const { tiedIn, seen } = tiesOf({ links, through, standing });
  const near = new Map(); for (const k of tiedIn.keys()) { const [a, b] = k.split("\u0001"); (near.get(a) ?? near.set(a, new Set()).get(a)).add(b); (near.get(b) ?? near.set(b, new Set()).get(b)).add(a); }
  const open = new Map();
  for (const [b, ends] of near) { const xs = [...ends].sort();
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) { const a = xs[i], c = xs[j], k = pairKey(a, c); if (tiedIn.has(k)) continue;
      const left = tiedIn.get(pairKey(a, b)), right = tiedIn.get(pairKey(b, c)); if (!left || !right) continue;
      const bridges = open.get(k) ?? open.set(k, new Map()).get(k); if (!bridges.has(b)) bridges.set(b, { through: b, left: [...left].sort(), right: [...right].sort() }); } }
  const pairs = [...open].map(([k, bridges]) => { const [a, c] = k.split("\u0001"), B = [...bridges.values()].sort((x, y) => (x.through < y.through ? -1 : 1));
    const docs = new Set(B.flatMap((x) => [...x.left, ...x.right])), apart = B.every((x) => !x.left.some((d) => x.right.includes(d)));
    return { ends: [a, c], bridges: B, carried: { bridges: B.length, readings: docs.size, apart }, seen: { [a]: (seen.get(a) ?? new Set()).size, [c]: (seen.get(c) ?? new Set()).size } }; })
    .sort((x, y) => y.carried.bridges - x.carried.bridges || y.carried.readings - x.carried.readings || (x.ends[0] < y.ends[0] ? -1 : x.ends[0] > y.ends[0] ? 1 : x.ends[1] < y.ends[1] ? -1 : 1));
  return { pairs, count: { things: seen.size, tied: tiedIn.size, unmade: pairs.length, apart: pairs.filter((p) => p.carried.apart).length } };
}

/** sayUnmade({ P, dir, most, reasoned, ties }): the spans on this log, and janus's reasoning over the first `reasoned` of them (unmade-reason.mjs; `ties` are handed in, a dictionary's offers) */
export async function sayUnmade({ P, dir, most = 2000, reasoned = 0, ties = null }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  // THE LAYER: janus's own links (a doing with referent ids in its slots) where the log holds them; the reader's link_data (words) only where it does not, and then the entry says so.
  const asLink = live.filter((e) => e.kind === "janus.link" && e.by === WRITER && e.body?.doc && e.body.standing !== "withdrawn");
  const layer = asLink.length ? "janus.link" : "panini.link_data";
  const newest = new Map(); if (!asLink.length) for (const e of live) if (e.kind === "panini.link_data" && e.by === "panini" && e.body?.doc && !(newest.get(e.body.doc)?.at > e.at)) newest.set(e.body.doc, e);
  const from = asLink.length ? [...asLink].sort((a, b) => (a.addr < b.addr ? -1 : 1)) : [...newest.values()].sort((a, b) => (a.body.doc < b.body.doc ? -1 : 1));
  // the beings the reader gave standing, on this same log (khora's `being` entries): every surface it was met under points at the one being, named by its plainest surface
  const standing = new Map();
  for (const e of live) { if (e.kind !== "being" || !e.body?.surface) continue; const name = String(e.body.surface).normalize("NFC").toLowerCase();
    for (const sfc of [e.body.surface, ...(e.body.surfaces ?? [])]) { const w = String(sfc).normalize("NFC").toLowerCase(); const was = standing.get(w); if (!was || was.length > name.length) standing.set(w, name); } }
  for (const e of live) if (e.kind === "being" && e.addr) standing.set(String(e.addr), String(e.body?.surface ?? e.addr).normalize("NFC").toLowerCase());
  // WHO SAYS TWO WORKS' REFERENTS ARE ONE THING: Penelope, on this same log, and nobody else. A referent is lent inside ONE work, so without her saying so no span
  // can cross works and the count is honestly zero. Her entry is `penelope.standing`: body.one is the one thing, body.referents are the per-work referents it stands for.
  // janus only READS it. Same kind, same referent and same word are three different things: her entry is the second, and neither of the others stands in for it.
  const said = new Map();
  for (const e of live) { if (e.kind !== STANDING_KIND || e.by !== "penelope" || !e.body?.one) continue;
    for (const r of e.body.referents ?? []) said.set(String(r), String(e.body.one)); }
  const asKaraka = layer === "janus.link" ? linksFromJanus(from) : from.map((e) => ({ doc: e.body.doc, karaka: e.body.karaka }));
  // a referent id is already nameless: where the links come from janus, the beings' surfaces fold nothing, and only Penelope's standing may
  // on the words, standing is a GATE: a word the reader gave no being is no end of a span. On the referents it is a FOLD only: every referent already stands, and her
  // word folds two of them into one; a referent she has not spoken of stands as itself, inside its own work.
  const fold = layer === "janus.link" ? (said.size ? { get: (r) => said.get(r) ?? r } : null) : standing.size ? standing : null;
  const x = unmadeOf({ links: asKaraka, ...(fold ? { standing: fold } : {}) });
  const kept = x.pairs.slice(0, most);
  let reasons = null;
  if (reasoned > 0) { const { reasonOf } = await import("./unmade-reason.mjs"); reasons = kept.slice(0, reasoned).map((p) => reasonOf(p, { ties })); }
  const body = { readings: layer === "janus.link" ? new Set(from.map((e) => e.body.doc)).size : from.length, layer, through: [...THROUGH], beings: standing.size, said: said.size,
    standing: layer === "janus.link" ? (said.size ? `a thing is a referent Penelope lent inside one work, folded where her ${STANDING_KIND} says two works' referents are one` : `a thing is a referent Penelope lent, inside one work: no ${STANDING_KIND} on this log, so no span crosses works`) : standing.size ? "a thing is a being the reader gave standing" : "no being on this log: every word stood as a thing",
    ...x.count, pairs: kept, kept: kept.length, ...(reasons ? { reasons } : {}),
    gaps: [...GAPS, ...(layer === "panini.link_data" ? [WORD_LAYER_GAP] : []), ...(layer === "janus.link" && !said.size ? [NO_STANDING_GAP] : [])] };
  const addr = `unmade:${from.length ? P.canonical(from.map((e) => e.id)).slice(0, 32) : "none"}`, of = from.map((e) => e.id);
  const prior = live.filter((e) => e.addr === addr && e.by === WRITER).at(-1);
  if (prior && P.canonical(prior.body) === P.canonical(body)) return { wrote: 0, ...x.count };
  P.weave(h, { cell: CELL, kind: KIND, addr, body, of: prior ? [...of, prior.id] : of });
  return { wrote: 1, ...x.count };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir, most, reasoned] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: node native/organs/unmade-step.mjs <logdir> [most pairs kept] [spans reasoned over], with PHAROS_LIB set to the log library's module"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  console.log(JSON.stringify({ janus: "unmade", ...await sayUnmade({ P, dir: path.resolve(dir), ...(most ? { most: +most } : {}), ...(reasoned ? { reasoned: +reasoned } : {}) }) }));
}
