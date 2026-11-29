// referent-stops.test.mjs — the night nominates and measures; it never decides. Each claim with its falsifier.
import test from "node:test"; import assert from "node:assert/strict";
import { nominate, stopsFor, candidateEntries, recordOf, GROUNDS, KIND } from "./referent-stops.mjs";
const f = (o) => ({ gender: [], number: [], assertions: [], sameKeys: [], ...o });
test("nominate: one key in two texts is a candidate; one text alone, and a speaker, are not", () => {
  const texts = [{ text: "t1", facts: [f({ ref: "ref:t1:name:aa", key: "ref:name:aa" }), f({ ref: "ref:t1:speaker", key: "ref:speaker" }), f({ ref: "ref:t1:name:bb", key: "ref:name:bb" }), f({ ref: "ref:t1:addressee", key: "ref:addressee" })] }, { text: "t2", facts: [f({ ref: "ref:t2:name:aa", key: "ref:name:aa" }), f({ ref: "ref:t2:speaker", key: "ref:speaker" }), f({ ref: "ref:t2:addressee", key: "ref:addressee" })] }];
  const p = nominate(texts); assert.equal(p.length, 1); assert.equal(p[0].key, "ref:name:aa"); assert.notEqual(p[0].a.text, p[0].b.text);
});
test("agreement: he against she is is-not; a hole is unsaid, never a mismatch", () => {
  const a = f({ key: "k", gender: ["Masc"], number: ["Sing"] });
  assert.equal(stopsFor(a, f({ key: "k", gender: ["Fem"], number: ["Sing"] })).agreement.verdict4.value, "is-not");
  assert.equal(stopsFor(a, f({ key: "k" })).agreement.verdict4.unsaid, true);
  assert.equal(stopsFor(a, f({ key: "k", gender: ["Masc"] })).agreement.verdict4.value, "is");
});
test("kind: a shared kind is is; two different kinds are unsaid with the missing giver named, never is-not", () => {
  const doc = f({ key: "k", assertions: [{ type: "kind", value: "doctor", frameKey: "Pres|" }] });
  assert.equal(stopsFor(doc, doc).kind.verdict4.value, "is");
  const s = stopsFor(doc, f({ key: "k", assertions: [{ type: "kind", value: "surgeon", frameKey: "Pres|" }] })).kind; assert.equal(s.verdict4.unsaid, true); assert.ok(s.why.includes("no_kind_giver"));
});
test("corroboration: a fact beyond the key that both say is is; silence is unsaid", () => {
  const a = f({ key: "k", assertions: [{ type: "of", value: "Lisbon", frameKey: "-|" }, { type: "acts", value: "treat", frameKey: "Past|" }] });
  assert.equal(stopsFor(a, f({ key: "k", assertions: [{ type: "acts", value: "treat", frameKey: "Pres|" }] })).corroboration.verdict4.value, "is");
  assert.equal(stopsFor(a, f({ key: "k", assertions: [{ type: "acts", value: "sing", frameKey: "Pres|" }] })).corroboration.verdict4.unsaid, true);
  assert.equal(stopsFor(a, f({ key: "k", assertions: [{ type: "kind", value: "treat", frameKey: "Pres|" }] })).corroboration.verdict4.unsaid, true, "a kind is not a corroboration");
});
test("entries: one per pair, every ground present, no verdict over the grounds", () => {
  const A = f({ ref: "ra", key: "k" }), B = f({ ref: "rb", key: "k" }), es = candidateEntries([{ a: { text: "t1", ref: "ra" }, b: { text: "t2", ref: "rb" }, key: "k" }], (x) => (x.ref === "ra" ? A : B));
  assert.equal(es.length, 1); assert.equal(es[0].kind, KIND); assert.deepEqual(Object.keys(es[0].body.stops), [...GROUNDS]); assert.equal("verdict" in es[0].body, false);
});
test("token (the bed): a rare shared fact with no rival is is; a fact a rival shares as much, or one everything carries, is unsaid; no record is unsaid", () => {
  const A = (v) => [{ type: "acts", value: v, frameKey: "-|" }];
  const a = f({ ref: "a", key: "k", assertions: [...A("say"), ...A("embroider")] }), a2 = f({ ref: "a2", key: "z", assertions: A("say") });
  const b = f({ ref: "b", key: "k", assertions: [...A("say"), ...A("embroider")] }), b2 = f({ ref: "b2", key: "y", assertions: A("say") }), b3 = f({ ref: "b3", key: "x", assertions: [...A("say"), ...A("embroider")] });
  const rec = (bs) => recordOf([{ text: "t1", facts: [a, a2] }, { text: "t2", facts: bs }]), at = (bs) => ({ record: rec(bs), a: { text: "t1", ref: "a" }, b: { text: "t2", ref: "b" } });
  assert.equal(stopsFor(a, b, at([b, b2])).token.verdict4.value, "is");
  assert.equal(stopsFor(a, b, at([b, b2, b3])).token.verdict4.unsaid, true, "a rival shares as much");
  assert.equal(stopsFor(a2, b2, { record: rec([b, b2]), a: { text: "t1", ref: "a2" }, b: { text: "t2", ref: "b2" } }).token.verdict4.unsaid, true, "say is shared with rivals too");
  assert.equal(stopsFor(a, b).token.verdict4.unsaid, true); assert.ok(stopsFor(a, b).token.why.includes("no_record"));
});
