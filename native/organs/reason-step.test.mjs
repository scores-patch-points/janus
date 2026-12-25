// reason-step.test.mjs — how one clause follows another, and the step as a process on a log. The records are made by hand; the process needs PHAROS_LIB and FOLD_SUPPORT_AUX.
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { joinsOf, cueTable } from "./reasoning-flow.js";
const F = (o) => Object.entries(o).map(([name, value]) => ({ name, value })), fin = { VerbForm: "Fin", Mood: "Ind", Tense: "Past" };
/** "<a> <verb> <join> <b> <verb>", the second clause hung by `rel` and opened by a word of relation `mark` */
const two = (join, rel = "advcl", mark = "mark", upos = "SCONJ") => ({ language: "eng", surface: { text: `ann sang ${join ?? ","} bob slept`, keyOfId: { 1: "a", 2: "v", 3: "j", 4: "b", 5: "w" }, lines: ["1\tann", "2\tsang", `3\t${join ?? ","}`, "4\tbob", "5\tslept"] },
  meaning: { nodes: [{ key: "v", lemma: "sing", upos: "VERB", markers: [], feats: F(fin) }, { key: "a", lemma: "ann", upos: "PROPN", markers: [], feats: [] }, { key: "w", lemma: "sleep", upos: "VERB", markers: join ? ["j"] : [], feats: F(fin) }, { key: "b", lemma: "bob", upos: "PROPN", markers: [], feats: [] }],
    markers: join ? [{ key: "j", attachedTo: "w", rel: mark, lemma: join, upos, feats: [] }] : [], arcs: [{ from: null, to: "v", rel: "root" }, { from: "v", to: "a", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }, { from: "v", to: "w", rel }, { from: "w", to: "b", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] } });
const table = { schema: "ReasoningCues@1", language: "eng", standing: "received", givers: [{ id: "x", read: false }], connectives: { because: ["cause"], since: ["cause", "temporal"] }, coordinators: { but: ["contrast"] } }, cues = cueTable(table);
test("whose senses they are is said: a table whose givers were not read is only a candidate", () => {
  assert.equal(cues.giver, "candidate"); assert.equal(cueTable({ ...table, givers: [{ id: "x", read: true }] }).giver, "received"); assert.equal(cueTable({ ...table, standing: "derived" }).giver, "derived");
});
test("the joining word is found at its place with every sense, and none is made up", () => {
  const j = (...x) => { const r = joinsOf(two(...x).meaning, ["v", "w"], cues); assert.equal(r.length, 1); return [r[0].key, r[0].senses]; };
  assert.deepEqual(j("because"), ["j", ["cause"]]); assert.deepEqual(j("since"), ["j", ["cause", "temporal"]]); assert.deepEqual(j("but", "conj", "cc", "CCONJ"), ["j", ["contrast"]]);
  assert.deepEqual(j("если"), ["j", []], "a joining word no table reads is still a joining word"); assert.deepEqual(j(null, "parataxis"), [null, []]);
  assert.deepEqual(joinsOf(two("that", "ccomp").meaning, ["v", "w"], cues), [], "what is known or said is no thought following another");
});
const LIB = process.env.PHAROS_LIB && process.env.FOLD_SUPPORT_AUX ? await import(process.env.PHAROS_LIB) : null;
test("as a process on the log: one entry for each join, no word in it, nothing written twice, and an unread joining word says so", { skip: LIB ? false : "PHAROS_LIB and FOLD_SUPPORT_AUX were not given" }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-step-")), k = LIB.open("khora", { dir, writer: "khora" }), file = path.join(dir, "cues.json"); fs.writeFileSync(file, JSON.stringify(table)); LIB.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } });
  ["because", "если", null].forEach((w, i) => LIB.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${i}`, body: { source: "a", act: "statement", language: "eng", records: [two(w, w ? "advcl" : "parataxis")], gaps: [] } }));
  const run = () => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("./reason-step.mjs", import.meta.url)), "--log", dir, "--cues", file, "--joins-only"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").at(-1));
  assert.equal(run().wrote["janus.follows_on"], 5, "three inside the sayings, two between them"); assert.deepEqual(run().wrote, {}, "nothing new told: nothing written");
  const E = LIB.entries(LIB.open("khora", { dir, writer: "janus" })).filter((e) => e.kind === "janus.follows_on").map((e) => e.body), inside = E.filter((b) => b.rel), between = E.filter((b) => !b.rel);
  assert.deepEqual(inside.map((b) => b.standing), ["one", "unread", "unsaid"]); assert.deepEqual(inside[0].possible, [{ relation: "cause", belief: null }]); assert.equal(inside[0].at.key, "j"); assert.equal(inside[0].giver, "candidate"); assert.equal(inside[1].at.key, "j"); assert.equal(inside[1].giver, null);
  assert.deepEqual(between.map((b) => [b.standing, b.at]), [["unsaid", null], ["unsaid", null]]); assert.ok(!/because|если|sing|sleep/.test(JSON.stringify(E)), "FALSIFIER: a word in the entry"); // regex-ok: the test's own fixture words, not language
});
