// marks-meet.mjs: WHICH MARK OF ONE GIVER IS WHICH MARK OF ANOTHER, worked out from where they fall on the same words, never from what they are called. It proposes; it holds nothing.
// Read from the log: two `panini.marked_schema` (fields are nameless, "field:<hash>"; the rows are a blob of columns). Written: one janus.marks_meet (CON·Pattern) resting on both.
//   1. THE SAME WORDS. Of all pairs of columns, the one whose runs of three values are met once in each file and shared most often. From each such run the two files are walked on, both ways, while they agree.
//      STRETCH: measured where both files name the chapter (New Testament, Herodotus): of stretches of 3 words 248 of 267 were another passage, of 5 or more 12 of 1,759.
//      The field that lined them up is not offered as a meeting: agreeing on it is how the words were chosen.
//      Nothing is put in order first, so a file with its chapters elsewhere, or with other books in it, lines up where it does and nowhere else.
//   2. THE SAME FIELD. For each pair of fields, how much the value of one tells of the value of the other, on the words both fill (bits, over the larger of the two spreads), times the share of
//      the words either fills that both fill, less the same with the words dealt again. Best for each other: tied. (Being filled on the same words is not agreeing: counted so, a verb's person met its mood.)
//   3. THE SAME VALUE. Within tied fields, how often each two values fall together, and how often one falls where the other field says nothing (-1), counted in BLOCKS stretches, so that whoever judges can take any one stretch away.
//   body { a, b, line: { a, b }, words, fields: [{ a, b, tells, dealt, as }], values: <blob>, places: <blob>, alone: { a: [refs], b: [refs] } }     `alone`: fields nothing in the other file answers to
//   A field that names rows is no claim and is not met; one that points at rows (a head, who is meant) says a place in its own file, so its values are not to be compared as they stand: a gap, named.
//   What a file says of a whole sentence (`per`) is not said of its words, and is left out.
// GAPS: one field against several (a past that one giver cuts in two fields) is left alone, and said to be; a word one file has cut in two is not lined up.
//   node native/organs/marks-meet.mjs <logdir> <schema id> <schema id>      env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.marks_meet", CELL = "CON·Pattern", BLOCKS = 10, STRETCH = 5, GAPS = Object.freeze(["one_field_against_several_unread", "a_word_cut_in_two_unread", "what_points_at_a_word_unread"]);

// two columns as the rows whose value the other file uses too, in order: [row, value as a number both share]. What only one file writes (a comma, where the other leaves commas out) is stepped over
const shared = (x, y) => { const code = new Map(x.values.map((v, i) => [v, i])), to = y.values.map((v) => code.get(v) ?? -1), met = new Set(to), cut = (at, f) => { const rows = [], vals = []; at.forEach((c, i) => { const v = c < 0 ? -1 : f(c); if (v >= 0) { rows.push(i); vals.push(v); } }); return { rows, vals }; };
  return [cut(x.at, (c) => (met.has(c) ? c : -1)), cut(y.at, (c) => to[c])]; };
const once = (s, w) => { const m = new Map(); for (let i = 0; i + 2 < s.length; i++) { const k = (s[i] * w + s[i + 1]) * w + s[i + 2]; m.set(k, m.has(k) ? -1 : i); } return m; };
const runs = (s, t, w) => { const a = once(s, w), b = once(t, w), out = []; for (const [k, i] of a) { const j = b.get(k); if (i >= 0 && j >= 0) out.push([i, j]); } return out; };

/** lineUp(A, B) -> { a, b, pairs: [[row of A, row of B]] }: the same words of two files */
export function lineUp(A, B) {
  let best = null;
  for (const x of A.columns) { if (x.values.length < 3) continue; const has = new Set(x.values); for (const y of B.columns) { let both = 0; for (const v of y.values) both += has.has(v); if (both < 3 || both ** 3 <= (best?.r.length ?? 0)) continue;   // so few shared values cannot make more runs than are already in hand
    const [s, t] = shared(x, y), r = runs(s.vals, t.vals, x.values.length); if (!best || r.length > best.r.length) best = { r, s, t, a: x.ref, b: y.ref }; } }
  if (!best?.r.length) return { a: null, b: null, pairs: [] };
  const { r, s, t } = best, to = new Map(), from = new Map(), join = (i, j) => { if (i < 0 || j < 0 || i >= s.vals.length || j >= t.vals.length || to.has(i) || from.has(j) || s.vals[i] !== t.vals[j]) return false; to.set(i, j); from.set(j, i); return true; };
  for (const [i, j] of r) for (let k = 0; k < 3; k++) join(i + k, j + k);
  for (const [i, j] of [...to]) for (const d of [1, -1]) for (let k = d; join(i + k, j + k); k += d);
  // one passage is a stretch of at least STRETCH words that agree; shorter, it is a turn of phrase two books share
  const kept = [], line = [...to].sort((x, y) => x[0] - y[0]); for (let k = 0, e; k < line.length; k = e) { for (e = k + 1; e < line.length && line[e][0] === line[e - 1][0] + 1 && line[e][1] === line[e - 1][1] + 1; e++); if (e - k >= STRETCH) kept.push(...line.slice(k, e)); }
  return { a: best.a, b: best.b, pairs: kept.map(([i, j]) => [s.rows[i], t.rows[j]]).sort((x, y) => x[0] - y[0]) };
}
// more than half its words name a row, and one nearer than chance has it by half as much again (measured: heads and who-is-meant 0.02 to 0.5, a person marked "3" about 1)
const pointsAtRows = (f) => f.points > 0.5 && f.near < 0.67;
const spread = (m, n) => { let h = 0; for (const c of m) if (c) h -= (c / n) * Math.log2(c / n); return h; };
// over the words BOTH fields fill: bits shared, over the larger spread; and the share of the words either fills that both do. Two fields that are only filled on the same words, and there say nothing of each other, get 0.
function tells(u, v, wu, wv) { const a = new Float64Array(wu), b = new Float64Array(wv), dense = wu * wv <= 4e6, ab = dense ? new Float64Array(wu * wv) : new Map(); let n = 0, either = 0;
  for (let i = 0; i < u.length; i++) { const x = u[i], y = v[i]; if (x < 0 && y < 0) continue; either++; if (x < 0 || y < 0) continue; n++; a[x]++; b[y]++; const k = x * wv + y; if (dense) ab[k]++; else ab.set(k, (ab.get(k) ?? 0) + 1); }
  if (!n) return 0; const p = spread(a, n), q = spread(b, n), top = Math.max(p, q); return top ? ((p + q - spread(dense ? ab : ab.values(), n)) / top) * (n / either) : 0; }
const dealer = (seed) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

/** meetMarks(A, B, { seed, claim }) -> what is proposed: pure. A, B are { columns: [{ ref, values, at }] }; claim(ref): may this field be met */
export function meetMarks(A, B, { seed = 1, claim = () => true } = {}) {
  const { a, b, pairs } = lineUp(A, B), n = pairs.length, deal = Array.from({ length: n }, (_, i) => i), r = dealer(seed); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [deal[i], deal[j]] = [deal[j], deal[i]]; }
  const on = (cols, side) => cols.filter((c) => c.ref !== a && c.ref !== b && claim(c.ref)).map((c) => ({ c, at: pairs.map((p) => c.at[p[side]]) })).filter((x) => x.at.some((v) => v >= 0)).map((x) => ({ ...x, w: x.c.values.length })), X = on(A.columns, 0), Y = on(B.columns, 1).map((y) => ({ ...y, dealt: deal.map((i) => y.at[i]) }));
  const S = X.map((x) => Y.map((y) => { const dealt = tells(x.at, y.dealt, x.w, y.w); return { got: tells(x.at, y.at, x.w, y.w) - dealt, dealt }; })), top = (list) => list.reduce((m, v, i) => (v > list[m] ? i : m), 0), fields = [], values = [];
  X.forEach((x, i) => { const k = top(S[i].map((s) => s.got)); if (!Y.length || S[i][k].got <= 0 || top(S.map((row) => row[k].got)) !== i) return; const y = Y[k], c = new Map();
    pairs.forEach((_, w) => { const u = x.at[w], v = y.at[w]; if (u < 0 && v < 0) return; const key = `${u} ${v}`; if (!c.has(key)) c.set(key, Array(BLOCKS).fill(0)); c.get(key)[Math.floor((w * BLOCKS) / n)]++; });
    fields.push({ a: x.c.ref, b: y.c.ref, tells: +S[i][k].got.toFixed(4), dealt: +S[i][k].dealt.toFixed(4) }); values.push([...c].map(([key, blocks]) => [...key.split(" ").map(Number), ...blocks])); });
  const tied = new Set(fields.flatMap((f) => [f.a, f.b])), alone = (cols) => cols.map((c) => c.ref).filter((f) => !tied.has(f));
  return { line: { a, b }, words: n, fields, values, places: pairs, alone: { a: alone(A.columns), b: alone(B.columns) } };
}

/** meetOnLog({ P, dir, a, b }) -> the body written; asked again with nothing changed it adds nothing */
export function meetOnLog({ P, dir, a, b }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), get = (id) => { const e = all.find((x) => x.id === id && x.kind === "panini.marked_schema" && !gone.has(x.id)); if (!e) throw new Error(`no marked file at ${id}`); if (e.body.comes_back === false) throw new Error(`the file at ${id} was not cut whole: what was read of it is not all it says`); if (e.body.rows === null) throw new Error(`the file at ${id} is registered and not kept here: load it first`); return e; };
  const [x, y] = [get(a), get(b)], rows = (e) => JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")), unmet = new Set([...x.body.fields, ...y.body.fields].filter((f) => f.names || pointsAtRows(f)).map((f) => f.ref)), whole = new Set([...x.body.fields, ...y.body.fields].filter((f) => f.per).map((f) => f.ref)), words = (R) => ({ ...R, columns: R.columns.filter((c) => !whole.has(c.ref)) }), m = meetMarks(words(rows(x)), words(rows(y)), { claim: (ref) => !unmet.has(ref) }), as = new Map([...x.body.fields, ...y.body.fields].map((f) => [f.ref, f.as])), blob = (v) => P.putBlob(h, Buffer.from(JSON.stringify(v)));
  const body = { a, b, line: m.line, words: m.words, fields: m.fields.map((f) => ({ ...f, as: [as.get(f.a), as.get(f.b)] })), values: blob(m.values), places: blob(m.places), alone: m.alone, standing: "proposed", gaps: [...GAPS] }, addr = `marks_meet:${a}~${b}`;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { id: prior.id, ...body, added: 0 };
  return { id: P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [a, b, ...(prior ? [prior.id] : [])] }).id, ...body, added: 1 };
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir, a, b] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !a || !b || !lib) { console.error("refused: PHAROS_LIB=<module> node native/organs/marks-meet.mjs <logdir> <schema id> <schema id>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(meetOnLog({ P, dir: path.resolve(dir), a, b })));
}
