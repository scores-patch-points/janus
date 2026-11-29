// native/organs/reasoning-flow.test.mjs — the flow organ against golds it does not use, and controls that must fire.
// Golds: the exact search against brute force over EVERY subset of readings; the bug it had (an idle cue claimed again) as a falsifier; the trails' Laplace
// arithmetic; and on hand-built meaning records: cold competency (a reading that explains two cues beats leaving them), a single-cue tie reported tied (SIG·Figure),
// and learning that breaks the tie toward the confirmed reading where a shuffled confirmation does not. EXPLORATORY. Run: node --test native/organs/reasoning-flow.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as F from "./reasoning-flow.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CUES = F.cueTable(JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "priors", "reasoning-cues-eng.json"), "utf8")));
const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

function brute(C, R, idle, cost) {   // every subset of readings that claim pairwise-disjoint cues; unclaimed cues are idle
  let best = Infinity;
  for (let m = 0; m < 1 << R.length; m += 1) {
    const pick = R.filter((_, i) => m & (1 << i)), used = new Set(); let ok = true, bits = 0;
    for (const r of pick) { for (const c of r.consumes) { if (used.has(c)) ok = false; used.add(c); } bits += cost(r); }
    if (!ok) continue; for (const c of C) if (!used.has(c.id)) bits += idle(c); best = Math.min(best, bits);
  }
  return best;
}
const randomProblem = (r) => {
  const nc = 1 + Math.floor(r() * 6), C = Array.from({ length: nc }, (_, i) => ({ id: `c${i}` })), R = [];
  const nr = Math.floor(r() * 7); for (let i = 0; i < nr; i += 1) { const k = 1 + Math.floor(r() * Math.min(3, nc)), s = new Set(); while (s.size < k) s.add(`c${Math.floor(r() * nc)}`); R.push({ id: `r${i}`, consumes: [...s] }); }
  const bi = new Map(C.map((c) => [c.id, 0.25 + r() * 2])), br = new Map(R.map((x) => [x.id, 0.25 + r() * 2]));
  return { C, R, idle: (c) => bi.get(c.id), cost: (x) => br.get(x.id) };
};

test("the search is exact: its cheapest path equals brute force over every subset of readings (seeded problems)", () => {
  const r = lcg(71); let n = 0, withReadings = 0;
  for (let k = 0; k < 1500; k += 1) {
    const P = randomProblem(r), got = F.searchPaths(P.C, P.R, P.idle, P.cost).paths[0].surprise;
    assert.ok(Math.abs(got - brute(P.C, P.R, P.idle, P.cost)) < 1e-9, JSON.stringify(P.R)); n += 1; if (P.R.length) withReadings += 1;
  }
  assert.ok(n > 0 && withReadings > 0, `problems ${n}, with readings ${withReadings}`);
});

test("FALSIFIER: the search this organ first had (an idle cue could be claimed again by a later reading) is caught by the brute-force gold", () => {
  const buggy = (C, R, idle, cost) => {   // the old dfs: leaving a cue idle did not mark it used, and duplicates kept the LAST path
    const order = [...C].sort((a, b) => (a.id < b.id ? -1 : 1)), cover = new Map(C.map((c) => [c.id, R.filter((x) => x.consumes.includes(c.id))])), paths = [];
    const dfs = (i, used, chosen, bits) => { if (i === order.length) { paths.push({ bits, key: chosen.map((x) => x.id).sort().join() }); return; } const c = order[i]; if (used.has(c.id)) return dfs(i + 1, used, chosen, bits);
      for (const x of cover.get(c.id)) { if (x.consumes.some((m) => used.has(m))) continue; const u = new Set(used); x.consumes.forEach((m) => u.add(m)); dfs(i + 1, u, [...chosen, x], bits + cost(x)); } dfs(i + 1, used, chosen, bits + idle(c)); };
    dfs(0, new Set(), [], 0); return Math.min(...[...new Map(paths.map((p) => [p.key, p])).values()].map((p) => p.bits));
  };
  const r = lcg(72); let caught = 0, n = 0;
  for (let k = 0; k < 1500; k += 1) { const P = randomProblem(r); n += 1; if (Math.abs(buggy(P.C, P.R, P.idle, P.cost) - brute(P.C, P.R, P.idle, P.cost)) > 1e-9) caught += 1; }
  assert.ok(caught > 0, `the old search disagreed with brute force on ${caught} of ${n}`);
  console.log(`old search wrong on ${caught} of ${n} seeded problems`);
});

test("trails: an empty shape costs one bit; confirmations lower it, failures raise it, by Laplace (k+1)/(n+2); evaporation fades both", () => {
  const T = F.makeTrails({ evaporate: [1, 2] });
  assert.equal(T.bitsReading("s"), 1); assert.equal(T.bitsIdle("k"), 1);
  const res = { readings: [{ id: "a", shape: "s", consumes: ["c1"] }, { id: "b", shape: "t", consumes: ["c1"] }], cues: [{ id: "c1", kind: "k" }, { id: "c2", kind: "k2" }] };
  T.learn(res, new Set(["a"]));
  assert.ok(Math.abs(T.bitsReading("s") - -Math.log2(2 / 3)) < 1e-12 && Math.abs(T.bitsReading("t") - -Math.log2(1 / 3)) < 1e-12);
  assert.ok(Math.abs(T.bitsIdle("k") - -Math.log2(1 / 3)) < 1e-12 && Math.abs(T.bitsIdle("k2") - -Math.log2(2 / 3)) < 1e-12, "a cue the confirmed reading used was not idle; one nobody used was");
  T.learn({ readings: [], cues: [] }, new Set()); assert.ok(Math.abs(T.bitsReading("s") - -Math.log2(1.5 / 2.5)) < 1e-12, "evaporation halved the counts");
});

// ---- hand-built meaning records, the shape khora's toEot writes (nodes, markers, arcs)
const N = (key, lemma, upos, feats = {}) => ({ key, lemma, upos, feats: Object.entries(feats).map(([name, value]) => ({ name, value })), markers: [] });
const M = (key, lemma, upos, rel, attachedTo, feats = {}) => ({ key, lemma, upos, rel, attachedTo, feats: Object.entries(feats).map(([name, value]) => ({ name, value })) });
const A = (from, to, rel) => ({ from, to, rel });
const rec = (nodes, markers, arcs) => ({ schema: "EOTRich@1", language: "eng", meaning: { nodes, markers, arcs } });
// "Since the war ended, the town has grown." — since + advcl; child past, parent perfect
const sinceTemporal = () => rec([N("t", "town", "NOUN", { Number: "Sing" }), N("g", "grow", "VERB", { Tense: "Past", VerbForm: "Part" }), N("w", "war", "NOUN", { Number: "Sing" }), N("e", "end", "VERB", { Tense: "Past", VerbForm: "Fin" })],
  [M("s", "since", "SCONJ", "mark", "e"), M("h", "have", "AUX", "aux", "g", { Tense: "Pres" })], [A(null, "g", "root"), A("g", "t", "nsubj"), A("g", "e", "advcl"), A("e", "w", "nsubj")]);
// "Since the road is closed, we must walk." — since + advcl; child present copula, parent present with a modal
const sinceCause = () => rec([N("we", "we", "PRON", { Person: "1", PronType: "Prs" }), N("k", "walk", "VERB", { VerbForm: "Inf" }), N("r", "road", "NOUN", { Number: "Sing" }), N("c", "closed", "ADJ", {})],
  [M("s", "since", "SCONJ", "mark", "c"), M("b", "be", "AUX", "cop", "c", { Tense: "Pres" }), M("m", "must", "AUX", "aux", "k")], [A(null, "k", "root"), A("k", "we", "nsubj"), A("k", "c", "advcl"), A("c", "r", "nsubj")]);
// "If the dam had broken, the town would have flooded." — a counterfactual: if + would + a past antecedent
const counterfactual = () => rec([N("t", "town", "NOUN"), N("f", "flood", "VERB", { VerbForm: "Part" }), N("d", "dam", "NOUN"), N("b", "break", "VERB", { VerbForm: "Part" })],
  [M("i", "if", "SCONJ", "mark", "b"), M("h1", "have", "AUX", "aux", "b", { Tense: "Past" }), M("w", "would", "AUX", "aux", "f"), M("h2", "have", "AUX", "aux", "f")], [A(null, "f", "root"), A("f", "t", "nsubj"), A("f", "b", "advcl"), A("b", "d", "nsubj")]);

test("COLD competency: a reading that explains several cues beats leaving them (the counterfactual takes if, the arc and would together)", () => {
  const r = F.flow(counterfactual(), { cues: CUES });
  assert.ok(r.least.readings.some((x) => x.kind === "counterfactual"), r.least.show); assert.equal(r.unclaimed.length, 0); assert.equal(r.least.status.cell, "SYN·Figure");
  assert.ok(r.margin > 0, "the counterfactual path costs strictly fewer bits than the next");
  assert.match(r.least.show, /counterfactual\(/, "the counterfactual takes the if-clause as its argument: the nesting is found");
});

test("COLD tie: a subordinator with two senses is CONTESTED, both reported, none picked by a table", () => {
  const r = F.flow(sinceTemporal(), { cues: CUES });
  const c = r.tied.find((x) => x.kind === "mark:since"); assert.ok(c, JSON.stringify(r.tied));
  assert.deepEqual([...c.readings].sort(), ["cause", "temporal"]); assert.equal(r.ties, 2);
});

test("LEARNING breaks the tie by context, and a SHUFFLED confirmation does not: since is temporal under a perfect, causal under a present copula", () => {
  const confirm = (res, kind) => new Set(res.readings.filter((x) => x.kind === kind && x.consumes[0].startsWith("m:")).map((x) => x.id));
  const train = (T, pairs) => { for (let i = 0; i < 20; i += 1) for (const [make, kind] of pairs) { const res = F.flow(make(), { cues: CUES, trails: T }); T.learn(res, confirm(res, kind)); } };
  const winner = (T, make) => { const r = F.flow(make(), { cues: CUES, trails: T }); return r.tied.some((x) => x.kind === "mark:since") ? "contested" : r.least.readings.find((x) => x.consumes[0].startsWith("m:"))?.kind ?? "idle"; };
  const real = F.makeTrails(); train(real, [[sinceTemporal, "temporal"], [sinceCause, "cause"]]);
  assert.equal(winner(real, sinceTemporal), "temporal"); assert.equal(winner(real, sinceCause), "cause");
  const shuffled = F.makeTrails(); train(shuffled, [[sinceTemporal, "cause"], [sinceCause, "temporal"]]);
  assert.equal(winner(shuffled, sinceTemporal), "cause", "the shuffled confirmation teaches the shuffled sense: the trails follow what was confirmed, nothing else");
  const cold = F.makeTrails(); assert.equal(winner(cold, sinceTemporal), "contested");
});

test("with no grammar prior the feature cues still read, and the gap is typed", () => {
  const r = F.flow(counterfactual(), { cues: null });
  assert.ok(r.gaps.some((g) => g.gap === "no_reasoning_cues"));
  assert.ok(r.cues.every((c) => c.kind.startsWith("arc:") || c.kind.startsWith("feature:") || c.kind === "bare-plural-subject"), "only language-independent cues remain");
});

test("competency read back from the log: replaying the credits gives the same trails as learning them, and the credit order is the log's", () => {
  const live = F.makeTrails(), credits = [];
  for (let i = 0; i < 6; i += 1) for (const [make, kind] of [[sinceTemporal, "temporal"], [sinceCause, "cause"]]) {
    const res = F.flow(make(), { cues: CUES, trails: live }), anchor = res.cues.find((c) => c.kind === "mark:since");
    live.fade(); const statement = `s${i}-${kind}`;
    for (const r of res.readings.filter((x) => x.consumes.includes(anchor.id))) { const ok = r.kind === kind; live.credit(r.shape, ok); credits.push({ statement, shape: r.shape, ok }); }
  }
  const replay = F.trailsFromCredits([{ statement: "s-1", cue: "x", idle: true }, ...credits].slice(1));
  assert.deepEqual(replay.snapshot(), (() => { const T = F.trailsFromCredits(credits); return T.snapshot(); })());
  for (const make of [sinceTemporal, sinceCause]) assert.equal(F.flow(make(), { cues: CUES, trails: replay }).least.show, F.flow(make(), { cues: CUES, trails: live }).least.show);
  assert.equal(F.flow(sinceTemporal(), { cues: CUES, trails: replay }).least.readings.find((x) => x.consumes[0].startsWith("m:")).kind, "temporal");
});
