// weight.test.mjs — a telling weighs by its giver; where nothing weighs, the pick is an even draw and says so. Run: node --test native/organs/weight.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { giverOf, weightOfTelling, weightOf, draw } from "./weight.mjs";
const told = (source) => ({ kind: "clause", body: source === undefined ? {} : { source } });

test("a telling weighs one where its clause names a giver, and nothing where it names none", () => {
  for (const s of ["asker:t", "chat", "urn:book:1", " x "]) { assert.equal(weightOfTelling(told(s)), 1, JSON.stringify(s)); assert.equal(giverOf(told(s)), s); }
  for (const s of [undefined, null, "", "   ", "\t\n", 7, 0, true, {}, ["asker:t"]]) { assert.equal(weightOfTelling(told(s)), 0, JSON.stringify(s)); assert.equal(giverOf(told(s)), null); }
  for (const c of [null, undefined, {}, { body: null }]) assert.equal(weightOfTelling(c), 0);
});
test("a candidate weighs the sum of the tellings it rests on; one that rests on none weighs nothing", () => {
  assert.equal(weightOf([told("a"), told("b"), told("a")]), 3); assert.equal(weightOf([told("a"), told(undefined), told("")]), 1);
  assert.equal(weightOf([told(undefined), told(7)]), 0); assert.equal(weightOf([]), 0); assert.equal(weightOf(null), 0);
});
test("with a giver on any candidate nothing is picked here: the caller's rule decides", () => {
  const cs = [{ n: "yes", on: [told("asker:t")] }, { n: "no", on: [] }], w = (c) => weightOf(c.on);
  for (let i = 0; i < 50; i++) assert.deepEqual(draw(cs, w), { pick: null, weightless: false });
  assert.deepEqual(draw([{ on: [told(undefined)] }, { on: [told(undefined), told("x")] }], w), { pick: null, weightless: false }, "one giver among many tellings is weight");
  assert.deepEqual(draw([], w), { pick: null, weightless: false }, "no candidates: nothing to draw from");
});
test("FALSIFIER: where no candidate weighs anything the pick is by chance over all of them, and is marked weightless", () => {
  const cs = ["a", "b", "c", "d"].map((n) => ({ n, on: [told(undefined)] })), w = (c) => weightOf(c.on), seen = new Map();
  for (let i = 0; i < 400; i++) { const d = draw(cs, w); assert.equal(d.weightless, true); assert.ok(cs.includes(d.pick)); seen.set(d.pick.n, (seen.get(d.pick.n) ?? 0) + 1); }
  assert.equal(seen.size, 4, "FALSIFIER: every candidate is drawn, none is left out"); // a candidate missed in 400 even draws of 4 has a chance of about 4 × (3/4)^400: it does not happen
  const two = [{ n: "yes", on: [told("")] }, { n: "no", on: [] }], runs = Array.from({ length: 200 }, () => draw(two, w).pick.n); assert.ok(runs.includes("yes") && runs.includes("no"), "FALSIFIER: the same question gives both answers");
  const one = [{ n: "only", on: [] }]; assert.deepEqual(draw(one, w), { pick: one[0], weightless: true }, "one candidate is drawn too, and still says it weighs nothing");
});
