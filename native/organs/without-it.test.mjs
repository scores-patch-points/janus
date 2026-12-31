import test from "node:test"; import assert from "node:assert/strict"; import { withoutIt } from "./without-it.mjs";
const met = { verb: "meet", year: 1600 };
test("the supposed doing itself falls", () => assert.equal(withoutIt({ supposed: met, doing: { verb: "Meet" } }).verdict, "falls"));
test("what rested on it MAY not have happened, never would not", () => { const r = withoutIt({ supposed: met, doing: { verb: "publish", year: 1627 } }); assert.equal(r.verdict, "may"); assert.deepEqual(r.ends, [0, 1]); });
test("what was over before it stands; the same year does not settle it", () => { assert.equal(withoutIt({ supposed: met, doing: { verb: "study", year: 1589 } }).verdict, "stands"); assert.equal(withoutIt({ supposed: met, doing: { verb: "move", year: 1600 } }).verdict, "may"); });
test("an undated doing is not held to have come before", () => assert.equal(withoutIt({ supposed: met, doing: { verb: "study" } }).verdict, "may"));
test("another told cause keeps it standing", () => assert.deepEqual(withoutIt({ supposed: met, doing: { verb: "leave", otherCause: true } }), { verdict: "stands", rule: "another_cause_is_told", ends: [1, 1] }));
test("nothing named is refused", () => assert.throws(() => withoutIt({ supposed: {}, doing: { verb: "x" } })));
