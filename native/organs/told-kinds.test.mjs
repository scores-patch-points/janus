import test from "node:test";
import assert from "node:assert/strict";
import { kindPath } from "./told-kinds.mjs";

const K = { goat: [{ is: "ruminant", gloss: "Any ruminant of the genus." }, { is: "meat", gloss: "The meat of these animals.", tags: ["uncountable"] }], ruminant: [{ is: "mammal", gloss: "A mammal which chews cud." }], mammal: [{ is: "animal" }, { is: "ruminant" }] };
const of = (w) => K[w] ?? [];

test("the steps from what was told to what was asked, each with its definition", () => {
  const p = kindPath([{ word: "goat", one: true }], "mammal", of);
  assert.deepEqual(p.map((s) => [s.from, s.to]), [["goat", "ruminant"], ["ruminant", "mammal"]]); assert.equal(p[0].gloss, "Any ruminant of the genus.");
});

test("FALSIFIER: no chain is no answer, a loop ends, and 'a goat' is not the meat", () => {
  assert.equal(kindPath([{ word: "goat", one: true }], "fish", of), null);
  assert.equal(kindPath([{ word: "goat", one: true }], "meat", of), null);
  assert.equal(kindPath([{ word: "goat", one: false }], "meat", of)?.length, 1);
  assert.equal(kindPath([{ word: "mammal" }], "goat", of), null);
});
