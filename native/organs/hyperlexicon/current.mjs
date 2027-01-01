// current.mjs — THE STORE IS DATED, ITS WORDS ARE NOT: what a giver lists today and the store lacks, laid over it (2026-12-22).
// The binary store is built once and carries the givers of its day. A layer (HyperlexiconLayer@1) holds only the difference: the words, or the parts of speech of a word, that the giver lists now and the store
// does not. It is made by comparing the two, not from dates, so it is right however old the store is. Nothing in the store is changed or hidden; a layer row says it is one (`current`), and its node is not a store node.
//   makeLayer({ store, words, file, through })   words: an (async) iterable of { w, e: [{ c: language code, p: part of speech, s: senses, of? }] }     → { words, rows }
//   withLayer(store, file)                       → the store, answering `names` with the layer's rows beside its own
//   node native/organs/hyperlexicon/door.mjs --bin <dir> --layer <file> [--port 11450]
import fs from "node:fs"; import { createHash } from "node:crypto";
const SCHEMA = "HyperlexiconLayer@1", nfc = (s) => String(s).normalize("NFC");

export async function makeLayer({ store, words, file, giver = "wiktionary-en", through = null }) {
  const tmp = `${file}.tmp`, out = fs.openSync(tmp, "w"); let nWords = 0, nRows = 0, buf = [JSON.stringify({ schema: SCHEMA, store: store.head, giver, through })];
  const flush = () => { if (buf.length) fs.writeSync(out, buf.join("\n") + "\n"); buf = []; };
  for await (const { w, e } of words) {
    const held = store.classesOf(w), rows = new Map();
    for (const x of e ?? []) { if (!x.c || !x.p || held.get(x.c)?.has(x.p)) continue; const of = [...new Set((x.s ?? []).map((s) => s.of).filter(Boolean).map(nfc))], lemma = !of.length || (x.s ?? []).some((s) => !s.of), k = `${x.c}|${x.p}`, r = rows.get(k); if (r) { r[2] = r[2] || lemma ? 1 : 0; r[3] = [...new Set([...r[3], ...of])]; } else rows.set(k, [x.c, x.p, lemma ? 1 : 0, of]); }
    if (!rows.size) continue; nWords++; nRows += rows.size; buf.push(JSON.stringify([nfc(w), ...rows.values()])); if (buf.length > 5000) flush();
  }
  flush(); fs.closeSync(out); fs.renameSync(tmp, file); return { words: nWords, rows: nRows };
}

export function withLayer(store, file) {
  const bytes = fs.readFileSync(file), NL = 10, end0 = bytes.indexOf(NL), meta = JSON.parse(bytes.toString("utf8", 0, end0 < 0 ? bytes.length : end0)); if (meta.schema !== SCHEMA) throw new Error(`not a ${SCHEMA}: ${meta.schema}`);
  if (meta.store !== store.head) throw new Error(`the layer was made for store ${String(meta.store).slice(0, 12)}, this is ${String(store.head).slice(0, 12)}: make it again`);
  // held as the file's own bytes, with a table of where each word's line begins (1.7 million lines as strings took 494 MB; most words are never asked): [0, n) is the word as the line opens with it, `["word"`
  const starts = []; for (let i = end0 < 0 ? bytes.length : end0 + 1; i < bytes.length; ) { const e = bytes.indexOf(NL, i), to = e < 0 ? bytes.length : e; if (to > i) starts.push(i); i = to + 1; }
  const size = 2 ** Math.ceil(Math.log2(Math.max(starts.length, 1) * 2 + 1)), slot = new Uint32Array(size); // 0 is free: a line never begins there, the head does
  const sum = (b, from, to) => { let h = 2166136261; for (let i = from; i < to; i++) h = Math.imul(h ^ b[i], 16777619); return (h ^ (h >>> 15)) & (size - 1); };
  const find = (b, from, to) => { let k = sum(b, from, to); for (; slot[k]; k = (k + 1) & (size - 1)) { const s = slot[k], n = to - from; if (bytes[s + n] === 44 && bytes[s + n + 1] === 91 && b.compare(bytes, s, s + n, from, to) === 0) break; } return k; };
  for (const s of starts) { let e = s + 2; while (bytes[e] !== 34) e += bytes[e] === 92 ? 2 : 1; slot[find(bytes, s, e + 1)] = s; } // to the quote that closes the word
  const words = starts.length; starts.length = 0;
  const rowsOf = (sf, lang) => { const q = Buffer.from(`[${JSON.stringify(nfc(sf))}`), s = slot[find(q, 0, q.length)]; if (!s) return []; const e = bytes.indexOf(NL, s); return JSON.parse(bytes.toString("utf8", s, e < 0 ? bytes.length : e)).slice(1).filter((r) => r[0] === lang); };
  const node = (lang, w) => `cur_${createHash("sha256").update(`${lang}\u0000${w}`).digest("hex").slice(0, 16)}`;
  const answer = (ask = {}) => {
    const a = store.answer(ask); if (ask.op !== "names" || !a.surfaces) return a; const lang = typeof ask.lang === "string" ? ask.lang : "en";
    for (const [sf, held] of Object.entries(a.surfaces)) for (const [, p, lemma, of] of rowsOf(sf, lang)) { const add = (kind, o) => { const n = node(lang, kind === "lemma" ? sf : o[0]); held.written.push({ node: n, kind, of: o, pos: [p], giver: [meta.giver], current: meta.through }); held.here.push({ node: n, kind, lang, pos: [p], giver: meta.giver, current: meta.through, ...(o.length ? { of: o } : {}) }); }; if (lemma) add("lemma", []); if (of.length) add("form-of", of); }
    return { ...a, current: meta.through };
  };
  return { ...store, answer, layer: { ...meta, words } };
}
// WHERE EACH STANDS IN THE CUBE (operator·grain). Declared, never derived.
export const CELLS = Object.freeze({ makeLayer: "SEG·Ground", withLayer: "CON·Ground" });
