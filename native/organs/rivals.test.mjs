import { test } from "node:test"; import assert from "node:assert/strict";
import { gist } from "./rivals.mjs";
test("two readings differ where what is answered differs, not where they rest on other entries", () => {
  const yes = { kind: "inference", body: { polarity: "affirm", rests: ["a"] } };
  assert.equal(gist(yes), gist({ kind: "inference", body: { polarity: "affirm", rests: ["rival:b"] } }));
  assert.notEqual(gist(yes), gist({ kind: "unanswered", body: { verdict: "open" } }));
});
