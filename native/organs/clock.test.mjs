// clock.test.mjs — what asks the time now, over marks as the reader gives them (no reader here: the marks are written out), and that the value comes from the record alone.
import test from "node:test"; import assert from "node:assert/strict"; import { asksNow, idiom, written } from "./clock.mjs";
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

test("an idiom is the dictionary's: the whole saying is a phrase it translates, and the English phrase is defined by the fields", () => {
  const answers = new Map([["wie spät ist es", [{ pos: "phrase", glosses: ["what time is it?"] }]], ["wie geht es", [{ pos: "phrase", glosses: ["how are you?"] }]]]);
  const english = new Map([["what time is it", [{ pos: "phrase", glosses: ["What is the time of day? (the hour)"] }]], ["how are you", [{ pos: "phrase", glosses: ["A greeting."] }]]]);
  assert.equal(idiom("Wie spät ist es?", answers, english)?.gives, "time");
  assert.equal(idiom("Wie geht es?", answers, english), null);
  assert.equal(idiom("Heute?", answers, english), null);
});
test("asked through another question said of her; not when someone else is said to know", () => {
  const know = (doer) => ({ nodes: [n("k", "know", "VERB"), doer, n("u", "day", "NOUN"), it], arcs: [{ from: "k", to: doer.key }, { from: "k", to: "u" }, { from: "u", to: "it" }],
    markers: [m("do", "do", "AUX", "k", "aux", { Tense: "Pres" }), m("q", "what", "DET", "u", "det", { PronType: "Int" }), m("be", "be", "AUX", "u", "cop", { Tense: "Pres" })] });
  assert.equal(ask(know(n("y", "you", "PRON", { Person: "2", PronType: "Prs" }))), "date");
  assert.equal(ask(know(n("t", "Tom", "PROPN"))), null);
});
test("we are said to be in the time asked for: a word like 'in' before it changes nothing; of a thing, or with no 'we', it is another question", () => {
  const inYear = (who) => ({ nodes: [who, n("u", "année", "NOUN")], markers: [m("en", "en", "ADP", "u", "case"), m("q", "quel", "DET", "u", "det", { PronType: "Int" }), m("be", "être", "AUX", who.key, "cop", { Tense: "Pres" })] });
  assert.equal(ask(inYear(n("we", "nous", "PRON", { Person: "1", Number: "Plur", PronType: "Prs" })), "fra"), "year");
  assert.equal(ask(inYear(n("it", "ce", "PRON", { Person: "3", PronType: "Prs" })), "fra"), null);
  assert.equal(ask(inYear(n("b", "bataille", "NOUN")), "fra"), null);
});
test("a word that points is passed over only beside a word for the present", () => {
  const ce = (...more) => ({ nodes: [n("u", "jour", "NOUN"), n("ce", "ce", "PRON", { Person: "3", PronType: "Dem" }), ...more], markers: [m("q", "quel", "DET", "u", "det", { PronType: "Int" }), m("be", "être", "AUX", "u", "cop", { Tense: "Pres" })] });
  assert.equal(ask(ce(n("now", "aujourd'hui", "ADV")), "fra"), "date"); // "Quel jour est-ce aujourd'hui ?"
  assert.equal(ask(ce(), "fra"), null); // "Quel jour est-ce ?", perhaps of a day just told of
});
