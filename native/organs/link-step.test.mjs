// janus's link step: a doing with its kāraka slots filled by referent ids, from the log alone. The reader's record, khôra's mentions and Penelope's loans and
// calls are planted by hand as each part writes them; janus links them. Needs PHAROS_LIB for the tests on a log; skipped without it.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { linksOf, layerOf, relateDoings, aliasKey, TYPE, READS, GAPS } from "./link-step.mjs";
const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const DOC = "d0c", place = (s, row, kind = "written") => `sha256:${DOC}#s${s}t${row}:${kind}`;
// one record a sentence, as the reader writes them: nodes by key, arcs with the reader's kāraka, the surface's row ids
const node = (key, lemma, upos, feats = []) => ({ key, lemma, upos, feats }), arc = (from, to, rel, karaka) => ({ from, to, rel, karaka, karakaVia: karaka ? `relation:${rel}` : null });
const RECORDS = (w = (x) => x) => [
  { surface: { keyOfId: { 1: "a", 2: "b", 3: "c" } }, meaning: { nodes: [node("a", w("Aa"), "NOUN"), node("b", w("bb"), "VERB"), node("c", w("cc"), "NOUN")], arcs: [arc("b", "a", "nsubj", "kartṛ"), arc("b", "c", "obj", "karman"), arc(null, "b", "root", null)] } },
  // a passive: its subject is karman by the reader; a pointing word (row 1) and a place that is no mention (row 4)
  { surface: { keyOfId: { 1: "p", 2: "q", 3: "r", 4: "s" } }, meaning: { nodes: [node("p", w("it"), "PRON"), node("q", w("dd"), "VERB", [{ name: "Polarity", value: "Neg" }]), node("r", w("Aa"), "NOUN"), node("s", w("ee"), "ADV")], arcs: [arc("q", "p", "nsubj:pass", "karman"), arc("q", "r", "obl:agent", "kartṛ"), arc("q", "s", "advmod", "kāla")] } },
  // a subject its verb carries: no arc, khôra's unwritten mention on the verb itself
  { surface: { keyOfId: { 1: "v" } }, meaning: { nodes: [node("v", w("ff"), "VERB")], arcs: [arc(null, "v", "root", null)] } }];
const MENTIONS = [[0, 1, "written", "nsubj"], [0, 3, "written", "obj"], [1, 1, "written", "nsubj:pass"], [1, 3, "written", "obl:agent"], [2, 1, "unwritten", "nsubj"]];
const LOANS = { [place(0, 1)]: ["ent:A", "anchor"], [place(0, 3)]: ["ent:C", "anchor"], [place(1, 1)]: ["ent:C", "held"], [place(1, 3)]: ["ent:A", "same-word"], [place(2, 1, "unwritten")]: ["ent:O", "open"] };
const planted = (records = RECORDS()) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-link-")), k = P.open("reading", { dir, writer: "khora" }), pen = P.open("reading", { dir, writer: "penelope" }), at = {};
  for (const [name, cell] of [["khora.mention", "INS·Figure"], ["observation", "INS·Figure"]]) P.weave(k, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  for (const [name, cell] of [["penelope.entity", "REC·Figure"], ["penelope.alias_loan", "DEF·Figure"], ["penelope.entity_belief", "REC·Figure"]]) P.weave(pen, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  at.obs = P.weave(k, { cell: "INS·Figure", kind: "observation", addr: "obs:0", body: { source: "by hand", doc: DOC, records } }).id;
  for (const [s, row, kind, relation] of MENTIONS) at[place(s, row, kind)] = P.weave(k, { cell: "INS·Figure", kind: "khora.mention", addr: place(s, row, kind), body: { standing: "possible", kind, relation, person: "3", number: "Sing", gender: null } }).id;
  for (const id of ["ent:A", "ent:C", "ent:O"]) P.weave(pen, { cell: "REC·Figure", kind: "penelope.entity", addr: `entity:${id}`, body: { doc: DOC, id, standing: "formed", open: id === "ent:O" } });
  for (const [p, [referent, basis]] of Object.entries(LOANS)) at[`loan:${p}`] = P.weave(pen, { cell: "DEF·Figure", kind: "penelope.alias_loan", addr: `loan:${p}`, of: [at[p]], body: { doc: DOC, mention: p, referent, basis, weight: null } }).id;
  P.weave(pen, { cell: "REC·Figure", kind: "penelope.entity_belief", addr: `belief:${place(1, 1)}`, of: [at[place(1, 1)]], body: { doc: DOC, mention: place(1, 1), possible: [{ referent: "ent:C", share: 0.7 }, { referent: "ent:A", share: 0.2 }], nothing: 0.06, unplaced: 0.04, standing: "held", to: "ent:C" } });
  P.weave(pen, { cell: "REC·Figure", kind: "penelope.entity_belief", addr: `belief:${place(2, 1, "unwritten")}`, of: [at[place(2, 1, "unwritten")]], body: { doc: DOC, mention: place(2, 1, "unwritten"), possible: [{ referent: "ent:A", share: 0.4 }, { referent: "ent:C", share: 0.3 }], nothing: 0.2, unplaced: 0.1, standing: "open", to: "ent:O" } });
  return { dir, at }; };
const mine = (dir) => P.entries(P.open("reading", { dir, writer: "janus" })).filter((e) => e.by === "janus" && e.kind !== "kind"), linksIn = (dir) => mine(dir).filter((e) => e.kind === "janus.link");

test("a doing's key across texts is its case-folded lemma and word class under a hash: no language, no form", () => {
  assert.equal(aliasKey("Go", "VERB"), aliasKey("go", "VERB")); assert.notEqual(aliasKey("go", "VERB"), aliasKey("go", "NOUN")); assert.equal(aliasKey("go", "VERB").length, 16);
  assert.deepEqual(TYPE, { in: "Entity", out: "Link" }); assert.deepEqual([...READS].sort(), ["janus", "khora", "panini", "penelope"]);
});

const forget = (P, dir) => P.forget?.(P.open("reading", { dir, writer: "looker" })); // what a step made of the log is let go: it goes through all of it again, and must add nothing
test("the log is linked from the log alone: referents in kāraka slots, a held word joined, an open one kept open with its shares, and a second fold adds nothing", needs, () => {
  const { dir, at } = planted(), [out] = relateDoings({ P, dir }); assert.deepEqual([out.doc, out.links, out.slots, out.open, out.added], [DOC, 3, 5, 1, 3]);
  const L = linksIn(dir), by = new Map(L.map((e) => [e.body.sentence, e])), fold = mine(dir).find((e) => e.kind === "janus.link_fold");
  const s0 = by.get(0).body; assert.deepEqual(s0.slots.map((s) => [s.karaka, s.referent, s.basis, s.rel]), [["kartṛ", "ent:A", "anchor", "nsubj"], ["karman", "ent:C", "anchor", "obj"]]); assert.equal(s0.doing.frame, "karman+kartṛ"); assert.equal(s0.doing.alias_key, aliasKey("bb", "VERB")); assert.deepEqual(s0.type, TYPE);
  const s1 = by.get(1).body, held = s1.slots.find((s) => s.basis === "held"); assert.deepEqual([held.karaka, held.referent, held.open, held.share], ["karman", "ent:C", false, 0.7], "a held pointing word is a join to her referent, with her share");
  assert.deepEqual(s1.slots.filter((s) => s.karaka === "kartṛ").map((s) => s.rel), ["obl:agent"], "the passive's subject is not in the doer slot: the slot is the reader's kāraka, never read again here");
  assert.deepEqual(s1.unfilled, [{ karaka: "kāla", why: "not_a_mention" }]); assert.equal(s1.doing.polarity, "Neg");
  const s2 = by.get(2).body.slots[0]; assert.deepEqual([s2.karaka, s2.rel, s2.unwritten, s2.open, s2.referent, s2.possible.length, s2.nothing, s2.unplaced], [null, "nsubj", true, true, "ent:O", 2, 0.2, 0.1], "an open pointing word stays open and carries every rival with its share");
  assert.equal(fold.body.arcs, 5); assert.equal(fold.body.slots + Object.values(fold.body.unfilled).reduce((a, b) => a + b, 0), fold.body.arcs + 1, "every kāraka arc is a slot or is unfilled with its reason (and one slot is the carried subject)");
  assert.deepEqual(fold.body.gaps, [...GAPS]); assert.ok(by.get(0).of.includes(at.obs) && by.get(0).of.includes(at[place(0, 1)]) && by.get(0).of.includes(at[`loan:${place(0, 1)}`]), "a link rests on the observation, the mention and the loan");
  for (const e of L) for (const w of ["Aa", "bb", "cc", "dd", "it", "ff"]) assert.ok(!JSON.stringify(e.body).includes(`"${w}"`), "no word in a link");
  const n = mine(dir).length; if (P.followed) assert.deepEqual(relateDoings({ P, dir }), [], "nothing new, nothing gone through"); forget(P, dir); const [again] = relateDoings({ P, dir }); assert.deepEqual([again.added, again.withdrawn, again.unchanged], [0, 0, 3]); assert.equal(mine(dir).length, n, "nothing is written twice");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("renaming every word one-to-one changes the alias keys and nothing else", needs, () => {
  const a = planted(), b = planted(RECORDS((x) => `zz${x}`)); relateDoings({ P, dir: a.dir }); relateDoings({ P, dir: b.dir });
  const strip = (dir) => linksIn(dir).map((e) => P.canonical({ ...e.body, doing: { ...e.body.doing, alias_key: null } })).sort(), keys = (dir) => linksIn(dir).map((e) => e.body.doing.alias_key).sort();
  assert.deepEqual(strip(a.dir), strip(b.dir)); assert.notDeepEqual(keys(a.dir), keys(b.dir)); for (const d of [a.dir, b.dir]) fs.rmSync(d, { recursive: true, force: true });
});

test("only the reader's, khôra's and Penelope's entries are read; a telling moves the link, which then rests on the new loan", needs, () => {
  const { dir, at } = planted(); relateDoings({ P, dir });
  const stranger = P.open("reading", { dir, writer: "stranger" }); P.weave(stranger, { cell: "DEF·Figure", kind: "penelope.alias_loan", addr: `loan:${place(0, 1)}`, body: { doc: DOC, mention: place(0, 1), referent: "ent:C", basis: "told" } });
  assert.equal(relateDoings({ P, dir }).reduce((n, x) => n + x.added, 0), 0, "an entry by another writer under her kind is not hers");
  const pen = P.open("reading", { dir, writer: "penelope" }), told = P.weave(pen, { cell: "DEF·Figure", kind: "penelope.alias_loan", addr: `loan:${place(1, 1)}`, of: [at[place(1, 1)], at[`loan:${place(1, 1)}`]], body: { doc: DOC, mention: place(1, 1), referent: "ent:A", basis: "told", told: "ent:A", by: "a reader" } });
  const [out] = relateDoings({ P, dir }); assert.deepEqual([out.added, out.unchanged], [1, 2]);
  const now = layerOf(P, P.open("reading", { dir, writer: "janus" }), DOC), newest = linksIn(dir).filter((e) => e.body.sentence === 1).sort((x, y) => (x.at < y.at ? -1 : 1)).at(-1);
  assert.equal(now.loans.get(`loan:${place(1, 1)}`).id, told.id); assert.ok(newest.of.includes(told.id)); assert.deepEqual(newest.body.slots.find((s) => s.rel === "nsubj:pass").referent, "ent:A");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("pure: with no loan a slot is unfilled and says why; a doing with no filled slot writes no link", () => {
  const obs = { id: "o", body: { source: "by hand", records: RECORDS().slice(0, 1) } }, mentions = new Map([[place(0, 1), { id: "m1", body: { standing: "possible" } }]]);
  const out = linksOf({ doc: DOC, obs, mentions, loans: new Map(), beliefs: new Map(), formed: new Map() }); assert.equal(out.links.length, 0); assert.deepEqual([out.fold.doings_unfilled, out.fold.unfilled], [1, { no_loan: 1, not_a_mention: 1 }]);
});

test("its own command runs alone: a copy of this one file in an empty folder, handed the log library and nothing of any other part", needs, () => {
  const { dir } = planted(), alone = fs.mkdtempSync(path.join(os.tmpdir(), "janus-link-alone-")), trap = path.join(alone, "trap.mjs"); fs.writeFileSync(trap, 'throw new Error("another part was loaded");\n');
  fs.copyFileSync(fileURLToPath(new URL("./link-step.mjs", import.meta.url)), path.join(alone, "link-step.mjs"));
  const out = execFileSync(process.execPath, [path.join(alone, "link-step.mjs"), dir], { env: { PATH: process.env.PATH, PHAROS_LIB: process.env.PHAROS_LIB, PENELOPE_KIT: trap, KHORA_PRIORS_DIR: trap, PANINI_HOME: trap }, cwd: alone, encoding: "utf8" });
  assert.deepEqual(JSON.parse(out.trim().split("\n").at(-1)), { janus: "linked", doc: DOC, links: 3, slots: 5, open: 1, added: 3, withdrawn: 0, unchanged: 0 });
  assert.throws(() => execFileSync(process.execPath, [path.join(alone, "link-step.mjs"), dir], { env: { PATH: process.env.PATH }, encoding: "utf8", stdio: "pipe" }), "with no log library it refuses");
  for (const d of [dir, alone]) fs.rmSync(d, { recursive: true, force: true });
});
