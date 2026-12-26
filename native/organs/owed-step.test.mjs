import test from "node:test"; import assert from "node:assert/strict"; import { leftOpen } from "./owed-step.mjs";
const f = (n, v) => ({ name: n, value: v }), node = (key, feats = []) => ({ key, feats });
const rec = (nodes, arcs) => ({ meaning: { nodes, arcs } });
const where = rec([node("go"), node("she"), node("w", [f("PronType", "Rel")])], [{ from: null, to: "go" }, { from: "go", to: "she", panini: "kartṛ", karaka: "kartṛ" }, { from: "go", to: "w", panini: "adhikaraṇa", karaka: "adhikaraṇa" }]);
const left = rec([node("leave"), node("she")], [{ from: null, to: "leave" }, { from: "leave", to: "she", panini: "kartṛ", karaka: "kartṛ" }]);
test("an asking word names the place left open", () => assert.deepEqual(leftOpen({ records: [where], intent: "asks" }).places.map((p) => p.place), ["adhikaraṇa"]));
test("asking with no asking word leaves whether open", () => assert.deepEqual(leftOpen({ records: [left], intent: "asks" }).places.map((p) => p.place), ["whether"]));
test("a telling leaves a claim and no place", () => { const r = leftOpen({ records: [left], intent: "tells" }); assert.equal(r.places.length, 0); assert.deepEqual(r.claims[0].filled, ["kartṛ"]); });
