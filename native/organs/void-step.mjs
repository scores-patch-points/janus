#!/usr/bin/env node
// janus/native/organs/void-step.mjs — JANUS'S STEP ON THE LOG FOR GENERATING TOWARDS A VOID (owner, 2026-12-28: "generate towards any void"). One loop for every size of
// asking: a saying leaves something open; each open thing is declared; what was told is gathered towards it BY REFERENT; what a gathered doing opens in turn is declared;
// until a round adds nothing. A who is one void met once; an account is a referent with everything told of it, and why each of those came about. No length, outline or kind
// of writing is anywhere in it. One process; it is given the log's folder and loads no other part.
// It reads khora's `observation` (the reader's records), janus's own `janus.link` (doings whose slots hold Penelope's nameless referents) and `penelope.standing`
// ({ one, referents }, which alone says that referents of two works are one; nothing writes it yet). It writes:
//   janus.void      (NUL·Figure)  one thing left open: { doc, sentence, doing (alias_key | null), refs, want (kāraka | null), round, from (the void that opened it | null) }
//   janus.void_met  (CON·Figure)  one told doing that meets it: { void, doc, sentence, link, filler: { kind: "referent"|"doing", place, referent?, word } | null }
//   janus.void_run  (CON·Pattern) what the fold did: rounds, voids, meets, gaps
// WHAT ASKS: a sentence with a word the reader marks as asking (PronType=Int, or Rel hanging on the root), or whose root it marks Mood=Imp. No mark, capital or word list.
// An asked place opens one void (the doing, the other referents, that kāraka). A command opens one void for each nominal it names that has no nominal under it: what is told
// of that referent. A gathered doing that carries a cause (hetu) on a doing opens the void of why THAT came about, on the same loop.
// WHETHER IS A VOID TOO (2026-12-29): a question where no word asks (owed-step.mjs leftOpen says so) opens one, want "whether": the doing, with the referents it is asked of. Any told doing of them meets it, said or
// denied (the filler carries the polarity); the cause of that doing is not opened, since it was not asked.
// A VOID STAYS OPEN UNTIL IT IS MET: a new saying's tellings are held against every earlier asking of this log that nothing met and nothing answered, and not only against what the saying itself asks.
// WHAT IS ONLY REPORTED DOES NOT CLOSE A VOID: a doing that stands under another in its sentence ("Olga says that Ana lent it") is gathered as before, and its meeting says `reported`; the void stays open for one told
// outright. Read off the tree: up from the doing to the root, by nothing but joined doings (conj), it is told outright.
// WHAT DOES NOT DIFFER IS NOT DECIDED HERE: which of the met doings are worth saying is Penelope's call (organs/void-said.mjs).
// DECLARED: the rule of what opens what (above) is chosen, not measured. TYPED GAPS on every run: assertion_unread (a thing only said by someone, or wished, is met like a
// thing told), doing_known_by_alias, a pointing word nobody holds meets nothing.
//   node native/organs/void-step.mjs <logdir>      env: PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { createHash } from "node:crypto"; import { leftOpen } from "./owed-step.mjs";

export const WRITER = "janus", KINDS = Object.freeze({ "janus.void": "NUL·Figure", "janus.void_met": "CON·Figure", "janus.void_run": "CON·Pattern" });
export const GAPS = Object.freeze(["assertion_unread", "doing_known_by_alias", "unheld_pointing_words_meet_nothing"]);
export const NO_STANDING = "no_penelope.standing_on_this_log_so_nothing_of_another_work_is_gathered";
const has = (x, name, value) => (x?.feats ?? []).some((f) => f.name === name && String(f.value).split(",").includes(value));
const NOMINAL = new Set(["NOUN", "PROPN"]);

/** one sentence of one work, as this step walks it */
function sentenceOf(doc, rec, order) {
  const nodes = new Map((rec.meaning?.nodes ?? []).map((n) => [n.key, n])), arcs = (rec.meaning?.arcs ?? []).filter((a) => a.from && nodes.has(a.from) && nodes.has(a.to));
  const root = (rec.meaning?.arcs ?? []).find((a) => !a.from)?.to ?? null, idOf = new Map(Object.entries(rec.surface?.keyOfId ?? {}).map(([id, key]) => [key, id]));
  const all = [...nodes.values(), ...(rec.meaning?.markers ?? [])];
  const asking = all.filter((x) => has(x, "PronType", "Int") || (has(x, "PronType", "Rel") && (x.key === root || arcs.some((a) => a.from === root && a.to === x.key))));
  return { doc, order, nodes, arcs, root, asking, commands: has(nodes.get(root), "Mood", "Imp"), place: (key) => `sha256:${doc}#s${order}t${idOf.get(key)}`, word: (key) => nodes.get(key)?.lemma ?? null };
}

/** develop({ works: [{ doc, records, links }], standing: [{ one, referents }] }) → { voids, meets, rounds, gaps } — pure */
// A TALK IS ONE WORK: `talk` is Penelope's referent for each mention of a giver's whole talk (penelope.talk_referents, by place), and it stands for the sentence's own.
export function develop({ works, standing = [], talk = {}, only = null }) {   // only: the works whose askings are taken up now (the new saying's)
  const same = new Map(standing.flatMap((s) => (s.referents ?? []).map((r) => [r, s.one]))), one = (r) => same.get(r) ?? r;
  const lent = (x, giver) => one(talk[giver]?.[x.mention] ?? x.referent);
  const sentences = new Map(), links = [], asks = [];
  for (const w of works) (w.records ?? []).forEach((rec, order) => { const s = sentenceOf(w.doc, rec, order); sentences.set(`${w.doc}#${order}`, s); s.whether = !s.asking.length && !s.commands && w.act === "question" && leftOpen({ records: [rec], intent: "asks" }).places.some((x) => x.place === "whether"); if ((s.asking.length || s.commands || s.whether) && (!only || only.has(w.doc))) asks.push(s); });
  const asked = new Set([...sentences.values()].filter((s) => s.asking.length || s.commands).map((s) => `${s.doc}#${s.order}`)), asking_ = new Set(works.filter((w) => w.act && w.act !== "statement").map((w) => w.doc)); // what was not said as a statement tells nothing ("did it close?")
  for (const w of works) for (const l of w.links ?? []) { const at = `${l.body.doc}#${l.body.sentence}`, s = sentences.get(at); if (!s) continue;
    const key = [...s.nodes.keys()].find((k) => s.place(k) === l.body.doing.place); if (key == null) continue;
    links.push({ id: l.id, addr: l.addr, s, key, alias: l.body.doing.alias_key, polarity: l.body.doing.polarity ?? null, slots: l.body.slots.map((x) => ({ ...x, referent: lent(x, w.giver) })), told: !asked.has(at) && !asking_.has(l.body.doc) }); }
  const linkAt = new Map(links.map((l) => [l.s.place(l.key), l]));
  const refAt = new Map(links.flatMap((l) => l.slots.map((x) => [x.mention.replace(/:[a-z]+$/, ""), x.referent])));   // regex-ok: a log address
  /** what fills a kāraka of one doing: a thing on a referent, or a doing */
  const fillerOf = (l, want) => {
    const arc = l.s.arcs.find((a) => a.from === l.key && a.karaka === want);
    if (arc) { const place = l.s.place(arc.to), sub = linkAt.get(place), ref = refAt.get(place); if (l.s.asking.some((x) => x.key === arc.to)) return null;
      return ref && !sub ? { kind: "referent", place, referent: ref, word: l.s.word(arc.to) } : { kind: "doing", place, word: l.s.word(arc.to), ...(ref ? { referent: ref } : {}) }; }
    const slot = l.slots.find((x) => x.karaka === want); return slot ? { kind: "referent", place: slot.mention.replace(/:[a-z]+$/, ""), referent: slot.referent, word: null } : null;   // regex-ok: a log address
  };
  const reported = (l) => { let k = l.key; for (let d = 0; d < 60 && k !== l.s.root; d++) { const a = l.s.arcs.find((x) => x.to === k); if (!a || String(a.rel ?? "").split(":")[0] !== "conj") return true; k = a.from; } return false; };
  const voids = [], meets = [], seen = new Map();
  const declare = (v) => { const id = createHash("sha256").update(JSON.stringify([v.doc, v.doing, [...v.refs].sort(), v.want])).digest("hex").slice(0, 16); if (!seen.has(id)) { seen.set(id, { id, ...v, refs: [...v.refs].sort() }); voids.push(seen.get(id)); } };
  // ---- what each asking sentence leaves open
  for (const s of asks) {
    const asking = new Set(s.asking.map((x) => x.key)), here = links.filter((l) => l.s === s);
    if (asking.size) for (const x of s.asking) {
      const arc = s.arcs.find((a) => a.to === x.key), l = here.find((y) => y.key === (arc?.from ?? s.root)) ?? here.find((y) => y.key === s.root); if (!l) continue;
      declare({ doc: s.doc, sentence: s.order, doing: l.alias, at: l.s.place(l.key), refs: l.slots.filter((y) => !asking.has([...s.nodes.keys()].find((k) => y.mention.startsWith(`${s.place(k)}:`)))).map((y) => y.referent), want: arc?.karaka ?? null, round: 0, from: null, asked: true });
    } else if (s.whether) { const l = here.find((y) => y.key === s.root); if (l?.slots.length) declare({ doc: s.doc, sentence: s.order, doing: l.alias, at: l.s.place(l.key), refs: l.slots.map((y) => y.referent), want: "whether", round: 0, from: null, asked: true });
    } else for (const [key, n] of s.nodes) {
      const ref = refAt.get(s.place(key)); const joined = ref && links.filter((l) => l.slots.some((x) => x.referent === ref)).length > 1;
      if (!ref || !(NOMINAL.has(n.upos) || (n.upos === "PRON" && joined)) || s.arcs.some((a) => a.from === key && NOMINAL.has(s.nodes.get(a.to).upos) && a.karaka !== "samāsa")) continue;
      declare({ doc: s.doc, sentence: s.order, doing: null, at: s.place(key), refs: [ref], want: null, round: 0, from: null, asked: true });
    }
  }
  // ---- generate towards each, and towards what each met doing opens, until a round adds nothing
  let next = 0, rounds = 0;
  while (next < voids.length) {
    const batch = voids.slice(next); next = voids.length; rounds++;
    for (const v of batch) for (const l of links) {
      if (!l.told || (v.doing && l.alias !== v.doing) || !v.refs.every((r) => l.slots.some((x) => x.referent === r))) continue;
      if (!v.refs.length && !v.doing) continue;
      const filler = v.want === "whether" ? { kind: "told", place: l.s.place(l.key), polarity: l.polarity } : v.want ? fillerOf(l, v.want) : null; if (v.want && !filler) continue;
      if (v.from && l.s.place(l.key) === v.at) continue;   // the doing that opened it does not answer it
      meets.push({ void: v.id, doc: l.s.doc, sentence: l.s.order, link: l.addr, id: l.id, round: rounds, filler, ...(reported(l) ? { reported: true } : {}) });
      if (v.want === "whether") continue;
      const cause = fillerOf(l, "hetu"), sub = cause?.kind === "doing" ? linkAt.get(cause.place) : null;
      if (sub && sub.slots.length) declare({ doc: l.s.doc, sentence: l.s.order, doing: sub.alias, at: cause.place, refs: sub.slots.map((x) => x.referent), want: "hetu", round: rounds, from: v.id, asked: v.asked && v.want === "hetu" });
    }
  }
  const gaps = [...GAPS]; if (new Set(works.map((w) => w.giver ?? w.doc)).size > 1 && !standing.length) gaps.push(NO_STANDING);
  return { voids, meets, rounds, gaps };
}

export function sayVoids({ P, dir, only = null }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), live = all.filter((e) => !gone.has(e.id));
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const newest = new Map(); for (const e of live) if ((e.kind === "observation" && e.by === "khora" && e.body.doc) || (e.kind === "janus.link" && e.by === WRITER)) { const k = `${e.kind}|${e.kind === "observation" ? e.body.doc : e.addr}`; if (!(newest.get(k)?.at > e.at)) newest.set(k, e); }
  const obs = [...newest.values()].filter((e) => e.kind === "observation"), lk = [...newest.values()].filter((e) => e.kind === "janus.link" && e.body.standing === "proposed");
  const works = obs.map((o) => ({ doc: o.body.doc, giver: o.body.source, act: o.body.act, records: o.body.records, links: lk.filter((l) => l.body.doc === o.body.doc) })).sort((a, b) => (a.doc < b.doc ? -1 : 1));
  const talk = {}; for (const e of live.filter((x) => x.kind === "penelope.talk_referents")) Object.assign((talk[e.body.source] ??= {}), e.body.referents); // each saying adds its own mentions
  // what was asked before and is still open: no doing met it, and nothing was concluded of the question
  const still = new Set(); if (only) { const met = new Set(live.filter((e) => e.kind === "janus.void_met" && !e.body.reported).map((e) => `void:${e.body.void}`)), clauseOf = new Map(live.filter((e) => e.kind === "clause").map((e) => [e.id, e.body.observation])), answered = new Set(live.filter((e) => e.kind === "inference").map((e) => clauseOf.get(e.body.asked)));
    for (const e of live) if (e.kind === "janus.void" && e.by === WRITER && e.body.asked && !e.body.from && !met.has(e.addr) && !(e.of ?? []).some((id) => answered.has(id))) still.add(e.body.doc); only = new Set([...only, ...still]); }
  const out = develop({ works, standing: live.filter((e) => e.kind === "penelope.standing").map((e) => e.body), talk, only });
  const have = new Set(live.filter((e) => e.by === WRITER && e.kind.startsWith("janus.void")).map((e) => e.addr)), entryOf = new Map(), of = new Map(obs.map((o) => [o.body.doc, o.id])); let added = 0;
  for (const e of live) if (e.kind === "janus.void") entryOf.set(e.addr, e.id);
  // one void, one entry: an earlier one keeps the name it was declared under, though who its words are of may have become firmer since
  const at = (v) => `${v.doc}|${v.at}|${v.want}|${v.from ?? ""}`, stood = new Map(live.filter((e) => e.kind === "janus.void" && e.by === WRITER).map((e) => [at(e.body), e.addr.slice(5)])), named = new Map();
  for (const v of out.voids) { const was = still.has(v.doc) && !v.from ? stood.get(at(v)) : null; if (was && was !== v.id) { named.set(v.id, was); v.id = was; } if (v.from && named.has(v.from)) v.from = named.get(v.from); }
  for (const m of out.meets) if (named.has(m.void)) m.void = named.get(m.void);
  for (const v of out.voids) { const addr = `void:${v.id}`; if (have.has(addr)) continue; const { id, ...body } = v; entryOf.set(addr, P.weave(h, { cell: KINDS["janus.void"], kind: "janus.void", addr, of: [of.get(v.doc), ...(v.from ? [entryOf.get(`void:${v.from}`)] : [])], body }).id); added++; }
  for (const m of out.meets) { const addr = `met:${m.void}:${m.link}`; if (have.has(addr)) continue; const { id, ...body } = m; P.weave(h, { cell: KINDS["janus.void_met"], kind: "janus.void_met", addr, of: [entryOf.get(`void:${m.void}`), id], body }); added++; }
  const run = { rounds: out.rounds, voids: out.voids.length, meets: out.meets.length, gaps: out.gaps };
  if (added || !have.has("void_run")) P.weave(h, { cell: KINDS["janus.void_run"], kind: "janus.void_run", addr: "void_run", body: run });
  return { ...run, added };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB, refuse = (why) => { console.error(`refused: ${why}`); process.exit(2); };
  if (!dir) refuse("usage: node native/organs/void-step.mjs <logdir>"); if (!lib) refuse("set PHAROS_LIB to the log library's module");
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href);
  console.log(JSON.stringify({ janus: "developed", ...sayVoids({ P, dir: path.resolve(dir) }) }));
}
