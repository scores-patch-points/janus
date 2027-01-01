import test from "node:test"; import assert from "node:assert/strict";
import { pastChance, chanceOf } from "./chance.mjs";
const list = (l) => (i) => l[Math.min(i, l.length - 1)];
test("past every draw: a clear case ends soon, a close one goes on, one that is reached ends at once", () => {
  assert.equal(pastChance(4, list([1, 2, 1, 2, 2, 1, 1, 2]), 100).draws, 8);
  const close = pastChance(4, list([1, 1, 1, 1, 3, 1]), 4); assert.equal(close.beats, true); assert.equal(close.draws, 16);
  const no = pastChance(4, list([1, 5]), 5); assert.equal(no.beats, false); assert.equal(no.draws, 2);
  assert.equal(pastChance(3, () => 1, NaN).beats, false); assert.equal(pastChance(4, () => 1, 2, { draws: 30 }).draws, 30);
});
test("against a line: it is drawn until the line could be reached, and no further than makes a difference", () => {
  const never = chanceOf(4, () => 0, 1, 0.05); assert.equal(never.under, true); assert.ok(never.p <= 0.05 && never.draws <= 64, `${never.draws}`);
  const always = chanceOf(4, () => 1, 1, 0.05); assert.equal(always.under, false); assert.equal(always.draws, 8);
  assert.equal(chanceOf(4, () => 0, NaN, 0.05).under, false); assert.equal(chanceOf(0, () => 1, 1, 0.05).p, 1); assert.equal(chanceOf(4, () => 0, 1, 0.05, { draws: 99 }).p, 0.01);
});
