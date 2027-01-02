// follows.test.mjs — what follows from told forms, by proof-search.js. Run: node --test native/organs/follows.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { follows, formOf, quantityOf, cannotStand, breaks } from "./follows.mjs";
const P = (...forms) => forms.map((form, i) => ({ id: `p${i}`, form }));
const one = (who, pred, deny = false) => ({ one: who, pred, deny }), every = (kind, pred, deny = false) => ({ every: kind, pred, deny });
test("it follows, its denial follows, or neither: and the answer rests on the fewest premises that give it", () => {
  const a = follows(P(every("man", "mortal"), one("socrates", "man"), one("plato", "man")), one("socrates", "mortal"));
  assert.equal(a.verdict, "follows"); assert.deepEqual(a.used, ["p0", "p1"]); assert.equal(a.proof.at(-1).says, "mortal @ socrates");
  assert.equal(follows(P(every("man", "mortal"), one("zeus", "mortal", true)), one("zeus", "man")).verdict, "denied");
  assert.equal(follows(P(one("socrates", "man")), one("socrates", "mortal")).verdict, "open");
  assert.equal(follows(P(every("man", "mortal"), one("socrates", "mortal")), one("socrates", "man")).verdict, "open", "affirming the consequent proves nothing");
});
test("a condition, an unless, a chain of kinds, and what is asked of every one of a kind", () => {
  assert.equal(follows(P({ when: one("it", "rain"), then: one("the ground", "wet") }, one("it", "rain")), one("the ground", "wet")).verdict, "follows");
  assert.equal(follows(P({ when: one("it", "rain"), then: one("we", "walk"), unless: true }, one("it", "rain", true)), one("we", "walk")).verdict, "follows");
  assert.equal(follows(P(every("square", "rectangle"), every("rectangle", "polygon")), every("square", "polygon")).verdict, "follows");
  assert.equal(follows(P(every("square", "rectangle")), every("rectangle", "square")).verdict, "open");
  assert.equal(follows(P({ some: "cat", pred: "black", deny: false }, every("cat", "animal")), { some: "animal", pred: "black", deny: false }).verdict, "follows");
});
test("FALSIFIER: sayings that cannot all be true are never used to prove whatever was asked; they stop only a question whose answer rests on them", () => {
  const told = P(every("bird", "fly"), one("tweety", "bird"), one("tweety", "fly", true), one("rex", "dog"), every("dog", "animal"));
  const c = follows(told, one("rex", "cat")); assert.equal(c.verdict, "open", "FALSIFIER: from a contradiction nothing is proved of anything else"); assert.deepEqual(c.apart, ["p0", "p1", "p2"]);
  for (const asked of [one("tweety", "fly"), one("tweety", "bird"), every("bird", "fly"), { who: true, pred: "fly", deny: false }]) { const r = follows(told, asked); assert.equal(r.verdict, "clash", JSON.stringify(asked)); assert.deepEqual(r.used, ["p0", "p1", "p2"]); assert.ok(r.bears); }
  const a = follows(told, one("rex", "animal")); assert.equal(a.verdict, "follows", "a question the contradiction has nothing to do with is answered"); assert.deepEqual(a.used, ["p3", "p4"]); assert.deepEqual(a.apart, ["p0", "p1", "p2"]);
  assert.deepEqual(follows(told, { who: true, pred: "animal", deny: false }).fillers.map((f) => f.who), ["rex"]);
  // the answer is the one the same tellings give with the contradiction never said
  const without = follows(P(one("rex", "dog"), every("dog", "animal")), one("rex", "animal")); assert.equal(without.verdict, a.verdict); assert.deepEqual(without.proof, a.proof);
  // a question that is drawn THROUGH one of them rests on them, though it names none of them
  const more = P(every("bird", "fly"), one("tweety", "bird"), one("tweety", "fly", true), one("polly", "bird"));
  assert.equal(follows(more, one("polly", "fly")).verdict, "clash", "polly flies only by the saying that cannot stand with the others"); assert.equal(follows(more, one("polly", "fly")).bears, "through");
  assert.equal(follows(more, one("polly", "bird")).verdict, "follows");
  // two contradictions that have nothing to do with each other: each stops only its own questions
  const two = P(one("a", "red"), one("a", "red", true), one("b", "tall"), one("c", "old"), one("c", "old", true));
  assert.equal(follows(two, one("b", "tall")).verdict, "follows"); assert.deepEqual(follows(two, one("b", "tall")).apart.sort(), ["p0", "p1", "p3", "p4"]);
  assert.equal(follows(two, one("a", "red")).verdict, "clash"); assert.equal(follows(two, one("c", "old")).verdict, "clash");
  // and it is said to rest on its own contradiction only: the other one, about something else, is not named with it
  assert.deepEqual(follows(two, one("a", "red")).used, ["p0", "p1"], "FALSIFIER: a question about one contradiction is not said to rest on another"); assert.deepEqual(follows(two, one("c", "old")).used, ["p3", "p4"]);
  assert.deepEqual(follows(two, one("b", "tall")).apart, ["p0", "p1", "p3", "p4"], "set apart, in the order they were told");
  // the same thing told twice and denied once: the question rests on all three, since whichever telling is left out the other two still cannot both hold
  assert.deepEqual(follows(P(one("a", "red"), one("a", "red", true), one("a", "red"), one("b", "tall")), one("a", "red")).used, ["p0", "p1", "p2"]);
});
test("many contradictions that have nothing to do with each other are each taken once: the work does not multiply with each one more", () => {
  // fourteen of them and one telling beside. (Taken apart again inside every try, as it was, each further one multiplied the work by about four: this would not end.)
  const fs = []; for (let i = 0; i < 14; i++) fs.push(one(`x${i}`, "red"), one(`x${i}`, "red", true)); fs.push(one("b", "tall")); const told = P(...fs);
  const b = follows(told, one("b", "tall")); assert.equal(b.verdict, "follows"); assert.deepEqual(b.used, ["p28"]); assert.deepEqual(b.apart, told.slice(0, 28).map((p) => p.id));
  const x = follows(told, one("x9", "red")); assert.equal(x.verdict, "clash"); assert.deepEqual(x.used, ["p18", "p19"]); assert.equal(x.bears, "through");
  assert.deepEqual(follows(told, { who: true, pred: "tall", deny: false }).fillers.map((f) => f.who), ["b"]);
  const w = follows(told, { who: true, pred: "red", deny: false }); assert.equal(w.verdict, "clash"); assert.deepEqual(w.used, told.slice(0, 28).map((p) => p.id), "who is red rests on every one of them");
});
test("the fewest tellings that cannot all hold are found, each set once; rules with exceptions are not such a set", () => {
  const ids = (told) => cannotStand(told).map((core) => core.map((p) => p.id));
  assert.deepEqual(ids(P(every("bird", "fly"), one("tweety", "bird"), one("rex", "dog"))), []);
  assert.deepEqual(ids(P(every("bird", "fly"), one("tweety", "bird"), one("rex", "dog"), one("tweety", "fly", true))), [["p0", "p1", "p3"]]);
  assert.deepEqual(ids(P(one("a", "red"), one("a", "red", true), one("b", "tall"), one("c", "old"), one("c", "old", true))), [["p0", "p1"], ["p3", "p4"]]);
  assert.deepEqual(ids(P({ every: "bird", pred: "fly", deny: false, generic: true }, one("tweety", "bird"), one("tweety", "fly", true))), [], "a rule and its exception is not a contradiction");
});
test("a clause's EOT meaning becomes a form by roles and features; an asking word, or a connective no table reads, is a gap", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
  const men = { nodes: [n("a", "man", "NOUN", { Number: "Plur" }), n("b", "mortal", "ADJ")], markers: [{ key: "m", lemma: "all", rel: "det", attachedTo: "a", feats: [{ name: "PronType", value: "Tot" }] }], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] };
  assert.deepEqual(formOf(men).form, { every: "man", pred: "mortal", deny: false });
  const zeus = { nodes: [n("a", "Zeus", "PROPN"), n("x", "not", "PART", { Polarity: "Neg" }), n("b", "mortal", "ADJ")], markers: [], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: "b", to: "x", rel: "advmod" }, { from: null, to: "b", rel: "root" }] };
  assert.deepEqual(formOf(zeus).form, { one: "zeus", pred: "mortal", deny: true });
  const who = { nodes: [n("a", "who", "PRON", { PronType: "Int" }), n("b", "come", "VERB")], markers: [], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] };
  assert.equal(formOf(who).form.who, true, "the asking word is the one it is said of: a place each one named can be tried in");
  const rain = { nodes: [n("i", "it", "PRON"), n("r", "rain", "VERB"), n("g", "ground", "NOUN"), n("w", "wet", "ADJ")], markers: [{ key: "m", lemma: "if", rel: "mark", attachedTo: "r", feats: [] }, { key: "d", lemma: "the", rel: "det", attachedTo: "g", feats: [{ name: "Definite", value: "Def" }] }], arcs: [{ from: "r", to: "i", rel: "nsubj", karaka: "kartṛ" }, { from: "w", to: "r", rel: "advcl", karaka: "hetu" }, { from: "w", to: "g", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "w", rel: "root" }] };
  assert.equal(formOf(rain).gap, "no_reasoning_cues");
  assert.deepEqual(formOf(rain, { cues: { connectives: new Map([["if", ["condition"]]]) } }).form, { when: { one: "it", pred: "rain", deny: false }, then: { one: "the ground", pred: "wet", deny: false }, unless: false });
  assert.equal(formOf(rain, { cues: { connectives: new Map([["if", ["temporal", "condition"]]]) } }).gap, "connective_not_a_condition", "a word with two senses is not taken as either");
  const bc = formOf(rain, { cues: { connectives: new Map([["if", ["cause"]]]) } }).form; assert.equal(bc.because, true); assert.equal(bc.all.length, 2, "a reason: both are said to be so");
});
test("N3: sayings of kinds that cannot all hold are taken as rules, and the more specific wins; where neither is, nothing follows", () => {
  const rule = (kind, pred, deny = false) => ({ every: kind, pred, deny, generic: true });
  const tweety = follows(P(rule("bird", "fly"), rule("penguin", "bird"), rule("penguin", "fly", true), one("tweety", "penguin")), one("tweety", "fly"));
  assert.equal(tweety.verdict, "denied"); assert.equal(tweety.method, "default"); assert.deepEqual(tweety.path, ["tweety", "penguin", "fly"]); assert.deepEqual(tweety.overridden, ["p0"]);
  const nixon = follows(P(rule("quaker", "pacifist"), rule("republican", "pacifist", true), one("nixon", "quaker"), one("nixon", "republican")), one("nixon", "pacifist"));
  assert.equal(nixon.verdict, "open"); assert.equal(nixon.method, "default");
  assert.equal(follows(P(every("bird", "fly"), one("tweety", "bird"), one("tweety", "fly", true)), one("tweety", "fly")).verdict, "clash", "FALSIFIER: with no saying made as a rule, a clash stays a clash");
});
test("a sum the engines settled is a premise like any other; one they did not settle proves nothing", () => {
  const cond = { when: { calc: ["k"], pred: "prime(nummod:97)", deny: false }, then: { one: "the door", pred: "open", deny: false } };
  const a = follows([...P(cond), { id: "computed:0", form: { fact: "prime(nummod:97)", holds: true } }], one("the door", "open"));
  assert.equal(a.verdict, "follows"); assert.deepEqual(a.used, ["p0", "computed:0"]);
  assert.equal(follows(P(cond), one("the door", "open")).verdict, "open");
  assert.equal(follows([...P(cond), { id: "computed:0", form: { fact: "prime(nummod:97)", holds: false } }], one("the door", "open")).verdict, "open");
});
test("puzzles: who fills the place, one of two, and an order that carries over", () => {
  const who = (pred, x = {}) => ({ who: true, pred, deny: false, ...x }), older = (a, b) => ({ one: a, pred: "old", deny: false, order: "old", than: b });
  const m = follows(P(every("man", "mortal"), one("socrates", "man"), one("zeus", "god")), who("mortal"));
  assert.equal(m.verdict, "filled"); assert.deepEqual(m.fillers.map((f) => f.who), ["socrates"]); assert.deepEqual(m.fillers[0].used, ["p0", "p1"]);
  const thief = follows(P({ any: [one("the butler", "steal"), one("the maid", "steal")] }, one("the butler", "steal", true)), who("steal"));
  assert.deepEqual(thief.fillers.map((f) => f.who), ["the maid"]);
  assert.equal(follows(P({ any: [one("the butler", "steal"), one("the maid", "steal")] }), who("steal")).verdict, "open", "FALSIFIER: one of two, with nothing more told, is neither");
  const ages = P(older("alice", "bob"), older("bob", "carol"));
  assert.equal(follows(ages, older("alice", "carol")).verdict, "follows"); assert.equal(follows(ages, older("carol", "alice")).verdict, "denied");
  assert.deepEqual(follows(ages, who("old", { order: "old", most: true })).fillers.map((f) => f.who), ["alice"]);
  assert.equal(follows(P(older("alice", "bob"), older("carol", "bob")), who("old", { order: "old", most: true })).verdict, "open", "FALSIFIER: two each older than a third: which is oldest was not told");
  assert.equal(follows(P(older("alice", "bob"), older("bob", "alice")), older("alice", "bob")).verdict, "clash");
});
test("a modal makes another claim than the bare one; only what is so can be so", () => {
  const may = { one: "tom", pred: "may: leave", bare: "leave", can: false, deny: false }, might = { one: "tom", pred: "might: leave", bare: "leave", can: true, deny: false };
  assert.equal(follows(P(may), one("tom", "leave")).verdict, "open", "FALSIFIER: 'Tom may leave' does not give 'Tom leaves'");
  assert.equal(follows(P(may), may).verdict, "follows");
  assert.equal(follows(P(one("tom", "leave")), might).verdict, "follows"); assert.equal(follows(P(one("tom", "leave")), may).verdict, "open", "'may' can also be a permission: nothing is drawn");
});
test("how many: a count told and a count asked are read from the clause's own roles", () => {
  const n = (key, lemma, upos, feats = []) => ({ key, lemma, upos, feats }), arc = (from, to, rel, karaka = null) => ({ from, to, rel, karaka });
  const has = { nodes: [n("a", "Tom", "PROPN"), n("b", "have", "VERB"), n("c", "3", "NUM"), n("d", "apple", "NOUN")], arcs: [arc("b", "a", "nsubj", "kartṛ"), arc(null, "b", "root"), arc("d", "c", "nummod"), arc("b", "d", "obj", "karman")], markers: [] };
  assert.deepEqual(quantityOf(has), { pred: "have", of: ["tom"], thing: "apple", plain: true, value: "3" });
  const ask = { nodes: [n("h", "how", "ADV", [{ name: "PronType", value: "Int" }]), n("m", "many", "ADJ"), n("d", "apple", "NOUN"), n("a", "Tom", "PROPN"), n("e", "Mary", "PROPN"), n("b", "have", "VERB")], arcs: [arc("m", "h", "advmod"), arc("d", "m", "amod"), arc("b", "d", "obj", "karman"), arc("b", "a", "nsubj", "kartṛ"), arc("a", "e", "conj", "kartṛ"), arc(null, "b", "root")], markers: [] };
  assert.deepEqual(quantityOf(ask), { pred: "have", of: ["tom", "mary"], thing: "apple", plain: true, asked: true });
  const gave = { nodes: [n("a", "Tom", "PROPN"), n("b", "give", "VERB"), n("e", "Mary", "PROPN"), n("c", "2", "NUM"), n("d", "apple", "NOUN")], arcs: [arc("b", "a", "nsubj", "kartṛ"), arc(null, "b", "root"), arc("b", "e", "iobj", "sampradāna"), arc("d", "c", "nummod"), arc("b", "d", "obj", "karman")], markers: [] };
  assert.equal(quantityOf(gave).plain, false, "a count with more to it (given to someone) is not a plain count of what one has");
});
test("a bare common noun in a clause that marks no number anywhere is read as its kind; where number is marked, a bare singular is one thing", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
  const arcs = [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }];
  assert.deepEqual(formOf({ nodes: [n("a", "犬", "NOUN"), n("b", "動物", "NOUN")], markers: [], arcs }).form, { every: "犬", pred: "動物", deny: false, generic: true });
  assert.deepEqual(formOf({ nodes: [n("a", "ポチ", "PROPN"), n("b", "犬", "NOUN")], markers: [], arcs }).form, { one: "ポチ", pred: "犬", deny: false }, "a name is one, in any language");
  assert.deepEqual(formOf({ nodes: [n("a", "dog", "NOUN", { Number: "Sing" }), n("b", "animal", "NOUN", { Number: "Sing" })], markers: [], arcs }).form, { one: "dog", pred: "animal", deny: false });
});
test("a proof shows the lines it rests on and no others, and each line cites lines that are there", () => {
  const older = (a, b) => ({ one: a, pred: "old", deny: false, order: "old", than: b });
  const a = follows(P(older("ann", "bob"), older("bob", "cy"), older("cy", "dee"), { if: [{ one: "it", pred: "rain", deny: false }], then: { one: "street", pred: "wet", deny: false } }), older("ann", "cy"));
  assert.equal(a.verdict, "follows");
  assert.ok(a.proof.length < 12, `the ways the order goes for pairs never drawn on are left out (${a.proof.length} lines)`);
  a.proof.forEach((l, i) => l.from.flat().forEach((r) => assert.ok(Number.isInteger(r) && r >= 1 && r <= i, `line ${i + 1} cites an earlier line`)));
  assert.ok(a.proof.slice(0, -1).every((l, i) => a.proof.some((m) => m.from.flat().includes(i + 1) || m.from.some((r) => Array.isArray(r) && r[0] <= i + 1 && i + 1 <= r[1]))), "every line but the last is drawn on");
});
test("the oldest is asked among those the order was told of, whoever else was named in the talk", () => {
  const older = (a, b) => ({ one: a, pred: "old", deny: false, order: "old", than: b }), who = { who: true, pred: "old", deny: false, order: "old", most: true };
  const a = follows(P(older("ann", "bob"), older("bob", "cy"), one("dee", "tired"), one("street", "wet")), who);
  assert.deepEqual(a.fillers.map((f) => f.who), ["ann"]);
  assert.equal(follows(P(older("ann", "bob"), older("cy", "bob"), one("dee", "tired")), who).verdict, "open", "FALSIFIER: two each older than a third stays open");
});
test("a clash among rules with exceptions does not stop a question it has nothing to do with", () => {
  const rule = (kind, pred, deny = false) => ({ every: kind, pred, deny, generic: true });
  const birds = P(rule("bird", "fly"), every("penguin", "fly", true), every("penguin", "bird"), one("opus", "penguin"), every("poet", "dreamer"), one("lena", "poet"), { when: one("door", "locked"), then: one("cat", "inside") }, one("door", "locked"));
  const a = follows(birds, one("cat", "inside")); assert.equal(a.verdict, "follows"); assert.deepEqual([...a.used].sort(), ["p6", "p7"]); assert.deepEqual(a.setAside, ["p0"]);
  assert.equal(follows(birds, one("lena", "dreamer")).verdict, "follows");
  assert.deepEqual(follows(birds, { who: true, pred: "dreamer", deny: false }).fillers.map((f) => f.who), ["lena"]);
  const o = follows(birds, one("opus", "fly")); assert.equal(o.verdict, "denied", "the question the clash is about: the saying with no exceptions stands, the rule gives way");
  assert.ok(o.method === "default" || o.setAside?.includes("p0"));
  assert.equal(follows(P(one("a", "red"), one("a", "red", true), one("b", "tall")), one("a", "red")).verdict, "clash", "FALSIFIER: sayings that flatly contradict, none of them a rule, are still a clash for what rests on them");
  assert.equal(follows(P(one("a", "red"), one("a", "red", true), one("b", "tall")), one("b", "tall")).verdict, "follows", "and do not stop what does not");
});
test("one or another said of one, and one of them denied: the other follows; a denied or is neither", () => {
  const or = { any: [one("sam", "baker"), one("sam", "singer")], joined: "said" };
  assert.equal(follows(P(or, one("sam", "baker", true)), one("sam", "singer")).verdict, "follows");
  assert.equal(follows(P(or), one("sam", "singer")).verdict, "open", "FALSIFIER: the or alone settles neither half");
  assert.equal(follows(P({ all: [one("sam", "baker", true), one("sam", "singer", true)], joined: "said" }), one("sam", "singer")).verdict, "denied");
});
test("what a thing named was said to be: the asking word read as what is said, tried only when no one named fills the place", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) }), cop = (to) => ({ key: "c", lemma: "be", upos: "AUX", rel: "cop", attachedTo: to, feats: [] });
  // "What is my name?" — the name is the head, the asking word in the place of the one it is said of
  const q = { nodes: [n("w", "what", "PRON", { PronType: "Int" }), n("m", "my", "PRON", { Person: "1" }), n("a", "name", "NOUN")], markers: [cop("a")], arcs: [{ from: "a", to: "w", rel: "nsubj", karaka: "kartṛ" }, { from: "a", to: "m", rel: "nmod:poss" }, { from: null, to: "a", rel: "root" }] };
  const f = formOf(q).form; assert.equal(f.who, true); assert.equal(f.ofOne, "name(nmod:my)");
  const told = P({ one: "name(nmod:my)", pred: "sam", deny: false }, { one: "biscuit", pred: "dog", deny: false });
  const r = follows(told, f); assert.equal(r.verdict, "filled"); assert.equal(r.place, "said"); assert.deepEqual(r.fillers, [{ who: "sam", used: ["p0"] }]);
  // the reader's other parse: the asking word is the head ("What is Biscuit?")
  const q2 = { nodes: [n("w", "what", "PRON", { PronType: "Int" }), n("b", "Biscuit", "PROPN")], markers: [cop("w")], arcs: [{ from: "w", to: "b", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "w", rel: "root" }] };
  const r2 = follows(told, formOf(q2).form); assert.equal(r2.verdict, "filled"); assert.deepEqual(r2.fillers.map((x) => x.who), ["dog"]);
  // FALSIFIERS: nothing told of that very thing stays open; a denial fills nothing; a doing asked about ("who came?") never takes this reading
  assert.equal(follows(P({ one: "name(nmod:your)", pred: "sam", deny: false }), f).verdict, "open");
  assert.equal(follows(P({ one: "name(nmod:my)", pred: "sam", deny: true }), f).verdict, "open");
  const who = { nodes: [n("a", "who", "PRON", { PronType: "Int" }), n("b", "come", "VERB")], markers: [], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] };
  assert.equal(formOf(who).form.ofOne, undefined);
  // the first reading still wins where it fills: "Who is mortal?" is answered by the one named, not by what was said of "mortal"
  const q3 = { nodes: [n("w", "who", "PRON", { PronType: "Int" }), n("a", "man", "NOUN")], markers: [cop("a")], arcs: [{ from: "a", to: "w", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "a", rel: "root" }] };
  const r3 = follows(P({ one: "socrates", pred: "man", deny: false }, { one: "man", pred: "odd", deny: false }), formOf(q3).form); assert.equal(r3.place, undefined); assert.deepEqual(r3.fillers.map((x) => x.who), ["socrates"]);
});
test("round 2: an asking adverb hung on a thing named asks what was said of that very thing (\"when is my birthday?\")", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
  const q = { nodes: [n("w", "when", "ADV", { PronType: "Int" }), n("m", "my", "PRON", { Person: "1", PronType: "Prs" }), n("b", "birthday", "NOUN")], markers: [{ key: "c", attachedTo: "b", upos: "AUX", rel: "cop", lemma: "be" }], arcs: [{ from: "b", to: "w", rel: "advmod", karaka: "kāla" }, { from: "b", to: "m", rel: "nmod:poss" }, { from: null, to: "b", rel: "root" }] };
  const f = formOf(q).form; assert.equal(f.saidOnly, true); assert.equal(f.ofOne, "birthday(nmod:my)");
  const r = follows(P({ one: "birthday(nmod:my)", pred: "march", deny: false }), f); assert.equal(r.place, "said"); assert.deepEqual(r.fillers.map((x) => x.who), ["march"]);
  // FALSIFIER: with a doing in it ("when did Tom leave?") it is still a place this organ does not fill
  const q2 = { nodes: [n("w", "when", "ADV", { PronType: "Int" }), n("t", "tom", "PROPN"), n("l", "leave", "VERB")], markers: [], arcs: [{ from: "l", to: "w", rel: "advmod" }, { from: "l", to: "t", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "l", rel: "root" }] };
  assert.equal(formOf(q2).gap, "asks_what_fills_a_place");
});

// ON THE LOG: whether what one asker told can all be true is kept there, looked at again only when what they told has changed. The records are made by hand; needs PHAROS_LIB.
const LOG = process.env.PHAROS_LIB ? await import(process.env.PHAROS_LIB) : null, needsLog = { skip: LOG ? false : "PHAROS_LIB was not given" };
test("told_together: a contradiction is written when it is first told, not again for the same claims, and is gone when a telling is taken back", needsLog, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { segment } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-together-")), k = LOG.open("reading", { dir, writer: "khora" }), j = () => LOG.open("reading", { dir, writer: "janus" });
  LOG.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } }); LOG.weave(j(), { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
  const F = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
  const says = (who, does, deny = false) => ({ language: "eng", surface: { text: `${who} ${deny ? "not " : ""}${does}`, keyOfId: { 1: "n1", 2: "n2", 3: "x1" }, lines: [`1\t${who}`, `2\t${does}`] },
    meaning: { nodes: [{ key: "n2", lemma: does, upos: "VERB", markers: deny ? ["x1"] : [], feats: F({ VerbForm: "Fin", Mood: "Ind", Tense: "Pres" }) }, { key: "n1", lemma: who, upos: "PROPN", markers: [], feats: [] }],
      markers: deny ? [{ key: "x1", attachedTo: "n2", rel: "advmod", lemma: "not", upos: "PART", feats: F({ Polarity: "Neg" }) }] : [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] } });
  let n = 0; const tell = (source, rec) => LOG.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n++}`, body: { source, act: "statement", language: "eng", records: [rec], gaps: [] } });
  const look = async () => { segment(j()); await answer(j(), { P: LOG }); return LOG.entries(j()).filter((e) => e.kind === "told_together"); };
  tell("a", says("rex", "bark")); tell("a", says("tom", "sleep")); tell("b", says("rex", "bark", true));
  let T = await look(); assert.deepEqual(T.map((e) => [e.body.source, e.body.stands]), [["a", true], ["b", true]], "what another asker told is no part of it");
  const second = tell("a", says("rex", "bark", true)); T = await look(); const first = T.at(-1);
  assert.equal(first.body.stands, false); assert.equal(first.body.clash.length, 1); assert.equal(first.body.clash[0].length, 2); assert.equal(first.body.found.length, 1);
  assert.equal(LOG.entries(j()).find((e) => e.id === first.body.found[0].completed).body.observation, second.id, "the telling that completed it is named");
  assert.equal((await look()).length, T.length, "nothing new told: nothing written");
  tell("a", says("rex", "bark", true)); T = await look(); assert.equal(T.at(-1).body.stands, false); assert.deepEqual(T.at(-1).body.found, [], "the same claim told again is no new contradiction");
  for (const o of LOG.entries(j()).filter((e) => e.kind === "observation" && e.body.source === "a" && e.body.records[0].surface.text === "rex not bark")) LOG.weave(k, { cell: "NUL·Figure", kind: "retract", addr: `retract:${o.id}`, body: null, of: [o.id] });
  T = await look(); assert.equal(T.at(-1).body.stands, true, "taken back: what is left can all be true"); assert.deepEqual(T.at(-1).body.clash, []);
});

// THE KINDS OF QUESTION WIRED IN ON 2026-12-25. Meanings are made by hand in the shapes the reader gave for real sayings; words are fixtures.
const W = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] }), M_ = (attachedTo, lemma, rel, upos, feats = {}) => ({ key: `${attachedTo}~${lemma}`, attachedTo, lemma, rel, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const Arc = (from, to, rel, karaka = null) => ({ from, to, rel, karaka, panini: karaka }), CUES = { giver: "candidate", connectives: new Map([["if", ["condition"]], ["because", ["cause"]], ["porque", ["cause", "temporal", "contrast"]], ["whether", ["alternative"]], ["when", ["temporal", "condition"]]]), coordinators: new Map([["and", ["conjunction"]], ["or", ["disjunction"]]]), quantifiers: new Map([["most", ["MOST"]], ["exactly", ["EXACTLY"]], ["few", ["FEW"]]]), attitudes: new Map([["know", ["knowledge"]], ["say", ["report"]]]) };
const doing = (who, verb, more = {}) => ({ nodes: [W("v", verb, "VERB", { Tense: "Past", Mood: "Ind", VerbForm: "Fin" }), W("a", who, "PROPN"), ...(more.nodes ?? [])], markers: more.markers ?? [], arcs: [Arc(null, "v", "root"), Arc("v", "a", "nsubj", "kartṛ"), ...(more.arcs ?? [])] });
const F_ = (m, x = {}) => formOf(m, { cues: CUES, ...x });
test("no word that changes what is said is left out: another place, another time, whether, or, a denial inside", () => {
  const place = (w) => doing("omar", "sleep", { nodes: [W("t", "table", "NOUN")], markers: [M_("t", w, "case", "ADP")], arcs: [Arc("v", "t", "obl", "adhikaraṇa")] });
  const differ = (a, b, why) => assert.equal(follows(P(F_(a).form), F_(b).form).verdict, "open", why), same = (a) => assert.equal(follows(P(F_(a).form), F_(a).form).verdict, "follows");
  differ(place("on"), place("under"), "FALSIFIER: on the table is not under it"); same(place("on"));
  const know = (mark, deny) => doing("mina", "know", { nodes: [W("l", "leave", "VERB", { VerbForm: "Fin" }), W("o", "omar", "PROPN")], markers: [M_("l", mark, "mark", "SCONJ"), ...(deny ? [M_("l", "not", "advmod", "PART", { Polarity: "Neg" })] : [])], arcs: [Arc("v", "l", "ccomp", "karman"), Arc("l", "o", "nsubj", "kartṛ")] });
  differ(know("whether"), know("that"), "FALSIFIER: to know whether is not to know that"); differ(know("that", true), know("that"), "FALSIFIER: a denial inside what is known"); same(know("that"));
  const two = (w) => doing("omar", "see", { nodes: [W("d", "dog", "NOUN"), W("c", "cat", "NOUN")], markers: [M_("c", w, "cc", "CCONJ")], arcs: [Arc("v", "d", "obj", "karman"), Arc("d", "c", "conj", "karman")] });
  differ(two("or"), two("and"), "FALSIFIER: a dog or a cat is not both");
  // a core role's own case word says only the role
  const obj = (mk) => doing("omar", "see", { nodes: [W("d", "dog", "NOUN")], markers: mk ? [M_("d", "a", "case", "ADP")] : [], arcs: [Arc("v", "d", "obj", "karman")] }); assert.equal(follows(P(F_(obj(true)).form), F_(obj(false)).form).verdict, "follows");
});
test("a joining word the reader gave another class or relation stays in the claim, so the bare claim does not follow (Indonesian kecuali, Chinese 如果, Russian если)", () => {
  const bare = F_(doing("omar", "come")).form, odd = [["ADP", "case", "obl", "kecuali"], ["ADP", "case", "obl", "如果"]].map(([u, r, rel, w]) => doing("omar", "come", { nodes: [W("r", "rain", "NOUN")], markers: [M_("r", w, r, u)], arcs: [Arc("v", "r", rel)] }));
  odd.push(doing("omar", "come", { nodes: [W("f", "fall", "VERB"), W("r", "rain", "NOUN")], markers: [M_("f", "если", "mark", "SCONJ")], arcs: [Arc("v", "f", "ccomp", "karman"), Arc("f", "r", "nsubj", "kartṛ")] }));
  for (const m of odd) { const f = F_(m); assert.equal(f.gap ?? follows(P(f.form), bare).verdict, "open"); }
});
test("a rule does not give that every one does", () => {
  const birds = { every: "bird", pred: "fly", deny: false, generic: true }; assert.equal(follows(P(birds), every("bird", "fly")).gap, "said_only_as_a_rule", "FALSIFIER"); assert.equal(follows(P(birds), birds).verdict, "follows"); assert.equal(follows(P(every("bird", "fly")), every("bird", "fly")).verdict, "follows");
});
test("this is not that, and a determiner the reader could not read is not dropped", () => {
  const box = (w, feats) => ({ nodes: [W("v", "red", "ADJ"), W("s", "box", "NOUN", { Number: "Sing" })], markers: w ? [M_("s", w, "det", "DET", feats)] : [], arcs: [Arc(null, "v", "root"), Arc("v", "s", "nsubj", "kartṛ")] }), dem = { PronType: "Dem" }, v = (a, b) => follows(P(F_(a).form), F_(b).form).verdict;
  assert.equal(v(box("this", dem), box("that", dem)), "open", "FALSIFIER"); assert.equal(v(box("this", dem), box("this", dem)), "follows"); assert.equal(v(box(null), box("每个", {})), "open", "FALSIFIER: one is not each");
});
test("TENSE: what was so is not thereby so now, nor the other way; a language that marks none is read as before", () => {
  const n = (key, lemma, upos) => ({ key, lemma, upos, feats: [], markers: [] });
  const is = (who, tense) => ({ nodes: [n("a", who, "PROPN"), n("b", "nurse", "NOUN")], markers: [{ key: "c", lemma: "be", upos: "AUX", rel: "cop", attachedTo: "b", feats: tense ? [{ name: "Tense", value: tense }] : [] }], arcs: [{ from: "b", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: null, to: "b", rel: "root" }] });
  const f = (m) => formOf(m).form, ask = (told, asked) => follows(P(f(told)), f(asked)).verdict;
  assert.equal(ask(is("Lena", "Past"), is("Lena", "Pres")), "open", "FALSIFIER: Lena was a nurse does not say she is one");
  assert.equal(ask(is("Lena", "Pres"), is("Lena", "Past")), "open");
  assert.equal(ask(is("Lena", "Past"), is("Lena", "Past")), "follows");
  assert.equal(ask(is("Lena", "Pres"), is("Lena", "Pres")), "follows");
  assert.equal(ask(is("Lena", null), is("Lena", null)), "follows");
  const onSubject = is("Lena", "Past"); onSubject.markers[0].attachedTo = "a"; // "Was Lena a nurse?" as the reader gives it
  assert.equal(ask(is("Lena", "Past"), onSubject), "follows"); assert.equal(ask(is("Lena", "Pres"), onSubject), "open");
  const kind = { every: "nurse", pred: "kind", deny: false };
  assert.equal(follows(P(kind, f(is("Lena", "Pres"))), { one: "lena", pred: "kind", deny: false }).verdict, "follows");
  assert.equal(follows(P(kind, f(is("Lena", "Past"))), { one: "lena", pred: "kind", deny: false }).verdict, "open", "a rule of nurses now says nothing of one who was a nurse");
});
test("who did it somewhere did it: a plainer saying follows from a fuller one, never the other way, and not where leaving out claims more", () => {
  const n = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) }), the = (to, feats = { Definite: "Def" }) => ({ key: `d${to}`, lemma: "the", rel: "det", attachedTo: to, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
  const arc = (from, to, rel, karaka = null) => ({ from, to, rel, karaka }), sell = (extra = [], arcs = [], marks = [], verb = "sell") => ({ nodes: [n("v", verb, "VERB"), n("f", "farmer", "NOUN"), n("c", "corn", "NOUN"), ...extra], markers: [the("f"), ...marks], arcs: [arc(null, "v", "root"), arc("v", "f", "nsubj", "kartṛ"), arc("v", "c", "obj", "karman"), ...arcs] });
  const market = [n("m", "market", "NOUN")], onCorn = sell(market, [arc("c", "m", "nmod", "adhikaraṇa")]), onVerb = sell(market, [arc("v", "m", "obl", "adhikaraṇa")]), plain = sell(), ask = (told, asked, polarity = "affirm") => { const t = formOf(told, { polarity }), q = formOf(asked); return follows([{ id: "p", ...t }], q.form, q.less).verdict; };
  assert.equal(ask(onCorn, plain), "follows", "wherever the reader hangs the place"); assert.equal(ask(onVerb, plain), "follows"); assert.equal(ask(plain, onVerb), "open", "nobody said where");
  assert.equal(ask(plain, onVerb, "deny"), "denied", "who did not sell it did not sell it there"); assert.equal(ask(onVerb, plain, "deny"), "open", "they may have sold it elsewhere");
  assert.equal(ask(sell(market, [arc("c", "m", "nmod", "adhikaraṇa")], [the("c", { PronType: "Tot" })]), plain), "open", "every ... at the market is not every one");
  assert.equal(ask(sell([...market, n("t", "tall", "ADJ", { Degree: "Sup" })], [arc("c", "m", "nmod"), arc("c", "t", "amod")]), sell([n("t", "tall", "ADJ", { Degree: "Sup" })], [arc("c", "t", "amod")])), "open", "the tallest there is not the tallest");
  assert.equal(ask(sell([n("r", "red", "ADJ")], [arc("c", "r", "amod")]), plain), "open", "a describing word is never left out");
  const refuse = (more, arcs) => ({ nodes: [n("v", "refuse", "VERB"), n("f", "farmer", "NOUN"), n("s", "sell", "VERB"), ...more], markers: [the("f")], arcs: [arc(null, "v", "root"), arc("v", "f", "nsubj", "kartṛ"), arc("v", "s", "xcomp"), ...arcs] });
  assert.equal(ask(refuse(market, [arc("s", "m", "obl")]), refuse([], [])), "open", "who refused to sell there may sell");
});
test("a question its own talk leaves open is asked of the talk Penelope takes it for, and of no other; her belief is named and rested on", needsLog, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { segment } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-carried-")), k = LOG.open("reading", { dir, writer: "khora" }), j = () => LOG.open("reading", { dir, writer: "janus" }), p = LOG.open("reading", { dir, writer: "penelope" });
  LOG.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } }); LOG.weave(j(), { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } }); LOG.weave(p, { cell: "DEF·Figure", kind: "kind", addr: "kind:penelope.same_talk", body: { name: "penelope.same_talk", cell: "SYN·Figure" } });
  const F = (o) => Object.entries(o).map(([name, value]) => ({ name, value }));
  const says = (who, does) => ({ language: "eng", surface: { text: `${who} ${does}`, keyOfId: { 1: "n1", 2: "n2" }, lines: [`1\t${who}`, `2\t${does}`] },
    meaning: { nodes: [{ key: "n2", lemma: does, upos: "VERB", markers: [], feats: F({ VerbForm: "Fin", Mood: "Ind", Tense: "Pres" }) }, { key: "n1", lemma: who, upos: "PROPN", markers: [], feats: [] }], markers: [], arcs: [{ from: null, to: "n2", rel: "root" }, { from: "n2", to: "n1", rel: "nsubj", panini: "kartṛ", karaka: "kartṛ" }] } });
  let n = 0; const say = (source, rec, act = "statement") => LOG.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n++}`, body: { source, act, language: "eng", records: [rec], gaps: [] } });
  const takes = (source, also) => LOG.weave(p, { cell: "SYN·Figure", kind: "penelope.same_talk", addr: `same_talk:${source}:${n++}`, body: { saying: `s${n}`, source, whose: "ann", takes: also.length ? { bits: 3 } : null, also, recalls: null } });
  const look = async (source) => { segment(j()); await answer(j(), { P: LOG }); return LOG.entries(j()).findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.source === source); };
  const told = say("a", says("rex", "bark")); say("c", says("rex", "sleep"));
  say("e", says("rex", "bark"), "question"); assert.equal((await look("e")).kind, "unanswered", "no belief that it is an earlier talk: its own talk alone, and that leaves it open");
  const belief = takes("b", ["a"]); say("b", says("rex", "bark"), "question"); const got = await look("b");
  assert.equal(got.kind, "inference"); assert.equal(got.body.polarity, "affirm"); assert.deepEqual(got.body.carried, { from: ["a"], belief: belief.id }); assert.ok(got.of.includes(belief.id), "it rests on her belief");
  assert.equal(LOG.entries(j()).find((e) => e.id === got.body.rests[0]).body.observation, told.id, "and on the telling of that talk");
  takes("d", ["a"]); say("d", says("rex", "sleep"), "question"); assert.equal((await look("d")).kind, "unanswered", "FALSIFIER: a talk she does not take it for is not asked, though it would settle it");
  takes("f", []); say("f", says("rex", "bark"), "question"); assert.equal((await look("f")).kind, "unanswered", "taken for no earlier talk");
});

import { movedOf, remainsAsked } from "./follows.mjs";
{ const f = (s) => s.split("|").filter(Boolean).map((x) => ({ name: x.split("=")[0], value: x.split("=")[1] })), n = (key, lemma, upos, feats = "") => ({ key, lemma, upos, feats: f(feats) }), a = (from, to, rel, karaka = null) => ({ from, to, rel, karaka });
  const pass = (verb, who, whom, slot, hangs = "v", tense = "Pres") => ({ nodes: [n("s", who, "PROPN"), n("v", verb, "VERB", `Tense=${tense}`), n("o", "apple", "NOUN"), n("c", "5", "NUM"), n("w", whom, "PROPN")], markers: [], arcs: [a(null, "v", "root"), a("v", "s", "nsubj", "kartṛ"), a("v", "o", "obj", "karman"), a("o", "c", "nummod"), a(hangs, "w", "obl", slot)] });
  test("so many of a thing pass from one to another by the slots: to the one meant, or from the one they come from, wherever the reader hung that one", () => {
    assert.deepEqual(movedOf(pass("give", "Tom", "Mary", "sampradāna")), { thing: "apple", value: "5", from: "tom", to: "mary" });
    assert.deepEqual(movedOf(pass("take", "Mary", "Tom", "apādāna")), { thing: "apple", value: "5", from: "tom", to: "mary" });
    assert.deepEqual(movedOf(pass("take", "Mary", "Tom", "apādāna", "o")), { thing: "apple", value: "5", from: "tom", to: "mary" });
    assert.equal(movedOf(pass("give", "Tom", "Mary", "sampradāna", "v", "Fut")), null, "not yet given"); assert.equal(movedOf(pass("eat", "Tom", "park", "adhikaraṇa")), null, "neither slot: which way it went is not known");
  });
  test("how many are left: only of a word defined as remaining", () => {
    const q = (w) => ({ nodes: [n("h", "how", "ADV", "PronType=Int"), n("m", "many", "ADJ"), n("o", "apple", "NOUN"), n("v", w, "VERB")], markers: [], arcs: [a(null, "v", "root"), a("v", "o", "nsubj:pass", "karman"), a("o", "m", "amod"), a("m", "h", "advmod")] }), D = new Map([["left", [{ pos: "adj", glosses: ["leftover, remaining"], of: [] }]], ["remaining", [{ pos: "verb", glosses: [], of: ["remain"] }]], ["quedar", [{ pos: "verb", glosses: ["to be left; to remain"], of: [] }]], ["to", [{ pos: "particle", glosses: ["…"], of: [] }]], ["eaten", [{ pos: "verb", glosses: ["consumed"], of: [] }]]]);
    assert.deepEqual(remainsAsked(q("left"), { answers: D }), { thing: "apple" }); assert.deepEqual(remainsAsked(q("quedar"), { answers: D }), { thing: "apple" }); assert.equal(remainsAsked(q("eaten"), { answers: D }), null); assert.equal(quantityOf(q("left")), null, "one word is not both the one who has and the thing had");
  }); }
test("each of several said to be one thing or another is never heard as the first of the two", () => {
  const n = (key, lemma, upos) => ({ key, lemma, upos, feats: [] }), cc = (to, lemma) => ({ key: `c${to}`, lemma, upos: "CCONJ", feats: [], rel: "cc", attachedTo: to }), m = (word) => ({ nodes: [n("a", "Ann", "PROPN"), n("b", "Bob", "PROPN"), n("k", "knight", "NOUN"), n("v", "knave", "NOUN")], markers: [cc("b", "and"), cc("v", word)], arcs: [{ from: null, to: "k", rel: "root" }, { from: "k", to: "a", rel: "nsubj", karaka: "kartṛ" }, { from: "a", to: "b", rel: "conj", karaka: "kartṛ" }, { from: "k", to: "v", rel: "conj" }] }), cues = { coordinators: new Map([["and", ["conjunction"]], ["or", ["disjunction"]]]), connectives: new Map() };
  assert.equal(formOf(m("or"), { cues }).gap, "several_things_said_of_several"); assert.equal(formOf(m("and"), { cues }).form?.all?.length, 4);
});

test("the words that only make it a question say nothing to be accounted for, and no other word is let off", async () => {
  const { whetherWords } = await import("./follows.mjs"), n = (key, lemma, upos, feats = []) => ({ key, lemma, upos, feats });
  const m = { nodes: [n("n1", "est-ce que", "PART", [{ name: "PartType", value: "Int" }]), n("n2", "ce", "PART"), n("n3", "que", "PART"), n("n4", "Lena", "PROPN"), n("n5", "dormir", "VERB")], arcs: [{ from: "n5", to: "n1" }, { from: "n1", to: "n2" }, { from: "n1", to: "n3" }, { from: "n5", to: "n4" }, { from: null, to: "n5" }] };
  assert.deepEqual([...whetherWords(m)].sort(), ["n1", "n2", "n3"]); assert.equal(whetherWords({ nodes: [n("n1", "ne", "PART")], arcs: [] }).size, 0);
});

test("what is told as so against what is told must be is a wrong, found by the search that finds a contradiction; the demand is no fact and contradicts nothing", () => {
  const must = (pred, forbids, more = {}) => ({ one: "everyone", pred: `may: ${pred}`, bare: pred, demand: { pred, forbids, everyone: true, by: "may", ...more } }), did = (who, pred, deny = false) => ({ one: who, pred, deny });
  const ban = P(must("paint(karman:bridge)", true), did("ann", "paint(karman:bridge)"), did("tom", "paint(karman:fence)"));
  assert.deepEqual(breaks(ban), [{ demand: "p0", by: ["p1"] }], "Ann did what nobody may; Tom painted something else"); assert.deepEqual(cannotStand(ban), [], "the ban and the deed can both be told: it is a wrong, not a contradiction");
  assert.deepEqual(breaks(P(must("paint(karman:bridge)", true), did("ann", "paint(karman:bridge)", true))), [], "who did not do it broke nothing");
  assert.deepEqual(breaks(P(must("return(karman:book)", false), did("ivo", "return(karman:book)", true), did("mara", "return(karman:book)"))), [{ demand: "p0", by: ["p1"] }], "what everyone must do, and one did not");
  assert.deepEqual(breaks(P(must("ring(karman:bell,obl:at night)", true), did("tom", "ring(karman:bell,obl:at noon)"))), [], "at noon is not at night");
  assert.deepEqual(breaks(P(must("paint(karman:bridge)", true), { one: "ann", pred: "past: paint(karman:bridge)", time: "past: ", deny: false })), [{ demand: "p0", by: ["p1"] }], "what must not be done is asked of a doing whenever it is told of: done in the past is done");
  const both2 = P({ one: "one", pred: "shall: hold(in slavery)", bare: "hold(in slavery)", deny: true, demand: { preds: ["hold(in slavery)", "hold(in servitude)"], forbids: true, everyone: true, by: "shall" } }, did("ann", "hold(in servitude)"), did("tom", "hold(in honour)"));
  assert.deepEqual(breaks(both2), [{ demand: "p0", by: ["p1"] }], "neither of two things joined under one demand may be done"); assert.deepEqual(cannotStand(both2).broken, breaks(both2), "it is the one search's own finding");
  assert.deepEqual(breaks(P(must("climb(karman:tower)", true), { some: "past: boy(nummod:two)", pred: "past: climb(karman:tower)", time: "past: ", deny: false })), [{ demand: "p0", by: ["p1"] }], "some who did it, though nobody is named");
  const kind = P({ every: "child", pred: "shall: work", bare: "work", deny: true, demand: { pred: "work", forbids: true, every: "child", by: "shall" } }, did("lena", "child"), did("lena", "work"), did("otto", "work"));
  assert.deepEqual(breaks(kind), [{ demand: "p0", by: ["p1", "p2"] }], "of a kind: only who is told to be of it");
  const both = P(must("paint(karman:bridge)", true), did("ann", "paint(karman:bridge)"), did("ann", "paint(karman:bridge)", true)); assert.deepEqual(breaks(both), [], "tellings that cannot all be true are left out: from them a wrong would follow too");
});

test("every wrong against one demand is found, not the first alone; a demand that asks nothing of what was told is not put to it", () => {
  const must = (pred) => ({ one: "everyone", pred: `may: ${pred}`, bare: pred, demand: { pred, forbids: true, everyone: true, by: "may" } }), did = (who, pred) => ({ one: who, pred, deny: false });
  assert.deepEqual(breaks(P(must("paint(karman:bridge)"), did("ann", "paint(karman:bridge)"), did("tom", "paint(karman:bridge)"), did("eve", "paint(karman:fence)"))), [{ demand: "p0", by: ["p1"] }, { demand: "p0", by: ["p2"] }], "two did it: two wrongs");
  assert.deepEqual(breaks(P(must("ring(karman:bell)"), must("paint(karman:bridge)"), did("ann", "paint(karman:bridge)"))), [{ demand: "p1", by: ["p2"] }], "the other demand is untouched");
});

test("the first thing laid is the ground: read on the instance's log it is cut as a saying is and what it demands is everyone's first premise; not read yet, that is said and nothing stands in its place", needsLog, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), zlib = await import("node:zlib"), { segment } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs"), { firstText, firstLaid, ASK } = await import("./first-laid.mjs");
  const F = await firstText(process.env.PHAROS_LIB); if (!F) return; // a log library that names no first thing: nothing to lay
  assert.equal(firstLaid(LOG, os.tmpdir(), null).gap, "no_first_text");
  const up = fs.mkdtempSync(path.join(os.tmpdir(), "janus-first-")), dir = path.join(up, "talk"), as = (writer, d = up) => LOG.open("khora", { dir: d, writer }), kind = (h, name, cell) => LOG.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } }), br = (x) => zlib.brotliCompressSync(Buffer.from(JSON.stringify(x)));
  const modals = new Map([["shall", ["future", "obligation"]]]), cues = { ...CUES, modals };
  // "No one shall paint the bridge." and somebody's doing, made by hand. Whether a doing under a helper is told as so is the reader's tables' to say (clauses.mjs tablesOff); none is handed here, so the doing is written as finite
  const ban = { language: "eng", surface: { text: "No one shall paint the bridge.", keyOfId: {}, lines: [] }, meaning: { nodes: [{ ...W("v", "paint", "VERB", { VerbForm: "Fin", Mood: "Ind" }), markers: ["v~shall"] }, { ...W("s", "one", "PRON"), markers: ["s~no"] }, W("o", "bridge", "NOUN")], markers: [M_("v", "shall", "aux", "AUX", { VerbForm: "Fin" }), M_("s", "no", "det", "DET", { PronType: "Neg" })], arcs: [Arc(null, "v", "root"), Arc("v", "s", "nsubj", "kartṛ"), Arc("v", "o", "obj", "karman")] } };
  const did = (who, what) => ({ language: "eng", surface: { text: `${who} painted the ${what}.`, keyOfId: {}, lines: [] }, meaning: doing(who, "paint", { nodes: [W("o", what, "NOUN")], arcs: [Arc("v", "o", "obj", "karman")] }) });
  // nobody has read it and no reader is here: nothing to ask, and it says so
  kind(as("penelope"), "penelope.to_read", "INS·Figure"); assert.deepEqual(firstLaid(LOG, dir, F), { gap: "first_text_not_read" });
  // somebody asked for it: that ask is the one waited for, and janus asks nothing of its own
  const pen = as("penelope"), ask = LOG.weave(pen, { cell: "INS·Figure", kind: "penelope.to_read", addr: "demands:to_read:r1", body: { later: true, as: "document", language: "eng", n: 1, pack: "br", texts: LOG.putBlob(pen, br([F.text])) } });
  LOG.weave(pen, { cell: "INS·Figure", kind: "penelope.to_read", addr: "other", body: { as: "document", n: 1, pack: "br", texts: LOG.putBlob(pen, br(["Another text."])) } });
  assert.deepEqual(firstLaid(LOG, dir, F), { gap: "first_text_not_read", asked: ask.id }); assert.equal(LOG.entries(as("janus")).filter((e) => e.kind === ASK).length, 0);
  // the reader answered: its records are cut, each clause named by where it stands in that read and carrying the sentence as written
  const pan = as("panini"); kind(pan, "panini.asked_read", "INS·Figure"); const got = LOG.weave(pan, { cell: "INS·Figure", kind: "panini.asked_read", addr: `asked_read:${ask.id}`, of: [ask.id], body: { ask: ask.id, as: "document", n: 1, pack: "br", answers: LOG.putBlob(pan, br([{ v: { eot: [ban] } }])) } });
  const L = firstLaid(LOG, dir, F); assert.equal(L.read, got.id); assert.equal(L.sha256, F.sha256); assert.equal(L.language, "eng"); assert.equal(L.clauses.length, 1); assert.equal(L.clauses[0].said, "No one shall paint the bridge."); assert.equal(L.clauses[0].id, `first:${got.id.slice(0, 16)}:0:0`); assert.equal(L.clauses[0].at, undefined, "a sentence that is not in the first text has no place in it");
  // a talk on a log within it: the ground is nobody's telling, and it is there for every asker
  const k = as("khora", dir), j = () => LOG.open("khora", { dir, writer: "janus" }); kind(k, "observation", "INS·Figure"); kind(j(), "clause", "SEG·Figure"); let n = 0;
  const tell = (source, rec) => LOG.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n++}`, body: { source, act: "statement", language: "eng", records: [rec], gaps: [] } }), of = (kd) => LOG.entries(j()).filter((e) => e.kind === kd);
  const a1 = tell("a", did("Ann", "bridge")); tell("b", did("Tom", "fence")); segment(j());
  await answer(j(), { P: LOG, cues, first: { gap: "first_text_not_read", asked: ask.id } });
  assert.deepEqual(of("janus.ground").map((e) => e.body), [{ gap: "first_text_not_read", asked: ask.id }], "not read yet: said once"); assert.ok(of("told_together").every((e) => !e.body.broken), "and nothing is held in its place");
  await answer(j(), { P: LOG, cues, first: { ...L, cues } }); const G = of("janus.ground").at(-1), T = of("told_together");
  assert.deepEqual(G.body, { sha256: F.sha256, read: got.id, language: "eng", clauses: 1, demands: 1, unformed: 0 }); assert.equal(of("janus.ground").length, 2, "a change is a new entry resting on the one before"); assert.deepEqual(G.of, [of("janus.ground")[0].id]);
  const A = T.findLast((e) => e.body.source === "a"), B = T.findLast((e) => e.body.source === "b"), clauseOf = (o) => of("clause").find((c) => c.body.observation === o.id).id;
  assert.deepEqual(A.body.broken, [{ demand: L.clauses[0].id, by: [clauseOf(a1)], first: true, said: "No one shall paint the bridge." }]); assert.deepEqual(A.body.broke.map((b) => b.completed), [clauseOf(a1)]); assert.equal(A.body.stands, true, "a wrong, not a contradiction"); assert.ok(A.of.includes(G.id), "it rests on what was laid");
  assert.ok(!B.body.broken, "who painted the fence broke nothing");
  await answer(j(), { P: LOG, cues, first: { ...L, cues } }); assert.equal(of("janus.ground").length, 2); assert.equal(of("told_together").length, T.length, "run again it adds nothing");
  // a sentence that IS in the first text is placed in it by where its doing stands, so that whoever holds that text's demands by their places knows which one it is
  { const up3 = fs.mkdtempSync(path.join(os.tmpdir(), "janus-first-")), pen3 = as("penelope", up3), pan3 = as("panini", up3), begins = "No one shall be held in slavery", i0 = F.text.indexOf(begins), sentence = F.text.slice(i0, F.text.indexOf(".", i0) + 1); assert.ok(i0 >= 0);
    kind(pen3, "penelope.to_read", "INS·Figure"); kind(pan3, "panini.asked_read", "INS·Figure"); const ask3 = LOG.weave(pen3, { cell: "INS·Figure", kind: "penelope.to_read", addr: "demands:to_read:r1", body: { as: "document", n: 1, pack: "br", texts: LOG.putBlob(pen3, br([F.text])) } });
    const art4 = { language: "eng", surface: { text: sentence, keyOfId: { 2: "s", 5: "v", 7: "o" }, lines: ["1\tNo", "2\tone", "3\tshall", "4\tbe", "5\theld", "6\tin", "7\tslavery"] }, meaning: { nodes: [{ ...W("v", "hold", "VERB", { VerbForm: "Fin", Mood: "Ind" }), markers: ["v~shall"] }, { ...W("s", "one", "PRON"), markers: ["s~no"] }, { ...W("o", "slavery", "NOUN"), markers: ["o~in"] }], markers: [M_("v", "shall", "aux", "AUX", { VerbForm: "Fin" }), M_("s", "no", "det", "DET", { PronType: "Neg" }), M_("o", "in", "case", "ADP")], arcs: [Arc(null, "v", "root"), Arc("v", "s", "nsubj:pass", "karman"), Arc("v", "o", "obl", "adhikaraṇa")] } };
    LOG.weave(pan3, { cell: "INS·Figure", kind: "panini.asked_read", addr: `asked_read:${ask3.id}`, of: [ask3.id], body: { ask: ask3.id, as: "document", n: 1, pack: "br", answers: LOG.putBlob(pan3, br([{ v: { eot: [art4] } }])) } });
    const L3 = firstLaid(LOG, up3, F); assert.equal(L3.clauses[0].at, F.text.indexOf("held", i0)); assert.equal(F.text.slice(L3.clauses[0].at, L3.clauses[0].at + 4), "held"); }
  // A DEMAND BY WHERE IT STANDS: the log library pins by hand which sayings of the first text are demands. One that is said of everyone is asked of each one as it stands, with no word of obligation in it:
  // "Everyone has the right to education." is a first premise, and who is told to have no such right is told against it
  if (F.demands) { const up4 = fs.mkdtempSync(path.join(os.tmpdir(), "janus-first-")), dir4 = path.join(up4, "talk"), pen4 = as("penelope", up4), pan4 = as("panini", up4), begins = "Everyone has the right to education.", i0 = F.text.indexOf(begins); assert.ok(i0 >= 0);
    kind(pen4, "penelope.to_read", "INS·Figure"); kind(pan4, "panini.asked_read", "INS·Figure"); const ask4 = LOG.weave(pen4, { cell: "INS·Figure", kind: "penelope.to_read", addr: "demands:to_read:r1", body: { as: "document", n: 1, pack: "br", texts: LOG.putBlob(pen4, br([F.text])) } });
    const right = (who, upos, feats, det, text) => ({ language: "eng", surface: { text, keyOfId: { 1: "s", 2: "v", 4: "r", 6: "e" }, lines: text.replace(".", "").split(" ").map((w, i) => `${i + 1}\t${w}`) }, meaning: { nodes: [W("v", "have", "VERB", { Mood: "Ind", Tense: "Pres", VerbForm: "Fin" }), W("s", who, upos, feats), { ...W("r", "right", "NOUN", { Number: "Sing" }), markers: [`r~${det.lemma}`] }, { ...W("e", "education", "NOUN", { Number: "Sing" }), markers: ["e~to"] }], markers: [M_("r", det.lemma, "det", "DET", det.feats), M_("e", "to", "case", "ADP")], arcs: [Arc(null, "v", "root"), Arc("v", "s", "nsubj", "kartṛ"), Arc("v", "r", "obj", "karman"), Arc("r", "e", "nmod")] } });
    const THE = { lemma: "the", feats: { Definite: "Def", PronType: "Art" } }, NONE = { lemma: "no", feats: { PronType: "Neg" } };
    const got4 = LOG.weave(pan4, { cell: "INS·Figure", kind: "panini.asked_read", addr: `asked_read:${ask4.id}`, of: [ask4.id], body: { ask: ask4.id, as: "document", n: 1, pack: "br", answers: LOG.putBlob(pan4, br([{ v: { eot: [right("everyone", "PRON", { PronType: "Tot" }, THE, begins)] } }])) } });
    const L4 = firstLaid(LOG, dir4, F); assert.equal(L4.clauses[0].at, F.text.indexOf("has", i0)); assert.equal(typeof L4.clauses[0].held, "string", "its doing stands in a pinned demand"); assert.equal(L4.clauses[0].article, 26);
    const k4 = as("khora", dir4), j4 = () => LOG.open("khora", { dir: dir4, writer: "janus" }); kind(k4, "observation", "INS·Figure"); kind(j4(), "clause", "SEG·Figure"); let n4 = 0;
    const tell4 = (source, rec) => LOG.weave(k4, { cell: "INS·Figure", kind: "observation", addr: `obs:${n4++}`, body: { source, act: "statement", language: "eng", records: [rec], gaps: [] } }), of4 = (kd) => LOG.entries(j4()).filter((e) => e.kind === kd);
    const no = tell4("a", right("Ann", "PROPN", {}, NONE, "Ann has no right to education.")); tell4("b", right("Tom", "PROPN", {}, THE, "Tom has the right to education.")); segment(j4());
    await answer(j4(), { P: LOG, cues, first: { ...L4, cues } }); const G4 = of4("janus.ground").at(-1), A4 = of4("told_together").findLast((e) => e.body.source === "a"), B4 = of4("told_together").findLast((e) => e.body.source === "b");
    assert.deepEqual(G4.body, { sha256: F.sha256, read: got4.id, language: "eng", clauses: 1, demands: 1, byPlace: 1, unformed: 0 }, "held by its place, with no word of obligation");
    assert.equal(A4.body.broken.length, 1); assert.equal(A4.body.broken[0].first, true); assert.equal(A4.body.broken[0].said, begins); assert.equal(A4.body.broken[0].at, L4.clauses[0].at); assert.deepEqual(A4.body.broken[0].by, [of4("clause").find((c) => c.body.observation === no.id).id]);
    assert.ok(!B4.body.broken, "who is told to have it is told nothing against it");
    // a question nobody's telling answers is answered from what the first thing laid holds of every one, and the answer says what it rests on; what it does not hold of every one stays open
    const ask4q = (source, rec) => { LOG.weave(k4, { cell: "INS·Figure", kind: "observation", addr: `obs:${n4++}`, body: { source, act: "question", language: "eng", records: [rec], gaps: [] } }); };
    ask4q("c", right("Eva", "PROPN", {}, THE, "Eva has the right to education?")); segment(j4()); await answer(j4(), { P: LOG, cues, first: { ...L4, cues } });
    const Q4 = LOG.entries(j4()).findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.source === "c"); assert.equal(Q4.kind, "inference", JSON.stringify(Q4.body).slice(0, 700)); assert.equal(Q4.body.polarity, "affirm");
    assert.deepEqual(Q4.body.ground, [{ said: begins, at: L4.clauses[0].at }], "it rests on the Declaration's sentence, named by its place"); assert.deepEqual(Q4.body.rests, [], "and on no telling"); assert.ok(Q4.of.every((id) => LOG.entries(j4()).some((e) => e.id === id)), "it names no entry that is not on this log");
    const car = (who) => ({ language: "eng", surface: { text: `${who} has a car?`, keyOfId: {}, lines: [] }, meaning: { nodes: [W("v", "have", "VERB", { Mood: "Ind", Tense: "Pres", VerbForm: "Fin" }), W("s", who, "PROPN"), W("c", "car", "NOUN")], markers: [], arcs: [Arc(null, "v", "root"), Arc("v", "s", "nsubj", "kartṛ"), Arc("v", "c", "obj", "karman")] } });
    ask4q("d", car("Eva")); segment(j4()); await answer(j4(), { P: LOG, cues, first: { ...L4, cues } }); assert.equal(LOG.entries(j4()).findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.source === "d").kind, "unanswered", "whether she has a car is not held of every one");
    // a pinned saying said of NO one forbids: the word of none is the clause's denial (counted where the clause was cut), and is not counted a second time
    { const none = right("one", "PRON", {}, THE, begins); none.meaning.nodes[1] = { ...none.meaning.nodes[1], markers: ["s~no"] }; none.meaning.markers.push(M_("s", "no", "det", "DET", { PronType: "Neg" }));
      const cut = (await import("./clauses.mjs")).clausesOf(none.meaning, "eng"); assert.equal(cut[0].polarity, "deny");
      await answer(j4(), { P: LOG, cues, first: { ...L4, clauses: [{ ...L4.clauses[0], ...cut[0], id: "first:none:0:0" }], cues } }); const Tb = of4("told_together").findLast((e) => e.body.source === "b");
      assert.equal(Tb.body.broken?.[0]?.demand, "first:none:0:0", "who is told to have what no one may have is told against it"); assert.ok(!of4("told_together").findLast((e) => e.body.source === "a").body.broken, "and who is told not to have it is not"); }
    // the same saying where the library pins no demand is no premise: it has no word of obligation, and no place says it is one
    await answer(j4(), { P: LOG, cues, first: { ...L4, clauses: L4.clauses.map(({ held, article, ...c }) => c), cues } }); assert.equal(of4("janus.ground").at(-1).body.demands, 0); }
  // with no read of it anywhere and a reader that says it is here, janus asks for it itself, once
  const up2 = fs.mkdtempSync(path.join(os.tmpdir(), "janus-first-")); kind(as("panini", up2), "panini.reader", "INS·Figure");
  const own = firstLaid(LOG, up2, F), asked = LOG.entries(as("janus", up2)).filter((e) => e.kind === ASK); assert.equal(own.gap, "first_text_not_read"); assert.equal(asked.length, 1); assert.equal(own.asked, asked[0].id); assert.equal(asked[0].body.later, true); assert.equal(asked[0].body.language, undefined, "the reader says which language it is");
  assert.equal(firstLaid(LOG, up2, F).asked, asked[0].id); assert.equal(LOG.entries(as("janus", up2)).filter((e) => e.kind === ASK).length, 1, "asked once");
});

test("a plainer saying is so whenever the fuller one is, for what cannot stand together and for what breaks a demand as for what is answered; never the other way", () => {
  const must = (pred) => ({ one: "everyone", pred: `shall: ${pred}`, bare: pred, demand: { pred, forbids: true, everyone: true, by: "shall" } }), P2 = (...x) => x.map(([form, less], i) => ({ id: `p${i}`, form, ...(less ? { less } : {}) }));
  const long = [{ one: "ravi", pred: "past: hold(in slavery,for ten years)", time: "past: ", deny: false }, [["past: hold(in slavery,for ten years)", "past: hold(in slavery)"], ["past: hold(in slavery,for ten years)", "past: hold(for ten years)"]]];
  assert.deepEqual(breaks(P2([must("hold(in slavery)")], long)), [{ demand: "p0", by: ["p1"] }], "held in slavery for ten years is held in slavery");
  assert.deepEqual(breaks(P2([must("hold(in slavery,for ten years)")], [{ one: "ravi", pred: "past: hold(in slavery)", time: "past: ", deny: false }])), [], "never the other way: who was held was not thereby held ten years");
  assert.deepEqual(breaks(P2([must("hold(in chains)")], long)), [], "another doing is not touched");
  assert.deepEqual(cannotStand(P2(long, [{ one: "ravi", pred: "past: hold(in slavery)", time: "past: ", deny: true }])).map((c) => c.map((p) => p.id)), [["p0", "p1"]], "told in full, and the plain saying denied: they cannot both be true");
  assert.deepEqual(cannotStand(P2(long, [{ one: "omar", pred: "past: hold(in slavery)", time: "past: ", deny: true }])), [], "denied of another");
});

// ARTICLE 5 OF THE UNIVERSAL DECLARATION, as the reader gave it on an instance's log on 2027-01-01 (its keys, classes, marks and roles; "inhuman" hangs on the treatment and not on "cruel": the reader's, kept as it came)
const ART5 = (() => { const f = (s) => (s ? s.split("|").map((x) => { const [name, value] = x.split("="); return { name, value }; }) : []), N = (key, lemma, upos, feats, markers = []) => ({ key, lemma, upos, feats: f(feats), markers }), X = (key, attachedTo, lemma, rel, upos, feats = "") => ({ key, attachedTo, lemma, rel, upos, feats: f(feats) }), A = (from, to, rel, karaka, panini = karaka) => ({ from, to, rel, karaka, panini });
  return { nodes: [N("nc", "one", "PRON", "Number=Sing|Person=3|PronType=Prs", ["nd"]), N("nh", "subject", "VERB", "Tense=Past|VerbForm=Part|Voice=Pass", ["n1", "n4"]), N("n9", "torture", "NOUN", "Number=Sing", ["n5"]), N("nf", "cruel", "ADJ", "Degree=Pos"), N("n8", "inhuman", "ADJ", "Degree=Pos"), N("ng", "degrade", "VERB", "Tense=Pres|VerbForm=Part", ["n7"]), N("n0", "treatment", "NOUN", "Number=Sing", ["n2", "nb"]), N("ne", "punishment", "NOUN", "Number=Sing", ["na"])],
    markers: [X("nd", "nc", "no", "det", "DET", "PronType=Neg"), X("n1", "nh", "shall", "aux", "AUX", "VerbForm=Fin"), X("n4", "nh", "be", "aux:pass", "AUX", "VerbForm=Inf"), X("n5", "n9", "to", "case", "ADP"), X("n2", "n0", "or", "cc", "CCONJ"), X("nb", "n0", "to", "case", "ADP"), X("n7", "ng", "or", "cc", "CCONJ"), X("na", "ne", "or", "cc", "CCONJ")],
    arcs: [A("nh", "nc", "nsubj:pass", "karman"), A(null, "nh", "root", null, "kriyā"), A("nh", "n9", "obl", "sampradāna"), A("n0", "nf", "amod", null, "viśeṣaṇa"), A("n0", "n8", "amod", null, "viśeṣaṇa"), A("n8", "ng", "conj", null, "viśeṣaṇa"), A("n9", "n0", "conj", "sampradāna"), A("n0", "ne", "conj", "sampradāna")] }; })();
test("things joined inside a ban are each banned as they are described: what is joined to a described thing is so described, a phrase with a case word of its own borrows nothing, and joined describing words are each written out", async () => {
  // the reader's tables as it writes them on a log, handed to a copy of the cutting of its own so that no other test here is cut by them
  const { clausesOf, tablesFrom } = await import("./clauses.mjs?article-5"), modals = new Map([["shall", ["future", "obligation"]]]), cues = { ...CUES, modals }; tablesFrom({ "support-aux": { languages: { eng: { support: { do: true } } } }, "helper-mood": { languages: { eng: { helpers: { shall: { hedge: false } } } } } });
  const cut = clausesOf(ART5, "eng"); assert.equal(cut.length, 1, "'degrading' describes the treatment: it is no clause of its own"); assert.ok(cut[0].meaning.nodes.some((n) => n.lemma === "degrade"), "and it stays in what is said");
  const d = formOf(cut[0].meaning, { cues }).form.demand; assert.equal(d.forbids, true); assert.equal(d.everyone, true);
  assert.deepEqual(d.preds, ["subject(sampradāna:torture)", "subject(sampradāna:treatment(amod:cruel,amod:inhuman))", "subject(sampradāna:treatment(amod:cruel,amod:degrade))", "subject(sampradāna:punishment(amod:cruel,amod:inhuman))", "subject(sampradāna:punishment(amod:cruel,amod:degrade))"]);
  assert.ok(!d.preds.includes("subject(sampradāna:punishment)"), "never any punishment at all: until 2027-01-01 the punishment stood bare, and a fair one would have been a wrong");
  // "No one shall be subjected to arbitrary arrest, detention or exile.": each of the three arbitrary, as before
  const W9 = (key, lemma, markers = []) => ({ key, lemma, upos: "NOUN", feats: [], markers }), art9 = { nodes: [ART5.nodes[0], { ...ART5.nodes[1] }, W9("a", "arrest", ["ca"]), W9("d", "detention"), W9("e", "exile", ["ce"]), { key: "j", lemma: "arbitrary", upos: "ADJ", feats: [], markers: [] }],
    markers: [...ART5.markers.slice(0, 3), { key: "ca", attachedTo: "a", lemma: "to", rel: "case", upos: "ADP", feats: [] }, { key: "ce", attachedTo: "e", lemma: "or", rel: "cc", upos: "CCONJ", feats: [] }], arcs: [ART5.arcs[0], ART5.arcs[1], { from: "nh", to: "a", rel: "obl", karaka: "sampradāna", panini: "sampradāna" }, { from: "a", to: "j", rel: "amod", karaka: null, panini: "viśeṣaṇa" }, { from: "a", to: "d", rel: "conj", karaka: "sampradāna", panini: "sampradāna" }, { from: "a", to: "e", rel: "conj", karaka: "sampradāna", panini: "sampradāna" }] };
  assert.deepEqual(formOf(art9, { cues }).form.demand.preds, ["subject(sampradāna:arrest(amod:arbitrary))", "subject(sampradāna:detention(amod:arbitrary))", "subject(sampradāna:exile(amod:arbitrary))"]);
  // a fair punishment breaks nothing; a cruel and degrading one does
  const did = (who, pred, less) => ({ id: who, form: { one: who, pred: `past: ${pred}`, time: "past: ", deny: false }, ...(less ? { less: less.map((q) => [`past: ${pred}`, `past: ${q}`]) } : {}) }), five = { id: "art5", form: formOf(cut[0].meaning, { cues }).form };
  assert.deepEqual(breaks([five, did("mina", "subject(sampradāna:punishment(amod:fair))", ["subject(sampradāna:punishment)"])]), []);
  assert.deepEqual(breaks([five, did("mina", "subject(sampradāna:punishment(amod:cruel,amod:degrade))")]), [{ demand: "art5", by: ["mina"] }]);
  assert.deepEqual(breaks([five, did("tom", "subject(sampradāna:torture(amod:long))", ["subject(sampradāna:torture)"])]), [{ demand: "art5", by: ["tom"] }], "long torture is torture");
});

test("a determiner of none on what a doing is done to is the saying's denial and no part of the thing's name; on another place it stays in the name", () => {
  const has = (det) => ({ nodes: [W("v", "have", "VERB", { Mood: "Ind", Tense: "Pres", VerbForm: "Fin" }), W("a", "Ann", "PROPN"), W("c", "car", "NOUN")], markers: [det], arcs: [Arc(null, "v", "root"), Arc("v", "a", "nsubj", "kartṛ"), Arc("v", "c", "obj", "karman")] });
  const a = F_(has(M_("c", "a", "det", "DET", { Definite: "Ind", PronType: "Art" }))).form, no = F_(has(M_("c", "no", "det", "DET", { PronType: "Neg" }))).form;
  assert.deepEqual(a, { one: "ann", pred: "have(karman:car)", deny: false }); assert.deepEqual(no, { one: "ann", pred: "have(karman:car)", deny: true });
  assert.deepEqual(cannotStand([{ id: "yes", form: a }, { id: "no", form: no }]).map((c) => c.map((p) => p.id)), [["yes", "no"]], "she has a car, she has no car: they cannot both be true");
  const lives = { nodes: [W("v", "live", "VERB", { Mood: "Ind", Tense: "Pres", VerbForm: "Fin" }), W("a", "Ann", "PROPN"), W("h", "house", "NOUN")], markers: [M_("h", "no", "det", "DET", { PronType: "Neg" }), M_("h", "in", "case", "ADP")], arcs: [Arc(null, "v", "root"), Arc("v", "a", "nsubj", "kartṛ"), Arc("v", "h", "obl", "adhikaraṇa")] };
  assert.equal(F_(lives).form.deny, false); assert.ok(F_(lives).form.pred.includes("no house"), "\"lives in no house\": the clause is not denied by it, so the word stays");
});

test("what is asked in full is asked in plain too, where it is asked to be so; a ban on the fuller thing bans nothing plainer", () => {
  const right = { id: "rest", less: [["have(karman:right(nmod:to rest,acl:include holiday))", "have(karman:right(nmod:to rest))"]], form: { one: "everyone", pred: "have(karman:right(nmod:to rest,acl:include holiday))", deny: false, demand: { preds: ["have(karman:right(nmod:to rest,acl:include holiday))"], forbids: false, everyone: true, by: "held" } } };
  assert.deepEqual(breaks([right, { id: "t", form: { one: "lena", pred: "have(karman:right(nmod:to rest))", deny: true } }]), [{ demand: "rest", by: ["t"] }], "told to have no right to rest: against the right to rest with holidays");
  assert.deepEqual(breaks([right, { id: "t", form: { one: "lena", pred: "have(karman:right(nmod:to vote))", deny: true } }]), [], "another right is not touched");
  const ban = { id: "ban", less: [["hold(in slavery,for life)", "hold(in slavery)"]], form: { one: "one", pred: "shall: hold(in slavery,for life)", deny: true, demand: { preds: ["hold(in slavery,for life)"], forbids: true, everyone: true, by: "shall" } } };
  assert.deepEqual(breaks([ban, { id: "t", form: { one: "ann", pred: "hold(in slavery)", deny: false } }]), [], "held in slavery, not said to be for life: the ban on the fuller thing is not broken by the plainer");
  const thing = { id: "edu", form: { one: "education(amod:elementary)", pred: "shall: compulsory", deny: false, demand: { preds: ["compulsory"], forbids: false, one: "education(amod:elementary)", by: "held" } } };
  assert.deepEqual(breaks([thing, { id: "t", form: { one: "education(amod:elementary)", pred: "compulsory", deny: true } }]), [{ demand: "edu", by: ["t"] }], "a demand of one thing, and that thing told not to be so");
  assert.deepEqual(breaks([thing, { id: "t", form: { one: "education(amod:higher)", pred: "compulsory", deny: true } }]), [], "another thing is not asked");
});

test("a doing joined to another with no one of its own is said of the one its first doing is said of; one with its own keeps it; a word of none carried over denies the second doing too", async () => {
  const { clausesOf, tablesFrom } = await import("./clauses.mjs?joined"); tablesFrom({ "support-aux": { languages: { eng: { support: { do: true } } } } });
  const V = (key, lemma, markers = []) => ({ ...W(key, lemma, "VERB", { Mood: "Ind", Tense: "Past", VerbForm: "Fin" }), markers }), cc = (to, lemma) => ({ key: `${to}~${lemma}`, attachedTo: to, lemma, rel: "cc", upos: "CCONJ", feats: [] });
  // "Ann sang and danced."
  const two = { nodes: [V("s", "sing"), W("a", "Ann", "PROPN"), V("d", "dance", ["d~and"])], markers: [cc("d", "and")], arcs: [Arc(null, "s", "root"), Arc("s", "a", "nsubj", "kartṛ"), { from: "s", to: "d", rel: "conj", karaka: null, panini: "kriyā" }] };
  const C = clausesOf(two, "eng"); assert.equal(C.length, 2); assert.deepEqual(C[1].carried, ["a"]); assert.ok(!C[1].gaps.some((g) => g.gap === "shared_subject_unread")); assert.ok(C[1].meaning.nodes.some((n) => n.lemma === "Ann"), "Ann is in the second clause");
  assert.deepEqual(F_(C[1].meaning, { polarity: C[1].polarity }).form, { one: "ann", pred: "past: dance", deny: false, time: "past: " }); assert.deepEqual(F_(C[0].meaning, { polarity: C[0].polarity }).form, { one: "ann", pred: "past: sing", deny: false, time: "past: " });
  // "Ann sang and Bob danced.": the second doing has its own one
  const own = { nodes: [...two.nodes, W("b", "Bob", "PROPN")], markers: two.markers, arcs: [...two.arcs, Arc("d", "b", "nsubj", "kartṛ")] }, O = clausesOf(own, "eng");
  assert.equal(O[1].carried, undefined); assert.equal(F_(O[1].meaning, { polarity: O[1].polarity }).form.one, "bob");
  // "Nobody sang nor danced.": the word of none is carried over, and the second doing is denied as the first is
  const none = { ...two, nodes: [V("s", "sing"), W("a", "nobody", "PRON", { PronType: "Neg" }), V("d", "dance", ["d~nor"])], markers: [cc("d", "nor")] }, N2 = clausesOf(none, "eng");
  assert.deepEqual(N2.map((c) => c.polarity), ["deny", "deny"]);
  // a joined doing with no helper of its own shares the first doing's: a form the reader took for a participle is told as so as much as the doing it is joined to
  const part = { ...two, nodes: [V("s", "sing"), W("a", "Ann", "PROPN"), { ...W("d", "dance", "VERB", { Tense: "Past", VerbForm: "Part" }), markers: ["d~and"] }] }, P2 = clausesOf(part, "eng");
  assert.deepEqual(P2.map((c) => c.asserted), [true, true]); assert.deepEqual(F_(P2[1].meaning, { polarity: P2[1].polarity }).form, { one: "ann", pred: "past: dance", deny: false, time: "past: " });
  // NOT carried where a name is joined to the same doing: the sentence was not read clearly there, and the name may be the second doing's own one ("Hana cooked and Jonas washed the dishes")
  const stray = { nodes: [...two.nodes, W("b", "Bob", "PROPN")], markers: two.markers, arcs: [...two.arcs, { from: "s", to: "b", rel: "conj", karaka: null, panini: "kartṛ" }] }, S2 = clausesOf(stray, "eng"), washed = S2.find((c) => c.meaning.nodes[0].lemma === "dance");
  assert.equal(washed.carried, undefined); assert.ok(washed.gaps.some((g) => g.gap === "shared_subject_unread"), "the gap stands: nobody is put where it is not clear who");
  // with nobody named by the first doing either, nothing is carried and the gap stands
  const bare = { nodes: [V("s", "sing"), V("d", "dance", ["d~and"])], markers: two.markers, arcs: [Arc(null, "s", "root"), { from: "s", to: "d", rel: "conj", karaka: null, panini: "kriyā" }] }, B2 = clausesOf(bare, "eng");
  assert.equal(B2[1].carried, undefined); assert.ok(B2[1].gaps.some((g) => g.gap === "shared_subject_unread"));
});

test("a joined clause that is told is a telling: a question is answered from it and a denial is set against it", needsLog, async () => {
  const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { segment } = await import("./clauses.mjs"), { answer } = await import("./follows.mjs");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "janus-joined-")), k = LOG.open("reading", { dir, writer: "khora" }), j = () => LOG.open("reading", { dir, writer: "janus" });
  LOG.weave(k, { cell: "DEF·Figure", kind: "kind", addr: "kind:observation", body: { name: "observation", cell: "INS·Figure" } }); LOG.weave(j(), { cell: "DEF·Figure", kind: "kind", addr: "kind:clause", body: { name: "clause", cell: "SEG·Figure" } });
  const V = (key, lemma, markers = []) => ({ ...W(key, lemma, "VERB", { Mood: "Ind", Tense: "Past", VerbForm: "Fin" }), markers });
  // "Ann sang and danced."; "Ann danced?"; "Ann did not dance."
  const two = { language: "eng", surface: { text: "Ann sang and danced.", keyOfId: {}, lines: [] }, meaning: { nodes: [V("s", "sing"), W("a", "Ann", "PROPN"), V("d", "dance", ["d~and"])], markers: [{ key: "d~and", attachedTo: "d", lemma: "and", rel: "cc", upos: "CCONJ", feats: [] }], arcs: [Arc(null, "s", "root"), Arc("s", "a", "nsubj", "kartṛ"), { from: "s", to: "d", rel: "conj", karaka: null, panini: "kriyā" }] } };
  const danced = (deny) => ({ language: "eng", surface: { text: `Ann ${deny ? "did not dance" : "danced"}.`, keyOfId: {}, lines: [] }, meaning: { nodes: [V("d", "dance", deny ? ["d~not"] : []), W("a", "Ann", "PROPN")], markers: deny ? [{ key: "d~not", attachedTo: "d", lemma: "not", rel: "advmod", upos: "PART", feats: [{ name: "Polarity", value: "Neg" }] }] : [], arcs: [Arc(null, "d", "root"), Arc("d", "a", "nsubj", "kartṛ")] } });
  let n = 0; const say = (source, rec, act = "statement") => LOG.weave(k, { cell: "INS·Figure", kind: "observation", addr: `obs:${n++}`, body: { source, act, language: "eng", records: [rec], gaps: [] } }), last = (kind, source) => LOG.entries(j()).findLast((e) => e.kind === kind && e.body.source === source);
  say("a", two); say("a", danced(false), "question"); segment(j()); await answer(j(), { P: LOG });
  const got = LOG.entries(j()).findLast((e) => (e.kind === "inference" || e.kind === "unanswered") && e.body.source === "a"); assert.equal(got.kind, "inference", "answered from the joined telling"); assert.equal(got.body.polarity, "affirm");
  say("b", two); say("b", danced(true)); segment(j()); await answer(j(), { P: LOG }); assert.equal(last("told_together", "b").body.stands, false, "told that she sang and danced, and that she did not dance: they cannot both be true");
});

test("the one it is said of, said twice, is asked of once: a pronoun that only fills the subject's place again is no part of what is asked; where it is the only subject it stays", () => {
  const n = (key, lemma, upos, feats = []) => ({ key, lemma, upos, feats }), m = (again, subj = true) => ({ nodes: [n("a", "nina", "PROPN"), n("b", "elle", "PRON", [{ name: "PronType", value: "Prs" }]), n("c", "animal", "NOUN")].filter((x) => (subj || x.key !== "a") && (again || x.key !== "b")), markers: [], arcs: [{ from: null, to: "c", rel: "root" }, ...(subj ? [{ from: "c", to: "a", rel: "nsubj", karaka: "kartṛ" }] : []), ...(again ? [{ from: "c", to: "b", rel: "expl:subj", karaka: null }] : [])] });
  assert.deepEqual(formOf(m(true)).form, formOf(m(false)).form); assert.equal(formOf(m(true)).form.pred, "animal"); assert.notDeepEqual(formOf(m(true, false)), formOf(m(true)));
});
