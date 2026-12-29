// place-totals.mjs: HOW OFTEN A WORD WAS WHICH WORD OF ANOTHER LANGUAGE, AND WHERE IT THEN STOOD, counted over everything read, AND PINNED TO THE FULL RECORD. It counts; it holds nothing.
// Read from the log: every panini.word_places not taken back. Written: one janus.place_totals (CON·Pattern) resting on all of them.
//   1. THE FULL RECORD: every place behind every count, in pieces, each named by its hash. It is large and lives with the library; nobody installs it. (The pack is the library's own shape, scripts/wiktionary/pack-slim.mjs.)
//   2. THE TOTALS: small, and installed. They carry the PIN: the record's hash, and each piece's hash and exact place, so one piece can be asked for alone and known to be the right one.
//      Counts are kept apart for each set of sources they rest on (`rests`). A source taken out takes its counts with it, and nothing is read again: the same totals as if it had never been read.
//      `least`: a clue met fewer times than this is left out of the totals; it is still in the record. (Measured on practice books: 2 costs 0.4 points and saves two thirds.)
//   3. OPENING ONE: placesFor(pin, w, range) asks for the one piece that holds w. fromFile, fromUrl: where the record stands. A piece that is not the one pinned is refused; one that cannot be had is said to be out of reach, never guessed.
//      Exact places are asked for, never "the last n bytes": the library's host refuses that (501, 2026-12-29).
//   node native/organs/place-totals.mjs <logdir> <record file to write> [least]      env PHAROS_LIB
import { existsSync, realpathSync, openSync, readSync, closeSync, writeFileSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url"; import { createHash } from "node:crypto"; import { brotliCompressSync, brotliDecompressSync, constants as Z } from "node:zlib";
export const WRITER = "janus", KIND = "janus.place_totals", CELL = "CON·Pattern", FOOT = 0x57534c31, PIECE = 1e6;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0), sha = (b) => createHash("sha256").update(b).digest("hex"), pack = (b) => brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: 9 } }), sorted = (m, f = (x) => x) => Object.fromEntries([...m].sort((a, b) => cmp(a[0], b[0])).map(([k, v]) => [k, f(v)]));

/** count(rows, sets, least) -> { word: { n: { is: [count for each set of sources] }, c: { clue: { is: [...] } } } }. A row's `r` says which set it rests on */
export function count(rows, sets, least = 1) {
  const T = new Map(), add = (m, k, r) => { if (!m.has(k)) m.set(k, Array(sets).fill(0)); m.get(k)[r]++; }, sum = (m) => { let n = 0; for (const c of m.values()) for (const x of c) n += x; return n; };
  for (const { w, is, by, r } of rows) { if (!T.has(w)) T.set(w, { n: new Map(), c: new Map() }); const t = T.get(w); add(t.n, is, r); for (const c of by) { if (!t.c.has(c)) t.c.set(c, new Map()); add(t.c.get(c), is, r); } }
  return sorted(T, (t) => ({ n: sorted(t.n), c: sorted(new Map([...t.c].filter(([, m]) => sum(m) >= least)), (m) => sorted(m)) }));
}
/** without(totals, rests, out) -> the totals with every set that rests on a source in `out` gone; give it the `least` the totals were made with and they are what they would have been had those never been read */
export function without(totals, rests, out, least = 1) {
  const keep = rests.map((r, i) => (r.sources.some((s) => out.includes(s)) ? -1 : i)).filter((i) => i >= 0), cut = (m) => Object.fromEntries(Object.entries(m).map(([k, c]) => [k, keep.map((i) => c[i])]).filter(([, c]) => c.some(Boolean))), full = (m) => Object.keys(m).length > 0;
  return { rests: keep.map((i) => rests[i]), totals: Object.fromEntries(Object.entries(totals).map(([w, t]) => [w, { n: cut(t.n), c: Object.fromEntries(Object.entries(t.c).map(([k, m]) => [k, cut(m)]).filter(([, m]) => Object.values(m).flat().reduce((x, y) => x + y, 0) >= least)) }]).filter(([, t]) => full(t.n))) };
}
/** record(rows) -> { bytes, pin }: the full record, a word never parted between two pieces */
export function record(rows) {
  const line = [...rows].sort((a, b) => cmp(a.w, b.w) || a.r - b.r || cmp(a.at, b.at) || cmp(a.is, b.is)), parts = []; let cur = [], size = 0;
  const shut = () => { if (cur.length) parts.push({ b: pack(Buffer.from(cur.map((r) => JSON.stringify(r)).join("\n"))), first: cur[0].w, last: cur.at(-1).w, rows: cur.length }); cur = []; size = 0; };
  line.forEach((r, i) => { if (size > PIECE && r.w !== line[i - 1].w) shut(); cur.push(r); size += JSON.stringify(r).length; }); shut();
  let off = 8; const chunks = parts.map((p) => { const c = { sha256: sha(p.b), first: p.first, last: p.last, rows: p.rows, bytes: p.b.length, off }; off += p.b.length; return c; }), ix = Buffer.from(JSON.stringify({ chunks })), foot = Buffer.alloc(8); foot.writeUInt32LE(ix.length, 0); foot.writeUInt32LE(FOOT, 4);
  const bytes = Buffer.concat([Buffer.from("WSLMPACK"), ...parts.map((p) => p.b), ix, foot]); return { bytes, pin: { sha256: sha(bytes), bytes: bytes.length, rows: line.length, chunks } };
}
export const fromFile = (f) => async (off, n) => { const fd = openSync(f, "r"); try { const b = Buffer.alloc(n); readSync(fd, b, 0, n, off); return b; } finally { closeSync(fd); } };
export const fromUrl = (url, get = fetch) => async (off, n) => { const x = await get(url, { headers: { range: `bytes=${off}-${off + n - 1}` } }); if (x.status !== 206) { await x.body?.cancel(); throw new Error(`the record's host answered ${x.status} where one piece was asked for`); } return Buffer.from(await x.arrayBuffer()); };
/** placesFor(pin, w, range) -> { places } or { gap }: every place behind what is counted of w */
export async function placesFor(pin, w, range) {
  const c = pin.chunks.find((x) => w >= x.first && w <= x.last); if (!c) return { places: [] }; let b; try { b = await range(c.off, c.bytes); } catch (e) { return { gap: "record_out_of_reach", detail: String(e.message ?? e) }; }
  if (sha(b) !== c.sha256) return { gap: "not_the_record_pinned", detail: `a piece came back as ${sha(b).slice(0, 12)}, pinned as ${c.sha256.slice(0, 12)}` };
  return { places: brotliDecompressSync(b).toString("utf8").split("\n").map((l) => JSON.parse(l)).filter((r) => r.w === w) };
}

/** totalsOnLog({ P, dir, least }) -> { id, body, bytes, added }: `bytes` is the full record, for whoever keeps it */
export function totalsOnLog({ P, dir, least = 2 }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), last = new Map(); for (const e of all) if (e.kind === "panini.word_places" && !gone.has(e.id)) last.set(e.addr, e); const from = [...last.values()].sort((a, b) => cmp(a.addr, b.addr)); if (!from.length) throw new Error("no word's place is on this log yet");
  const key = (e) => JSON.stringify([e.body.voice, [...e.body.sources].sort(cmp)]), rests = [...new Set(from.map(key))].sort(cmp).map((k) => { const [voice, sources] = JSON.parse(k); return { voice, sources }; }), at = new Map(rests.map((r, i) => [JSON.stringify([r.voice, r.sources]), i]));
  const rows = from.flatMap((e) => JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")).map((r) => ({ ...r, r: at.get(key(e)) }))), { bytes, pin } = record(rows), totals = pack(Buffer.from(JSON.stringify(count(rows, rests.length, least))));
  const body = { rests, least, texts: from.length, totals: P.putBlob(h, totals), size: totals.length, pin }, addr = "place_totals:all"; if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { id: prior.id, body, bytes, added: 0 };
  return { id: P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [...from.map((e) => e.id), ...(prior ? [prior.id] : [])] }).id, body, bytes, added: 1 };
}
export const openTotals = (blob) => JSON.parse(brotliDecompressSync(blob).toString("utf8"));

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir, out, least] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !out || !lib) { console.error("refused: PHAROS_LIB=<module> node native/organs/place-totals.mjs <logdir> <record file to write> [least]"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), { id, body, bytes, added } = totalsOnLog({ P, dir: path.resolve(dir), ...(least ? { least: Number(least) } : {}) }); writeFileSync(out, bytes); console.log(JSON.stringify({ id, added, texts: body.texts, rests: body.rests, totals_bytes: body.size, record_bytes: body.pin.bytes, rows: body.pin.rows, pieces: body.pin.chunks.length }));
}
