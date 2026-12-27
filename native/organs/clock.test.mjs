// clock.test.mjs — what asks the time now, over marks as the reader gives them (no reader here: the marks are written out), and that the value comes from the record alone.
import test from "node:test"; import assert from "node:assert/strict"; import { asksNow, written } from "./clock.mjs";
const f = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: f(feats) }), m = (key, lemma, upos, attachedTo, rel, feats = {}) => ({ ...n(key, lemma, upos, feats), attachedTo, rel });
const it = n("it", "it", "PRON", { Person: "3", PronType: "Prs" }), is = (tense = "Pres") => m("be", "be", "AUX", "it", "cop", { Tense: tense });
// "What <unit> is it?"
const what = (unit, tense) => ({ nodes: [it, n("u", unit, "NOUN")], markers: [is(tense), m("q", "what", "DET", "u", "det", { PronType: "Int" })] });
const ask = (meaning, language = "eng", senses = () => [], taken = []) => asksNow(meaning, { language, senses, taken })?.gives ?? null;

test("the standard's names, in English and in another language, and the dictionary's", () => {
  for (const [w, gives] of [["time", "time"], ["day", "date"], ["month", "month"], ["year", "year"]]) assert.equal(ask(what(w)), gives);
  assert.equal(ask(what("jour"), "fra"), "date");
  assert.equal(ask(what("heure"), "fra"), "time");
  assert.equal(ask(what("Zeit"), "deu", () => [{ pos: "noun", glosses: ["time as a concept"] }]), "time");
});
test("another word, a past, a second thing, or what a word means: not the clock's", () => {
  assert.equal(ask(what("color")), null);
  assert.equal(ask(what("day", "Past")), null);
  assert.equal(ask({ ...what("day"), nodes: [...what("day").nodes, n("b", "battle", "NOUN")] }), null);
  const means = (det) => ({ nodes: [n("u", "time", "NOUN"), n("q", "what", "PRON", { PronType: "Int" })], markers: [m("be", "be", "AUX", "u", "cop", { Tense: "Pres" }), ...(det ? [m("d", "the", "DET", "u", "det", { Definite: "Def", PronType: "Art" })] : [])] });
  assert.equal(ask(means(false)), null); // "What is time?"
  assert.equal(ask(means(true)), "time"); // "What is the time?"
  assert.equal(ask(what("day"), "eng", () => [], [{ as: "party" }]), null); // "it" taken for something told of
});
test("the value is worked from the record: instant and offset, and nothing else", () => {
  const clock = { at: "2030-03-04T23:30:00.000Z", offset: 60, zone: "Europe/Paris" };
  assert.equal(written(clock, "year", "eng"), "2030");
  assert.equal(written(clock, "date", "eng"), "Tuesday, March 5, 2030");
  assert.equal(written(clock, "time", "fra"), "00:30");
  assert.equal(written({ at: "not a time", offset: 0 }, "time", "eng"), null);
});
