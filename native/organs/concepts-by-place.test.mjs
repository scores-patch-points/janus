// concepts-by-place.test.mjs — planted texts: things are numbers, the "languages" share no word.
import test from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { chance, layLanguage } from "./concepts-by-place.mjs";
const rnd = (a) => () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648, OF = 50;
/** thirty things, each with its places; a language says each in its own word and now and then puts one elsewhere */
const text = (seed) => { const r = rnd(seed); return Array.from({ length: 30 }, () => [...new Set(Array.from({ length: 2 + Math.floor(r() * 5) }, () => Math.floor(r() * OF)))]).filter((p) => p.length > 1); };
const said = (T, tongue, seed, slip = 0.1) => { const r = rnd(seed); return T.map((ps, i) => [`${tongue}${i}`, [...new Set(ps.map((p) => (r() < slip ? Math.floor(r() * OF) : p)))]]); }, num = (h) => h.replace(/\D/g, "");
const T = text(7), TONGUES = ["a", "b", "c", "d", "e", "f"], lay = (order, held = []) => order.reduce((h, l) => layLanguage(h, { text: "t", of: OF, language: l, things: said(T, l, l.charCodeAt(0)) }).held, held);
const right = (held) => { let y = 0, n = 0; for (const c of held) c.aliases.forEach(([, h], i) => c.aliases.slice(i + 1).forEach(([, g]) => (num(h) === num(g) ? y++ : n++))); return y / (y + n); };

test("languages with no word in common: one language at a time, their things come to one concept", () => { const H = lay(TONGUES); assert.ok(right(H) > 0.9, `right ${right(H)}`); assert.ok(H.filter((c) => c.aliases.length >= 5).length >= 20); });
test("dealt places come to nothing", () => { const H = TONGUES.reduce((h, l, i) => layLanguage(h, { text: "t", of: OF, language: l, things: said(text(100 + i), l, 5) }).held, []); assert.ok(right(H) < 0.2, `right ${right(H)}`); });
test("a concept has at most one thing of a language", () => { for (const c of lay(TONGUES)) assert.equal(new Set(c.aliases.map(([l]) => l)).size, c.aliases.length); });
test("a later language never renames nor drops what is held, and what was handed in is not changed", () => { const H = lay(["a", "b"]), was = JSON.stringify(H), N = lay(["c", "d"], H); assert.equal(JSON.stringify(H), was); assert.deepEqual(N.slice(0, H.length).map((c) => c.id), H.map((c) => c.id)); assert.equal(new Set(N.map((c) => c.id)).size, N.length); });
test("the words are not looked into: other handles, the same ids", () => { const other = (o) => o.reduce((h, l) => layLanguage(h, { text: "t", of: OF, language: l, things: said(T, l, l.charCodeAt(0)).map(([, p], i) => [`#${l}${i}`, p]) }).held, []); assert.deepEqual(other(TONGUES).map((c) => c.id), lay(TONGUES).map((c) => c.id)); });
test("a language laid twice is there once", () => { const H = lay(TONGUES), A = lay(["b"], H); for (const c of A) assert.ok(c.aliases.filter(([l]) => l === "b").length <= 1); assert.deepEqual(A.slice(0, H.length).map((c) => c.id), H.map((c) => c.id)); });
test("two things that always stand together stay open; one that stands once is counted", () => { const o = layLanguage([], { text: "t", of: OF, language: "a", things: [["x", [1, 2]], ["y", [2, 1]], ["z", [3, 4]], ["w", [9]]] }); assert.deepEqual([o.open, o.born.length, o.once], [["x", "y"], 1, 1]); });
test("what is not said is refused", () => { assert.throws(() => layLanguage([], { of: 5, language: "a", things: [] }), /which text/); assert.throws(() => layLanguage([], { text: "t", language: "a", things: [] }), /how many places/); assert.throws(() => layLanguage([], { text: "t", of: 2, language: "a", things: [["x", [1, 2, 3]]] }), /3 places/); });
test("the chance is the hypergeometric tail", () => { assert.ok(Math.abs(Math.exp(chance(4, 2, 2, 2)) - 1 / 6) < 1e-12); assert.ok(Math.abs(Math.exp(chance(5, 2, 2, 1)) - 0.7) < 1e-12); });
test("asked on the log, janus lays it", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB was not given" }, async () => {
  const P = await import(process.env.PHAROS_LIB), { openStep } = await import("./asked-cut.mjs"), dir = mkdtempSync(join(tmpdir(), "concepts-")), h = P.open("cut", { dir, writer: "someone", members: false }), KIND = "someone.to_cut"; P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${KIND}`, body: { name: KIND, cell: "SEG·Figure" } });
  P.weave(h, { cell: "SEG·Figure", kind: KIND, addr: "to_cut:x", body: { as: "concepts", n: 1, asks: P.putBlob(h, Buffer.from(JSON.stringify([{ held: [], text: "t", of: OF, language: "a", things: said(T, "a", 97) }]))) } });
  assert.equal(openStep({ P, dir }).answerAll(), 1); const e = P.entries(h).find((x) => x.kind === "janus.cut"), [a] = JSON.parse(P.getBlob(h, e.body.answers).toString("utf8")); assert.deepEqual(a.v.held, lay(["a"]));
});
