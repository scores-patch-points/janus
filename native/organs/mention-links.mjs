// janus/native/organs/mention-links.mjs — CON (Structure · Relate): which of khora's mentions may be one. Janus reads khora's layer OFF THE LOG
// (khora.sentence, khora.mention) and deposits its own: every link rests (`of`) on the two mentions it joins, standing "proposed", and a later run
// that no longer proposes it appends "withdrawn" on the old one. Nothing is merged and nothing is believed here: belief is Penelope's.
//   same-lemma  two written nouns or names of one lemma and number: the later one rests on the earlier one
//   presence    an anaphor (a pronoun, a determiner standing as a participant, or an unwritten subject) bound by a presence rung, ONLY where the reader has
//               answered what each points at (`pointed`, of posed()), over beings whose number and gender do not contradict it. With no answer, janus binds no anaphor and says so
//               (`unbound: { no_rung: n }`, and the run's gap `presence_not_run`): everything such a word may be is in janus.possibilities, and the call is
//               Penelope's. Janus's own step (relate-mentions.mjs) asks for none; asked-cut.mjs takes one with an ask.
//   person      first and second person: one being per person and number in a document. TYPED GAP: who is speaking is not tracked.
// A rung's dials are the caller's (declared there with their provenance); none is set here.
// ── tharp: who else touches what this file does (written by elinor/tharp.mjs; do not edit) ──
// reads  khora.sentence; written by: khora/spine/record.mjs
// ── /tharp ──
import { createHash } from "node:crypto";

export const WRITER = "janus";
export const KINDS = Object.freeze({ "janus.mention_link": "CON·Figure", "janus.link_run": "CON·Pattern", "janus.possibilities": "CON·Ground" });
const featsOf = (f) => { const o = {}; if (!f || f === "_") return o; if (typeof f === "object") return f; for (const kv of String(f).split("|")) { const [k, v] = kv.split("="); if (k) o[k] = v; } return o; };
const ANAPHOR = new Set(["PRON", "DET"]);

/** layerOf(P, h, doc) → khora's current layer for one document, without what was taken back or was seen in a sentence that was: sentences with their rows (from the log's blobs), and the standing mentions */
export function layerOf(P, h, doc) {
  const newest = new Map(), all = P.entries(h), gone = P.takenBack(all), lost = new Set(all.filter((e) => e.kind === "khora.sentence" && gone.has(e.id)).map((e) => e.id)); // the log keeps `of` sorted: a place in it says nothing
  for (const e of all) if (!gone.has(e.id) && !(e.kind === "khora.mention" && e.of.some((id) => lost.has(id))) && (e.kind === "khora.sentence" || e.kind === "khora.mention") && e.addr.startsWith(`sha256:${doc}#`) && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  const sentences = [], mentions = [];
  for (const e of newest.values()) {
    const m = /#s(\d+)(?:t(.+):(written|unwritten))?$/.exec(e.addr); // regex-ok: a log address
    if (e.kind === "khora.sentence") sentences.push({ order: +m[1], id: e.id, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) });
    else if (e.body.standing === "possible") mentions.push({ entry: e.id, order: +m[1], row: m[2], ...e.body });
  }
  sentences.sort((a, b) => a.order - b.order); mentions.sort((a, b) => a.order - b.order || +a.row - +b.row);
  return { sentences, mentions };
}

/** posed(layer, { agreement }) → { placed, fired, anaphors, features, links, at }, pure: how janus lays a document out so that somebody who knows how a pronoun picks its being can say what each anaphor points at.
 *    placed    the sentences as lengths and offsets, never their words;   fired  each noun's or name's sighting { ref, start, end, entry };   features  [ref, { number, gender }], ...
 *    anaphors  { id, start, number, gender };   links  the same-lemma and person lines, which need nobody's word;   at  Map(place → mention)
 *  agreement: false leaves number and gender out of the question (a control). */
export function posed({ sentences, mentions }, { agreement = true } = {}) {
  const rowOf = new Map(), placed = []; let off = 0; const base = new Map();
  for (const s of sentences) { const end = s.rows.reduce((a, r) => Math.max(a, r.end ?? 0), 0); base.set(s.order, off); placed.push({ length: end, offset: off }); off += end + 1; for (const r of s.rows) rowOf.set(`${s.order}.${r.id}`, r); }
  const links = [], beings = new Map(), features = new Map(), fired = [], anaphors = [], person = new Map(), at = new Map();
  for (const m of mentions) {
    const r = rowOf.get(`${m.order}.${m.row}`); if (!r) continue;
    const F = featsOf(r.feats), start = base.get(m.order) + (r.start ?? 0), p = m.kind === "unwritten" ? m.person : F.Person ?? null;
    if (p === "1" || p === "2") { const k = `${p}|${m.number ?? ""}`, prior = person.get(k); if (prior) links.push({ from: m.entry, to: prior, type: "person" }); person.set(k, m.entry); continue; }
    if (m.kind === "unwritten" || ANAPHOR.has(r.upos)) { anaphors.push({ id: m.entry, start, number: agreement ? m.number : null, gender: agreement ? m.gender : null }); at.set(start, m.entry); continue; }
    const ref = `${String(r.lemma ?? r.form).normalize("NFC")}|${m.number ?? ""}`, prior = beings.get(ref);
    if (prior) links.push({ from: m.entry, to: prior, type: "same-lemma" }); beings.set(ref, m.entry);
    features.set(ref, { number: m.number, gender: m.gender }); fired.push({ ref, start, end: base.get(m.order) + (r.end ?? 0), entry: m.entry }); at.set(start, m.entry);
  }
  return { placed, fired, anaphors, features: [...features], links, at };
}

/** linksOf(layer, { pointed, agreement }) → { links: [{ from, to, type, activation?, margin? }], unbound: { reason: n }, possible? } — pure.
 *  `pointed`: what was answered of posed(layer, { agreement }), as data: { bindings: [{ id, at, activation, margin }], unbound: [{ reason }], candidates?: [{ id, cands: [{ at, activation, agrees }] }] }.
 *  Left out, the same-lemma and person lines only, and every anaphor counted under `unbound.no_rung`.
 *  LOW IS POSSIBILITY: with `candidates`, `possible` keeps every being present at an anaphor, whatever agrees and however faint. Nothing here chooses. */
export function linksOf(layer, { pointed = null, agreement = true } = {}) {
  const { links, anaphors, at } = posed(layer, { agreement }), unbound = {}; if (!pointed) { if (anaphors.length) unbound.no_rung = anaphors.length; return { links: links.filter((l) => l.to && l.to !== l.from), unbound }; }
  for (const b of pointed.bindings) links.push({ from: b.id, to: at.get(b.at), type: "presence", activation: +b.activation.toFixed(4), margin: +b.margin.toFixed(4) });
  for (const u of pointed.unbound) unbound[u.reason] = (unbound[u.reason] ?? 0) + 1;
  const possible = pointed.candidates?.map((x) => ({ from: x.id, candidates: x.cands.map((c) => ({ to: at.get(c.at), activation: +c.activation.toFixed(6), agrees: c.agrees })).filter((c) => c.to && c.to !== x.id) }));
  return { links: links.filter((l) => l.to && l.to !== l.from), unbound, ...(possible ? { possible } : {}) };
}

/** offersOf(layer, { reach, who }) → [{ from, candidates: [{ to }] }], nearest first: EVERY earlier mention within `reach` sentences is a possibility,
 *  because sameness is joined mention to mention. Nothing is chosen or ranked here; reach is the caller's, declared there. who:
 *    "third"   third-person anaphors (a pronoun, a determiner as participant, a subject carried by its verb), over every earlier mention
 *    "speech"  first and second person, over every earlier mention (who is speaking is read from the clues, not assumed)
 *    "noun"    a noun or name no earlier one of its lemma and number stands before, over earlier nouns and names */
export function offersOf({ sentences, mentions }, { reach, who = "third" }) {
  if (!Number.isInteger(reach) || reach < 0) throw new TypeError("offersOf: reach is declared by the caller");
  if (!["third", "speech", "noun"].includes(who)) throw new TypeError(`offersOf: unknown who ${who}`);
  const rowOf = new Map(); for (const s of sentences) for (const r of s.rows) rowOf.set(`${s.order}.${r.id}`, r);
  const ordered = [...mentions].sort((a, b) => a.order - b.order || +a.row - +b.row || (a.kind === "written" ? -1 : 1)), out = [], seen = new Set();
  const named = (m) => { const r = rowOf.get(`${m.order}.${m.row}`); return m.kind === "written" && (r?.upos === "NOUN" || r?.upos === "PROPN") ? r : null; };
  ordered.forEach((m, i) => {
    const r = rowOf.get(`${m.order}.${m.row}`); if (!r) return;
    const p = m.kind === "unwritten" ? m.person : featsOf(r.feats).Person ?? null, anaphor = m.kind === "unwritten" || ANAPHOR.has(r.upos), second = p === "1" || p === "2";
    if (who === "noun") { if (!named(m)) return; const key = `${r.lemma ?? r.form}|${m.number ?? ""}`, repeat = seen.has(key); seen.add(key); if (repeat) return; }
    else if (!anaphor || (who === "speech") !== second) return;
    const candidates = []; for (let j = i - 1; j >= 0 && m.order - ordered[j].order <= reach; j--) if (who !== "noun" || named(ordered[j])) candidates.push({ to: ordered[j].entry });
    out.push({ from: m.entry, candidates });
  });
  return out;
}

/** depositLinks({ P, dir, doc }, { links, unbound, rung, dials, quiet }) → { run, added, withdrawn, unchanged } — janus's own entries, on khora's.
 *  rung, dials  the presence rung whose answer linksOf was given, and its dials; left out, the run says the presence type was not run
 *  quiet        true: when nothing was added or withdrawn and a run already stands for this document, no second run is written (a fold run again adds nothing) */
export function depositLinks({ P, dir, doc }, { links, unbound = {}, rung = null, dials = null, quiet = false }) {
  const h = P.open("reading", { dir, writer: WRITER });
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const have = new Map(), all = P.entries(h), gone = P.takenBack(all); for (const e of all) if (!gone.has(e.id) && e.kind === "janus.mention_link" && e.body.doc === doc && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e);
  const batch = [], seen = new Set(); let added = 0, withdrawn = 0, unchanged = 0;
  for (const l of links) {
    const addr = `link:${l.from}~${l.to}`, prior = have.get(addr); seen.add(addr);
    if (prior?.body.standing === "proposed" && prior.body.type === l.type) { unchanged++; continue; }
    batch.push({ cell: "CON·Figure", kind: "janus.mention_link", addr, body: { doc, standing: "proposed", ...l }, of: prior ? [l.from, l.to, prior.id] : [l.from, l.to] }); added++;
  }
  for (const [addr, e] of have) if (!seen.has(addr) && e.body.standing === "proposed") { batch.push({ cell: "CON·Figure", kind: "janus.mention_link", addr, body: { ...e.body, standing: "withdrawn" }, of: [e.id] }); withdrawn++; }
  if (batch.length) P.weaveMany(h, batch);
  if (quiet && !batch.length) { let stood = null; for (const e of all) if (!gone.has(e.id) && e.kind === "janus.link_run" && e.addr === `sha256:${doc}` && !(stood?.at > e.at)) stood = e; if (stood) return { run: stood.id, added, withdrawn, unchanged }; }
  const run = P.weave(h, { cell: "CON·Pattern", kind: "janus.link_run", addr: `sha256:${doc}`, body: { at: new Date().toISOString(), links: links.length, added, withdrawn, unchanged, unbound, rung, dials,
    gaps: [{ gap: "speaker_not_tracked", detail: "first and second person are one being per document" }, rung ? { gap: "typed_dials", detail: "the rung's window, boost, floor and margin are typed numbers, chosen on English" } : { gap: "presence_not_run", detail: "no presence rung's answer was given: no anaphor is bound here; what each may be is in janus.possibilities" }, { gap: "no_belief", detail: "Penelope holds none of these" }] } });
  return { run: run.id, added, withdrawn, unchanged };
}

/** depositPossibilities({ P, dir, doc }, possible) → { added, unchanged } — one entry per anaphor: everything it may be, as read from below */
export function depositPossibilities({ P, dir, doc }, possible) {
  const h = P.open("reading", { dir, writer: WRITER });
  if (!P.hasKind(h, "janus.possibilities")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:janus.possibilities", body: { name: "janus.possibilities", cell: KINDS["janus.possibilities"] } });
  const have = new Map(), all = P.entries(h), gone = P.takenBack(all); for (const e of all) if (!gone.has(e.id) && e.kind === "janus.possibilities" && e.body.doc === doc && !(have.get(e.addr)?.at > e.at)) have.set(e.addr, e);
  const batch = []; let unchanged = 0;
  for (const x of possible) { const addr = `possible:${x.from}`, prior = have.get(addr), hash = createHash("sha256").update(JSON.stringify(x.candidates)).digest("hex");
    if (prior?.body.hash === hash) { unchanged++; continue; }
    batch.push({ cell: "CON·Ground", kind: "janus.possibilities", addr, of: prior ? [x.from, prior.id] : [x.from], body: { doc, hash, candidates: x.candidates, ...(x.who ? { who: x.who } : {}) } }); }
  if (batch.length) P.weaveMany(h, batch);
  return { added: batch.length, unchanged };
}
