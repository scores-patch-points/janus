// aliases.test.mjs — a claim is referents and roles; the words come off and go back on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as at } from "node:path";
import { split, join, claimKey, aliasesOff, write } from "./aliases.mjs";
// the log library is handed in (PHAROS_LIB); without it the two tests that write a log are skipped, and say so
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needsLog = { skip: !P && "no log library given (PHAROS_LIB)" };

const M = (verb, doer, thing) => ({
  nodes: [{ key: "n3", lemma: verb, upos: "VERB", markers: [], feats: [{ name: "Tense", value: "Past", cell: "REC·Pattern" }] }, { key: "n2", lemma: doer, upos: "NOUN", markers: ["n0"], referent: "ref-a" }, { key: "n4", lemma: thing, upos: "NOUN", markers: [] }],
  markers: [{ key: "n0", lemma: "the", upos: "DET", attachedTo: "n2", rel: "det" }],
  arcs: [{ from: null, to: "n3", rel: "root", panini: "kriyā" }, { from: "n3", to: "n2", rel: "nsubj", karaka: "kartṛ", karakaVia: "relation:nsubj" }, { from: "n3", to: "n4", rel: "obj", karaka: "karman", karakaVia: `learned-role:V|${verb}|obj` }],
});
const A = M("purchase", "physician", "automobile");

test("the claim holds no word, not even inside a role's provenance, and every node and marker has a referent", () => {
  const { claim } = split(A, "text-1#0"), s = JSON.stringify(claim);
  for (const w of ["purchase", "physician", "automobile", "\"the\"", "learned-role"]) assert.ok(!s.includes(w), w);
  for (const n of [...claim.nodes, ...claim.markers]) assert.ok(n.referent);
  assert.notEqual(claim.nodes.find((n) => n.key === "n2").referent, "ref-a", "the claim holds the mention's own address; a link is a saying, not part of the claim");
});
test("aliases off: change every word and the claim does not change", () => { assert.equal(aliasesOff(A, "text-1#0"), true); assert.equal(claimKey(split(A, "x").claim), claimKey(split(M("buy", "doctor", "car"), "x").claim)); });
test("join gives the meaning back exactly; a claim alone cannot be read", () => { const s = split(A, "t"); assert.deepEqual(join(s.claim, s.aliases), A); assert.throws(() => join(s.claim, []), /cannot be read/); });
test("the same words said somewhere else are not the same referents; a referent is never made from spelling", () => {
  assert.notEqual(claimKey(split(A, "text-1#0").claim), claimKey(split(A, "text-2#0").claim)); assert.throws(() => split(A, ""), /address/);
});

test("a link janus had written on a node is a saying by janus, apart from the claim", needsLog, () => {
  const h = P.open("reading", { dir: mkdtempSync(at(tmpdir(), "alias-")), writer: "janus" }); write(P, h, { at: "t#0", meaning: A, source: "x" });
  const said = P.entries(h).filter((e) => e.kind === "same_referent"); assert.equal(said.length, 1); assert.deepEqual([said[0].body.b, said[0].body.by], ["ref-a", "janus"]);
});

test("a clause goes into the log with no word in it, reads back whole, and a changed link is denied, not erased", needsLog, async () => {
  const { writeClause, worded, keyDigest } = await import("./aliases.mjs");
  const h = P.open("reading", { dir: mkdtempSync(at(tmpdir(), "alias-")), writer: "janus" }); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
  const entry = { cell: "SEG·Figure", kind: "clause", addr: "clause:o:0:0", of: [] };
  const first = writeClause(P, h, { source: "x", key: "purchase|physician", meaning: A }, entry);
  const stored = P.entries(h).find((e) => e.kind === "clause"); for (const w of ["purchase", "physician", "automobile"]) assert.ok(!JSON.stringify(stored.body).includes(w), w);
  const read = worded(P.entries(h)).find((e) => e.kind === "clause"); assert.deepEqual(read.body.meaning, A); assert.equal(read.body.filed, keyDigest("purchase|physician")); assert.equal(P.entries(h).find((e) => e.kind === "aliases").body.key, read.body.filed); assert.equal(read.body.key, `ref:${claimKey(read.body.claim)}`);
  const B = structuredClone(A); B.nodes[1].referent = "ref-b"; writeClause(P, h, { source: "x", key: "k", meaning: B }, entry, { prior: first });
  const links = P.entries(h).filter((e) => e.kind === "same_referent").map((e) => [e.body.b, e.body.polarity]); assert.deepEqual(links, [["ref-a", "affirm"], ["ref-a", "deny"], ["ref-b", "affirm"]]);
  assert.throws(() => worded(P.entries(h).filter((e) => e.kind !== "aliases")), /no_aliases_for_clause/);
});
