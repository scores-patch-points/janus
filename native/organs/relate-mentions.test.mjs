// janus's own step on the log: khôra's layer is planted by hand as she writes it; janus relates it from the log alone. The same word again is one proposed line, a pointing
// word is offered every earlier mention and bound to none, the run says no rung was handed in, and a second fold adds nothing. Needs PHAROS_LIB; skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { relateMentions, REACH } from "./relate-mentions.mjs";
import { linksOf } from "./mention-links.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const DOC = "d0c", row = (id, form, lemma, upos, feats, head, deprel, start) => ({ id, form, lemma, upos, feats, head, deprel, start, end: start + form.length });
// two sentences: a noun does something; a pointing word does something to the same noun again
const ROWS = [[row(1, "aa", "aa", "NOUN", "Number=Sing", 2, "nsubj", 0), row(2, "bb", "bb", "VERB", "VerbForm=Fin", 0, "root", 3)], [row(1, "cc", "cc", "PRON", "Number=Sing|Person=3|PronType=Prs", 2, "nsubj", 0), row(2, "dd", "dd", "VERB", "VerbForm=Fin", 0, "root", 3), row(3, "aa", "aa", "NOUN", "Number=Sing", 2, "obj", 6)]];
const planted = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-relate-")), k = P.open("reading", { dir, writer: "khora" }), at = {};
  for (const [name, cell] of [["khora.sentence", "INS·Ground"], ["khora.mention", "INS·Figure"], ["observation", "INS·Figure"]]) P.weave(k, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  ROWS.forEach((rows, s) => { const sent = P.weave(k, { cell: "INS·Ground", kind: "khora.sentence", addr: `sha256:${DOC}#s${s}`, body: { parser: "by hand", words: rows.length, rows: P.putBlob(k, Buffer.from(JSON.stringify(rows))), source: "by hand" } });
    for (const r of rows) if (r.upos !== "VERB") at[`${s}.${r.id}`] = P.weave(k, { cell: "INS·Figure", kind: "khora.mention", addr: `sha256:${DOC}#s${s}t${r.id}:written`, of: [sent.id], body: { standing: "possible", kind: "written", relation: r.deprel, person: r.upos === "PRON" ? "3" : null, number: "Sing", gender: null } }).id; });
  P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:0", body: { source: "by hand", doc: DOC } });
  return { dir, at }; };
const mine = (dir) => P.entries(P.open("reading", { dir, writer: "janus" })).filter((e) => e.by === "janus" && e.kind !== "kind");

test("with no rung handed in, linksOf proposes the word and person lines only and counts the anaphors it left unbound", () => {
  const layer = { sentences: ROWS.map((rows, order) => ({ order, rows })), mentions: [{ entry: "m1", order: 0, row: "1", kind: "written", number: "Sing" }, { entry: "m2", order: 1, row: "1", kind: "written", number: "Sing" }, { entry: "m3", order: 1, row: "3", kind: "written", number: "Sing" }] };
  assert.deepEqual(linksOf(layer), { links: [{ from: "m3", to: "m1", type: "same-lemma" }], unbound: { no_rung: 1 } });
});

test("khôra's layer is related from the log alone: a line proposed, a pointing word offered to and bound to none, and a second fold adds nothing", needs, () => {
  const { dir, at } = planted(), [out] = relateMentions({ P, dir });
  assert.deepEqual([out.doc, out.links, out.pointing, out.offers, out.reach, out.unbound], [DOC, { "same-lemma": 1 }, 1, 1, REACH, { no_rung: 1 }]);
  const E = mine(dir), link = E.find((e) => e.kind === "janus.mention_link"), offer = E.find((e) => e.kind === "janus.possibilities"), run = E.find((e) => e.kind === "janus.link_run");
  assert.deepEqual([link.body.standing, link.body.type, link.body.from, link.body.to], ["proposed", "same-lemma", at["1.3"], at["0.1"]]);
  assert.deepEqual([offer.addr, offer.body.who, offer.body.candidates], [`possible:${at["1.1"]}`, "third", [{ to: at["0.1"] }]], "every earlier mention, nearest first, none chosen and none weighed");
  assert.deepEqual([run.body.rung, run.body.unbound], [null, { no_rung: 1 }]); assert.ok(run.body.gaps.some((g) => g.gap === "presence_not_run"), "the run says where janus stopped");
  const n = E.length, [again] = relateMentions({ P, dir }); assert.deepEqual([again.added, again.withdrawn, again.offers], [0, 0, 0]); assert.equal(mine(dir).length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("where the reader asked, every word it asked about is offered what the reader weighed it against, nouns too, and nothing of the weights is carried", needs, () => {
  const { dir, at } = planted(), k = P.open("reading", { dir, writer: "khora" }), r = P.open("reading", { dir, writer: "panini" }); for (const [h, name, cell] of [[r, "panini.read", "INS·Figure"], [r, "panini.word_links", "SIG·Ground"], [k, "held_text", "NUL·Ground"]]) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const read = P.weave(r, { cell: "INS·Figure", kind: "panini.read", addr: "read:0", body: { source: "by hand" } }).id, held = P.weave(k, { cell: "NUL·Ground", kind: "held_text", addr: "held:0", of: [read], body: { source: "by hand" } }).id; P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:0", of: [held], body: { source: "by hand", held, doc: DOC } });
  const from = { s: 0, row: 1, kind: "written", belief: 0.6 }, asked = [{ s: 1, row: 1, kind: "written", nothing: 0.4, possible: [from] }, { s: 1, row: 3, kind: "written", nothing: 0.1, possible: [{ ...from, belief: 0.9 }] }];
  P.weave(r, { cell: "SIG·Ground", kind: "panini.word_links", addr: "links:0", of: [read], body: { links: P.putBlob(r, Buffer.from(JSON.stringify(asked))) } });
  const [out] = relateMentions({ P, dir }), offers = mine(dir).filter((e) => e.kind === "janus.possibilities"); assert.deepEqual([out.offers, out.reach], [2, null]);
  assert.deepEqual(offers.map((e) => [e.addr, e.body.who, e.body.candidates]).sort(), [[`possible:${at["1.1"]}`, "any", [{ to: at["0.1"] }]], [`possible:${at["1.3"]}`, "any", [{ to: at["0.1"] }]]].sort());
  fs.rmSync(dir, { recursive: true, force: true });
});

test("its own command folds the log in a process of its own, handed the log library and nothing else", needs, () => {
  const { dir } = planted(), run = () => execFileSync(process.execPath, [fileURLToPath(new URL("./relate-mentions.mjs", import.meta.url)), dir], { encoding: "utf8", env: { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB }, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  assert.deepEqual([run()[0].janus, run()[0].added], ["related", 0]); assert.equal(mine(dir).filter((e) => e.kind === "janus.link_run").length, 1);
  fs.rmSync(dir, { recursive: true, force: true });
});
