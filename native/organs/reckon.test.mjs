// reckon.test.mjs — a said sum is worked by the engine handed in, and only when every word is accounted for. The dictionary here is a few entries copied by hand
// from the English Wiktionary's senses (a stand-in for the test; the real one is handed in by whoever runs janus). Run: node --test native/organs/reckon.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
import { reckon, operationOf, functionsOf } from "./reckon.mjs";
const engine = createRequire(import.meta.url)("../vendor/mathjs/math.js"), fns = functionsOf(engine);
const v = (g, tags = []) => ({ pos: "verb", glosses: [g], of: [], tags }), D = {
  times: [{ pos: "noun", glosses: ["The circumstances of a certain time."], of: ["time"], tags: [] }, v("To multiply.", ["informal", "arithmetic"])],
  plus: [{ pos: "noun", glosses: ["A plus sign: +."], of: [], tags: ["arithmetic"] }, v("To add; to subject to addition.", ["informal"])], minus: [v("To subtract.")],
  over: [{ pos: "prep", glosses: ["Divided by."], of: [], tags: [] }], by: [{ pos: "prep", glosses: ["Multiplied by or divided by."], of: [], tags: [] }, { pos: "prep", glosses: ["Near or next to."], of: [], tags: [] }],
  squared: [{ pos: "verb", glosses: [], of: ["square"], tags: [] }], divided: [{ pos: "verb", glosses: [], of: ["divide"], tags: [] }], root: [v("To fix firmly; to establish.")], and: [{ pos: "noun", glosses: ["In rhythm, the second half of a divided beat."], of: [], tags: [] }],
  multiply: [v("To perform multiplication on (a number).", ["arithmetic"])], add: [v("To sum up.", ["arithmetic"])], subtract: [v("To remove or reduce.", ["arithmetic"])], divide: [v("To calculate the number of times one number fits in another.", ["arithmetic"])], square: [v("To multiply by itself.", ["mathematics"])],
  fix: [v("To attach; to affix.")], to: [{ pos: "particle", glosses: ["Marks the infinitive."], of: [], tags: [] }], twelve: [{ pos: "num", glosses: ["The cardinal number occurring after eleven and before thirteen, represented in Arabic numerals as 12 and in Roman numerals as XII."], of: [], tags: [] }],
}, senses = (w) => D[w] ?? [];
const rows = (s) => s.split(" ").map((t) => { const [form, upos, karaka] = t.split("/"); return { form, lemma: form.toLowerCase(), upos, karaka: karaka ?? null }; });
const R = (s) => reckon(rows(s), { engine, senses, fns });

test("a word names an operation by the engine's name, a form of it, or a definition that IS the operation; a definition that mentions one names nothing", () => {
  const op = (w) => operationOf({ form: w, lemma: w }, { fns, senses })?.fn?.name ?? null;
  assert.deepEqual(["times", "plus", "minus", "over", "squared", "divided", "subtract"].map(op), ["multiply", "add", "subtract", "divide", "square", "divide", "subtract"]);
  assert.deepEqual(["by", "and", "root", "fix", "the"].map(op), [null, null, null, null, null]);
});
test("sums that were said are worked by the engine, with its own order of operations", () => {
  assert.equal(R("What/PRON is/AUX 17/NUM times/NOUN 24/NUM").value, "408");
  assert.equal(R("What/PRON is/AUX 2/NUM plus/CCONJ 3/NUM times/NOUN 4/NUM").value, "14");
  assert.equal(R("What/PRON is/AUX 1,024/NUM divided/VERB by/ADP 8/NUM").value, "128");
  assert.equal(R("What/PRON is/AUX 7/NUM over/ADP 2/NUM").value, "3.5");
  assert.equal(R("Subtract/NOUN 5/NUM from/ADP twelve/NUM/apādāna").value, "7");
  const s = R("What/PRON is/AUX the/DET square/ADJ root/NOUN of/ADP 144/NUM plus/CCONJ 3/NUM squared/VERB");
  assert.equal(s.value, "21"); assert.equal(s.expression, "sqrt(144) + square(3)"); // the engine describes two functions as the square root; it refuses the matrix one for a number, so one answer is left
});
test("FALSIFIER: a word of an open class that names no operation stops it; nothing is skipped to get a number out", () => {
  assert.equal(R("What/PRON is/AUX the/DET time/NOUN").gap, "word_names_no_operation");
  assert.equal(R("How/ADV many/ADJ times/NOUN did/AUX he/PRON call/VERB").gap, "word_names_no_operation");
  assert.equal(R("What/PRON is/AUX 2/NUM to/ADP the/DET power/NOUN of/ADP 10/NUM").gap, "word_names_no_operation");
  assert.equal(R("What/PRON is/AUX 3/NUM 4/NUM times/NOUN 5/NUM").gap, "two_numbers_and_nothing_between");
  assert.equal(R("What/PRON is/AUX it/PRON").gap, "no_sum_said");
});
