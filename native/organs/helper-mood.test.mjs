// helper-mood.test.mjs — a clause carried by a helper its language never writes a mood on ("Everyone shall …") is stated unless the reader's grammar takes the helper
// as a hedge ("may"); the helper stays part of what is claimed; everything else is as before. The meanings and the table are hand-made: no parser, no real words needed.
//   FOLD_SUPPORT_AUX: the measured table if given, else the two rows written here (only "do" carries tense alone)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const table = join(mkdtempSync(join(tmpdir(), "helper-")), "helper-mood.json");
writeFileSync(table, JSON.stringify({ languages: { eng: { helpers: { shall: { hedge: false }, may: { hedge: true } } }, mar: { helpers: { h: { hedge: null } } } } }));
if (!process.env.FOLD_SUPPORT_AUX) {
  process.env.FOLD_SUPPORT_AUX = join(mkdtempSync(join(tmpdir(), "support-")), "support-aux.json");
  writeFileSync(process.env.FOLD_SUPPORT_AUX, JSON.stringify({ languages: { eng: { support: { do: true } }, mar: { support: {} } } }));
}
delete process.env.FOLD_MOOD_MARKING;
process.env.FOLD_HELPER_MOOD = table;
const { clausesOf } = await import("./clauses.mjs");

const f = (pairs) => pairs.map(([name, value]) => ({ name, value }));
const FIN = [["VerbForm", "Fin"]], IND = [["Mood", "Ind"], ["VerbForm", "Fin"]];
// one predicate "hold" with a subject; `helper` is [lemma, feats] on an aux marker; `not` adds a negative adverb on the predicate
const meaning = ({ helper = null, not = false, feats = helper ? [["VerbForm", "Inf"]] : IND } = {}) => {
  const markers = [...(helper ? [{ key: "m1", lemma: helper[0], rel: "aux", feats: f(helper[1]) }] : []), ...(not ? [{ key: "m2", lemma: "not", rel: "advmod", feats: f([["Polarity", "Neg"]]) }] : [])];
  return { nodes: [{ key: "v", lemma: "hold", upos: "VERB", feats: f(feats), markers: markers.map((x) => x.key) }, { key: "s", lemma: "state", upos: "NOUN", feats: [], markers: [] }],
    markers, arcs: [{ from: null, to: "v", rel: "root", cell: null, panini: "kriyā" }, { from: "v", to: "s", rel: "nsubj", cell: null, panini: "kartṛ" }] };
};
const cut = (spec, language = "eng", read = clausesOf) => read(meaning(spec), language)[0];
const gap = (c, name) => c.gaps.find((g) => g.gap === name);

test("a listed helper that is no hedge states the clause, and says it was taken as stated", () => {
  const c = cut({ helper: ["shall", FIN] });
  assert.equal(c.asserted, true); assert.equal(c.polarity, "affirm"); assert.equal(gap(c, "assertion_assumed").helper, "shall");
});
test("its negation is the same claim with the other polarity", () => {
  const yes = cut({ helper: ["shall", FIN] }), no = cut({ helper: ["shall", FIN], not: true });
  assert.equal(no.asserted, true); assert.equal(no.polarity, "deny"); assert.equal(no.key, yes.key);
});
test("the helper stays part of what is claimed: under it is not the bare statement", () => {
  assert.notEqual(cut({ helper: ["shall", FIN] }).key, cut({}).key);
});
test("a hedge states nothing, affirmed or denied", () => {
  for (const not of [false, true]) { const c = cut({ helper: ["may", FIN], not }); assert.equal(c.asserted, false); assert.equal(gap(c, "not_asserted").hedge, "may"); }
});
test("a helper the table does not list, and one whose hedges are unread, are left unasserted", () => {
  const unlisted = cut({ helper: ["be", FIN] });
  assert.equal(unlisted.asserted, false); assert.ok(!gap(unlisted, "assertion_assumed")); assert.equal(gap(unlisted, "not_asserted").hedge, undefined);
  const unread = cut({ helper: ["h", FIN] }, "mar");
  assert.equal(unread.asserted, false); assert.equal(gap(unread, "hedges_unread").helper, "h");
});
test("a helper that carries a mood is read by its mood, as before", () => {
  const c = cut({ helper: ["shall", IND] }); assert.equal(c.asserted, true); assert.ok(!gap(c, "assertion_assumed"));
  assert.equal(cut({ helper: ["may", [["Mood", "Sub"], ["VerbForm", "Fin"]]] }).asserted, false);
});
test("an embedded clause under a stated helper is still embedded", () => {
  const m = meaning({ helper: ["shall", FIN] });
  m.nodes.push({ key: "o", lemma: "say", upos: "VERB", feats: f(IND), markers: [] });
  m.arcs = [{ from: null, to: "o", rel: "root", cell: null, panini: "kriyā" }, { from: "o", to: "v", rel: "ccomp", cell: null, panini: "karman" }, m.arcs[1]];
  const inner = clausesOf(m, "eng").find((c) => c.relation === "ccomp");
  assert.equal(inner.asserted, false); assert.ok(gap(inner, "embedded"));
});
test("without the table nothing is newly asserted, and it says the helper is unmeasured", async () => {
  delete process.env.FOLD_HELPER_MOOD;
  const bare = (await import("./clauses.mjs?without-the-table")).clausesOf;
  const c = cut({ helper: ["shall", FIN] }, "eng", bare);
  assert.equal(c.asserted, false); assert.ok(gap(c, "helper_mood_unmeasured"));
});
