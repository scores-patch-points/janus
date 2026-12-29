import { test } from "node:test"; import assert from "node:assert/strict";
import { gist, markUnread } from "./rivals.mjs";
test("two readings differ where what is answered differs, not where they rest on other entries", () => {
  const yes = { kind: "inference", body: { polarity: "affirm", rests: ["a"] } };
  assert.equal(gist(yes), gist({ kind: "inference", body: { polarity: "affirm", rests: ["rival:b"] } }));
  assert.notEqual(gist(yes), gist({ kind: "unanswered", body: { verdict: "open" } }));
});
test("a reading in which the question makes no sense is no answer, even the one it was read as, where another makes something follow", () => {
  const no = { kind: "unanswered", body: { verdict: "unread" } }, yes = { kind: "inference", body: { polarity: "affirm" } }, b = (language, a) => ({ language, stops: null, answers: [a] });
  assert.deepEqual(markUnread([b("x", no), b("y", yes)], "x").map((v) => v.stops), ["not_read", null]);
  assert.deepEqual(markUnread([b("x", no), b("y", no)], "x").map((v) => v.stops), [null, "not_read"]);
  assert.deepEqual(markUnread([b("x", yes), b("y", no)], "x").map((v) => v.stops), [null, "not_read"]);
});
