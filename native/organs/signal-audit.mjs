#!/usr/bin/env node
// signal-audit.mjs — IS WHAT SHE SAYS IT SAYS WHAT IT SAYS? Every finding on the log (`janus.signal`) redone from the entry alone: the string, the key, the order, the rule. Nothing here calls the search or anything
// else of hers, so it can agree with her only by coming to the same reading. It does not say the reading is TRUE (that is what the bits, the rival guesses and the shuffled control on the entry are for).
//   node signal-audit.mjs <entries.json | log folder> [--json]      exit 1 where one does not come out
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const inOrder = (on, { order = "as written", marks = 0, groups = false }) => { let z = groups ? on.split(" ").filter(Boolean) : [...on]; if (marks) { const c = z.filter((v) => v.trim()); z = []; for (let i = 0; i < c.length; i += marks) z.push(c.slice(i, i + marks).join("")); } if (order === "backwards") return z.reverse();
  if (order.columns) { const k = order.columns.length, n = z.length, y = Array(n); let p = 0; for (const c of order.columns) for (let i = c; i < n; i += k) y[i] = z[p++]; return y; } return z; };
const moved = (z, { ring, shifts, grows = null }) => { const R = [...ring]; let j = 0; return z.map((c, i) => { const at = R.indexOf(c); if (at < 0) return c; const by = grows === null ? shifts[j++ % shifts.length] : shifts[0] + grows * i; return R[(at + by) % R.length]; }); };
// the same text in other signs (written.mjs), undone by hand: by Node's own decoder, by the standard's table read from the text back to the signs, or by the letters that were not touched
const LOOKS = JSON.parse(fs.readFileSync(new URL("./look-alikes.json", import.meta.url), "utf8")).looks;
const CODES = JSON.parse(fs.readFileSync(new URL("./codes.json", import.meta.url), "utf8")), bare = (t) => t.replace(/\s+/g, ""), base = (t) => bare(t).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), figures = (t) => t.replace(/[^\p{L}\p{M}\p{N}]+/gu, ""); // regex-ok: gaps, marks on letters, letters and figures of any script
const octets = { base16: (t) => Buffer.from(t, "hex"), base64: (t) => Buffer.from(t, "base64"), base64url: (t) => Buffer.from(t, "base64url"), "octets in twos": (t) => Buffer.from((t.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2))), base32: (t) => { const S = CODES.digits.find((c) => c.name === "base32").signs, b = [...t.toUpperCase()].filter((c) => c !== "=").map((c) => S.indexOf(c).toString(2).padStart(5, "0")).join(""); return Buffer.from((b.match(/.{8}/g) ?? []).map((x) => parseInt(x, 2))); } }; // regex-ok: eight figures at a time
function rewritten(g) {
  const { on, written: w, then } = g.redo; let reading, same;
  if (w.code) { const C = CODES.signals.find((c) => c.name === w.code); if (C) { const to = Object.fromEntries(Object.entries(C.signs).map(([a, b]) => [b, a])), as = (t) => [...t].map((c) => (C.dot.includes(c) ? "." : C.dash.includes(c) ? "-" : C.between_words.includes(c) ? "/" : c)).join("").replace(/\s*\/\s*/g, " / ").trim(); reading = w.text; same = bare(as(on)).replaceAll("/", "") === [...bare(w.text)].map((c) => to[c]).join(""); } // regex-ok: a stroke between words
    else { const un = (t) => octets[w.code](t).toString("utf8"), whole = un(bare(on)); reading = whole === w.text ? whole : on.split(/(\s+)/).map((r) => { const t = un(r); return w.text.includes(t) && t ? t : r; }).join(""); same = reading === w.text; } } // regex-ok: runs of space
  else if (w.signs) { reading = [...on].map((c) => { const k = c.toLowerCase().normalize("NFD")[0]; return w.signs[k] ?? w.signs[c] ?? c; }).join(""); same = figures(reading) === figures(w.text); }
  else if (w.mixed) { const key = (t) => figures(t).split("").sort().join(""), a = on.split(/\s+/).filter(Boolean), b = w.text.split(" "); reading = w.text; same = a.length === b.length && a.every((r, i) => key(r) === key(b[i])); } // regex-ok: runs of space
  else if (w.alike) { const l = (t) => [...figures(bare(t))], x = l(on), y = l(w.text); reading = w.text; same = x.length === y.length && x.every((c, i) => c === y[i] || LOOKS.some((q) => q.includes(c) && q.includes(y[i]))); }
  else { reading = w.text; same = figures(bare(on)) === figures(bare(w.text)); } // set apart or run together: only the gaps are other
  return { reading, same: same && (then ? redo({ ...g, redo: then }).same : base(figures(w.text)).startsWith(base(figures(g.read)).slice(0, 8))) };
}
/** redo(guess) -> { reading, same } from the key on the entry; null where the entry gives no key */
export function redo(g) {
  const R = g.redo; if (!R) return null; if (R.written) return rewritten(g);
  if (R.every) { const all = [...R.on], got = R.each.map((e) => { let z = all.filter((_, i) => i % R.every === e.strand); if (e.order === "backwards") z.reverse(); if (e.ring) z = moved(z, e); return z.join(""); }); return { reading: got.join(" / "), same: JSON.stringify(got) === JSON.stringify(g.strands) }; }
  const z = inOrder(R.on, R), y = R.letters ? z.map((c) => R.letters[c] ?? "·") : moved(z, R), reading = R.spans ? R.spans.map(([a, b]) => y.slice(a, b).join("")).join("·") : y.join(""); return { reading, same: reading === (R.spans ? g.read.replace(/^·|·$/g, "") : g.read) }; // regex-ok: a filler mark at either end
}
/** rerun({ rule, by, next }, v) -> true where the rule, by the figures given for it, tells every number after those it starts from, and what it says comes next */
export function rerun({ rule, by, next }, v) {
  const w = [...v, ...next], near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)), k = parseInt(rule.replace("every ", ""), 10);
  return w.every((x, i) => (rule === "step" ? i < 1 || near(x, w[i - 1] + by[0]) : rule === "times" ? i < 1 || near(x, w[i - 1] * by[0]) : rule === "again" ? i < 1 || near(x, w[i - 1]) : rule === "sum of two" ? i < 2 || near(x, w[i - 1] + w[i - 2]) : rule === "growing step" ? i < 2 || near(x - 2 * w[i - 1] + w[i - 2], by[0]) : rule.endsWith("by turns") ? i < k || near(x, w[i - k] + by[i % k]) : i < k || near(x, w[i - k])));
}
/** audit(body of janus.signal, text) -> [{ what, save, ok, why }] */
export function audit(b, text) {
  const out = []; for (const g of b.guesses ?? []) { const row = { what: g.what, save: g.save }, r = redo(g);
    if (r) out.push({ ...row, ok: r.same, why: r.same ? "the key gives the reading" : `the key gives "${r.reading.slice(0, 80)}"` });
    if (g.onward) out.push({ ...row, ok: rerun(g.onward, g.onward.of), why: `${g.onward.rule} ${g.onward.by.join(", ")}` });
    if (g.repeats) { const { unit, at, times } = g.repeats, had = [...text].slice(at, at + [...unit].length * times).join(""); out.push({ ...row, ok: had === unit.repeat(times), why: `from place ${at + 1}` }); }
    if (!r && !g.onward && !g.repeats) out.push({ ...row, ok: null, why: "no key on the entry" }); }
  if (b.series) out.push({ what: "series", save: b.series.save, ok: rerun(b.series, b.series.of), why: `${b.series.rule} ${b.series.by.join(", ")}` }); return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const from = process.argv[2]; if (!from) { console.error("refused: name a log folder or a file of entries"); process.exit(1); } let E = [];
  if (fs.statSync(from).isDirectory()) { const lib = process.env.PHAROS_LIB; if (!lib) { console.error("refused: PHAROS_LIB names no log library to open the folder with"); process.exit(1); } const P = await import(lib); for (const f of fs.readdirSync(from).filter((f) => f.endsWith(".phb"))) E.push(...P.fileEntries(path.join(from, f)).entries); } else E = JSON.parse(fs.readFileSync(from, "utf8"));
  const rows = E.filter((e) => e.kind === "janus.signal").map((e) => ({ entry: e.id, saying: e.body.saying, seed: e.body.seed ?? null, noise: e.body.noise ?? null, checked: audit(e.body, E.find((s) => s.id === e.body.saying)?.body.text ?? "") }));
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 1)); else for (const r of rows) { console.log(r.entry); for (const c of r.checked) console.log(`  ${c.ok === null ? "?   " : c.ok ? "same" : "NOT "}  ${c.what} (${c.save} bits): ${c.why}`); }
  process.exit(rows.some((r) => r.checked.some((c) => c.ok === false)) ? 1 : 0);
}
