// told-causes.test.mjs — built meanings, as clauses.mjs writes them; no reader is run here.
import test from "node:test"; import assert from "node:assert/strict";
import { withoutTheCause } from "./told-causes.mjs";
const cues = { connectives: new Map([["because", ["cause"]], ["if", ["condition"]], ["after", ["temporal"]]]) };
/** main(verb, one) with a clause hung on it by `mark` */
const two = (mark, [v, o], [hv, ho]) => ({ nodes: [{ key: "m", lemma: v }, { key: "ms", lemma: o }, { key: "h", lemma: hv }, { key: "hs", lemma: ho }], arcs: [{ from: null, to: "m", rel: "root" }, { from: "m", to: "ms", rel: "nsubj" }, { from: "m", to: "h", rel: "advcl" }, { from: "h", to: "hs", rel: "nsubj" }], markers: [{ attachedTo: "h", rel: "mark", lemma: mark }] });
const no = () => false, yesAt = (k) => k === "h";
const told = [{ id: "t1", meaning: two("because", ["close", "road"], ["collapse", "bridge"]), denied: no }];
const ask = (m, denied, t = told) => withoutTheCause({ meaning: m, denied, told: t, cues });
test("the told cause supposed away: what else could bring it about was not told", () => assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), yesAt), { gap: "other_causes_not_told", rests: ["t1"] }));
test("a supposition that is not the denial is not taken for it", () => { assert.equal(ask(two("if", ["close", "road"], ["collapse", "bridge"]), no).gap, "supposed_is_not_shown_to_deny_the_told_cause"); assert.equal(ask(two("if", ["close", "road"], ["stand", "bridge"]), no).gap, "supposed_is_not_shown_to_deny_the_told_cause"); });
test("another effect, another thing supposed, or a time and not a cause: not this organ's", () => { assert.equal(ask(two("if", ["close", "school"], ["collapse", "bridge"]), yesAt), null); assert.equal(ask(two("if", ["close", "road"], ["rain", "it"]), no), null); assert.equal(ask(two("if", ["close", "road"], ["collapse", "bridge"]), yesAt, [{ id: "t2", meaning: two("after", ["close", "road"], ["collapse", "bridge"]), denied: no }]), null); });
