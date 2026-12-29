// meet-across.test.mjs — planted tellings: things are numbers, the two "languages" share no word. Needs PHAROS_LIB for the log (no default).
import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { recurrencesOf, meet, lineUp, meetAcross, BY } from "./meet-across.mjs";
import { DENIER_PREFIX } from "./own-note.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const rnd = (a) => () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648;

/** a story: sixty things, each coming back in its own few scenes. A telling says it in its own words, with its own filler. */
const story = (seed) => { const r = rnd(seed), scenes = Array.from({ length: 80 }, () => []); for (let t = 0; t < 60; t++) for (let k = 0; k < 6; k++) scenes[Math.floor(r() * 80)].push(t); return scenes; };
const tell = (scenes, tongue, seed, { drop = () => false, upos = () => "NOUN", number = () => "Sing" } = {}) => { const r = rnd(seed); return scenes.flatMap((s, i) => drop(i) ? [] : [s]).map((s, order) => { const rows = [];
  for (const t of s) { rows.push({ lemma: `${tongue}${t}`, upos: upos(t), feats: `Number=${number(t)}` }); for (let k = 0; k < 6 + r() * 8; k++) rows.push({ lemma: `${tongue}filler${Math.floor(r() * 9000)}`, upos: "NOUN", feats: "_" }); }
  for (let k = 0; k < 40; k++) rows.push({ lemma: "x", upos: "ADP", feats: "_" }); return { order, rows: rows.map((x, id) => ({ ...x, id: String(id + 1), form: x.lemma })) }; }); };
const wordAt = (S, ref) => { const [s, t] = ref.slice(ref.lastIndexOf("#s") + 2).split("t"); return S[+s].rows[+t - 1].lemma.replace(/\D/g, ""); };
const right = (SA, SB, pairs) => pairs.filter((p) => wordAt(SA, p.a) === wordAt(SB, p.b)).length / pairs.length;
const S = story(3), SA = tell(S, "a", 5), SB = tell(S, "b", 9), A = recurrencesOf(SA, "da"), B = recurrencesOf(SB, "db");

test("two tellings of one story with no word in common: its things meet", () => {
  const M = lineUp(A, B); assert.ok(M.stands); assert.ok(M.pairs.length > 40); assert.ok(right(SA, SB, M.pairs) > 0.9, `right ${right(SA, SB, M.pairs)}`);
});
test("a telling with a quarter of its scenes left out still meets", () => {
  const SC = tell(S, "c", 11, { drop: (i) => i % 16 > 11 }), M = lineUp(A, recurrencesOf(SC, "dc")); assert.ok(M.stands); assert.ok(right(SA, SC, M.pairs) > 0.7, `right ${right(SA, SC, M.pairs)}`);
});
test("a different story does not line up", () => {
  let stood = 0; for (const s of [21, 22, 23, 24, 25]) stood += lineUp(A, recurrencesOf(tell(story(s), "d", s), "dd")).stands; assert.ok(stood <= 1, `${stood} of 5 stood`);
});
test("the words do not matter: respell every one and the same places meet", () => {
  const re = SB.map((s) => ({ ...s, rows: s.rows.map((r) => ({ ...r, lemma: `zz${[...r.lemma].reverse().join("")}q`, form: "?" })) })); assert.deepEqual(meet(A, recurrencesOf(re, "db")), meet(A, B));
});
const put = (h, doc, sentences) => { if (!P.hasKind(h, "khora.sentence")) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:khora.sentence", body: { name: "khora.sentence", cell: "SEG·Figure" } });
  for (const s of sentences) P.weave(h, { cell: "SEG·Figure", kind: "khora.sentence", addr: `sha256:${doc}#s${s.order}`, body: { rows: P.putBlob(h, JSON.stringify(s.rows)) } }); };
const onLog = (dir, docs) => { const h = P.open("reading", { dir, writer: "khora", members: false }); for (const [d, s] of docs) put(h, d, s); };
const said = (dir) => P.entries(P.open("reading", { dir, writer: "janus", members: false }));

test("on the log: proposals and note denials, each by its own name, no word written, and a second run adds nothing", needs, () => {
  const dir = mkdtempSync(join(tmpdir(), "meet-")), odd = tell(S, "b", 9, { upos: (t) => t < 5 ? "VERB" : "NOUN", number: (t) => t >= 5 && t < 9 ? "Plur" : "Sing" }); onLog(dir, [["da", SA], ["db", odd]]);
  const one = meetAcross({ P, dir, a: "da", b: "db" }); assert.ok(one.stands && one.met > 40); assert.ok(one.denied > 0);
  const mine = said(dir).filter((e) => e.by === "janus" && e.kind !== "kind"), same = mine.filter((e) => e.kind === "same_referent");
  assert.equal(same.filter((e) => e.body.by === BY && e.body.polarity === "affirm").length, one.met);
  assert.deepEqual([...new Set(same.filter((e) => e.body.polarity === "deny").map((e) => e.body.by))].sort(), [`${DENIER_PREFIX}:Number`, `${DENIER_PREFIX}:upos`]);
  const words = new Set([...SA, ...odd].flatMap((s) => s.rows.map((r) => r.lemma)).filter((w) => w.length > 2)), leaves = (v) => v && typeof v === "object" ? Object.values(v).flatMap(leaves) : [String(v)];
  assert.ok(!mine.flatMap((e) => [e.addr, ...leaves(e.body)]).some((v) => words.has(v)), "no word is on janus's entries");
  const n = said(dir).length, two = meetAcross({ P, dir, a: "db", b: "da" }); assert.equal(two.added, 0); assert.equal(said(dir).length, n);
});
test("which document has the smaller address changes nothing: the shorter telling is laid along the longer", needs, () => {
  const short = tell(S, "c", 11, { drop: (i) => i % 16 > 11 }), met = (long, less) => { const dir = mkdtempSync(join(tmpdir(), "meet-")); onLog(dir, [[long, SA], [less, short]]); const r = meetAcross({ P, dir, a: long, b: less, deals: 3 }), bare = (x) => x.slice(x.lastIndexOf("#s"));
    return r.pairs.map((p) => (p.a.startsWith(`sha256:${long}#`) ? [p.a, p.b] : [p.b, p.a]).map(bare).join("~")).sort(); };
  const one = met("a1", "z9"); assert.ok(one.length > 20); assert.deepEqual(met("z9", "a1"), one);
});
test("two texts that do not line up: nothing is proposed, and the fold says why", needs, () => {
  const dir = mkdtempSync(join(tmpdir(), "meet-")); onLog(dir, [["da", SA], ["dd", tell(story(22), "d", 22)]]); const r = meetAcross({ P, dir, a: "da", b: "dd" });
  assert.equal(r.met, 0); assert.ok(r.gaps.includes("does_not_line_up")); assert.equal(said(dir).filter((e) => e.kind === "same_referent").length, 0);
});
test("a document read anew: what no longer follows is taken back by the one who said it", needs, () => {
  const dir = mkdtempSync(join(tmpdir(), "meet-")); onLog(dir, [["da", SA], ["db", SB]]); const one = meetAcross({ P, dir, a: "da", b: "db" }); assert.ok(one.met > 40);
  onLog(dir, [["db", tell(story(22), "d", 22)]]); const two = meetAcross({ P, dir, a: "da", b: "db" }); assert.equal(two.met, 0); assert.equal(two.withdrawn, one.met);
});
test("a document the log does not hold is a gap, never an empty answer", needs, () => { const dir = mkdtempSync(join(tmpdir(), "meet-")); onLog(dir, [["da", SA]]); assert.equal(meetAcross({ P, dir, a: "da", b: "no" }).gap, "document_not_on_the_log"); });
