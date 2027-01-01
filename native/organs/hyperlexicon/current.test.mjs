// A layer holds only what the store lacks, stands beside the store's own rows, and is refused over another store.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { makeLayer, withLayer } from "./current.mjs";
const HELD = { bark: { en: ["noun"] } }, store = { head: "s1", classesOf: (w) => new Map(Object.entries(HELD[w] ?? {}).map(([l, p]) => [l, new Set(p)])), answer: (a) => (a.op === "names" ? { head: "s1", surfaces: Object.fromEntries(a.surfaces.map((s) => { const own = (HELD[s]?.[a.lang ?? "en"] ?? []).map((p) => ({ node: "n_1", kind: "lemma", of: [], pos: [p], giver: ["wiktionary-en"] })); return [s, { languages: own.length, here: [...own], written: own }]; })) } : { gap: "no_postings" }) };
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "layer-")), "l.jsonl"), words = [{ w: "bark", e: [{ c: "en", p: "noun", s: [{ g: ["x"] }] }, { c: "en", p: "verb", s: [{ g: ["y"] }] }] }, { w: "sxed", e: [{ c: "en", p: "verb", s: [{ of: "sex" }] }] }, { w: "gap", e: [{ c: null, p: "noun", s: [] }] }];
test("only the difference is laid over the store", async () => {
  assert.deepEqual(await makeLayer({ store, words, file, through: "2026-12-22" }), { words: 2, rows: 2 }); const hl = withLayer(store, file), a = hl.answer({ op: "names", surfaces: ["bark", "sxed", "gap"], lang: "en" });
  assert.deepEqual(a.surfaces.bark.written.map((x) => [x.pos[0], x.current ?? "store"]), [["noun", "store"], ["verb", "2026-12-22"]]); assert.deepEqual(a.surfaces.sxed.written.map((x) => [x.kind, x.of]), [["form-of", ["sex"]]]); assert.deepEqual(a.surfaces.gap.written, []);
  assert.deepEqual(hl.answer({ op: "names", surfaces: ["sxed"], lang: "fr" }).surfaces.sxed.written, []); assert.equal(hl.answer({ op: "uses" }).gap, "no_postings");
});
test("a layer made for another store is refused", () => assert.throws(() => withLayer({ ...store, head: "s2" }, file), /make it again/));
test("every word is found again by its own line: one that begins another, one with the line's own marks in it, one not there", async () => {
  const odd = ["a", "ab", 'a"', 'a",["', "a,[", "\\", "é", "e\u0301a", "水", "a\tb", ...Array.from({ length: 300 }, (_, i) => `w${i}`)], f = `${file}.odd`; await makeLayer({ store, words: odd.map((w) => ({ w, e: [{ c: "en", p: "verb", s: [{ of: `${w}!` }] }] })), file: f });
  const got = withLayer(store, f).answer({ op: "names", surfaces: [...odd, "b", "w", "w300"], lang: "en" }).surfaces; for (const w of odd) assert.deepEqual(got[w].written.map((x) => x.of), [[`${w}!`.normalize("NFC")]], w); for (const w of ["b", "w", "w300"]) assert.deepEqual(got[w].written, [], w);
  fs.writeFileSync(f, `${JSON.stringify({ schema: "HyperlexiconLayer@1", store: "s1", giver: "g" })}\n`); assert.deepEqual(withLayer(store, f).answer({ op: "names", surfaces: ["a"], lang: "en" }).surfaces.a.written, []);
});
