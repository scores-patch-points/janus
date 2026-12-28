// what janus can say about a span the readings leave unmade: made-up ends in no language
import test from "node:test"; import assert from "node:assert/strict";
import { reasonOf, sameOf, licenceOf, rivalOf, askOf, typeOf, DECLARED } from "./unmade-reason.mjs";
const pair = { ends: ["a", "c"], bridges: [{ through: "b", left: ["d1"], right: ["d2"] }] };

test("the licence is the bridge carrying, one for each bridge, and none is chosen", () => {
  assert.deepEqual(licenceOf(pair).licences, [["carries:b"]]);
  assert.deepEqual(licenceOf({ ends: ["a", "c"], bridges: [{ through: "b" }, { through: "x" }] }).licences, [["carries:b"], ["carries:x"]]);
});
test("a bridge that is itself an end licenses nothing and is a nogood", () => {
  const x = licenceOf({ ends: ["a", "c"], bridges: [{ through: "a" }] });
  assert.deepEqual(x.licences, []); assert.deepEqual(x.nogoods, [["carries:a"]]);
});
test("the span is abductive: it would explain the sides, and the sides do not give it", () => {
  assert.equal(typeOf(pair).type.type, "abductive");
});
test("the bridge offers a rival reading: as a common cause it separates the ends, as a path it does not", () => {
  const r = rivalOf({ ends: ["a", "c"], bridge: "b" });
  assert.equal(r.separated.commonCause, true); assert.equal(r.separated.chain, false); assert.equal(r.explainedAwayByTheBridge, true);
});
test("what would refute it: the scheme's own questions, and which undercut while open", () => {
  const a = askOf(); assert.equal(a.scheme, "CAUSE_TO_EFFECT");
  assert.deepEqual(a.questions.filter((q) => q.undercutsWhileOpen).map((q) => q.id), ["GENERALIZATION_STRENGTH", "CAUSE_OCCURS"]);
  assert.deepEqual(a.questions.find((q) => q.id === "INTERFERING_CAUSE"), { id: "INTERFERING_CAUSE", burden: "opponent", undercutsWhileOpen: false });
  assert.throws(() => askOf({ scheme: "NO_SUCH" }), /no scheme/);
});
test("one thing named twice is no span; with no ties handed in it is a named gap", () => {
  assert.equal(sameOf(["a", "c"], null).gap, "tie_unasked");
  assert.equal(sameOf(["a", "c"], { "a\u0001c": "SAME" }).oneThing, true);
  assert.equal(sameOf(["c", "a"], { "a\u0001c": { tie: "same-if" } }).oneThing, true);
  assert.equal(sameOf(["a", "c"], { "a\u0001c": "KIND-BROADER" }).kind, true);
  assert.equal(sameOf(["a", "c"], { "a\u0001c": "OPEN" }).oneThing, false);
});
test("every face together, and what was declared is said, not hidden", () => {
  const r = reasonOf(pair, { ties: { "a\u0001c": "OPEN" } });
  assert.deepEqual(r.ends, ["a", "c"]); assert.equal(r.type.type, "abductive"); assert.equal(r.rivals.length, 1);
  assert.deepEqual(r.licence.licences, [["carries:b"]]); assert.equal(r.licence.declared, DECLARED.theory);
  assert.ok(r.gaps.includes("direction_unkept"));
});
