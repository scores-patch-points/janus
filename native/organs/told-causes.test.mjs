// told-causes.test.mjs — built meanings, as clauses.mjs writes them; no reader is run here.
import test from "node:test"; import assert from "node:assert/strict";
import { withoutTheCause } from "./told-causes.mjs";
const cues = { connectives: new Map([["because", ["cause"]], ["if", ["condition"]], ["unless", ["condition_negative"]], ["after", ["temporal"]]]) };
/** main(verb, one) with a clause hung on it by `mark` */
const two = (mark, [v, o], [hv, ho]) => ({ nodes: [{ key: "m", lemma: v }, { key: "ms", lemma: o }, { key: "h", lemma: hv }, { key: "hs", lemma: ho }], arcs: [{ from: null, to: "m", rel: "root" }, { from: "m", to: "ms", rel: "nsubj" }, { from: "m", to: "h", rel: "advcl" }, { from: "h", to: "hs", rel: "nsubj" }], markers: [{ attachedTo: "h", rel: "mark", lemma: mark }] });
const no = () => false, yesAt = (k) => k === "h", rootAt = (k) => k === "m";
const told = [{ id: "t1", meaning: two("because", ["close", "road"], ["collapse", "bridge"]), denied: no }];
const ask = (m, denied, t = told) => withoutTheCause({ meaning: m, denied, told: t, cues });
test("the told cause supposed away: what else could bring it about was not told", () => assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), yesAt), { gap: "other_causes_not_told", rests: ["t1"] }));
test("the told cause supposed present: it is answered yes, and its denial no", () => { assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), no), { follows: true, rests: ["t1"] }); assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), rootAt), { follows: false, rests: ["t1"] }); });
test("another told cause that brings the effect about answers yes when the first is supposed away", () => { const both = [...told, { id: "t2", meaning: two("because", ["close", "road"], ["rise", "river"]), denied: no }]; assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), yesAt, both), { follows: true, rests: ["t1", "t2"] }); });
test("a supposition that is neither the cause nor its denial is not taken for either", () => assert.deepEqual(ask(two("if", ["close", "road"], ["stand", "bridge"]), no), { gap: "supposed_cause_not_told_of_effect", rests: ["t1"] }));
test("an unrelated effect or a different thing supposed is answered as not told", () => { assert.deepEqual(ask(two("if", ["close", "school"], ["collapse", "bridge"]), yesAt), { gap: "effect_not_told_from_cause", rests: ["t1"] }); assert.deepEqual(ask(two("if", ["close", "road"], ["rain", "it"]), no), { gap: "supposed_cause_not_told_of_effect", rests: ["t1"] }); });
test("a temporal telling is answered as order, not cause", () => assert.deepEqual(ask(two("if", ["close", "road"], ["collapse", "bridge"]), yesAt, [{ id: "t2", meaning: two("after", ["close", "road"], ["collapse", "bridge"]), denied: no }]), { gap: "told_relation_is_temporal_not_cause", rests: ["t2"] }));
test("unless supposes the denial", () => assert.deepEqual(ask(two("unless", ["close", "road"], ["collapse", "bridge"]), no), { gap: "other_causes_not_told", rests: ["t1"] }));
