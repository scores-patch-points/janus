// mention-place.test.mjs — a mention's address is where it was said, never when: the same talk held again gives the same addresses, and two sayings never share one.
import { test } from "node:test"; import assert from "node:assert/strict"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needsLog = { skip: !P && "no log library given (PHAROS_LIB)" };
const C = P ? await import("./clauses.mjs") : null, A = P ? await import("./aliases.mjs") : null;
const M = (ref) => ({ nodes: [{ key: "n2", lemma: "sleep", upos: "VERB", markers: [], feats: [{ name: "Mood", value: "Ind" }, { name: "Tense", value: "Pres" }, { name: "VerbForm", value: "Fin" }] }, { key: "n1", lemma: "I", upos: "PRON", markers: [], feats: [], referent: ref }],
  markers: [], arcs: [{ from: null, to: "n2", rel: "root", panini: "kriyā" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] });
const log = () => { const h = C.openJanus(mkdtempSync(join(tmpdir(), "place-")), "reading"); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } }); return h; };
let n = 0; const say = (h, source, { doc = "d1", ref = "ref_i" } = {}) => P.weave(h, { cell: "INS·Figure", kind: "observation", addr: `obs:${n++}`, body: { source, act: "statement", ...(doc ? { doc } : {}), language: "en", records: [{ language: "en", meaning: M(ref) }] } });
const ends = (h) => P.entries(h).filter((e) => e.kind === "same_referent").map((e) => e.body.a);

test("the same talk held on two logs, cut at different moments, gives the same addresses", needsLog, async () => {
  const one = log(), two = log();
  say(one, "ada"); say(one, "ada"); C.segment(one);                       // both cut at once
  await new Promise((r) => setTimeout(r, 5));
  say(two, "ada"); C.segment(two); say(two, "ada"); C.segment(two);       // cut after each saying, later, with other entries between
  assert.equal(ends(one).length, 2); assert.deepEqual(ends(two), ends(one));
});
test("said again, or said by another, it is another mention", needsLog, () => { const h = log(); say(h, "ada"); say(h, "ada"); say(h, "ben"); say(h, "ada", { doc: "d2" }); C.segment(h); assert.equal(new Set(ends(h)).size, 4); });
test("a saying taken back still counts, so the next one does not take its place", needsLog, () => {
  const h = log(), a = say(h, "ada"); C.segment(h); P.weave(h, { cell: "NUL·Figure", kind: "retract", addr: `retract:${a.id}`, of: [a.id], body: { why: "taken back" } }); say(h, "ada"); C.segment(h);
  assert.equal(new Set(ends(h)).size, 2);
});
test("cut again, a clause keeps the place it was first cut at, and a changed link is denied at that address", needsLog, () => {
  const h = log(), o = say(h, "ada"); C.segment(h); const [a] = ends(h);
  C.resegment(h, o, { records: [0], refer: () => [{ meaning: M("ref_other"), of: [] }] });
  const said = P.entries(h).filter((e) => e.kind === "same_referent").map((e) => [e.body.a, e.body.b, e.body.polarity]);
  assert.deepEqual(said, [[a, "ref_i", "affirm"], [a, "ref_i", "deny"], [a, "ref_other", "affirm"]]);
});
test("a clause cut before places were kept goes on being named by its own address", needsLog, () => {
  const h = log(), o = say(h, "ada"), addr = `clause:${o.id}:0:0`, [c] = C.clausesOf(M("ref_i"), "en"), { body, ...entry } = C.entryFor(o, o.body.records[0], 0, c, 0, []);
  A.writeClause(P, h, body, entry); const [a] = ends(h);                  // as the older code wrote it
  C.resegment(h, o, { records: [0], refer: () => [{ meaning: M("ref_other"), of: [] }] });
  assert.equal(addr, entry.addr); assert.deepEqual([...new Set(ends(h))], [a]);
});
test("with no document named there is no place, and the clause is still cut", needsLog, () => { const h = log(); say(h, "ada", { doc: null }); assert.equal(C.segment(h).length, 1); assert.equal(C.placesOf(P.entries(h)).size, 0); });
test("a clause filed under the older writing of its key is cut again once, keeps its place, its links and the key beliefs are filed under, and then stands", needsLog, () => {
  const h = log(), o = say(h, "ada"), [c] = C.clausesOf(M("ref_i"), "en"), { body, ...entry } = C.entryFor(o, o.body.records[0], 0, c, 0, []);
  A.writeClause(P, h, { ...body, key: "another writing of the same claim" }, entry, { place: C.placesOf(P.entries(h)).get(o.id) ?? null });
  const now = () => C.currentClauses(P.entries(h)), [was] = now(), again = () => C.resegment(h, o, { records: [0], refer: () => [{ meaning: M("ref_i"), of: [] }] }), links = ends(h);
  const first = again(); assert.deepEqual([first.wrote.length, first.held], [1, 0]); const second = again(); assert.deepEqual([second.wrote.length, second.held], [0, 1]);
  const [is] = now(); assert.equal(now().length, 1); assert.equal(is.body.key, was.body.key); assert.match(is.body.key, /^ref:/); assert.notEqual(is.body.filed, was.body.filed); assert.deepEqual(ends(h), links);
});
