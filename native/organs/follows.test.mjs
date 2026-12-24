// follows.test.mjs — what follows from told forms, by proof-search.js. Run: node --test native/organs/follows.test.mjs
import { test } from "node:test"; import assert from "node:assert/strict";
import { follows, formOf, quantityOf } from "./follows.mjs";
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
test("FALSIFIER: sayings that cannot all be true are reported as a clash, never used to prove whatever was asked", () => {
  const c = follows(P(every("bird", "fly"), one("tweety", "bird"), one("tweety", "fly", true), one("rex", "dog")), one("rex", "cat"));
  assert.equal(c.verdict, "clash"); assert.deepEqual(c.used, ["p0", "p1", "p2"]);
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
  assert.equal(follows(P(one("a", "red"), one("a", "red", true), one("b", "tall")), one("b", "tall")).verdict, "clash", "FALSIFIER: sayings that flatly contradict, none of them a rule, are still a clash");
});
test("one or another said of one, and one of them denied: the other follows; a denied or is neither", () => {
  const or = { any: [one("sam", "baker"), one("sam", "singer")], joined: "said" };
  assert.equal(follows(P(or, one("sam", "baker", true)), one("sam", "singer")).verdict, "follows");
  assert.equal(follows(P(or), one("sam", "singer")).verdict, "open", "FALSIFIER: the or alone settles neither half");
  assert.equal(follows(P({ all: [one("sam", "baker", true), one("sam", "singer", true)], joined: "said" }), one("sam", "singer")).verdict, "denied");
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
