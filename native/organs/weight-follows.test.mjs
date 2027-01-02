// weight-answers.test.mjs — an answer settled from what was told weighs what its tellings' givers give it (weight.mjs). With a giver on the tellings every answer is the one it always was; with the giver
// taken off them the answer is an even draw over the candidates and says so (`weightless`). The records are written by hand as the reader gives them; no reader is run. Run: node --test native/organs/weight-answers.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict"; import { answer } from "./follows.mjs";
const needs = { skip: process.env.PHAROS_LIB ? false : "PHAROS_LIB was not given" };
const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, markers: [], feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const IS = (key) => ({ key: `c${key}`, lemma: "be", upos: "AUX", rel: "cop", attachedTo: key, feats: [{ name: "Tense", value: "Pres" }, { name: "VerbForm", value: "Fin" }] }), EVERY = (key) => ({ key: `d${key}`, lemma: "every", upos: "DET", rel: "det", attachedTo: key, feats: [{ name: "PronType", value: "Tot" }] });
/** "<whom> is <what>", "every <whom> is <what>", "who is <what>?" */
const says = (what, whom, { every = false, who = false, noun = false } = {}) => ({ nodes: [n("p", what, noun ? "NOUN" : "ADJ"), who ? n("s", "who", "PRON", { PronType: "Int" }) : n("s", whom, every ? "NOUN" : "PROPN", { Number: "Sing" })], markers: [IS("p"), ...(every ? [EVERY("s")] : [])], arcs: [{ from: null, to: "p", rel: "root" }, { from: "p", to: "s", rel: "nsubj", karaka: "kartṛ" }] });
const arc = (from, to, rel, karaka = null) => ({ from, to, rel, ...(karaka ? { karaka } : {}) });
/** "<who> has <count> <thing>s", and "how many <thing>s does <who> have?" */
const has = (who, count, thing) => ({ nodes: [n("a", who, "PROPN"), n("b", "have", "VERB"), n("c", count, "NUM"), n("d", thing, "NOUN")], arcs: [arc("b", "a", "nsubj", "kartṛ"), arc(null, "b", "root"), arc("d", "c", "nummod"), arc("b", "d", "obj", "karman")], markers: [] });
const howMany = (thing, ...who) => ({ nodes: [n("h", "how", "ADV", { PronType: "Int" }), n("m", "many", "ADJ"), n("d", thing, "NOUN"), ...who.map((w, i) => n(`a${i}`, w, "PROPN")), n("b", "have", "VERB")], arcs: [arc("m", "h", "advmod"), arc("d", "m", "amod"), arc("b", "d", "obj", "karman"), arc("b", "a0", "nsubj", "kartṛ"), ...who.slice(1).map((_, i) => arc("a0", `a${i + 1}`, "conj", "kartṛ")), arc(null, "b", "root")], markers: [] });
/** rows "id form lemma UPOS Feat=Val|… head rel kāraka? via?" → a record as the reader gives it (open-place.test.mjs reads them the same way) */
const MARK = new Set(["case", "mark", "aux", "cop", "det", "cc", "punct"]);
function read(text) {
  const rows = text.trim().split("\n").map((l) => l.trim().split(" ").filter(Boolean)).map(([id, form, lemma, upos, feats, head, rel, karaka, via]) => ({ id: +id, key: `n${id}`, form, lemma, upos, feats: feats === "_" ? [] : feats.split("|").map((f) => { const [name, value] = f.split("="); return { name, value }; }), head: +head, rel, karaka, via }));
  const isMark = (r) => MARK.has(r.rel.split(":")[0]);
  const meaning = { nodes: rows.filter((r) => !isMark(r)).map(({ key, lemma, upos, feats }) => ({ key, lemma, upos, feats, markers: [] })), markers: rows.filter(isMark).map(({ key, lemma, upos, feats, rel, head }) => ({ key, lemma, upos, feats, rel, attachedTo: `n${head}` })),
    arcs: rows.filter((r) => !isMark(r)).map((r) => ({ from: r.head ? `n${r.head}` : null, to: r.key, rel: r.rel, ...(r.karaka ? { karaka: r.karaka, karakaVia: r.via ?? "relation" } : {}) })) };
  return { meaning, surface: { text: rows.map((r) => r.form).join(" "), keyOfId: Object.fromEntries(rows.map((r) => [r.id, r.key])), lines: rows.map((r) => [r.id, r.form, r.lemma, r.upos, "_", "_", r.head, r.rel, "_", "_"].join("\t")) } };
}
const PAST = "Mood=Ind|Tense=Past|VerbForm=Fin";
const TOOK = (who, day) => `1 ${who} ${who} PROPN Number=Sing 2 nsubj kartṛ\n2 took take VERB ${PAST} 0 root\n3 the the DET _ 4 det\n4 key key NOUN Number=Sing 2 obj karman\n5 on on ADP _ 6 case\n6 ${day} ${day} PROPN Number=Sing 2 obl kāla time`;
const WHEN = (who) => `1 When when ADV PronType=Int 2 advmod kāla\n2 took take VERB ${PAST} 0 root\n3 ${who} ${who} PROPN Number=Sing 2 nsubj kartṛ\n4 the the DET _ 5 det\n5 key key NOUN Number=Sing 2 obj karman`;
const DID = (who) => `1 Did do AUX ${PAST} 3 aux\n2 ${who} ${who} PROPN Number=Sing 3 nsubj kartṛ\n3 take take VERB VerbForm=Inf 0 root\n4 the the DET _ 5 det\n5 key key NOUN Number=Sing 3 obj karman`;

/** a log written by hand. `giver` is what every clause and observation names as its source: a name, or one of the ways of naming none */
function log(giver) {
  const all = []; let k = 0; const P = { entries: () => [...all], hasKind: () => true, weave: (_, e) => { const x = { id: `e${++k}`, of: [], ...e }; all.push(x); return x; } }, src = giver === undefined ? {} : { source: giver };
  const put = (rec, act, polarity = "affirm") => { const o = P.weave(null, { kind: "observation", addr: `obs:${k}`, body: { ...src, language: "eng", records: [{ language: "eng", ...rec }] } });
    return P.weave(null, { kind: "clause", addr: `clause:${o.id}:0:0`, body: { ...src, language: "eng", observation: o.id, record: 0, relation: "root", polarity, act, asserted: act === "statement", key: JSON.stringify([rec.meaning.nodes.map((x) => x.lemma)]), gaps: [], meaning: rec.meaning } }).id; };
  const say = (meaning, act = "statement", polarity) => put({ meaning, surface: { text: "", lines: [], keyOfId: {} } }, act, polarity), rows = (text, act = "statement") => put(read(text), act);
  return { say, rows, go: () => answer({}, { P, ...(engines ? { engines } : {}), ...(cues ? { cues } : {}) }), of: (q) => all.filter((e) => ["inference", "unanswered"].includes(e.kind) && e.body.asked === q) };
}
let engines = null, cues = null;
/** the same talk and question run afresh `times` times → the answers written, one for each run */
const runs = async (giver, talk, times) => { const out = []; for (let i = 0; i < times; i++) { const L = log(giver), q = talk(L); await L.go(); const got = L.of(q); assert.equal(got.length, 1); out.push(got[0]); } return out; };
const NONE = [undefined, "", "   ", null, 7]; // the ways a clause names no giver: the name left off, empty, blank, null, not a word at all
const GIVEN = ["asker:t", "urn:book:9"];

const yesNo = (L) => { L.say(says("dog", "Rex", { noun: true })); L.say(says("loyal", "dog", { every: true })); return L.say(says("loyal", "Rex"), "question"); };
test("a yes that follows from what was told: with a giver it is the yes it always was, every time; nothing is marked", needs, async () => {
  for (const g of GIVEN) for (const e of await runs(g, yesNo, 12)) { assert.equal(e.kind, "inference"); assert.equal(e.body.polarity, "affirm"); assert.equal(e.body.method, "deduction"); assert.equal(e.body.rests.length, 2); assert.ok(!("weightless" in e.body) && !("drawn" in e.body), "an answer with givers carries no mark"); assert.equal(e.addr.split("|")[0], "inference:affirm"); }
});
test("FALSIFIER: the same yes with no giver on the tellings is a draw between yes and no, marked weightless, and differs from run to run", needs, async () => {
  for (const g of NONE) { const got = await runs(g, yesNo, 40); for (const e of got) { assert.equal(e.kind, "inference", JSON.stringify(e.body)); assert.equal(e.body.weightless, true, `giver ${JSON.stringify(g)}`); assert.deepEqual(e.body.drawn, ["affirm", "deny"]); assert.equal(e.addr.split("|")[0], `inference:${e.body.polarity}`); }
    assert.deepEqual([...new Set(got.map((e) => e.body.polarity))].sort(), ["affirm", "deny"], `FALSIFIER: giver ${JSON.stringify(g)}: forty runs gave one answer`); } // forty even draws all alike: 2 in 2^40
});
test("a no that follows, and a question nothing settles, with and without givers: the no is drawn like the yes; what was open stays open and is never drawn", needs, async () => {
  const no = (L) => { L.say(says("dog", "Rex", { noun: true })); L.say(says("loyal", "dog", { every: true }), "statement", "deny"); /* cut as a denial (clauses.mjs settles that where it cuts) */ return L.say(says("loyal", "Rex"), "question"); };
  const open = (L) => { L.say(says("dog", "Rex", { noun: true })); return L.say(says("loyal", "Rex"), "question"); };
  for (const e of await runs("asker:t", no, 8)) { assert.equal(e.body.polarity, "deny"); assert.ok(!("weightless" in e.body)); }
  const got = await runs(undefined, no, 40); assert.ok(got.every((e) => e.body.weightless === true)); assert.deepEqual([...new Set(got.map((e) => e.body.polarity))].sort(), ["affirm", "deny"]);
  for (const g of ["asker:t", undefined, ""]) for (const e of await runs(g, open, 6)) { assert.equal(e.kind, "unanswered"); assert.equal(e.body.verdict, "open"); assert.ok(!("weightless" in e.body), "nothing was picked, so nothing was drawn"); }
});
const who = (L) => { L.say(says("dog", "Rex", { noun: true })); L.say(says("cat", "Tom", { noun: true })); L.say(says("cat", "Ann", { noun: true })); L.say(says("loyal", "dog", { every: true })); return L.say(says("loyal", null, { who: true }), "question"); };
test("who fills the place: with a giver the one of whom it follows, every time; with none, any one of those named, by chance", needs, async () => {
  for (const g of GIVEN) for (const e of await runs(g, who, 8)) { assert.equal(e.body.method, "search"); assert.deepEqual(e.body.fillers.map((f) => f.who), ["rex"]); assert.equal(e.body.fillers[0].rests.length, 2); assert.ok(!("weightless" in e.body)); }
  for (const g of [undefined, "  "]) { const got = await runs(g, who, 90), named = new Set(got.map((e) => e.body.fillers[0].who));
    for (const e of got) { assert.equal(e.body.weightless, true); assert.equal(e.body.fillers.length, 1); assert.deepEqual([...e.body.drawn].sort(), ["ann", "rex", "tom"], "drawn over every one that was tried"); }
    assert.deepEqual([...named].sort(), ["ann", "rex", "tom"], "FALSIFIER: one of those tried was never drawn in ninety runs"); } // 3 × (2/3)^90: it does not happen
});
const laidWhen = (L) => { L.rows(TOOK("Ana", "Monday")); return L.rows(WHEN("Ana"), "question"); }, laidDid = (L) => { L.rows(TOOK("Ana", "Monday")); return L.rows(DID("Ana"), "question"); };
test("a question laid on what was told (open-place.mjs): with a giver the telling answers as before; with none the yes or no is drawn, and what fills a place is marked weightless", needs, async () => {
  for (const e of await runs("asker:t", laidWhen, 6)) { assert.equal(e.body.by, "janus open-place.mjs (the question laid on what was told)"); assert.equal(e.body.fillers[0].words, "on Monday"); assert.ok(!("weightless" in e.body)); }
  for (const e of await runs(undefined, laidWhen, 6)) { assert.equal(e.body.weightless, true); assert.deepEqual(e.body.drawn, ["on Monday"], "one telling fills it: the draw is over that one, and it still says it weighs nothing"); }
  const yes = await runs("asker:t", laidDid, 8); for (const e of yes) { assert.equal(e.kind, "inference"); assert.equal(e.body.polarity, "affirm"); assert.ok(!("weightless" in e.body)); }
  for (const g of [undefined, ""]) { const got = await runs(g, laidDid, 40); assert.ok(got.every((e) => e.kind === "inference" && e.body.weightless === true), JSON.stringify(got[0].body)); assert.deepEqual([...new Set(got.map((e) => e.body.polarity))].sort(), ["affirm", "deny"], "FALSIFIER: forty runs gave one answer"); }
});
test("how many, from the numbers told: with a giver the number told and the sum; with none the number is drawn among those held and marked weightless", needs, async () => {
  const one = (L) => { L.say(has("Tom", "3", "apple")); return L.say(howMany("apple", "Tom"), "question"); };
  for (const e of await runs("asker:t", one, 6)) { assert.equal(e.body.method, "quantity"); assert.equal(e.body.value, "3"); assert.ok(!("weightless" in e.body)); }
  for (const e of await runs(undefined, one, 6)) { assert.equal(e.body.method, "quantity"); assert.equal(e.body.weightless, true); assert.deepEqual(e.body.drawn, ["3"]); }
  engines = [{ name: "adds", fns: new Map([["add", { infix: "+" }]]), evaluate: async (x) => { const v = x.split(" + ").reduce((s, y) => s + Number(y), 0); return { value: String(v), number: v }; } }];
  try { const two = (L) => { L.say(has("Tom", "3", "apple")); L.say(has("Mary", "4", "apple")); return L.say(howMany("apple", "Tom", "Mary"), "question"); };
    for (const e of await runs("asker:t", two, 6)) { assert.equal(e.body.value, "7"); assert.equal(e.body.expression, "3 + 4"); assert.ok(!("weightless" in e.body)); }
    const got = await runs(undefined, two, 90); for (const e of got) { assert.equal(e.body.weightless, true); assert.deepEqual(e.body.drawn, ["7", "3", "4"]); }
    assert.deepEqual([...new Set(got.map((e) => e.body.value))].sort(), ["3", "4", "7"], "FALSIFIER: one of the numbers held was never drawn in ninety runs");
  } finally { engines = null; }
});
test("what would be so with the told cause supposed (told-causes.mjs): with a giver the yes it always was; with none it is drawn between yes and no", needs, async () => {
  const F = (o) => Object.entries(o).map(([name, value]) => ({ name, value })), fin = F({ Tense: "Past", VerbForm: "Fin" });
  const two = (mark, [v, o], [hv, ho]) => ({ nodes: [{ key: "m", lemma: v, upos: "VERB", feats: fin }, { key: "ms", lemma: o, upos: "PROPN", feats: [] }, { key: "h", lemma: hv, upos: "VERB", feats: fin }, { key: "hs", lemma: ho, upos: "PROPN", feats: [] }], arcs: [{ from: null, to: "m", rel: "root" }, { from: "m", to: "ms", rel: "nsubj", karaka: "kartṛ" }, { from: "m", to: "h", rel: "advcl" }, { from: "h", to: "hs", rel: "nsubj", karaka: "kartṛ" }], markers: [{ key: "k", upos: "SCONJ", feats: [], attachedTo: "h", rel: "mark", lemma: mark }] });
  const talk = (L) => { L.say(two("because", ["close", "Road"], ["collapse", "Bridge"])); return L.say(two("if", ["close", "Road"], ["collapse", "Bridge"]), "question"); };
  cues = { giver: "test", connectives: new Map([["because", ["cause"]], ["if", ["condition"]]]), modals: new Map(), adverbs: new Map(), coordinators: new Map() };
  try { for (const e of await runs("asker:t", talk, 8)) { assert.equal(e.body.method, "counterfactual"); assert.equal(e.body.polarity, "affirm"); assert.ok(!("weightless" in e.body)); }
    const got = await runs(undefined, talk, 40); assert.ok(got.every((e) => e.body.method === "counterfactual" && e.body.weightless === true)); assert.deepEqual([...new Set(got.map((e) => e.body.polarity))].sort(), ["affirm", "deny"], "FALSIFIER: forty runs gave one answer");
  } finally { cues = null; }
});
test("how many after some passed on: with a giver the sum it always was; with none it is drawn between the count with what passed on and the count without", needs, async () => {
  const gave = (who, count, thing, to) => ({ nodes: [n("a", who, "PROPN"), n("b", "give", "VERB"), n("e", to, "PROPN"), n("c", count, "NUM"), n("d", thing, "NOUN")], arcs: [arc("b", "a", "nsubj", "kartṛ"), arc(null, "b", "root"), arc("b", "e", "iobj", "sampradāna"), arc("d", "c", "nummod"), arc("b", "d", "obj", "karman")], markers: [] });
  const talk = (L) => { L.say(has("Tom", "12", "apple")); L.say(gave("Tom", "5", "apple", "Mary")); return L.say(howMany("apple", "Tom"), "question"); };
  engines = [{ name: "adds", fns: new Map([["add", { infix: "+" }], ["subtract", { infix: "-" }]]), evaluate: async (x) => { const t = x.split(" "); let v = Number(t[0]); for (let i = 1; i < t.length; i += 2) v += (t[i] === "-" ? -1 : 1) * Number(t[i + 1]); return { value: String(v), number: v }; } }];
  try { for (const e of await runs("asker:t", talk, 6)) { assert.equal(e.body.method, "quantity"); assert.equal(e.body.value, "7"); assert.equal(e.body.supposes.otherwise, "12"); assert.ok(!("weightless" in e.body)); }
    const got = await runs(undefined, talk, 40); for (const e of got) { assert.equal(e.body.weightless, true); assert.deepEqual(e.body.drawn, ["7", "12"]); }
    assert.deepEqual([...new Set(got.map((e) => e.body.value))].sort(), ["12", "7"], "FALSIFIER: forty runs gave one number");
  } finally { engines = null; }
});
