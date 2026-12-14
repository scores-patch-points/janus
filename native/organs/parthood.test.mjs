// parthood.test.mjs — a part is a claim with branches cut and nothing added; a cut is safe only where what is left still follows. Claim trees are made by hand, so
// what is tested is the relation and not a parser; the words are fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { partOf } from "./parthood.mjs";

const n = (lemma, children = [], { markers = [], feats = [], total = false, upos = "X" } = {}) => ({ lemma, upos, feats, markers, total, children });
const c = (rel, node, role = rel) => ({ rel, role, node });
const claim = (tree, polarity = "affirm", asserted = true) => ({ identity: { tense: null, tree }, polarity, asserted });
const words = { both: new Set(["and"]), either: new Set(["or", "nor"]) };
const of = (span, anchor, extra = {}) => partOf([].concat(span), [].concat(anchor), { ...words, ...extra });

const pay = (kids, polarity) => claim(n("pay", kids), polarity);
const subject = (node) => c("nsubj", node), object = (node) => c("obj", node), when = () => c("obl", n("march", [], { markers: ["case:in"] }));
const fee = (kids = []) => object(n("fee", kids));
const annual = () => c("amod", n("annual"));

test("the same claim is a part of itself and not a proper one", () => {
  const a = pay([subject(n("member")), fee()]);
  assert.deepEqual(of(a, a), { proper: false, safe: true, cuts: [] });
});
test("a qualifier cut from an affirmed claim is safe; from a denied one it claims more", () => {
  const long = [subject(n("member")), fee([annual()]), when()], short = [subject(n("member")), fee()];
  const up = of(pay(short), pay(long));
  assert.equal(up.safe, true); assert.deepEqual(up.cuts.map((x) => x.lemma).sort(), ["annual", "march"]);
  const down = of(pay(short, "deny"), pay(long, "deny"));
  assert.equal(down.proper, true); assert.equal(down.safe, false);
});
test("a qualifier cut inside a total quantifier is not safe; one outside it still is", () => {
  const all = (kids) => subject(n("member", kids, { total: true }));
  assert.equal(of(pay([all([]), fee()]), pay([all([c("amod", n("new"))]), fee()])).safe, false);
  assert.equal(of(pay([all([]), fee()]), pay([all([]), fee(), when()])).safe, true);
});
test("an adverbial clause is never judged safe to cut", () => {
  assert.equal(of(pay([subject(n("member"))]), pay([subject(n("member")), c("advcl", n("rain", [], { markers: ["mark:if"] }))])).safe, false);
});
test("a subject or object that is not one of a set cannot be cut, and nothing may be added", () => {
  assert.equal(of(pay([subject(n("member"))]), pay([subject(n("member")), fee()])), null);
  assert.equal(of(pay([subject(n("member")), fee([annual()])]), pay([subject(n("member")), fee()])), null);
});
const list = (rel, first, second, word) => c(rel, n(first, [c("conj", n(second, [], { markers: [`cc:${word}`] }), rel)]));
test("one of a set: from an affirmed claim when joined by and, from a denied one when joined by or", () => {
  for (const [word, polarity, safe] of [["and", "affirm", true], ["or", "affirm", false], ["and", "deny", false], ["or", "deny", true], ["but", "affirm", false]]) {
    for (const keep of ["book", "film"]) {
      const got = of(claim(n("lend", [object(n(keep))]), polarity), claim(n("lend", [list("obj", "book", "film", word)]), polarity));
      assert.equal(got?.safe, safe, `${word} ${polarity} keeping the ${keep}`);
    }
  }
});
test("two subjects spread over one predicate: one may go while the other stays, not both", () => {
  const two = claim(n("sign", [subject(n("clerk")), subject(n("auditor"))], { markers: ["cc:and"] }));
  assert.equal(of(claim(n("sign", [subject(n("auditor"))])), two).safe, true);
  assert.equal(of(claim(n("sign", [])), two), null);
});
test("a different polarity or an unasserted claim is no part", () => {
  const a = pay([subject(n("member")), fee(), when()]);
  assert.equal(of(pay([subject(n("member")), fee()], "deny"), a), null);
  assert.equal(of(claim(n("pay", [subject(n("member")), fee()]), "affirm", false), a), null);
});
test("leaving out a whole claim is a part; safe when they are joined by and, not by or", () => {
  const first = claim(n("go", [subject(n("he"))]));
  for (const [word, safe] of [["and", true], ["or", false]]) {
    const got = of(first, [first, claim(n("stay", [subject(n("she"))], { markers: [`cc:${word}`] }))]);
    assert.equal(got.proper, true); assert.equal(got.safe, safe, word);
  }
});
test("a word naming the whole of a set is reported with its giver and is never safe", () => {
  const ties = (part, whole) => (whole === "family" && ["parent", "child"].includes(part) ? "a-giver" : null);
  const got = of(claim(n("help", [object(n("family"))])), claim(n("help", [list("obj", "parent", "child", "and")])), { ties });
  assert.equal(got.safe, false); assert.deepEqual(got.cuts, [{ kind: "gathers", lemma: "family", rel: "obj", parts: ["parent", "child"], givers: ["a-giver"], safe: false }]);
  assert.equal(of(claim(n("help", [object(n("family"))])), claim(n("help", [list("obj", "parent", "lamp", "and")])), { ties }), null);
});
