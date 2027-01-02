// janus/native/organs/first-laid.mjs — THE FIRST THING LAID, AS IT IS READ ON THIS INSTANCE'S LOG (the owner, 2027-01-01: what is held at the ground is no lock and no step beside the reasoning; what it
// demands is a premise of everything told, and a telling against it is found by the search that finds a contradiction). The log library says what the first thing is and pins it by its bytes (its
// ground.mjs FIRST: the Universal Declaration of Human Rights). NOTHING HERE LISTS A DEMAND OR NAMES ONE. Wherever on the instance's log that text was read whole (any part's `<part>.to_read` as
// "document" whose one text has those bytes, answered by the reader under its own name, `panini.asked_read`), its records are cut into clauses as every saying is (clauses.mjs clausesOf), and follows.mjs
// takes those that say what must be as first premises. So the ground rests on the one read of the Declaration that whoever else holds its demands rests on too: take that read away and both are gone.
// Read by nobody yet: janus asks for it itself (`janus.to_read`, later: true, for nobody waits), once, where a reader has said it is there. UNTIL THE READER HAS ANSWERED THERE IS NO GROUND: that is
// said (`gap`), never made up for, and nothing is told from a copy of the text kept here.
//   firstText(lib)              -> { sha256, text, demands } | null       lib: the log library's address (PHAROS_LIB). null where it names no first thing, or the bytes beside it are not the ones it names.
//                                  demands: the sayings of it the library pins as demands, each { id, article, spans } by place in the text; null where it pins none
//   firstLaid(P, dir, F, opts)  -> { read, at, sha256, language, clauses: [{ id, said, at?, language, key, meaning, polarity, asserted, relation, ... }] }     `read`: the reader's answer it was cut from;
//                                  a clause's `said`: its sentence as written; its `at`: where its doing stands in the first text (a place in the text's own letters), where that could be found;
//                                  its `held`: the pinned demand that place belongs to, with its `article`, where there is one
//                                | { gap: "no_first_text" | "first_text_not_read" | "first_text_refused" | "first_text_not_cut", asked?, why? }
//                                  dir: the folder the saying's log is in. The instance's log is that folder or the one it stands in; both are looked at, in that order. opts.ask: false asks nothing.
//                                  The reader's tables for cutting must have been taken off the log first (clauses.mjs tablesOff), as for any cutting.
// TYPED GAPS. One language: the first text is held here in the language the library pins it in, and a telling in another language meets it only through what the dictionary ties (nameless.mjs); its other
// editions (the library's firstEditions) are not read here yet. A sentence the reader did not give as written (`surface.text`) is said by its words set side by side.
import path from "node:path"; import { createHash } from "node:crypto"; import { readdirSync } from "node:fs"; import { brotliCompressSync, brotliDecompressSync, gunzipSync, constants as Z } from "node:zlib"; import { clausesOf } from "./clauses.mjs";
export const ASK = "janus.to_read", ASK_CELL = "INS·Figure", ASKS = ".to_read", ANSWER = "panini.asked_read", READER = "panini.reader";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const loose = (b, pack) => { if (pack != null && pack !== "br" && pack !== "gzip") throw new Error(`no such way of packing: ${pack}`); return JSON.parse((pack === "br" ? brotliDecompressSync(b) : pack === "gzip" ? gunzipSync(b) : b).toString("utf8")); };
const tight = (x) => { const b = Buffer.from(JSON.stringify(x)); return brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }); };
const holdsLog = (d) => { try { return readdirSync(d).some((f) => f.endsWith(".phb") || f.endsWith(".jsonl")); } catch { return false; } };

export async function firstText(lib) {
  if (!lib) return null; let F = null;
  try { const { FIRST } = await import(new URL("./ground.mjs", lib).href), b = FIRST.bytes(); if (sha(b) !== FIRST.sha256) return null; F = { sha256: FIRST.sha256, text: b.toString("utf8"), demands: null }; } catch { return null; }
  // WHICH OF ITS SAYINGS ARE DEMANDS is pinned by the log library too, by hand and by place (its demands.mjs firstDemands: each with where in the text its subject, its doing and what it is done with stand).
  // A library that hands none: nothing is held by place, and a demand is known only by how it is said (a helping word the cue table reads as an obligation).
  try { const { firstDemands } = await import(new URL("./demands.mjs", lib).href), D = firstDemands(); if (D.text === F.text) F.demands = D.demands.map(({ id, article, spans }) => ({ id, article: article ?? null, spans })); } catch { F.demands = null; }
  return F;
}
/** heldAt(F, i) -> the pinned demand whose doing, or else what it is done with, holds that place in the first text; null where none does. A place, never a word. */
export const heldAt = (F, i) => { if (i == null || !F?.demands) return null; const inside = (d, k) => (d.spans?.[k] ?? []).some(([a, b]) => i >= a && i < b); return F.demands.find((d) => inside(d, "relation")) ?? F.demands.find((d) => inside(d, "object")) ?? null; };

/** an ask already looked at is not opened again while this process lives: which of them held the first text, by the ask's id */
const looked = new Map();
const holdsFirst = (P, h, e, F) => { if (!looked.has(e.id)) { let is = false; try { if (e.body?.as === "document" && e.body.n === 1 && e.body.texts) { const t = loose(P.getBlob(h, e.body.texts), e.body.pack ?? null); is = Array.isArray(t) && t.length === 1 && typeof t[0] === "string" && sha(Buffer.from(t[0], "utf8")) === F.sha256; } } catch { is = false; } looked.set(e.id, is); } return looked.get(e.id); };

export function firstLaid(P, dir, F, { ask = true } = {}) {
  if (!F) return { gap: "no_first_text" };
  const here = path.resolve(dir), places = [...new Set([here, path.dirname(here)])].filter(holdsLog); let waiting = null, refused = null, reader = null;
  for (const at of places) {
    const h = P.open("khora", { dir: at, writer: "janus", members: false, frame: false }), kinds = [...P.schema(h).kinds.keys()], asking = kinds.filter((k) => k.endsWith(ASKS));
    if (kinds.includes(READER)) reader ??= { at, h };
    if (!asking.length) continue;
    const asks = P.recent(h, { kinds: asking }).filter((e) => holdsFirst(P, h, e, F)); if (!asks.length) continue; // newest first: the newest read of it that was answered is the one taken
    const answers = kinds.includes(ANSWER) ? P.recent(h, { kinds: [ANSWER], since: asks.at(-1).at }).filter((e) => e.by === "panini") : [];
    for (const a of asks) { const got = answers.find((e) => e.body?.ask === a.id); if (!got) { waiting ??= a.id; continue; } if (got.body.refused) { refused ??= { asked: a.id, why: String(got.body.refused).slice(0, 200) }; continue; }
      let doc = null; try { doc = loose(P.getBlob(h, got.body.answers), got.body.pack ?? null)[0]; } catch { doc = null; } const records = doc?.v?.eot; if (!Array.isArray(records) || !records.length) { refused ??= { asked: a.id, why: doc?.gap ?? "no records in the reader's answer" }; continue; }
      const clauses = [], name = got.id.slice(0, 16); let language = null, cursor = 0;
      try { records.forEach((rec, i) => { language ??= rec.language ?? null; const lines = (rec.surface?.lines ?? []).map((l) => l.split("\t")), said = rec.surface?.text ?? lines.map((c) => c[1]).filter(Boolean).join(" ");
          // WHERE EACH WORD STANDS IN THE FIRST TEXT: the sentence is found from where the one before it ended, and its words one after another from there. A clause is placed by its doing (`at`), so that
          // whoever holds that text's demands by their places in it (the log library pins them so) knows which one this is without a word being compared.
          const from = typeof rec.offset === "number" ? rec.offset : rec.surface?.text ? F.text.indexOf(rec.surface.text, cursor) : -1, place = new Map(); if (from >= 0) { let k = from; for (const c of lines) { if (c[0].includes("-") || c[0].includes(".")) continue; /* a row that spans rows, or stands for a word not written */ const x = F.text.indexOf(c[1], k); if (x < 0) continue; place.set(rec.surface.keyOfId?.[c[0]], x); k = x + c[1].length; } cursor = k; }
          clausesOf(rec.meaning, rec.language).forEach((c, j) => { const at = place.get(c.meaning?.arcs?.find((a) => a.from == null)?.to), d = heldAt(F, at); clauses.push({ ...c, id: `first:${name}:${i}:${j}`, said, language: rec.language, ...(at != null ? { at } : {}), ...(d ? { held: d.id, ...(d.article != null ? { article: d.article } : {}) } : {}) }); }); }); }
      catch (e) { return { gap: "first_text_not_cut", asked: a.id, why: String(e?.message ?? e).slice(0, 200) }; }
      return { read: got.id, at, sha256: F.sha256, language, clauses };
    }
  }
  if (waiting) return { gap: "first_text_not_read", asked: waiting };
  if (refused) return { gap: "first_text_refused", ...refused };
  if (!ask || !reader) return { gap: "first_text_not_read" }; // no reader has said it is here: nobody to ask
  const { h } = reader; if (!P.hasKind(h, ASK)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${ASK}`, body: { name: ASK, cell: ASK_CELL } });
  // no language is told: the reader says which it is, as of any text handed to it whole
  const e = P.weave(h, { cell: ASK_CELL, kind: ASK, addr: `first:to_read:${F.sha256.slice(0, 16)}`, body: { later: true, as: "document", keep: ["eot"], n: 1, pack: "br", texts: P.putBlob(h, tight([F.text])) } });
  looked.set(e.id, true); return { gap: "first_text_not_read", asked: e.id };
}
