// renderings-swap.mjs: WHERE TWO HANDS STOOD BEFORE THE SAME WORD AND WROTE TWO DIFFERENT ONES. One says "sons" where the other says "children": there, at that place, the two name one thing. No spelling is compared.
// Read from the log: every panini.word_places not taken back. Written: one janus.renderings_swap (CON·Pattern) resting on them. It counts; whether two words name one thing is for her who judges.
//   A MEETING: a passage where a word of the original stands once in the one hand's pairing and once in the other's, so there is no doubt which goes with which. (Twice in a passage: left out, `unsure`.)
//   body { voices, meets, unsure, swaps: <blob [[original word, word of the first voice, word of the second, { text: times }]]> }      the same word on both sides is written too: how free each hand was is judged against it
//   node native/organs/renderings-swap.mjs <logdir>      env PHAROS_LIB
import { existsSync, realpathSync } from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
export const WRITER = "janus", KIND = "janus.renderings_swap", CELL = "CON·Pattern"; const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** swapsOf(files, [first, second]) -> { swaps, meets, unsure }: pure. files: [{ voice, rows }]; a text is told by `part(p)`, the passage's own first part */
export function swapsOf(files, voices, part) {
  const at = voices.map((v) => { const m = new Map(); for (const f of files) if (f.voice === v) for (const r of f.rows) { const k = `${r.p} ${r.is}`; m.set(k, m.has(k) ? null : r); } return m; }), S = new Map(); let meets = 0, unsure = 0;
  for (const [k, x] of at[0]) { if (!at[1].has(k)) continue; const y = at[1].get(k); if (!x || !y) { unsure++; continue; } meets++; const key = JSON.stringify([x.is, x.w, y.w]); if (!S.has(key)) S.set(key, {}); const t = part(x.p); S.get(key)[t] = (S.get(key)[t] ?? 0) + 1; }
  return { meets, unsure, swaps: [...S].sort((a, b) => cmp(a[0], b[0])).map(([k, t]) => [...JSON.parse(k), Object.fromEntries(Object.entries(t).sort((a, b) => cmp(a[0], b[0])))]) };
}
/** swapsOnLog({ P, dir, part }) -> the body written; asked again with nothing changed it adds nothing */
export function swapsOnLog({ P, dir, part = (p) => p.slice(0, -6) }) {
  const h = P.open("reading", { dir, writer: WRITER }), all = P.entries(h), gone = P.takenBack(all), last = new Map(); for (const e of all) if (e.kind === "panini.word_places" && !gone.has(e.id)) last.set(e.addr, e); const from = [...last.values()].sort((a, b) => cmp(a.addr, b.addr)), voices = [...new Set(from.map((e) => e.body.voice))].sort(cmp); if (voices.length !== 2) throw new Error(`two hands are wanted, and ${voices.length} are on this log`);
  const { swaps, ...n } = swapsOf(from.map((e) => ({ voice: e.body.voice, rows: JSON.parse(P.getBlob(h, e.body.rows).toString("utf8")) })), voices, part), body = { voices, ...n, swaps: P.putBlob(h, Buffer.from(JSON.stringify(swaps))) }, addr = `renderings_swap:${voices.join("~")}`;
  if (!P.hasKind(h, KIND)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: CELL } });
  const prior = all.findLast((e) => e.kind === KIND && e.addr === addr && !gone.has(e.id)); if (prior && P.canonical(prior.body) === P.canonical(body)) return { id: prior.id, ...body, added: 0 };
  return { id: P.weave(h, { cell: CELL, kind: KIND, addr, body, of: [...from.map((e) => e.id), ...(prior ? [prior.id] : [])] }).id, ...body, added: 1 };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [dir] = process.argv.slice(2), lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: PHAROS_LIB=<module> node native/organs/renderings-swap.mjs <logdir>"); process.exit(2); }
  const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href); console.log(JSON.stringify(swapsOnLog({ P, dir: path.resolve(dir) })));
}
