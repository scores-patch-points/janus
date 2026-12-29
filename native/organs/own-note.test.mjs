// own-note.test.mjs — janus's side only. Penelope's ruling is HER test's business: janus never imports her
// (rule 15); what janus owes is entries another part can read by cell and kind. Needs PHAROS_LIB (no default).
import test from "node:test"; import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path";
import { noteOf, clashes, writeNote, notesFrom, denyClashes, NOTE_KINDS, DENIER_PREFIX } from "./own-note.mjs";

const P = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needs = { skip: P ? false : "PHAROS_LIB was not given" };
const log = () => P.open("beliefs", { dir: mkdtempSync(join(tmpdir(), "own-note-")), writer: "janus", members: false });
const node = (upos, feats = {}) => ({ upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });

test("a note is written from one thing's own rows and says nothing about any other", () => {
  const n = noteOf([node("NOUN", { Number: "Sing" }), node("NOUN", { Number: "Plur" })]);
  assert.deepEqual([...n.upos], ["NOUN"]);
  assert.deepEqual([...n.feats.get("Number")].sort(), ["Plur", "Sing"]);
});

test("silence is never a clash: a property only one side asserts does not deny", () => {
  assert.deepEqual(clashes(noteOf([node("NOUN", { Number: "Sing" })]), noteOf([node("NOUN")])), []);
});

test("a shared value is not a clash, even when each side also asserts others", () => {
  assert.deepEqual(clashes(noteOf([node("NOUN", { Number: "Sing" }), node("NOUN", { Number: "Plur" })]),
                           noteOf([node("NOUN", { Number: "Plur" })])), []);
});

test("disagreement on a property both assert is a clash, naming the property and both sides' values", () => {
  const c = clashes(noteOf([node("NOUN", { Number: "Sing" })]), noteOf([node("VERB", { Number: "Plur" })]));
  const byProp = Object.fromEntries(c.map((x) => [x.property, x]));
  assert.deepEqual(Object.keys(byProp).sort(), ["Number", "upos"]);
  assert.deepEqual(byProp.Number.a, ["Sing"]); assert.deepEqual(byProp.Number.b, ["Plur"]);
});

test("the note lands at SEG·Figure and reads back off the log unchanged", needs, () => {
  const h = log(), e = writeNote(P, h, { ref: "r1", note: noteOf([node("NOUN", { Number: "Sing" })]) });
  assert.equal(e.cell, NOTE_KINDS.own_note);
  assert.equal(NOTE_KINDS.own_note, "SEG·Figure");
  const back = notesFrom(P.entries(h)).get("r1");
  assert.deepEqual([...back.upos], ["NOUN"]);
  assert.deepEqual([...back.feats.get("Number")], ["Sing"]);
  assert.ok(back.id, "a note read back carries its own entry id, so a denial can rest on it");
});

test("one DENY per clashing property, each by its own name, so a reader may trust one and not another", needs, () => {
  const h = log();
  writeNote(P, h, { ref: "a", note: noteOf([node("NOUN", { Number: "Sing" })]) });
  writeNote(P, h, { ref: "b", note: noteOf([node("VERB", { Number: "Plur" })]) });
  const out = denyClashes(P, h, { pairs: [["a", "b"]], notes: notesFrom(P.entries(h)) });
  assert.deepEqual(out.map((o) => o.property).sort(), ["Number", "upos"]);
  const said = P.entries(h).filter((e) => e.kind === "same_referent");
  assert.equal(said.length, 2);
  assert.deepEqual(said.map((e) => e.body.by).sort(), [`${DENIER_PREFIX}:Number`, `${DENIER_PREFIX}:upos`]);
  for (const e of said) assert.equal(e.body.polarity, "deny");
});

test("a denial RESTS ON the two notes and never uses premises (which sameFor resolves as pairs that must be held)", needs, () => {
  const h = log();
  const na = writeNote(P, h, { ref: "a", note: noteOf([node("NOUN", { Number: "Sing" })]) });
  const nb = writeNote(P, h, { ref: "b", note: noteOf([node("NOUN", { Number: "Plur" })]) });
  denyClashes(P, h, { pairs: [["a", "b"]], notes: notesFrom(P.entries(h)) });
  const d = P.entries(h).find((e) => e.kind === "same_referent");
  assert.deepEqual([...(d.of ?? [])].sort(), [na.id, nb.id].sort());
  assert.equal(d.body.premises, undefined, "premises would silently drop the denial");
});

test("nothing is said about a pair whose notes agree", needs, () => {
  const h = log();
  writeNote(P, h, { ref: "a", note: noteOf([node("NOUN", { Number: "Sing" })]) });
  writeNote(P, h, { ref: "b", note: noteOf([node("NOUN", { Number: "Sing" })]) });
  assert.deepEqual(denyClashes(P, h, { pairs: [["a", "b"]], notes: notesFrom(P.entries(h)) }), []);
  assert.equal(P.entries(h).filter((e) => e.kind === "same_referent").length, 0);
});
