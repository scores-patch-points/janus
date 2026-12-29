#!/usr/bin/env node
// janus/native/organs/meet-across.mjs — THINGS OF TWO TELLINGS OF ONE WORK MEET BY WHERE THEY RECUR. No word is compared: not a spelling, not a
// dictionary entry, not an embedding, not a name. A thing is known by where in the telling it comes back.
//
//   recurrencesOf(sentences, doc)     pure: one text's things, each with its uses as shares of the text gone by, and its own rows
//   meet(A, B)                        pure: the pairs that are each other's best once the two tellings are laid along one line
//   lineUp(A, B, { deals, seed })     pure: meet, and whether the two tellings line up better than with one of them dealt in another order
//   meetAcross({ P, dir, a, b })      the same on the log, for two documents that somebody SAYS are tellings of one work. Run again it adds nothing.
//   node native/organs/meet-across.mjs <logdir> <doc> <doc>      as janus's own step. env: PHAROS_LIB (the log library's module; no default)
//
// ON THE LOG. Reads khora.sentence. Writes:
//   janus.recurs       SEG·Pattern   a thing of one text: its address is the PLACE OF ITS FIRST USE, its body the places of all its uses. Never its word.
//   own_note           SEG·Figure    what its rows say of it alone (own-note.mjs)
//   same_referent      CON·Figure    affirm, by `janus-meets-by-place`; and a DENY by `janus-own-note:<property>` where the two notes clash
//   janus.meet_fold    CON·Pattern   what the run did for the two documents, its dials and its gaps
// IT PROPOSES; IT DECIDES NOTHING. Nobody trusts `janus-meets-by-place` until they say so (Penelope's trust is per asker). A denial is a refusal to hold.
//
// WHERE A WORD IS STILL USED, and only there: inside ONE text, uses of one headword and part of speech are taken as one thing. The headword is not written.
// Two senses under one headword are therefore one thing here, and one thing called by two words is two (gap `one_thing_is_one_headword`).
//
// MEASURED, texts read by the full reader, the check being the pinned Wiktionary (do the two headwords' English glosses share a content word), which
// this organ never sees. RESULTS: eval/meet-across/RESULT.md.
// WHAT IS NOT SHOWN: texts that are not tellings of one work; two abridged tellings (Finnish and Hungarian Gulliver, part I 15.9% right against a dealt 95th of 13.0, part II at chance); anything but
// two books; that a met pair is one MEANING rather than two things that keep company.
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
import { sameReferent } from "./aliases.mjs";
import { noteOf, writeNote, notesFrom, denyClashes, clashes, DENIER_PREFIX } from "./own-note.mjs";
import { mayWrite } from "./eo.js";

export const WRITER = "janus", BY = "janus-meets-by-place";
export const KINDS = Object.freeze({ "janus.recurs": "SEG·Pattern", "janus.meet_fold": "CON·Pattern" });
for (const cell of Object.values(KINDS)) if (!mayWrite("janus", { op: cell.split("·")[0] })) throw new Error(`meet-across: janus may not write ${cell} (the owner rule)`);
/** typed in, settled on Alice in Wonderland (en/de/fr/it) and not moved since. There `top` and `near` halved or doubled moved the share right by
 *  at most 3.5 points; the others were not varied. Gap `dials_typed_in`. */
export const DIALS = Object.freeze({ uses: 4, bins: 240, rounds: 6, top: 60, wide: 0.05, near: 0.006, words: 60, blocks: 12 });
export const GAPS = Object.freeze(["one_thing_is_one_headword", "dials_typed_in", "tellings_of_one_work_is_told_not_found"]);
const OPEN = new Set(["NOUN", "PROPN", "VERB", "ADJ"]);
const featsOf = (f) => !f || f === "_" ? [] : typeof f === "object" ? Object.entries(f).map(([name, value]) => ({ name, value })) : String(f).split("|").map((kv) => { const i = kv.indexOf("="); return { name: kv.slice(0, i), value: kv.slice(i + 1) }; }).filter((x) => x.name);

export function recurrencesOf(sentences, doc, { uses = DIALS.uses } = {}) {
  const by = new Map(); let n = 0;
  for (const s of sentences) for (const r of s.rows) {
    if (r.upos === "PUNCT") continue;
    if (OPEN.has(r.upos)) { const k = `${String(r.lemma && r.lemma !== "_" ? r.lemma : r.form).normalize("NFC").toLowerCase()}\0${r.upos}`; (by.get(k) ?? by.set(k, []).get(k)).push({ at: n, place: `sha256:${doc}#s${s.order}t${r.id}`, upos: r.upos, feats: featsOf(r.feats) }); }
    n++;
  }
  const things = [...by.values()].filter((u) => u.length >= uses).map((u) => ({ ref: u[0].place, uses: u.map((x) => x.place), at: Float64Array.from(u, (x) => x.at / n), note: noteOf(u) }));
  return { doc, n, things };                                       // in order of first use, so the answer does not hang on any spelling
}

const interp = (x, xs, ys) => { if (x <= xs[0]) return ys[0]; let i = 1; while (i < xs.length - 1 && xs[i] < x) i++; const d = xs[i] - xs[i - 1]; return d > 0 ? ys[i - 1] + (ys[i] - ys[i - 1]) * Math.min(1, (x - xs[i - 1]) / d) : ys[i]; };
function profiles(things, width, warp, bins) {
  return things.map((t) => { const v = new Float64Array(bins); for (const u of t.at) { const p = warp ? interp(u, warp.from, warp.to) : u; for (let b = 0; b < bins; b++) { const z = ((b + 0.5) / bins - p) / width; if (z * z < 80) v[b] += Math.exp(-0.5 * z * z); } }
    let m = 0; for (const x of v) m += x / bins; let s = 0; for (let b = 0; b < bins; b++) { v[b] -= m; s += v[b] * v[b]; } s = Math.sqrt(s) + 1e-9; for (let b = 0; b < bins; b++) v[b] /= s; return v; });
}
function mutual(A, B) {
  const ab = new Int32Array(A.length).fill(-1), av = new Float64Array(A.length).fill(-Infinity), ba = new Int32Array(B.length).fill(-1), bv = new Float64Array(B.length).fill(-Infinity);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) { let s = 0; const x = A[i], y = B[j]; for (let k = 0; k < x.length; k++) s += x[k] * y[k]; if (s > av[i]) { av[i] = s; ab[i] = j; } if (s > bv[j]) { bv[j] = s; ba[j] = i; } }
  const out = []; for (let i = 0; i < A.length; i++) if (ab[i] >= 0 && ba[ab[i]] === i) out.push({ i, j: ab[i], like: av[i] });
  return out.sort((p, q) => q.like - p.like || p.i - q.i);
}
/** B is laid along A, and which is which changes some pairs: so on the log the SHORTER telling is always laid along the longer (meetAcross), never by an address.
 *  the two tellings laid along one line by the things already met. A passage one of them leaves out is stepped over at no cost. */
function line(A, B, M, words) {
  const n = Math.max(8, Math.floor(A.n / words)), m = Math.max(8, Math.floor(B.n / words)), K = M.length;
  const windows = (X, pick, len) => { const W = Array.from({ length: len }, () => new Float64Array(K)); M.forEach((p, k) => { for (const u of X.things[pick(p)].at) W[Math.min(len - 1, Math.floor(u * len))][k] = 1; });
    for (let k = 0; k < K; k++) { let c = 0; for (const w of W) c += w[k]; const g = Math.sqrt(Math.log(len / Math.max(1, c))); for (const w of W) w[k] *= g; }
    return W.map((w, i) => { const v = new Float64Array(K); let s = 0; for (let k = 0; k < K; k++) { v[k] = w[k] + 0.5 * ((W[i + 1]?.[k] ?? 0) + (W[i - 1]?.[k] ?? 0)); s += v[k] * v[k]; } s = Math.sqrt(s) + 1e-9; for (let k = 0; k < K; k++) v[k] /= s; return v; }); };
  const X = windows(A, (p) => p.i, n), Y = windows(B, (p) => p.j, m), S = new Float64Array(n * m); let mean = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { let s = 0; for (let k = 0; k < K; k++) s += X[i][k] * Y[j][k]; S[i * m + j] = s; mean += s / (n * m); }
  const D = new Float64Array((n + 1) * (m + 1)), T = new Uint8Array((n + 1) * (m + 1)), at = (i, j) => i * (m + 1) + j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const d = D[at(i - 1, j - 1)] + S[(i - 1) * m + j - 1] - mean, u = D[at(i - 1, j)], l = D[at(i, j - 1)]; const best = Math.max(d, u, l); D[at(i, j)] = best; T[at(i, j)] = d === best ? 0 : u === best ? 1 : 2; }
  const p = []; let i = n, j = m; while (i > 0 && j > 0) { const t = T[at(i, j)]; if (t === 0) { p.push([(j - 0.5) / m, (i - 0.5) / n]); i--; j--; } else if (t === 1) i--; else j--; }
  p.reverse(); return { from: [0, ...p.map((x) => x[0]), 1], to: [0, ...p.map((x) => x[1]), 1], score: D[at(n, m)] / Math.min(n, m) };
}
export function meet(A, B, dials = DIALS) {
  const { bins, rounds, top, wide, near, words } = dials; if (!A.things.length || !B.things.length) return { pairs: [], score: 0 };
  let M = mutual(profiles(A.things, wide, null, bins), profiles(B.things, wide, null, bins)), z = null;
  for (let r = 0; r < rounds; r++) { const w = wide * (near / wide) ** (rounds > 1 ? r / (rounds - 1) : 1); z = line(A, B, M.slice(0, top), words); M = mutual(profiles(A.things, w, null, bins), profiles(B.things, w, z, bins)); }
  return { pairs: M.map((p) => ({ a: A.things[p.i].ref, b: B.things[p.j].ref, like: p.like })), score: z.score };
}
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const dealt = (B, order) => ({ ...B, things: B.things.map((t) => ({ ...t, at: Float64Array.from(t.at, (x) => { const k = Math.min(order.length - 1, Math.floor(x * order.length)); return (order[k] + x * order.length - k) / order.length; }).sort() })) });
/** `stands`: the line laid through the two tellings is surer than through every one of `deals` with the second telling's passages in another order. 19 deals: one in twenty by luck. */
export function lineUp(A, B, { deals = 19, seed = 1, dials = DIALS } = {}) {
  const M = meet(A, B, dials), r = rng(seed), nulls = [];
  for (let d = 0; d < deals; d++) { const o = Array.from({ length: dials.blocks }, (_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } nulls.push(meet(A, dealt(B, o), dials).score); }
  return { ...M, stands: M.pairs.length > 0 && nulls.every((x) => x < M.score), dealt: nulls.sort((a, b) => a - b), deals, seed };
}

function sentencesOf(P, all, h, doc) {
  const gone = P.takenBack(all), pre = `sha256:${doc}#s`, newest = new Map();
  for (const e of all) if (e.kind === "khora.sentence" && !gone.has(e.id) && e.addr.startsWith(pre) && !(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  return [...newest.values()].map((e) => ({ order: Number(e.addr.slice(pre.length)), id: e.id, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })).sort((x, y) => x.order - y.order);
}
export function meetAcross({ P, dir, a, b, log = "reading", deals = 19, seed = 1 }) {
  if (!a || !b || a === b) throw new TypeError("meetAcross: two different documents are needed; that they are tellings of one work is the caller's to say");
  const [x, y] = [a, b].sort(), h = P.open(log, { dir, writer: WRITER }), all = P.entries(h);   // sorted, so the order asked in changes nothing
  const SA = sentencesOf(P, all, h, x), SB = sentencesOf(P, all, h, y); for (const [d, s] of [[x, SA], [y, SB]]) if (!s.length) return { gap: "document_not_on_the_log", doc: d };
  const A = recurrencesOf(SA, x), B = recurrencesOf(SB, y), M = B.n > A.n ? lineUp(B, A, { deals, seed }) : lineUp(A, B, { deals, seed }), addr = `meet:${x}~${y}`, pairs = M.stands ? M.pairs : [];
  const newest = new Map(); for (const e of all) if (!(newest.get(e.addr)?.at > e.at)) newest.set(e.addr, e);
  const gone = P.takenBack(all), stood = (ad, body) => { const e = newest.get(ad); return e && !gone.has(e.id) && P.canonical(e.body) === P.canonical(body) ? e : null; };
  for (const [kind, cell] of Object.entries(KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } });
  const thing = new Map([...A.things.map((t) => [t.ref, [t, x, SA]]), ...B.things.map((t) => [t.ref, [t, y, SB]])]), recurs = new Map(), notes = notesFrom(all); let added = 0;
  for (const ref of new Set(pairs.flatMap((p) => [p.a, p.b]))) { const [t, doc, S] = thing.get(ref), body = { doc, ref, uses: t.uses }, ad = `recurs:${ref}`; let e = stood(ad, body);
    if (!e) { const at = new Map(S.map((s) => [s.order, s.id])); e = P.weave(h, { cell: KINDS["janus.recurs"], kind: "janus.recurs", addr: ad, of: [...new Set(t.uses.map((u) => at.get(Number(u.slice(u.indexOf("#s") + 2, u.lastIndexOf("t"))))))], body }); added++; }
    recurs.set(ref, e.id ?? e); if (!notes.has(ref)) { const n = writeNote(P, h, { ref, note: t.note, of: [e.id ?? e] }); notes.set(ref, { id: n.id ?? n, ...t.note }); added++; } }
  const said = new Map(); for (const e of all) if (e.kind === "same_referent" && !gone.has(e.id) && !(said.get(e.addr)?.at > e.at)) said.set(e.addr, e);
  const key = (p) => [p.a, p.b].sort().join("~"), says = (k, by) => said.get(`same:${k}:${by}`)?.body.polarity, now = new Set(pairs.map(key)); let withdrawn = 0;
  for (const p of pairs) if (says(key(p), BY) !== "affirm") { sameReferent(P, h, { a: p.a, b: p.b, by: BY, of: [recurs.get(p.a), recurs.get(p.b)] }); added++; }
  // a meeting said earlier of these two texts that no longer follows: janus denies his own saying, as writeClause does (the newest at an address stands)
  for (const e of said.values()) { if (e.body.by !== BY || e.body.polarity !== "affirm" || now.has(key(e.body))) continue; const d = [e.body.a, e.body.b].map((r) => r.slice(7, r.lastIndexOf("#s"))).sort(); if (d[0] === x && d[1] === y) { sameReferent(P, h, { a: e.body.a, b: e.body.b, by: BY, polarity: "deny", of: [e.id] }); withdrawn++; added++; } }
  const unsaid = pairs.filter((p) => clashes(notes.get(p.a), notes.get(p.b)).some((c) => says(key(p), `${DENIER_PREFIX}:${c.property}`) !== "deny")), denied = denyClashes(P, h, { pairs: unsaid.map((p) => [p.a, p.b]), notes }); added += denied.length;
  const body = { docs: [x, y], things: [A.things.length, B.things.length], met: pairs.length, stands: M.stands, score: +M.score.toFixed(6), dealt_most: +(M.dealt.at(-1) ?? 0).toFixed(6), deals, seed, dials: { ...DIALS }, gaps: [...GAPS, ...(M.stands ? [] : ["does_not_line_up"])] };
  if (!stood(addr, body)) { P.weave(h, { cell: KINDS["janus.meet_fold"], kind: "janus.meet_fold", addr, of: [SA[0].id, SB[0].id], body }); added++; }
  return { ...body, denied: denied.length, withdrawn, added, pairs };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [dir, a, b] = process.argv.slice(2), lib = process.env.PHAROS_LIB;
  if (!dir || !a || !b || !lib) { console.error("janus refused: usage: PHAROS_LIB=<module> node native/organs/meet-across.mjs <logdir> <doc> <doc>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), { pairs, ...said } = meetAcross({ P, dir, a, b }); console.log(JSON.stringify(said));
}
