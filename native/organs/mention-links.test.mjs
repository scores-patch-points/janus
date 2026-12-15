// mention-links.test.mjs — layerOf carries a sentence's DECLARED speaker and addressee (khora's sentence entry) and nothing else: not the document's `source`, no guess.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join as at } from "node:path";
import { layerOf, offersOf } from "./mention-links.mjs";
const P = await import(process.env.PHAROS_LIB ?? "../../../pharos/lib/pharos.mjs");

const DOC = "d0c";
const rowsOf = (order) => [{ id: 1, form: "I", lemma: "I", upos: "PRON", feats: "Case=Nom|Number=Sing|Person=1", head: 2, deprel: "nsubj", start: 0, end: 1 }, { id: 2, form: "agree", lemma: "agree", upos: "VERB", feats: "_", head: 0, deprel: "root", start: 2, end: 7 }];
const fresh = () => { const h = P.open("reading", { dir: mkdtempSync(at(tmpdir(), "layer-")), writer: "khora" }); for (const [k, c] of [["khora.sentence", "INS·Ground"], ["khora.mention", "INS·Figure"]]) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${k}`, body: { name: k, cell: c } }); return h; };
const sentence = (h, order, extra = {}) => { const buf = Buffer.from(JSON.stringify(rowsOf(order)), "utf8"); P.putBlob(h, buf); return P.weave(h, { cell: "INS·Ground", kind: "khora.sentence", addr: `sha256:${DOC}#s${order}`, body: { parser: "stub@1", words: 2, rows: createHash("sha256").update(buf).digest("hex"), source: "tape", ...extra } }); };
const mention = (h, order) => P.weave(h, { cell: "INS·Figure", kind: "khora.mention", addr: `sha256:${DOC}#s${order}t1:written`, body: { standing: "possible", kind: "written", relation: "nsubj", person: "1", number: "Sing", gender: null } });

test("a sentence carries the speaker and addressee its entry declares, and nothing it does not", () => {
  const h = fresh(); sentence(h, 0, { speaker: "clerk", addressee: "neighbour" }); sentence(h, 1, { speaker: "neighbour" }); sentence(h, 2);
  const { sentences } = layerOf(P, h, DOC);
  assert.deepEqual(sentences.map((s) => [s.speaker ?? null, s.addressee ?? null]), [["clerk", "neighbour"], ["neighbour", null], [null, null]]);
  assert.deepEqual(Object.keys(sentences[2]).sort(), ["id", "order", "rows"], "a sentence with none declared is exactly what it was");
});

test("the entry's source is who told the document: it is never taken for the speaker", () => {
  const h = fresh(); sentence(h, 0); sentence(h, 1);
  assert.ok(layerOf(P, h, DOC).sentences.every((s) => !("speaker" in s) && !("addressee" in s)), "source is 'tape' on both, and no speaker appears");
});

test("the newest entry of a sentence is the one read: a changed declaration replaces the earlier one", () => {
  const h = fresh(); sentence(h, 0, { speaker: "clerk" }); sentence(h, 0, { speaker: "neighbour" });
  assert.equal(layerOf(P, h, DOC).sentences[0].speaker, "neighbour");
});

test("the extra fields change nothing the links read: the same mentions are offered with and without a declared speaker", () => {
  const plain = fresh(), told = fresh();
  for (const [h, extra] of [[plain, {}], [told, { speaker: "clerk" }]]) { sentence(h, 0, extra); sentence(h, 1, extra); mention(h, 0); mention(h, 1); }
  const a = layerOf(P, plain, DOC), b = layerOf(P, told, DOC);
  const norm = (layer) => { const idx = new Map(layer.mentions.map((m, i) => [m.entry, i])); return offersOf(layer, { reach: 3, who: "speech" }).map((o) => ({ from: idx.get(o.from), to: o.candidates.map((c) => idx.get(c.to)) })); };
  assert.equal(a.mentions.length, 2); assert.equal(b.mentions.length, 2);
  assert.deepEqual(a.sentences.map((s) => [s.order, s.rows]), b.sentences.map((s) => [s.order, s.rows]));
  assert.ok(norm(a).some((o) => o.to.length), "the second I is offered the first: the comparison is not empty");
  assert.deepEqual(norm(a), norm(b));
});
