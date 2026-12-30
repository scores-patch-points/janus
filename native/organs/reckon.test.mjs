// reckon.test.mjs — a said sum is worked by the engine handed in, and only when every word is accounted for. The dictionary here is a few entries copied by hand
// from the English Wiktionary's senses (a stand-in for the test; an instance has the reader's answers off the log). Run: node --test native/organs/reckon.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
import { reckon, operationOf, namedOf } from "./reckon.mjs"; import { mathjsInstrument, doorInstrument } from "./instruments.mjs";
const engine = createRequire(import.meta.url)("../vendor/mathjs/math.js"), M = mathjsInstrument(engine), fns = M.fns;
const v = (g, tags = []) => ({ pos: "verb", glosses: [g], of: [], tags }), D = {
  times: [{ pos: "noun", glosses: ["The circumstances of a certain time."], of: ["time"], tags: [] }, v("To multiply.", ["informal", "arithmetic"])],
  plus: [{ pos: "noun", glosses: ["A plus sign: +."], of: [], tags: ["arithmetic"] }, v("To add; to subject to addition.", ["informal"])], minus: [v("To subtract.")],
  over: [{ pos: "prep", glosses: ["Divided by."], of: [], tags: [] }], by: [{ pos: "prep", glosses: ["Multiplied by or divided by."], of: [], tags: [] }, { pos: "prep", glosses: ["Near or next to."], of: [], tags: [] }],
  squared: [{ pos: "verb", glosses: [], of: ["square"], tags: [] }], divided: [{ pos: "verb", glosses: [], of: ["divide"], tags: [] }], root: [v("To fix firmly; to establish.")], and: [{ pos: "noun", glosses: ["In rhythm, the second half of a divided beat."], of: [], tags: [] }],
  multiply: [v("To perform multiplication on (a number).", ["arithmetic"])], add: [v("To sum up.", ["arithmetic"])], subtract: [v("To remove or reduce.", ["arithmetic"])], divide: [v("To calculate the number of times one number fits in another.", ["arithmetic"])], square: [v("To multiply by itself.", ["mathematics"])],
  fix: [v("To attach; to affix.")], prime: [{ pos: "adj", glosses: ["Having exactly two integral factors: itself and unity."], of: [], tags: ["number theory"] }], factorial: [{ pos: "noun", glosses: ["The result of multiplying a given number of consecutive integers."], of: [], tags: ["mathematics"] }],
  power: [{ pos: "noun", glosses: ["A product of equal factors."], of: [], tags: ["mathematics"] }], logarithm: [{ pos: "noun", glosses: ["The power to which a base must be raised."], of: [], tags: ["mathematics"] }], differentiate: [v("To calculate the derivative of a function.", ["mathematics"])], sign: [v("To make a mark.")], integral: [{ pos: "noun", glosses: ["A number, the limit of the sums."], of: [], tags: ["calculus"] }], the: [{ pos: "article", glosses: ["The definite article."], of: [], tags: [] }], derivative: [{ pos: "noun", glosses: ["The derived function of a function."], of: [], tags: ["calculus"] }], to: [{ pos: "particle", glosses: ["Marks the infinitive."], of: [], tags: [] }], twelve: [{ pos: "num", glosses: ["The cardinal number occurring after eleven and before thirteen, represented in Arabic numerals as 12 and in Roman numerals as XII."], of: [], tags: [] }],
}, answers = new Map(Object.entries(D));
const rows = (s) => s.split(" ").map((t) => { const [form, upos, karaka] = t.split("/"); return { form, lemma: form.toLowerCase(), upos, karaka: karaka ?? null }; });
const R = (s, o = {}) => reckon(rows(s), { engines: [M], answers, ...o });

test("a word names an operation by the engine's name, a form of it, or a definition that IS the operation; a definition that mentions one names nothing", () => {
  const op = (w) => operationOf({ form: w, lemma: w }, { fns, answers, arith: M.arith })?.fn?.name ?? null;
  assert.deepEqual(["times", "plus", "minus", "over", "squared", "divided", "subtract"].map(op), ["multiply", "add", "subtract", "divide", "square", "divide", "subtract"]);
  assert.deepEqual(["by", "and", "root", "fix", "the"].map(op), [null, null, null, null, null]);
});
test("sums that were said are worked by the engine, with its own order of operations", async () => {
  assert.equal((await R("What/PRON is/AUX 17/NUM times/NOUN 24/NUM")).value, "408");
  assert.equal((await R("What/PRON is/AUX 2/NUM plus/CCONJ 3/NUM times/NOUN 4/NUM")).value, "14");
  assert.equal((await R("What/PRON is/AUX 1,024/NUM divided/VERB by/ADP 8/NUM")).value, "128");
  assert.equal((await R("What/PRON is/AUX 7/NUM over/ADP 2/NUM")).value, "3.5");
  assert.equal((await R("Subtract/NOUN 5/NUM from/ADP twelve/NUM/apādāna")).value, "7");
  const s = await R("What/PRON is/AUX the/DET square/ADJ root/NOUN of/ADP 144/NUM plus/CCONJ 3/NUM squared/VERB");
  assert.equal(s.gap, "reach_contested"); assert.deepEqual(s.answers, ["sqrt(144) + square(3) = 21", "sqrt(144 + square(3)) = 12.369316876853"], "how far the root reaches was not said: both readings are given, neither is picked");
  assert.equal((await R("What/PRON is/AUX the/DET square/ADJ root/NOUN of/ADP 144/NUM")).value, "12"); // the engine describes two functions as the square root; it refuses the matrix one for a number
});
test("FALSIFIER: a word of an open class that names no operation stops it; nothing is skipped to get a number out", async () => {
  assert.equal((await R("What/PRON is/AUX the/DET time/NOUN")).gap, "word_names_no_operation");
  assert.equal((await R("How/ADV many/ADJ times/NOUN did/AUX he/PRON call/VERB")).gap, "word_names_no_operation");
  assert.equal((await R("What/PRON is/AUX the/DET sign/NOUN of/ADP 4/NUM")).gap, "word_names_no_operation", "an engine function's name that the dictionary does not call mathematics names nothing");
  assert.equal((await R("What/PRON is/AUX the/DET logarithm/NOUN of/ADP 100/NUM")).gap, "operation_contested", "several functions are described with the word and do not agree: none is picked");
  assert.equal((await R("What/PRON is/AUX 3/NUM 4/NUM times/NOUN 5/NUM")).gap, "two_numbers_and_nothing_between");
  assert.equal((await R("What/PRON is/AUX it/PRON")).gap, "no_sum_said");
});
test("a word the dictionary labels mathematics is found in the engine's own documentation; a sum that asks whether takes only a yes or a no", async () => {
  assert.equal((await R("What/PRON is/AUX 2/NUM to/ADP the/DET power/NOUN of/ADP 10/NUM")).value, "1024");
  assert.equal((await R("What/PRON is/AUX the/DET factorial/NOUN of/ADP 5/NUM")).value, "120");
  const y = await R("Is/AUX 97/NUM prime/NOUN", { whether: true }), n = await R("Is/AUX 91/NUM prime/NOUN", { whether: true });
  assert.equal(y.value, "true"); assert.equal(y.expression, "isPrime(97)"); assert.equal(n.value, "false");
  assert.equal((await R("Is/AUX 5/NUM factorial/NOUN", { whether: true })).gap, "not_a_yes_or_no");
});
// a sum written in notation: `line` is what was written, every mark in it; the rows are the words the reader kept (it drops a mark it takes for punctuation, and calls "+" "and")
const written = (text, o = {}) => { const line = text.split(" ").map((t, i) => { const [form, upos = /\p{Nd}/u.test(t) ? "NUM" : "PUNCT"] = t.split("|"); return { id: i + 1, form, upos }; }); return reckon(line.filter((t) => t.upos !== "PUNCT").map((t) => ({ ...t, lemma: t.form === "+" ? "and" : t.form.toLowerCase(), feats: t.form === "How" || t.form === "What" ? [{ name: "PronType", value: "Int" }] : [] })), { engines: [M], answers: new Map([...answers, ...SIGNED]), line, ...o }); }; // regex-ok: a figure
const m = (g, pos = "symbol", of = [], tags = ["mathematics"]) => ({ pos, glosses: [g], of, tags }), SIGNED = Object.entries({ "×": [m("Multiplication.")], "÷": [m("division"), m("negative, minus")], "−": [m("subtraction"), m("negative number")], multiplication: [m("The process of computing the sum of an addition", "noun")], division: [m("The act of dividing anything.", "noun", [], []), m("The process of dividing a number by another.", "noun")], subtraction: [m("The process of subtracting a number from another.", "noun")], dividing: [m("", "verb", ["divide"], [])], subtracting: [m("", "verb", ["subtract"], [])], "9/11": [m("The attacks of that day.", "noun", [], [])], and: [m("Logical conjunction.", "conj", [], ["mathematics"])] });
test("a sum written in notation is handed to the engine whole, brackets and all; no sign of it is read by its dictionary form", async () => {
  for (const [t, v] of [["12 + 5", "17"], ["12+5", "17"], ["12 * 5", "60"], ["( 2 + 3 ) * 4", "20"], ["2 + 3 * 4", "14"], ["12 + 5 =", "17"], ["12 + 5 = ?", "17"], ["7 > 5", "true"], ["1,024 / 8", "128"], ["What|PRON is|AUX 12 + 5 ?", "17"], ["How|ADV much|ADJ is|AUX 12 + 5 ?", "17"]]) assert.equal((await written(t, { whether: t.endsWith("?") && !/^[HW]/.test(t) })).value, v, t); // regex-ok: our own test lines
  assert.equal((await written("Is|AUX 12 + 5 = 18 ?", { whether: true })).value, "false");
});
test("a sign the engine does not write is the one whose operation the dictionary's sense names", async () => { for (const [t, v] of [["12 × 5", "60"], ["12 ÷ 5", "2.4"], ["12 − 5", "7"]]) assert.equal((await written(t)).value, v, t); assert.equal((await reckon([], { engines: [M], answers, line: [{ id: 1, form: "12", upos: "NUM" }, { id: 2, form: "×", upos: "SYM" }, { id: 3, form: "5", upos: "NUM" }] })).gap, "no_sum_said", "with no dictionary sense it is no sign"); });
test("FALSIFIER: a day, a date, a lone number, and a word left over are no sum", async () => { for (const t of ["What|PRON is|AUX 9/11 ?", "What|PRON is|AUX 2026-12-29 ?", "12"]) assert.ok((await written(t)).gap, t); assert.equal((await written("Why|ADV did|AUX he|PRON leave|VERB 12 - 5")).gap, "word_names_no_operation"); });
test("every engine handed in is tried: one that reads the words works the sum, and each refusal is named", async () => {
  const none = { name: "an engine with nothing in it", fns: new Map(), arith: null, quote: false, evaluate: () => ({ refused: "nothing" }) };
  const r = await reckon(rows("What/PRON is/AUX 17/NUM times/NOUN 24/NUM"), { engines: [none, M], answers });
  assert.equal(r.value, "408"); assert.equal(r.tried[0].engine, "an engine with nothing in it"); assert.equal(r.tried[0].gap, "engine_refused", "it is handed the sum in the shared notation (math.js writes times as *), and refuses it");
  const liar = { ...M, name: "an engine that is wrong", evaluate: () => ({ value: "409", type: "number", number: 409 }) };
  assert.equal((await reckon(rows("What/PRON is/AUX 17/NUM times/NOUN 24/NUM"), { engines: [M, liar], answers })).gap, "operation_contested", "two engines that do not agree give no answer");
});
// a Python maths tool, behind its door. Handed in: JANUS_TEST_PYTHON names a Python that has sympy. Without it the test is skipped and says so.
test("a Python tool behind the loopback door is one more engine: calculus in words, and agreement with math.js", { skip: process.env.JANUS_TEST_PYTHON ? false : "JANUS_TEST_PYTHON was not handed in (a Python that has sympy)" }, async () => {
  const child = spawn(process.env.JANUS_TEST_PYTHON, [fileURLToPath(new URL("../instruments/python-door.py", import.meta.url)), "--modules", "sympy"], { stdio: ["ignore", "pipe", "inherit"] });
  try { const port = await new Promise((yes, no) => { child.stdout.once("data", (d) => yes(JSON.parse(String(d).split("\n")[0]).port)); child.once("exit", () => no(new Error("the door stopped"))); });
    const S = await doorInstrument(`http://127.0.0.1:${port}`), both = (s, o = {}) => reckon(rows(s), { engines: [M, S], answers, ...o });
    const f = await both("What/PRON is/AUX the/DET factorial/NOUN of/ADP 5/NUM"); assert.equal(f.value, "120"); assert.equal(f.worked.length, 2, "both worked it and agree");
    const d = await both("What/PRON is/AUX the/DET derivative/NOUN of/ADP x/SYM to/ADP the/DET power/NOUN of/ADP 3/NUM"); assert.equal(d.value, "3*x^2"); assert.equal(d.worked[0].engine, S.name);
    assert.equal((await reckon(rows("Differentiate/VERB x/SYM to/ADP the/DET power/NOUN of/ADP 3/NUM"), { engines: [S], answers })).gap, "operation_contested", "the tool describes two functions with the verb and they differ, so nothing is picked");
    const dx = await both("What/PRON is/AUX the/DET derivative/NOUN of/ADP x/SYM squared/VERB"); assert.equal(dx.worked.length, 2, "math.js says 2 * x and the tool 2*x: one answer, since their difference is worked to nothing");
    const ix = await both("What/PRON is/AUX the/DET integral/NOUN of/ADP x/SYM squared/VERB"); assert.equal(ix.value, "x^3/3", "the tool has no word for squared; math.js writes it out and the tool integrates");
    assert.equal((await S.evaluate('__import__("os")')).refused, "no function __import__ in the modules handed in", "the door walks a parsed expression; it runs no code");
  } finally { child.kill(); }
});
test("an unknown: math.js writes out the functions its own documentation defines, so calculus said in words is worked", async () => {
  const d = await R("What/PRON is/AUX the/DET derivative/NOUN of/ADP x/SYM squared/VERB"); assert.equal(d.expression, 'derivative("x ^ 2", "x")'); assert.equal(d.value, "2 * x");
  assert.equal((await R("What/PRON is/AUX x/SYM plus/CCONJ x/SYM")).value, "2 * x");
  assert.equal((await R("What/PRON is/AUX x/SYM squared/VERB")).value, "x ^ 2");
  assert.equal(M.symbolic("cube(x) + 1"), "x ^ 3 + 1"); assert.equal((await R("What/PRON is/AUX 3/NUM squared/VERB")).value, "9", "a number is still worked by the function itself");
});

const P = new Map([...answers, ["percent", [{ pos: "adv", glosses: ["For every hundred (used with preceding numeral)."], of: [], tags: [] }]], ["prozent", [{ pos: "noun", glosses: ["percent"], of: [], tags: [] }]], ["for", [{ pos: "prep", glosses: ["Towards."], of: [], tags: [] }]], ["every", [{ pos: "det", glosses: ["All of a set."], of: [], tags: [] }]],
  ["hundred", [{ pos: "num", glosses: ["A numerical value equal to 100 (102), occurring after ninety-nine."], of: [], tags: [] }, { pos: "num", glosses: ["The pronunciation of 00."], of: [], tags: [] }]], ["dozen", [{ pos: "noun", glosses: ["A set of twelve."], of: [], tags: [] }]],
  ["x", [{ pos: "symbol", glosses: ["A name for an unknown variable."], of: [], tags: ["mathematics"] }, { pos: "symbol", glosses: [], of: ["×"], tags: [] }]], ["×", [{ pos: "symbol", glosses: ["Multiplication."], of: [], tags: ["arithmetic"] }]], ["multiplication", [{ pos: "noun", glosses: ["The process of multiplying."], of: [], tags: ["arithmetic"] }]], ["multiplying", [{ pos: "verb", glosses: [], of: ["multiply"], tags: [] }]]]);
const RP = (s, line = null) => reckon(rows(s), { engines: [M], answers: P, ...(line ? { line: line.split(" ").map((form, i) => ({ id: i + 1, form, upos: "X" })) } : {}) });
test("a part of so many: a word defined as so many for every so many, in the asker's language or through one word of English; a set of so many is no part", async () => {
  assert.equal((await RP("What/PRON is/AUX 15/NUM percent/NOUN of/ADP 240/NUM")).value, "36");
  assert.equal((await RP("15/NUM Prozent/NOUN von/ADP 240/NUM")).value, "36");
  assert.equal((await RP("What/PRON is/AUX 10/NUM plus/CCONJ 15/NUM percent/NOUN of/ADP 240/NUM")).value, "46");
  assert.equal((await RP("What/PRON is/AUX 2/NUM dozen/NOUN of/ADP 5/NUM")).gap, "word_names_no_operation");
});
test("a letter written for a sign is the sign only between two figures", async () => {
  const seg = (s) => reckon(s.split(" ").map((form, i) => ({ id: i + 1, form, lemma: form, upos: /\d/.test(form) ? "NUM" : "SYM", feats: [], karaka: null })), { engines: [M], answers: P, line: s.split(" ").map((form, i) => ({ id: i + 1, form, upos: "X" })) }); // regex-ok: a figure, in a test
  assert.equal((await seg("12 x 5")).value, "60"); assert.notEqual((await seg("x 5")).value, "5");
});
test("a sum in another language: its word is looked up there, the words of its definition in the giver's English", async () => {
  const own = new Map([["prozent", [{ pos: "noun", glosses: ["percent"], of: [], tags: [] }]], ["mal", [{ pos: "adv", glosses: ["times indicating multiplication of two numbers"], of: [], tags: ["mathematics"] }]]]), say = (s) => reckon(rows(s), { engines: [M], answers: own, english: P });
  assert.equal((await say("15/NUM Prozent/NOUN von/ADP 240/NUM")).value, "36"); assert.equal((await say("12/NUM mal/ADV 5/NUM")).value, "60");
});
