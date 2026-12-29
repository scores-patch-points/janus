// helper-mood.test.mjs — a clause carried by a helper its language never writes a mood on ("Everyone shall …") is stated unless the reader's grammar takes the helper
// as a hedge ("may"); the helper stays part of what is claimed; everything else is as before. The meanings and the table are hand-made: no parser, no real words needed.
//   the tables are given as they come off the log: only "do" carries tense alone
import { test } from "node:test";
import assert from "node:assert/strict";
import { clausesOf, tablesFrom } from "./clauses.mjs";

const support = { languages: { eng: { support: { do: true } }, mar: { support: {} } } };
tablesFrom({ "support-aux": support, "helper-mood": { languages: { eng: { helpers: { shall: { hedge: false }, may: { hedge: true } } }, mar: { helpers: { h: { hedge: null } } } } } });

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
  const { clausesOf: bare, tablesFrom: given } = await import("./clauses.mjs?without-the-table"); given({ "support-aux": support });
  const c = cut({ helper: ["shall", FIN] }, "eng", bare);
  assert.equal(c.asserted, false); assert.ok(gap(c, "helper_mood_unmeasured"));
});
// 2026-12-29: "No one may be compelled" was left unsaid as a hedge. Denied through who is spoken of, the denial covers the helper: not even possibly
test("a hedge denied through the one spoken of states the clause; 'may not' is left as it was", () => {
  const m = meaning({ helper: ["may", FIN] }); m.nodes[1].feats = f([["PronType", "Neg"]]);
  const c = clausesOf(m, "eng")[0]; assert.equal(c.asserted, true); assert.equal(c.polarity, "deny"); assert.equal(gap(c, "assertion_assumed").helper, "may");
  assert.equal(cut({ helper: ["may", FIN], not: true }).asserted, false);
});
// 2026-12-29: "X shall be the basis; this will shall be expressed in elections and shall be held by secret vote": what stands beside a said clause is said too
const beside = (rel, rootLemma = "hold") => { const m = meaning({ helper: ["shall", FIN] }); m.nodes[0].lemma = rootLemma;
  m.nodes.push({ key: "b", lemma: "express", upos: "VERB", feats: f(IND), markers: [] }, { key: "bs", lemma: "will", upos: "NOUN", feats: [], markers: [] }, { key: "c", lemma: "keep", upos: "VERB", feats: f(IND), markers: [] });
  m.arcs.push({ from: "v", to: "b", rel, cell: null, panini: null }, { from: "b", to: "bs", rel: "nsubj", cell: null, panini: "kartṛ" }, { from: "b", to: "c", rel: "conj", cell: null, panini: null }); return m; };
test("a clause set beside a said one is said on its own, and so is one coordinated with it, when the reporting verbs are known", () => {
  const got = clausesOf(beside("parataxis"), "eng", { report: new Set(["say"]) }); assert.deepEqual(got.map((c) => [c.relation, c.asserted]), [["root", true], ["parataxis", true], ["conj", true]]);
});
test("beside a verb that reports speech, or with the reporting verbs unknown, it stays part of what was said", () => {
  assert.deepEqual(clausesOf(beside("parataxis", "say"), "eng", { report: new Set(["say"]) }).map((c) => c.asserted), [true, false, false]);
  assert.equal(clausesOf(beside("parataxis"), "eng")[1].asserted, false);
});
// 2026-12-29: "Everyone has the right to social security and is entitled to realization": a coordinated describing word with its own copula is its own claim
test("a coordinated word that carries a copula of its own heads a clause; one that carries none stays inside", () => {
  const m = meaning({}); m.markers.push({ key: "c1", lemma: "be", rel: "cop", feats: f(IND) });
  m.nodes.push({ key: "a", lemma: "entitled", upos: "ADJ", feats: [], markers: ["c1"] }, { key: "a2", lemma: "glad", upos: "ADJ", feats: [], markers: [] });
  m.arcs.push({ from: "v", to: "a", rel: "conj", cell: null, panini: null }, { from: "v", to: "a2", rel: "conj", cell: null, panini: null });
  const got = clausesOf(m, "eng"); assert.deepEqual(got.map((c) => c.relation), ["root", "conj"]); assert.equal(got[1].asserted, true); assert.ok(!got[0].meaning.nodes.some((n) => n.key === "a")); assert.ok(got[0].meaning.nodes.some((n) => n.key === "a2"));
});
