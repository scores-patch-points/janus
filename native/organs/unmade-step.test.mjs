// a connection the readings leave unmade: made-up links in no language
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { STANDING_KIND, NO_STANDING_GAP, unmadeOf, tiesOf, sayUnmade, linksFromJanus, THROUGH, WORD_LAYER_GAP } from "./unmade-step.mjs";
// two readings: one ties a to b through a doing, the other ties b to c. Nothing ties a to c.
const links = [
  { doc: "d1", karaka: [{ arg: "a", head: "v1", role: "kartṛ" }, { arg: "b", head: "v1", role: "karman" }] },
  { doc: "d2", karaka: [{ arg: "b", head: "v2", role: "kartṛ" }, { arg: "c", head: "v2", role: "karman" }] },
];
test("the span across two sides nobody states is the pair; the sides themselves are not", () => {
  const { pairs, count } = unmadeOf({ links });
  assert.deepEqual(pairs.map((p) => p.ends), [["a", "c"]]);
  assert.deepEqual(pairs[0].bridges, [{ through: "b", left: ["d1"], right: ["d2"] }]);
  assert.equal(count.tied, 2); assert.equal(count.unmade, 1); assert.equal(count.things, 3);
});
test("a pair the readings do state is no longer unmade", () => {
  const said = [...links, { doc: "d3", karaka: [{ arg: "a", head: "v3", role: "kartṛ" }, { arg: "c", head: "v3", role: "karman" }] }];
  assert.deepEqual(unmadeOf({ links: said }).pairs, []);
});
test("both sides in one reading is not apart; in two it is", () => {
  const one = [{ doc: "d1", karaka: [{ arg: "a", head: "v1", role: "kartṛ" }, { arg: "b", head: "v1", role: "karman" }, { arg: "c", head: "v2", role: "karman" }, { arg: "b", head: "v2", role: "kartṛ" }] }];
  assert.equal(unmadeOf({ links: one }).pairs[0].carried.apart, false);
  assert.equal(unmadeOf({ links }).pairs[0].carried.apart, true);
});
test("a word that heads a doing is a doing, not a thing, wherever it is named", () => {
  const asArg = [...links, { doc: "d4", karaka: [{ arg: "v1", head: "v4", role: "kartṛ" }, { arg: "z", head: "v4", role: "karman" }] }];
  assert.ok(unmadeOf({ links: asArg }).pairs.every((p) => !p.ends.includes("v1")));
});
test("a place outside the ones handed in ties nothing", () => {
  const far = [{ doc: "d1", karaka: [{ arg: "a", head: "v1", role: "kartṛ" }, { arg: "b", head: "v1", role: "apādāna" }] }];
  assert.deepEqual(unmadeOf({ links: far }).pairs, []);
  assert.equal(unmadeOf({ links: far, through: [...THROUGH, "apādāna"] }).count.tied, 1);
});
test("more bridges stand before fewer, and the same links give the same order", () => {
  const many = [...links, { doc: "d5", karaka: [{ arg: "a", head: "v5", role: "kartṛ" }, { arg: "x", head: "v5", role: "karman" }] }, { doc: "d6", karaka: [{ arg: "x", head: "v6", role: "kartṛ" }, { arg: "c", head: "v6", role: "karman" }] }];
  const first = unmadeOf({ links: many }).pairs, again = unmadeOf({ links: [...many].reverse() }).pairs;
  assert.deepEqual(first[0].ends, ["a", "c"]); assert.equal(first[0].carried.bridges, 2);
  assert.deepEqual(JSON.stringify(first), JSON.stringify(again));
});
test("what is tied and what is unmade read the same rule", () => {
  const { tiedIn, seen, heads } = tiesOf({ links });
  assert.deepEqual([...tiedIn.keys()].map((k) => k.split("\u0001")), [["a", "b"], ["b", "c"]]);
  assert.deepEqual([...tiedIn.values()].map((s) => [...s]), [["d1"], ["d2"]]);
  assert.deepEqual([...seen.keys()].sort(), ["a", "b", "c"]); assert.deepEqual([...heads].sort(), ["v1", "v2"]);
});
test("a thing is a being: a word the log gives no standing is no end of a span", () => {
  const standing = new Map([["a", "a"], ["b", "b"], ["c", "c"]]);
  const withLoan = [...links, { doc: "d7", karaka: [{ arg: "they", head: "v7", role: "kartṛ" }, { arg: "c", head: "v7", role: "karman" }] }];
  assert.deepEqual(unmadeOf({ links: withLoan, standing }).pairs.map((p) => p.ends), [["a", "c"]]);
  assert.ok(unmadeOf({ links: withLoan }).pairs.some((p) => p.ends.includes("they")));
  const alias = new Map([["a", "a"], ["b", "b"], ["c", "c"], ["it", "c"]]);
  const named = [{ doc: "d1", karaka: [{ arg: "a", head: "v1", role: "kartṛ" }, { arg: "b", head: "v1", role: "karman" }] }, { doc: "d2", karaka: [{ arg: "b", head: "v2", role: "kartṛ" }, { arg: "it", head: "v2", role: "karman" }] }];
  assert.deepEqual(unmadeOf({ links: named, standing: alias }).pairs.map((p) => p.ends), [["a", "c"]]);
});
test("on a log: one entry resting on every reading it read; asked again it adds nothing", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB (the log library) is not handed in" }, async () => {
  const P = await import(process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : `file://${process.env.PHAROS_LIB}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), "unmade-"));
  try {
    const h = P.open("reading", { dir, writer: "panini" }); P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: "kind:panini.link_data", body: { name: "panini.link_data", cell: "SIG·Ground" } });
    const ids = links.map((l) => { P.weave(h, { cell: "SIG·Ground", kind: "panini.link_data", addr: `link:${l.doc}`, body: l }); return P.entries(P.open("reading", { dir, writer: "panini" })).filter((e) => e.kind === "panini.link_data").at(-1).id; });
    const first = await sayUnmade({ P, dir }); assert.equal(first.wrote, 1); assert.equal(first.unmade, 1);
    const mine = () => P.entries(P.open("reading", { dir, writer: "looker" })).filter((e) => e.kind === "janus.unmade");
    assert.equal(mine().length, 1); assert.equal(mine()[0].by, "janus"); assert.equal(mine()[0].cell, "CON·Ground");
    assert.deepEqual(mine()[0].body.pairs[0].ends, ["a", "c"]); for (const id of ids) assert.ok(mine()[0].of.includes(id));
    assert.equal((await sayUnmade({ P, dir })).wrote, 0); assert.equal(mine().length, 1);
    const withReason = await sayUnmade({ P, dir, reasoned: 1, ties: { "a\u0001c": "OPEN" } }); assert.equal(withReason.wrote, 1);
    const last = mine().at(-1).body; assert.equal(last.reasons.length, 1); assert.deepEqual(last.reasons[0].licence.licences, [["carries:b"]]); assert.equal(last.reasons[0].type.type, "abductive");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("on a log: janus's own links are read before the reader's words, and the entry says which layer it read", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB (the log library) is not handed in" }, async () => {
  const P = await import(process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : `file://${process.env.PHAROS_LIB}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), "unmade-layer-"));
  try {
    const pan = P.open("reading", { dir, writer: "panini" }); P.weave(pan, { cell: "DEF·Figure", kind: "kind", addr: "kind:panini.link_data", body: { name: "panini.link_data", cell: "SIG·Ground" } });
    for (const l of links) P.weave(pan, { cell: "SIG·Ground", kind: "panini.link_data", addr: `link:${l.doc}`, body: l });
    const first = await sayUnmade({ P, dir }); assert.equal(first.unmade, 1);
    const mine = () => P.entries(P.open("reading", { dir, writer: "looker" })).filter((e) => e.kind === "janus.unmade");
    assert.equal(mine().at(-1).body.layer, "panini.link_data"); assert.ok(mine().at(-1).body.gaps.includes(WORD_LAYER_GAP));
    const jan = P.open("reading", { dir, writer: "janus" }); P.weave(jan, { cell: "DEF·Figure", kind: "kind", addr: "kind:janus.link", body: { name: "janus.link", cell: "CON·Figure" } });
    const slot = (karaka, referent) => ({ karaka, via: null, rel: null, mention: `m:${referent}`, unwritten: false, referent, basis: "anchor", open: false });
    for (const [doc, s, a, b] of [["d1", 0, "ent:A", "ent:B"], ["d2", 1, "ent:B", "ent:C"]])
      P.weave(jan, { cell: "CON·Figure", kind: "janus.link", addr: `link:${doc}#s${s}`, body: { doc, sentence: s, standing: "proposed", doing: { place: `${doc}#s${s}t1`, alias_key: "k", frame: "karman+kartṛ", polarity: null }, slots: [slot("kartṛ", a), slot("karman", b)], unfilled: [] } });
    const after = await sayUnmade({ P, dir }); assert.equal(after.wrote, 1);
    const body = mine().at(-1).body; assert.equal(body.layer, "janus.link"); assert.ok(!body.gaps.includes(WORD_LAYER_GAP));
    assert.deepEqual(body.pairs.map((p) => p.ends), [["ent:A", "ent:C"]], "the ends are referent ids, not words");
    assert.deepEqual(linksFromJanus([{ addr: "x", body: { doc: "d", doing: { place: "p" }, slots: [slot("kartṛ", "ent:A"), { ...slot("karman", "ent:Z"), open: true }] } }])[0].karaka.map((k) => k.arg), ["ent:A"], "an open pointing word fills no slot here");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("on a log: a span crosses two works only where Penelope says two referents are one thing", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB (the log library) is not handed in" }, async () => {
  const P = await import(process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : `file://${process.env.PHAROS_LIB}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), "unmade-standing-"));
  try {
    const jan = P.open("reading", { dir, writer: "janus" }); P.weave(jan, { cell: "DEF·Figure", kind: "kind", addr: "kind:janus.link", body: { name: "janus.link", cell: "CON·Figure" } });
    const slot = (karaka, referent) => ({ karaka, via: null, rel: null, mention: `m:${referent}`, unwritten: false, referent, basis: "anchor", open: false });
    // d1 ties A to its own B; d2 ties ITS OWN B to C. Two works, so the two Bs are two referents until somebody says otherwise.
    for (const [doc, s2, a, b] of [["d1", 0, "d1:A", "d1:B"], ["d2", 1, "d2:B", "d2:C"]])
      P.weave(jan, { cell: "CON·Figure", kind: "janus.link", addr: `link:${doc}#s${s2}`, body: { doc, sentence: s2, standing: "proposed", doing: { place: `${doc}#s${s2}t1`, alias_key: "k", frame: "karman+kartṛ", polarity: null }, slots: [slot("kartṛ", a), slot("karman", b)], unfilled: [] } });
    const mine = () => P.entries(P.open("reading", { dir, writer: "looker" })).filter((e) => e.kind === "janus.unmade");
    const alone = await sayUnmade({ P, dir }); assert.equal(alone.unmade, 0, "no span crosses works while nothing says the two Bs are one");
    assert.ok(mine().at(-1).body.gaps.includes(NO_STANDING_GAP)); assert.equal(mine().at(-1).body.said, 0);
    const pen = P.open("reading", { dir, writer: "penelope" }); P.weave(pen, { cell: "DEF·Figure", kind: "kind", addr: `kind:${STANDING_KIND}`, body: { name: STANDING_KIND, cell: "DEF·Pattern" } });
    P.weave(pen, { cell: "DEF·Pattern", kind: STANDING_KIND, addr: "one:B", body: { one: "one:B", referents: ["d1:B", "d2:B"] } });
    const after = await sayUnmade({ P, dir }); assert.equal(after.wrote, 1); assert.equal(after.unmade, 1, "her word, and the span stands");
    const body = mine().at(-1).body; assert.equal(body.said, 2); assert.ok(!body.gaps.includes(NO_STANDING_GAP));
    assert.deepEqual(body.pairs[0].ends, ["d1:A", "d2:C"]); assert.deepEqual(body.pairs[0].bridges.map((t) => t.through), ["one:B"], "the bridge is the one thing she said, not either work's referent");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
test("a log with no reading of panini's: the kind is written and no pair is claimed", { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB (the log library) is not handed in" }, async () => {
  const P = await import(process.env.PHAROS_LIB.startsWith("file:") ? process.env.PHAROS_LIB : `file://${process.env.PHAROS_LIB}`), dir = fs.mkdtempSync(path.join(os.tmpdir(), "unmade-bare-"));
  try { P.open("reading", { dir, writer: "khora" }); const o = await sayUnmade({ P, dir }); assert.equal(o.unmade, 0);
    const mine = P.entries(P.open("reading", { dir, writer: "looker" })).filter((e) => e.by === "janus");
    assert.ok(mine.some((e) => e.kind === "kind" && e.body.name === "janus.unmade")); assert.ok(mine.every((e) => e.kind !== "janus.unmade" || e.body.unmade === 0));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
