// taint.test.mjs — THE FRUIT OF THE POISON TREE (pharos taint; the owner, 2026-12-29): in commercial mode nothing is cut from an observation that is non-commercial, by its own word or by what it
// rests on; in non-commercial mode everything is cut and the clause is found tainted on the log. The mode is the instance's one (PHAROS_MODE), read when the clauses are cut.
import { test } from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: (!P && "no log library given (PHAROS_LIB)") || (typeof P.tainted !== "function" && "this log library has no taint") };
const C = P ? await import("./clauses.mjs") : null;
const M = () => ({ nodes: [{ key: "n2", lemma: "sleep", upos: "VERB", markers: [], feats: [{ name: "Mood", value: "Ind" }, { name: "Tense", value: "Pres" }, { name: "VerbForm", value: "Fin" }] }, { key: "n1", lemma: "cat", upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root", panini: "kriyā" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] });
const NC = [{ what: "tables/nc/long-endings.json", licence: "CC BY-NC-SA 4.0" }];
function planted() { const h = C.openJanus(mkdtempSync(join(tmpdir(), "taint-")), "reading"); for (const [k, c] of [["observation", "INS·Figure"], ["panini.sentence_read", "SIG·Ground"]]) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c } });
  const obs = (addr, more = {}, of = null) => P.weave(h, { cell: "INS·Figure", kind: "observation", addr, ...(of ? { of } : {}), body: { source: "ada", act: "statement", doc: addr, language: "en", records: [{ language: "en", meaning: M() }], ...more } });
  const read = P.weave(h, { cell: "SIG·Ground", kind: "panini.sentence_read", addr: "r:1", body: { noncommercial: NC } });
  return { h, clean: obs("obs:clean"), own: obs("obs:own", { noncommercial: NC }), rests: obs("obs:rests", {}, [read.id]) }; }
const cutFrom = (h) => P.entries(h).filter((e) => e.kind === "clause").map((e) => e.body.observation);
test("commercial mode: only what is not non-commercial is cut, whether it says so itself or rests on a reading that does", needs, () => {
  const was = process.env.PHAROS_MODE; process.env.PHAROS_MODE = "commercial"; try { const { h, clean } = planted(); C.segment(h); assert.deepEqual(cutFrom(h), [clean.id]); } finally { if (was == null) delete process.env.PHAROS_MODE; else process.env.PHAROS_MODE = was; }
});
test("non-commercial mode, the default: everything is cut, and the log says which clauses are non-commercial and why", needs, () => {
  const was = process.env.PHAROS_MODE; delete process.env.PHAROS_MODE; try { const { h, clean, own, rests } = planted(); C.segment(h); assert.deepEqual(new Set(cutFrom(h)), new Set([clean.id, own.id, rests.id]));
    const all = P.entries(h), T = P.tainted(all), clause = (o) => all.find((e) => e.kind === "clause" && e.body.observation === o.id); assert.equal(T.has(clause(clean).id), false);
    for (const o of [own, rests]) assert.equal(T.get(clause(o).id)?.[0].what, NC[0].what, "the clause carries the reason of what it was cut from"); } finally { if (was != null) process.env.PHAROS_MODE = was; }
});
test("a log cut in non-commercial mode and read in commercial mode gives only the clauses that may be used", needs, () => {
  const was = process.env.PHAROS_MODE; try { delete process.env.PHAROS_MODE; const { h, clean } = planted(); C.segment(h); assert.equal(C.currentClauses(P.entries(h)).length, 3);
    process.env.PHAROS_MODE = "commercial"; assert.deepEqual(C.currentClauses(P.entries(h)).map((e) => e.body.observation), [clean.id]); } finally { if (was == null) delete process.env.PHAROS_MODE; else process.env.PHAROS_MODE = was; }
});
