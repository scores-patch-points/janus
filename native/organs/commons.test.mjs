// native/organs/commons.test.mjs — the commons organ against golds it does not use, and controls that must fire.
// Golds: the stage game's equilibria against best-reply dynamics and the continuous closed form; the all-cap trajectory against a recurrence written here;
// rationing against exact fractions; payoffs against a conservation law; a season against its own audit, and a tampered season against the audit.
// EXPLORATORY: seeded fixtures, nothing held out. The model's experiment (fresh seeds, preregistered) is experiments/commons/. Run: node --test native/organs/commons.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "./commons.js";
import { frac, cmp } from "./bayes.js";

const r01 = (r, lo, hi) => lo + Math.floor((r() / 4294967296) * (hi - lo + 1));

test("SINGLE TURN: every pure Nash equilibrium (all profiles enumerated) contains best-reply dynamics' rest point, and over-appropriates against the optimum", () => {
  const r = C.lcg(41); let games = 0, withBR = 0, tragedy = 0, strict = 0, cycles = 0;
  for (let k = 0; k < 300; k += 1) {
    const G = { n: r01(r, 2, 4), e: r01(r, 3, 7), a: r01(r, 4, 12), b: 1 };
    const ne = C.stageNash(G), opt = C.stageOptimum(G), br = C.maximalReplyDynamics(G); games += 1;
    if (br === null) cycles += 1; else { assert.ok(ne.some((p) => p.join() === br.join()), `best-reply rest point ${br} is a Nash equilibrium of ${JSON.stringify(G)}`); withBR += 1; }
    const optMax = Math.max(...opt.totals);
    for (const p of ne) { const X = p.reduce((s, x) => s + x, 0); assert.ok(X >= Math.min(...opt.totals), `an equilibrium total ${X} below the optimum ${opt.totals} in ${JSON.stringify(G)}`); }
    // the continuous closed form: Nash total n(a-1)/(b(n+1)) against the optimum (a-1)/(2b), exact fractions
    const xn = frac(G.n * (G.a - 1), G.b * (G.n + 1)), xo = frac(G.a - 1, 2 * G.b);
    assert.ok(cmp(xn, xo) >= 0, "the closed-form Nash total is never below the optimum");
    if (ne.length && ne.every((p) => p.reduce((s, x) => s + x, 0) > optMax)) { tragedy += 1; if (cmp(xn, xo) > 0) strict += 1; }
  }
  assert.ok(withBR > 0 && tragedy > 0, `games ${games}, best-reply rest points checked ${withBR}, cycles ${cycles}, every equilibrium over-appropriates in ${tragedy} (strict in the closed form ${strict})`);
  console.log(`stage games ${games}: best-reply rest points ${withBR}, cycles ${cycles}, every equilibrium over-appropriates in ${tragedy}`);
});

test("SINGLE TURN in the renewable commons: taking the cap is weakly dominant in one round (every profile of the others enumerated), so the prediction is all-cap", () => {
  let checked = 0;
  for (const n of [2, 3, 4]) for (const cap of [2, 3, 5]) for (const S of [0, 1, cap, n * cap - 1, n * cap, 3 * n * cap]) { const m = C.myopicTake({ n, cap }, S); assert.ok(m.dominant, JSON.stringify({ n, cap, S, m })); checked += 1; }
  assert.ok(checked > 0);
});

test("the all-cap trajectory equals a recurrence written here, and dies at the dials' values", () => {
  const D = C.DIALS; let S = D.K, t = 0;
  while (S > 0 && t < 100) { const H = Math.min(S, D.n * D.cap), E = S - H; S = Math.min(D.K, E + Math.floor((D.r[0] * E * (D.K - E)) / (D.r[1] * D.K))); t += 1; }
  assert.equal(C.allCapCollapse(D), S === 0 ? t : null);
  assert.ok(D.n * D.cap > C.msy(D).Y, "the dials make a dilemma: n x cap exceeds the maximum sustainable yield");
  const all = C.makeGroup({ strategies: new Array(D.n).fill("G"), institution: [], K: D.K }), res = C.season(all, D, C.lcg(1));
  assert.equal(res.survived, false); assert.equal(res.rounds, t, "an all-greedy group with no institution dies on the predicted round");
});

test("maximum sustainable yield by scan equals the regrowth at the logistic's continuous peak K/2 (the floor can only flatten the top, never move it)", () => {
  const r = C.lcg(43); let n = 0, plateau = 0;
  for (let k = 0; k < 200; k += 1) {
    const R = { K: r01(r, 10, 400), r: [r01(r, 1, 3), r01(r, 2, 6)] }, m = C.msy(R), g = (E) => C.regrow(E, R) - E;
    assert.equal(m.Y, Math.max(g(Math.floor(R.K / 2)), g(Math.ceil(R.K / 2))), `K ${R.K}`);
    if (m.E !== Math.floor(R.K / 2) && m.E !== Math.ceil(R.K / 2)) plateau += 1; n += 1;
  }
  console.log(`msy: ${n} stocks, ${plateau} with a flat top (the smallest maximising escapement is below K/2)`);
  assert.ok(n > 0);
});

test("rationing: never more than the stock, never more than a take, sums to min(takes, stock), and is within one unit of the exact proportional share", () => {
  const r = C.lcg(44); let cut = 0, whole = 0;
  for (let k = 0; k < 3000; k += 1) {
    const takes = Array.from({ length: r01(r, 1, 7) }, () => r01(r, 0, 9)), S = r01(r, 0, 40), h = C.ration(takes, S), H = takes.reduce((s, x) => s + x, 0);
    assert.equal(h.reduce((s, x) => s + x, 0), Math.min(H, S));
    h.forEach((x, i) => { assert.ok(x <= takes[i] && x >= 0); if (H > S) { const lo = Math.floor((takes[i] * S) / H); assert.ok(x === lo || x === lo + 1, `share ${x} of ${takes[i]}*${S}/${H}`); } });
    if (H > S) cut += 1; else whole += 1;
  }
  assert.ok(cut > 0 && whole > 0, `rationed ${cut}, whole ${whole}`);
});

test("a season keeps its own accounts (audit), payoffs obey the conservation law n x harvest - n^2 x levy, and a seed replays exactly", () => {
  const D = { ...C.DIALS, levy: 1 }, r = C.lcg(45); let seasons = 0, fines = 0, rationed = 0;
  for (let k = 0; k < 400; k += 1) {
    const inst = C.NAMES.filter(() => r() < 2 ** 31), st = Array.from({ length: D.n }, () => (r() < 2 ** 32 / 3 ? "G" : "R"));
    const seed = r(), g1 = C.makeGroup({ strategies: st, institution: inst, K: D.K }), g2 = C.makeGroup({ strategies: st, institution: inst, K: D.K });
    const a = C.season(g1, D, C.lcg(seed)), b = C.season(g2, D, C.lcg(seed));
    assert.deepEqual(a, b, "the same seed replays the same season");
    assert.deepEqual(C.auditSeason(a.trace, D), []);
    const levied = a.trace.filter((x) => x.watching).length * D.levy;
    assert.equal(a.pay.reduce((s, x) => s + x, 0), D.n * a.harvest - D.n * D.n * levied, "fines are transfers; only the levy leaves");
    seasons += 1; fines += a.trace.reduce((s, x) => s + x.fine.filter((f) => f > 0).length, 0); rationed += a.trace.filter((x) => x.takes.reduce((s, y) => s + y, 0) > x.S).length;
  }
  assert.ok(seasons > 0 && fines > 0 && rationed > 0, `seasons ${seasons}, fines ${fines}, rationed rounds ${rationed}`);
});

test("FALSIFIER: a tampered season (a fine on a member who kept the rule, a stock that regrew wrongly, a levy with nobody watching) is caught by the audit", () => {
  const D = C.DIALS, g = C.makeGroup({ strategies: ["G", "R", "R", "R", "R", "R"], institution: C.NAMES, K: D.K }), a = C.season(g, D, C.lcg(7));
  const t1 = structuredClone(a.trace), i = t1[0].takes.findIndex((x) => x <= t1[0].shared);
  assert.ok(i >= 0, "a member kept the rule in round 0"); t1[0].fine[i] = 2; assert.ok(C.auditSeason(t1, D).some((x) => x.includes("without breaking a stated rule")));
  const t2 = structuredClone(a.trace); t2[0].after += 1; assert.ok(C.auditSeason(t2, D).some((x) => x.includes("regrowth gives")));
  const t3 = structuredClone(a.trace); t3[0].watching = false; t3[0].levy = 1; assert.ok(C.auditSeason(t3, D).length > 0);
});

test("CONTROL against a rigged model: with no condition present, every group dies whatever its strategies, as the single-turn game predicts", () => {
  const D = C.DIALS; let died = 0, n = 0;
  for (let seed = 1; seed <= 60; seed += 1) for (let k = 0; k <= D.n; k += 1) {
    const g = C.makeGroup({ strategies: Array.from({ length: D.n }, (_, i) => (i < k ? "G" : "R")), institution: [], K: D.K }), rng = C.lcg(seed * 31 + k);
    let alive = true; for (let s = 0; s < 3 && alive; s += 1) alive = C.season(g, D, rng).survived; died += alive ? 0 : 1; n += 1;
  }
  assert.equal(died, n, `with no institution ${died} of ${n} groups died within three seasons`);
});

test("the six conditions are SEP's words (free-rider §4), and an institution outside them is refused", () => {
  assert.deepEqual(C.NAMES, ["information", "importance", "reputation", "communication", "monitoring", "capital"]);
  assert.ok(C.CONDITIONS.monitoring.startsWith("informal monitoring and sanctioning"));
  assert.throws(() => C.makeGroup({ strategies: ["R"], institution: ["property"], K: 10 }), TypeError);
});
