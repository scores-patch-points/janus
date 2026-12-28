import { test } from "node:test";
import assert from "node:assert/strict";
import { clausesOf } from "./clauses.mjs";

test("a claim nested thirty deep still gets a key", () => {
  const nodes = [{ key: "n0", lemma: "go", upos: "VERB", feats: [{ name: "Mood", value: "Ind" }], markers: [] }], arcs = [{ from: null, to: "n0", rel: "root" }];
  for (let i = 1; i <= 30; i++) { nodes.push({ key: `n${i}`, lemma: "house", upos: "NOUN", feats: [], markers: [] }); arcs.push({ from: `n${i - 1}`, to: `n${i}`, rel: "nmod" }); }
  const [c] = clausesOf({ nodes, arcs, markers: [] }, "eng");
  assert.ok(c.key.length < 1000); assert.match(c.key, /deep:/);
});
