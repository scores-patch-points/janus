// What janus may not do: cut or join from what was taken back, count links it could not write as none, or read a failed definition as an empty one.
// The records are made by hand. The log tests need PHAROS_LIB; skipped without it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { weaveBindings, weaveIdentityLinks, weaveKarakaEdges } from "./link-gate.mjs";
import { makeWordTies } from "./word-ties.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const { segment, currentClauses } = P ? await import("./clauses.mjs") : {}, { layerOf } = await import("./mention-links.mjs");
const eot = (a, v) => ({ language: "eng", surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: [{ name: "VerbForm", value: "Fin" }, { name: "Mood", value: "Ind" }] }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ" }] } });
const kind = (h, name, cell) => P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
const back = (h, id) => P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: `retract:${id}`, body: null, of: [id] });
function heard() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-back-")), k = P.open("reading", { dir, writer: "khora" }), j = P.open("reading", { dir, writer: "janus" });
  for (const [n, c] of [["observation", "INS·Figure"], ["khora.sentence", "INS·Ground"], ["khora.mention", "INS·Figure"]]) kind(k, n, c); kind(j, "clause", "SEG·Figure");
  const obs = P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:0", body: { source: "x", act: "statement", doc: "ab", language: "eng", records: [eot("dog", "sleep"), eot("cat", "sit")], gaps: [] } });
  const s = P.weave(k, { cell: "INS·Ground", kind: "khora.sentence", addr: "sha256:ab#s0", body: { parser: "p", words: 0, rows: P.putBlob(k, Buffer.from("[]")), source: "x" } });
  const m = P.weave(k, { cell: "INS·Figure", kind: "khora.mention", addr: "sha256:ab#s0t1:written", of: [s.id], body: { standing: "possible", kind: "written" } });
  return { k, j, obs, s, m };
}

test("nothing is cut from a saying taken back, and what was cut from it stops standing, until it is put back", needs, () => {
  const before = heard(); back(before.k, before.obs.id); assert.equal(segment(before.j).length, 0);
  const w = heard(); assert.equal(segment(w.j).length, 2); const r = back(w.k, w.obs.id); assert.equal(currentClauses(P.entries(w.j)).length, 0);
  back(w.k, r.id); assert.equal(currentClauses(P.entries(w.j)).length, 2);
});
test("a clause carries the document it was cut from and how many sentences that has", needs, () => { const w = heard(), [c] = segment(w.j); assert.equal(c.body.doc, "ab"); assert.equal(c.body.sentences, 2); });
test("a mention is not read once it, or the sentence it was seen in, is taken back", needs, () => {
  for (const what of ["m", "s"]) { const w = heard(); assert.equal(layerOf(P, w.j, "ab").mentions.length, 1); back(w.k, w[what].id); assert.equal(layerOf(P, w.j, "ab").mentions.length, 0); }
});
test("a revised mention falls with its sentence wherever the log put that sentence among what it cites", needs, () => {
  for (let i = 0; i < 12; i++) { const w = heard(), m = P.weave(w.k, { cell: "INS·Figure", kind: "khora.mention", addr: w.m.addr, of: [w.s.id, w.m.id], body: { standing: "possible", kind: "written", n: i } });
    assert.equal(layerOf(P, w.j, "ab").mentions[0].entry, m.id); back(w.k, w.s.id); assert.equal(layerOf(P, w.j, "ab").mentions.length, 0); }
});
test("links handed over without a log or a document are refused; none handed over is none", () => {
  const b = [{ pronoun: "she", ref: "r", at: [3] }], e = [{ a: 1, b: 2, type: "name" }];
  assert.throws(() => weaveBindings({ P: {}, bindings: b }), /without doc/); assert.throws(() => weaveIdentityLinks({ P: {}, edges: e }), /without doc/); assert.throws(() => weaveKarakaEdges({ edges: [{ head: "h", role: "r", arg: "a" }] }), /without P/);
  assert.equal(weaveBindings({}), 0); assert.equal(weaveKarakaEdges({}), 0);
});
test("a link says what it rests on, or that it was not told", () => {
  const woven = [], fake = { open: () => ({}), missingKinds: () => [], weaveMany: (_h, b) => woven.push(...b) };
  weaveBindings({ P: fake, doc: "d", bindings: [{ pronoun: "she", ref: "r", at: [3], of: ["id1"] }, { pronoun: "he", ref: "q", at: [9] }] });
  assert.deepEqual(woven[0].of, ["id1"]); assert.equal(woven[0].body.gaps, undefined); assert.equal(woven[1].body.gaps[0].gap, "ground_not_given");
});
test("a definition the parser failed on is not read as one that says nothing", () => {
  const lexicon = new Map([["buy", [{ pos: "verb", senses: [{ gloss: "to obtain" }] }]]]), ties = (rowsOf) => makeWordTies({ grammar: { rowsOf }, lexicon });
  const down = ties(() => { throw new Error("parser down"); }), empty = ties(() => []);
  assert.equal(down.slot("buy", "obtain", "verb").gaps[0].gap, "definitions_unread"); assert.equal(down.unread().size, 1); assert.deepEqual(empty.slot("buy", "obtain", "verb"), { v: "OPEN" });
});
test("where a record says what a word nobody had met was taken for, the claim is cut from that meaning and the record keeps what was typed", needs, () => {
  const w = heard(), typed = { ...eot("dawg", "sleep"), taken: { took: [{ from: "dawgs", to: "dogs" }], meaning: eot("dog", "sleep").meaning } };
  const obs = P.weave(w.k, { cell: "INS·Figure", kind: "observation", addr: "obs:1", body: { source: "x", act: "statement", doc: "cd", language: "eng", records: [typed], gaps: [] } });
  const [c] = segment(w.j, { only: "cd" }), lemmas = c.body.meaning.nodes.map((n) => n.lemma); assert.ok(lemmas.includes("dog") && !lemmas.includes("dawg")); assert.equal(P.entries(w.j).find((e) => e.id === obs.id).body.records[0].meaning.nodes.some((n) => n.lemma === "dawg"), true);
});
test("a kāraka edge that stands on the log is not written again by a later process, and one taken back is", needs, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-edge-")), e = { head: "show", role: "kartṛ", arg: "Smith" }, edges = () => P.entries(P.open("khora", { dir, writer: "looker" })).filter((x) => x.kind === "karaka");
  try { const later = async (n) => (await import(`./link-gate.mjs?process=${n}`)).weaveKarakaEdges; // a module loaded anew remembers nothing, as a new process does
    assert.equal(weaveKarakaEdges({ P, pharosDir: dir, doc: "d1", edges: [e] }), 1);
    assert.equal((await later(1))({ P, pharosDir: dir, doc: "d1", edges: [e, { ...e, role: "karman" }] }), 1); assert.equal(edges().length, 2);
    assert.equal(weaveKarakaEdges({ P, pharosDir: dir, doc: "d2", edges: [{ ...e, role: "karman" }] }), 0, "what another process wrote since is seen");
    back(P.open("khora", { dir, writer: "janus" }), edges().find((x) => x.body.role === "kartṛ").id);
    assert.equal((await later(2))({ P, pharosDir: dir, doc: "d1", edges: [e] }), 1); assert.equal(weaveKarakaEdges({ P, pharosDir: dir, doc: "d1", edges: [e] }), 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
