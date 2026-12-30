// janus's own step on the log for a saying: khôra's observation and the reader's entries are planted by hand, as each writes them; janus folds from the log alone.
//   segment   a clause is cut, and beside it stands its reading with words (janus.worded), the same key and meaning aliases.mjs worded gives; a second fold adds nothing
//   open      a clause cut before this step existed gets its reading with words
//   tables    a clause carried by a helper is cut by the reader's table off the log (panini.table, by writer panini), with no file of the reader's handed in; without the
//             table it is refused; a table written by anyone else is not used
//   links     the reader's link data (panini.link_data, by writer panini) becomes janus's karaka, binding and identity entries; another writer's is left; a second fold adds nothing
//   answer    a sum whose words janus has no senses of is asked for on the log (janus.to_sense) and worked when the reader has answered (panini.senses)
// The records are made by hand, so nothing here says how well anything is read. Needs PHAROS_LIB (the log library); skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const { fold, wordClauses } = P ? await import("./saying-step.mjs") : {}, { segment, openJanus } = P ? await import("./clauses.mjs") : {}, { worded } = await import("./aliases.mjs"), { foldLinks } = await import("./link-fold.mjs");
const fin = [{ name: "VerbForm", value: "Fin" }, { name: "Mood", value: "Ind" }];
const eot = (a, v) => ({ language: "eng", surface: { text: `${a}s ${v}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${a}s`, `2\t${v}`] }, meaning: { nodes: [{ key: "n2", lemma: v, upos: "VERB", markers: [], feats: fin }, { key: "n1", lemma: a, upos: "NOUN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] } });
// "the dog did sign": the predicate is not finite; a helper carries the tense
const helped = () => ({ language: "eng", surface: { text: "dog did sign", keyOfId: { 1: "n1", 2: "m1", 3: "n2" }, lines: ["1\tdog", "2\tdid", "3\tsign"] }, meaning: { nodes: [{ key: "n2", lemma: "sign", upos: "VERB", markers: ["m1"], feats: [{ name: "VerbForm", value: "Inf" }] }, { key: "n1", lemma: "dog", upos: "NOUN", markers: [], feats: [] }], markers: [{ key: "m1", attachedTo: "n2", upos: "AUX", rel: "aux", lemma: "do", feats: [...fin, { name: "Tense", value: "Past" }] }], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] } });
const kind = (h, name, cell) => { if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }); };
const observe = (dir, records, n = 0) => { const k = P.open("khora", { dir, writer: "khora" }); kind(k, "observation", "INS·Figure"); return P.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n}`, body: { source: "asker:test", act: "statement", language: "eng", records, gaps: [] } }).id; };
const all = (dir) => P.entries(P.open("khora", { dir, writer: "janus" })), tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "janus-saying-"));

test("segment cuts the claim and writes its reading with words beside it; a second fold adds nothing", needs, async () => {
  const dir = tmp(); observe(dir, [eot("dog", "sleep")]); await fold({ dir, stage: "segment" });
  const E = all(dir), clause = E.find((e) => e.kind === "clause"), W = E.filter((e) => e.kind === "janus.worded"), read = worded(E).find((e) => e.id === clause.id);
  assert.equal(W.length, 1); assert.deepEqual([W[0].body.clause, W[0].body.key, W[0].of], [clause.id, read.body.key, [clause.id]]); assert.equal(P.canonical(W[0].body.meaning), P.canonical(read.body.meaning), "the meaning is the one janus's own function joins");
  assert.ok(String(W[0].body.key).startsWith("ref:") && W[0].body.meaning.nodes.some((n) => n.lemma === "dog"), "it carries the key of referents and the words");
  const n = E.length; await fold({ dir, stage: "segment" }); assert.equal(all(dir).length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a clause cut before this step existed gets its reading with words when the instance opens", needs, async () => {
  const dir = tmp(); observe(dir, [eot("cat", "wake")]); segment(openJanus(dir, "khora")); assert.equal(all(dir).some((e) => e.kind === "janus.worded"), false);
  const h = P.open("khora", { dir, writer: "elinor" }); kind(h, "instance.record", "INS·Figure"); P.weave(h, { cell: "INS·Figure", kind: "instance.record", addr: "record:test", body: { language: "eng" } });
  await fold({ dir, stage: "open" }); const E = all(dir); assert.equal(E.filter((e) => e.kind === "janus.worded").length, 1); assert.equal(E.filter((e) => e.kind === "janus.instruments").length, 1, "what its instruments could not do is on the log");
  assert.equal(wordClauses(P, openJanus(dir, "khora")), 0);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("a clause carried by a helper is cut by the reader's table off the log, with no file of the reader's handed in", needs, () => {
  const step = fileURLToPath(new URL("./saying-step.mjs", import.meta.url)), env = { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB };
  const run = (dir) => { try { return JSON.parse(execFileSync(process.execPath, [step, dir, "segment"], { encoding: "utf8", env, stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").at(-1)); } catch (e) { return JSON.parse(String(e.stdout).trim().split("\n").at(-1)); } };
  const table = (dir, writer) => { const r = P.open("khora", { dir, writer }); kind(r, "panini.table", "SIG·Ground"); const bytes = Buffer.from(JSON.stringify({ languages: { eng: { support: { do: 1 } } } })); P.weave(r, { cell: "SIG·Ground", kind: "panini.table", addr: `table:support-aux:${writer}`, body: { name: "support-aux", sha256: "by hand", table: P.putBlob(r, bytes) } }); };
  const bare = tmp(); observe(bare, [helped()]); const no = run(bare); assert.equal(no.refused, true); assert.match(no.why, /support-aux/, "without the table it is refused, and says what is missing");
  const other = tmp(); observe(other, [helped()]); table(other, "someone"); assert.equal(run(other).refused, true, "a table written by anyone but the reader is not used");
  const dir = tmp(); observe(dir, [helped()]); table(dir, "panini"); assert.deepEqual(run(dir), { done: true });
  const c = all(dir).find((e) => e.kind === "clause"); assert.ok(c && c.body.asserted, "the claim is cut and asserted");
  for (const d of [bare, other, dir]) fs.rmSync(d, { recursive: true, force: true });
});

test("the reader's link data on the log becomes janus's own entries; another writer's is left; a second fold adds nothing", needs, () => {
  const dir = tmp(), data = (writer, body) => { const r = P.open("khora", { dir, writer }); kind(r, "panini.link_data", "SIG·Ground"); P.weaveMany(r, [{ cell: "SIG·Ground", kind: "panini.link_data", addr: `link_data:${body.doc}:${writer}:${Object.keys(body).join("")}`, body }]); };
  data("panini", { doc: "d0c", karaka: [{ head: "sleep", role: "kartṛ", arg: "dog", via: null }], bindings: [{ pronoun: "it", ref: "dog", agreement: {}, at: [4, 6] }] }); data("panini", { doc: "d0c", identity: [{ a: "r1", b: "r2", type: "same-lemma" }] });
  data("someone", { doc: "0ther", karaka: [{ head: "wake", role: "kartṛ", arg: "cat", via: null }] });
  assert.equal(foldLinks({ P, dir }), 2); const mine = all(dir).filter((e) => e.by === "janus" && e.kind !== "kind");
  assert.deepEqual(mine.map((e) => e.kind).sort(), ["binding", "identity", "janus.link_fold", "karaka"]); assert.equal(mine.find((e) => e.kind === "karaka").addr, "edge:sleep:kartṛ:dog"); assert.equal(mine.find((e) => e.kind === "binding").addr, "bind:d0c:4");
  assert.equal(mine.some((e) => e.kind === "karaka" && e.body.arg === "cat"), false, "only the reader's own entries are folded");
  const n = all(dir).length; assert.equal(foldLinks({ P, dir }), 0); data("panini", { doc: "d1c", identity: [] }); assert.equal(foldLinks({ P, dir }), 1); assert.equal(all(dir).filter((e) => e.kind === "karaka").length, 1); assert.ok(all(dir).length > n);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("what a sum's words mean is asked on the log and nothing is written until it is answered; only the reader's answer counts; a refusal is said", needs, async () => {
  const num = (k, v) => ({ key: k, lemma: v, upos: "NUM", markers: [], feats: [] }), sum = { language: "eng", surface: { text: "2 plus 3", keyOfId: { 1: "n1", 2: "n2", 3: "n3" }, lines: ["1\t2", "2\tplus", "3\t3"] }, meaning: { nodes: [num("n1", "2"), { key: "n2", lemma: "plus", upos: "NOUN", markers: [], feats: [] }, num("n3", "3")], markers: [], arcs: [{ from: null, to: "n1", rel: "root" }, { from: "n1", to: "n2", rel: "dep" }, { from: "n1", to: "n3", rel: "dep" }] } };
  const book = { plus: [{ pos: "verb", glosses: ["To add."], of: [], tags: [] }], to: [{ pos: "particle", glosses: ["marks the infinitive"], of: [], tags: [] }], add: [{ pos: "verb", glosses: ["To sum."], of: [], tags: ["arithmetic"] }] }; // by hand: three entries of a dictionary
  const ready = () => { const dir = tmp(), h = P.open("khora", { dir, writer: "elinor" }); kind(h, "instance.record", "INS·Figure"); P.weave(h, { cell: "INS·Figure", kind: "instance.record", addr: "record:test", body: { language: "eng" } }); kind(h, "instance.saying", "INS·Figure"); const saying = P.weave(h, { cell: "INS·Figure", kind: "instance.saying", addr: "saying:test", body: { language: "eng" } }).id;
    const k = P.open("khora", { dir, writer: "khora" }); kind(k, "observation", "INS·Figure"); P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:0", body: { source: "asker:test", act: "request", language: "eng", records: [sum], gaps: [] } }); return { dir, saying }; };
  const open = (dir) => { const E = all(dir), got = new Set(E.filter((e) => e.kind === "panini.senses" && e.by === "panini").map((e) => e.body.ask)); return E.filter((e) => e.kind === "janus.to_sense" && !got.has(e.id)); };
  const reply = (dir, a, writer, body) => { const r = P.open("khora", { dir, writer }); kind(r, "panini.senses", "INS·Figure"); P.weave(r, { cell: "INS·Figure", kind: "panini.senses", addr: `answer:${a.id}:${writer}`, of: [a.id], body: { ask: a.id, ...(body ?? { language: "eng", senses: P.putBlob(r, Buffer.from(JSON.stringify(Object.fromEntries(a.body.words.map((w) => [w, book[w] ?? []]))))) }) } }); }, of = (dir) => all(dir).filter((e) => ["inference", "unanswered"].includes(e.kind));
  const one = ready(); await fold({ dir: one.dir, stage: "segment", saying: one.saying }); await fold({ dir: one.dir, stage: "answer", saying: one.saying });
  assert.equal(open(one.dir).length, 1); assert.ok(open(one.dir)[0].body.words.includes("plus")); assert.equal(of(one.dir).length, 0, "nothing is written from a word that is not known");
  reply(one.dir, open(one.dir)[0], "someone"); await fold({ dir: one.dir, stage: "answer", saying: one.saying }); assert.equal(open(one.dir).length, 1, "asked once"); assert.equal(of(one.dir).length, 0, "an answer by anyone but the reader is not used");
  for (let i = 0; i < 8 && !of(one.dir).length; i++) { for (const a of open(one.dir)) reply(one.dir, a, "panini"); await fold({ dir: one.dir, stage: "answer", saying: one.saying }); }
  assert.deepEqual(of(one.dir).map((e) => [e.kind, e.body.value]), [["inference", "5"]]); const n = all(one.dir).length; await fold({ dir: one.dir, stage: "answer", saying: one.saying }); assert.equal(all(one.dir).length, n, "a second fold adds nothing");
  const no = ready(); await fold({ dir: no.dir, stage: "segment", saying: no.saying }); await fold({ dir: no.dir, stage: "answer", saying: no.saying }); reply(no.dir, open(no.dir)[0], "panini", { refused: "the dictionary did not open: by hand" }); await fold({ dir: no.dir, stage: "answer", saying: no.saying });
  assert.equal(of(no.dir)[0]?.kind, "unanswered"); assert.ok(all(no.dir).findLast((e) => e.kind === "janus.instruments").body.gaps.some((g) => g.startsWith("the dictionary did not open")), "why no sum was worked is on the log");
  for (const d of [one, no]) fs.rmSync(d.dir, { recursive: true, force: true });
});

test("letters the reader made that are gone from where they were kept are asked for again, once; at hand, they are not asked for", needs, async () => {
  const zlib = await import("node:zlib"), A = [..."abcdefghijklmnopqrstuvwxyz"], bits = Buffer.alloc(27 + 27 ** 4 + 26 + 26 ** 4, 38), blob = zlib.gzipSync(bits), dir = tmp(), h = P.open("khora", { dir, writer: "elinor" }), r = P.open("khora", { dir, writer: "panini" });
  P.declareMarks(P, h); kind(h, "instance.saying", "INS·Figure"); for (const [k, c] of [["panini.letters", "SIG·Ground"], ["panini.word_weights", "SIG·Figure"]]) kind(r, k, c);
  P.weave(r, { cell: "SIG·Figure", kind: "step.stages", addr: "stages:reader", body: { part: "reader", pid: 1, stages: [{ stage: "answer", answers: { "janus.to_letters": "panini.letters" } }] } });
  const letters = (ask) => P.weave(r, { cell: "SIG·Ground", kind: "panini.letters", addr: `answer:${ask}`, of: ask === "none" ? [] : [ask], body: { ask, tables: [{ language: "made", spaces: true, letters: [" ", ...A], size: 27 + 27 ** 4 }, { language: "made", spaces: false, letters: A, size: 26 + 26 ** 4 }], bits: hash } }), hash = (await import("node:crypto")).createHash("sha256").update(blob).digest("hex");
  letters("none"); // said, and its bytes are nowhere
  const say = (text) => { const s = P.weave(h, { cell: "INS·Figure", kind: "instance.saying", addr: `saying:${text}`, body: { text, source: "asker:test" } }).id, words = text.split(" "); /* each three letters long, and dear in every language */ P.weave(r, { cell: "SIG·Figure", kind: "panini.word_weights", addr: `word_weights:${s}`, of: [s], body: { saying: s, weights: P.putBlob(r, Buffer.from(JSON.stringify({ languages: ["eng"], words: words.map((w, i) => ({ at: [i * 4, i * 4 + w.length], lp: [-60] })) }))) } }); return s; };
  const asks = (s) => all(dir).filter((e) => e.kind === "janus.to_letters" && e.body.saying === s), found = (s) => all(dir).find((e) => e.kind === "janus.signal" && e.body.saying === s);
  const one = say("qzx vkj wpf"); await fold({ dir, stage: "signal", saying: one }); if (!asks(one).length) { assert.fail(`nothing was asked: ${JSON.stringify(found(one)?.body)}`); } assert.equal(found(one), undefined, "nothing is written until it is answered");
  P.putBlob(r, blob); letters(asks(one)[0].id); await fold({ dir, stage: "signal", saying: one }); assert.equal(asks(one).length, 1); assert.equal(found(one).body.letters, 1);
  const two = say("kjq xzw fpv"); await fold({ dir, stage: "signal", saying: two }); assert.equal(asks(two).length, 0, "they are at hand"); assert.ok(found(two));
});
