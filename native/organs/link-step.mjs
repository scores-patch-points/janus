#!/usr/bin/env node
// janus/native/organs/link-step.mjs — JANUS'S STEP ON THE LOG FOR A DOING WITH ITS ROLES FILLED BY REFERENTS (typed Entity → Link). One process; it is given
// the log's folder and nothing else. It loads no other part. What the reader read, who khôra saw taking part and which nameless referent Penelope lent each
// mention to reach it as THEIR ENTRIES on that log, and what follows from structure leaves it as janus's:
//   janus.link       (CON·Figure)   one doing (a node of the reader's record with one or more kāraka arcs, or a subject its verb carries) with each slot filled
//                                   by a REFERENT id: Penelope's loan as it stands. A held or told pointing word is a join; an open one stays open and carries her
//                                   shares (`possible`, `nothing`, `unplaced`). Nothing is chosen here. It rests (`of`) on the observation and on each filler's
//                                   mention, loan and call, so a link walks down to the passage.
//   janus.link_fold  (CON·Pattern)  what the step did for one document: links, slots by basis and by kāraka, what stayed unfilled and why, and its gaps.
// THE SLOTS ARE THE READER'S KĀRAKAS (the arc's `karaka`: kartṛ, karman, karaṇa, sampradāna, apādāna, adhikaraṇa, kāla, hetu, prayojana), never read again
// here. Each slot also carries the reader's surface relation (`rel`) and how the label was reached (`via`), so a label that only follows the surface relation
// can be seen by whoever reads the link. A void is a kāraka of the closed set that a doing's `frame` does not hold.
// NO WORD IN ANY ENTRY: a doing is named by its place and by `alias_key`, a digest of its case-folded lemma and word class (no language in it). The words are
// where khôra keeps them (her saved rows), reached by place.
//   linksOf(layer)                              pure: the links of one document
//   relateDoings({ P, dir })                    every document khôra has observed on the log; run again on the same log it adds nothing
//   node native/organs/link-step.mjs <logdir>   the same, as janus's own step: started by whoever runs the instance, after Penelope's entity step
// env for the command: PHAROS_LIB (the log library's module, a path or a file URL; no default). It reads only entries written by the reader, khôra and
// Penelope (and its own): READS.
// TYPED GAPS, said on every fold: `doing_known_by_alias` (across texts a doing is the same by its word under a hash, not by how it formed);
// `assertion_unread` (who asserts, and whether it is asserted at all, is not read: polarity is the doing's own feature only); `shared_subject_unread` (a
// subject shared by joined doings fills the first only); `unwritten_subject_kāraka_unread` (the reader gives no kāraka for a subject its verb carries: the
// slot's `karaka` is null and it is keyed by its relation).
// WHAT IS NOT SHOWN: that kinds formed from these links complete a hidden role better than plain counting (Penelope's organs/kind.mjs header has the result).
import { existsSync, realpathSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

export const WRITER = "janus";
export const KINDS = Object.freeze({ "janus.link": "CON·Figure", "janus.link_fold": "CON·Pattern" });
export const TYPE = Object.freeze({ in: "Entity", out: "Link" });
export const READS = Object.freeze(["panini", "khora", "penelope", "janus"]);
export const GAPS = Object.freeze(["doing_known_by_alias", "assertion_unread", "shared_subject_unread", "unwritten_subject_karaka_unread"]);
const folded = (s) => String(s ?? "").normalize("NFC").toLowerCase();
/** a doing's key across texts: its case-folded lemma and its word class under a hash. No language, no form. */
export const aliasKey = (lemma, upos) => createHash("sha256").update(`doing\0${folded(lemma)}\0${upos ?? ""}`).digest("hex").slice(0, 16);

// ONLY THE NEWEST ENTRIES ARE READ. A step of janus's that says something of every document says it when something new was said about one, and goes through no other
// (the owner, 2026-12-29: "she only needs to read the latest thing on the log"). What it knows of the log is made from the log, kept in memory and written nowhere: forgotten at any moment, it is made again
// and every answer is the same (pharos followed(), which holds it).
// With a log library that has no followed(): made from the whole log each time, with the same answer
export const known = (P, h, make) => { if (typeof P.followed === "function") return P.followed(h, make); const s = make(), all = P.entries(h), gone = P.takenBack(all); for (const e of all) if (!gone.has(e.id)) s.take(e); return s; };
/** each document something new was said about, once. One that failed is left for the next time */
export function* waiting(due) { for (const doc of [...due]) { due.delete(doc); let done = false; try { yield doc; done = true; } finally { if (!done) due.add(doc); } } }
const newest = (m, e) => { if (!(m.get(e.addr)?.at > e.at)) m.set(e.addr, e); };
const heard = () => { const docs = new Map(), due = new Set();
  const at = (doc) => docs.get(doc) ?? docs.set(doc, { doc, obs: null, mentions: new Map(), loans: new Map(), beliefs: new Map(), formed: new Map(), have: new Map(), stood: null }).get(doc);
  const more = (doc, put) => { const L = at(doc); put(L); if (L.obs) due.add(doc); };
  return { docs, due, take(e) { if (!READS.includes(e.by)) return;
    if (e.kind === "observation" && e.by === "khora" && e.body.doc) more(e.body.doc, (L) => { if (!(L.obs?.at > e.at)) L.obs = e; });
    else if (e.kind === "khora.mention" && e.by === "khora" && e.addr.startsWith("sha256:")) { const i = e.addr.indexOf("#"); if (i > 0) more(e.addr.slice(7, i), (L) => newest(L.mentions, e)); }
    else if (e.kind === "penelope.alias_loan" && e.by === "penelope") more(e.body.doc, (L) => newest(L.loans, e));
    else if (e.kind === "penelope.entity_belief" && e.by === "penelope") more(e.body.doc, (L) => newest(L.beliefs, e));
    else if (e.kind === "penelope.entity" && e.by === "penelope") more(e.body.doc, (L) => newest(L.formed, e));
    else if (e.kind === "janus.link" && e.by === WRITER) newest(at(e.body.doc).have, e);
    else if (e.kind === "janus.link_fold" && e.by === WRITER) { const L = at(e.addr.slice("links:".length)); if (!(L.stood?.at > e.at)) L.stood = e; } } }; };

/** layerOf(P, h, doc) → what the other parts said of one document, newest at each address, nothing taken back: the observation, the mentions, the loans, the calls */
export function layerOf(P, h, doc) {
  const { obs = null, loans = new Map(), beliefs = new Map(), formed = new Map(), mentions: met = new Map() } = known(P, h, heard).docs.get(doc) ?? {}, mentions = new Map([...met].filter(([, e]) => e.body.standing === "possible"));
  return { doc, obs, mentions, loans, beliefs, formed };
}

/** linksOf(layer) → { links: [{ addr, body, of }], fold } — pure. One link for each doing with a filled slot; every kāraka arc is in a link's `slots`, in a
 *  link's `unfilled` with its reason, or counted under the fold's `doings_unfilled`. */
export function linksOf({ doc, obs, mentions, loans, beliefs, formed }) {
  const records = obs?.body.records ?? [], links = [], fold = { doc, links: 0, slots: 0, arcs: 0, byBasis: {}, byKaraka: {}, open: 0, unfilled: {}, doings_unfilled: 0, gaps: [...GAPS] }, bump = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
  records.forEach((rec, order) => {
    const idOf = new Map(Object.entries(rec.surface?.keyOfId ?? {}).map(([id, key]) => [key, id])), node = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), by = new Map();
    const at = (key) => by.get(key) ?? by.set(key, { slots: [], unfilled: [], of: new Set(), frame: new Set() }).get(key);
    const fill = (D, karaka, via, rel, place, unwritten) => { const m = mentions.get(place), l = m ? loans.get(`loan:${place}`) : null;
      if (!m) { D.unfilled.push({ karaka, why: "not_a_mention" }); bump(fold.unfilled, "not_a_mention"); return; }
      if (!l || !l.body.referent || l.body.basis === "withdrawn" || formed.get(`entity:${l.body.referent}`)?.body.standing !== "formed") { D.unfilled.push({ karaka, why: "no_loan" }); bump(fold.unfilled, "no_loan"); return; }
      const b = beliefs.get(`belief:${place}`), open = l.body.basis === "open", slot = { karaka, via, rel, mention: place, unwritten, referent: l.body.referent, basis: l.body.basis, open };
      if (b) { const mine = b.body.possible.find((x) => x.referent === l.body.referent); slot.share = mine ? mine.share : null; slot.possible = b.body.possible.map((x) => ({ referent: x.referent, share: x.share })); slot.nothing = b.body.nothing; slot.unplaced = b.body.unplaced; D.of.add(b.id); }
      D.slots.push(slot); D.of.add(m.id); D.of.add(l.id); bump(fold.byBasis, l.body.basis); bump(fold.byKaraka, karaka ?? `~${rel}`); if (open) fold.open++; };
    for (const a of rec.meaning?.arcs ?? []) { if (!a.from || !a.karaka || !node.has(a.from)) continue; fold.arcs++; const D = at(a.from); D.frame.add(a.karaka); fill(D, a.karaka, a.karakaVia ?? null, a.rel ?? null, `sha256:${doc}#s${order}t${idOf.get(a.to)}:written`, false); }
    for (const n of rec.meaning?.nodes ?? []) { const place = `sha256:${doc}#s${order}t${idOf.get(n.key)}:unwritten`, m = mentions.get(place); if (!m) continue; const D = at(n.key), rel = m.body.relation ?? null; D.frame.add(`~${rel}`); fill(D, null, null, rel, place, true); }
    for (const [key, D] of by) { const n = node.get(key); if (!D.slots.length) { fold.doings_unfilled++; continue; }
      const place = `sha256:${doc}#s${order}t${idOf.get(key)}`, polarity = (n.feats ?? []).find((f) => f.name === "Polarity")?.value ?? null;
      D.slots.sort((x, y) => (x.mention < y.mention ? -1 : x.mention > y.mention ? 1 : 0));
      links.push({ addr: `link:${doc}#s${order}t${idOf.get(key)}`, of: [obs.id, ...D.of], body: { doc, source: obs.body.source ?? null, sentence: order, standing: "proposed", type: TYPE, terrain: "Link",
        doing: { place, alias_key: aliasKey(n.lemma, n.upos), frame: [...D.frame].sort().join("+"), polarity }, slots: D.slots, unfilled: D.unfilled } });
      fold.links++; fold.slots += D.slots.length; } });
  return { links, fold };
}

/** depositLinks({ P, dir }, { doc, links, fold }) → { added, withdrawn, unchanged } — janus's own entries. A link that stands with the same body on the same
 *  entries is not written again; one that no longer follows is withdrawn (appended, resting on the old one). */
export function depositLinks({ P, dir }, { doc, links, fold }) {
  const h = P.open("reading", { dir, writer: WRITER });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const { have = new Map(), stood = null } = known(P, h, heard).docs.get(doc) ?? {};
  const batch = [], seen = new Set(); let added = 0, withdrawn = 0, unchanged = 0;
  for (const l of links) { const prior = have.get(l.addr); seen.add(l.addr);
    if (prior && P.canonical(prior.body) === P.canonical(l.body) && l.of.every((id) => prior.of.includes(id))) { unchanged++; continue; }
    batch.push({ cell: KINDS["janus.link"], kind: "janus.link", addr: l.addr, body: l.body, of: prior ? [...l.of, prior.id] : l.of }); added++; }
  for (const [addr, e] of have) if (!seen.has(addr) && e.body.standing === "proposed") { batch.push({ cell: KINDS["janus.link"], kind: "janus.link", addr, body: { ...e.body, standing: "withdrawn" }, of: [e.id] }); withdrawn++; }
  if (batch.length) P.weaveMany(h, batch);
  if (batch.length || !stood) P.weave(h, { cell: KINDS["janus.link_fold"], kind: "janus.link_fold", addr: `links:${doc}`, body: { ...fold, added, withdrawn, unchanged }, ...(stood ? { of: [stood.id] } : {}) });
  return { added, withdrawn, unchanged };
}

/** relateDoings({ P, dir }) → [{ doc, links, slots, open, added, withdrawn, unchanged }], one for each document that something new was said about; the others are not gone through */
export function relateDoings({ P, dir }) {
  const h = P.open("reading", { dir, writer: WRITER }), out = [];
  for (const doc of waiting(known(P, h, heard).due)) { const made = linksOf(layerOf(P, h, doc)), wrote = depositLinks({ P, dir }, { doc, ...made }); out.push({ doc, links: made.fold.links, slots: made.fold.slots, open: made.fold.open, ...wrote }); }
  return out;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { // run as a command, by whatever path
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir) refuse("usage: node native/organs/link-step.mjs <logdir>");
  if (!lib) refuse("set PHAROS_LIB to the log library's module: janus holds no log library of its own");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  for (const o of relateDoings({ P, dir: path.resolve(dir) })) console.log(JSON.stringify({ janus: "linked", ...o }));
}
