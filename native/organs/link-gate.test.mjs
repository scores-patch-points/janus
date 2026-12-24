// The Structure link entries a read hands to janus. A stand-in for pharos's lib records what is woven.
import test from "node:test"; import assert from "node:assert/strict";
import { weaveIdentityLinks, weaveKarakaEdges, weaveBindings } from "./link-gate.mjs";
const fake = () => { const woven = [], writers = []; return { woven, writers, open: (log, o) => (writers.push(o.writer), {}), entries: () => woven, weave: (h, x) => woven.push(x), weaveMany: (h, xs) => woven.push(...xs) }; };
const of = (P, kind) => P.woven.filter((e) => e.kind === kind);
test("a binding handed twice in one read is written once, as janus", () => {
  const P = fake(), b = { pronoun: "she", ref: "ref:a", at: [10, 13] };
  assert.equal(weaveBindings({ P, pharosDir: "/b", doc: "d", bindings: [b, { ...b }, { ...b, at: [20, 23] }] }), 2);
  assert.equal(of(P, "binding").length, 2); assert.deepEqual([...new Set(P.writers)], ["janus"]);
});
test("a kāraka edge is written once per log, across reads", () => {
  const P = fake(), e = { head: "show", role: "kartṛ", arg: "Smith" };
  assert.equal(weaveKarakaEdges({ P, pharosDir: "/k", doc: "d1", edges: [e] }), 1);
  assert.equal(weaveKarakaEdges({ P, pharosDir: "/k", doc: "d2", edges: [{ ...e }, { ...e, role: "karman" }] }), 1);
  assert.equal(weaveKarakaEdges({ P, pharosDir: "/other", doc: "d3", edges: [e] }), 1);
});
test("identity edges leave same-head in the read", () => {
  const P = fake();
  assert.equal(weaveIdentityLinks({ P, pharosDir: "/i", doc: "d", edges: [{ a: "1", b: "2", type: "alias" }, { a: "3", b: "4", type: "same-head" }] }), 1);
});
