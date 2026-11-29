// experiments/commons/run.mjs — CM-1, preregistered in PREREG.md. `node experiments/commons/run.mjs --stamp` writes STAMP.json (once, before the run);
// `node experiments/commons/run.mjs` refuses unless PREREG.md, the organ and this file hash to their stamp, then runs ONCE and writes results.json and RESULTS.md.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { fileURLToPath } from "node:url";
import * as C from "../../native/organs/commons.js";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", ".."), FILES = ["experiments/commons/PREREG.md", "native/organs/commons.js", "experiments/commons/run.mjs"];
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
if (process.argv.includes("--stamp")) {
  if (fs.existsSync(path.join(HERE, "STAMP.json"))) throw new Error("CM-1 is already stamped; a change is an amendment");
  fs.writeFileSync(path.join(HERE, "STAMP.json"), JSON.stringify({ experiment: "CM-1", utc: new Date().toISOString(), seeds: "20261129000 + k, k = 0..29", sha256: Object.fromEntries(FILES.map((f) => [f, sha(f)])) }, null, 2) + "\n");
  console.log("stamped"); process.exit(0);
}
// --dry OUTDIR: the instrument on DEV seeds 1..30 (never the fresh ones), written outside the experiment; it checks the code runs, it is not a result
const DRY = process.argv.includes("--dry") ? process.argv[process.argv.indexOf("--dry") + 1] : null;
const STAMP = DRY ? { utc: "DRY RUN on dev seeds", sha256: Object.fromEntries(FILES.map((f) => [f, sha(f)])) } : JSON.parse(fs.readFileSync(path.join(HERE, "STAMP.json"), "utf8"));
if (!DRY) { for (const f of FILES) if (sha(f) !== STAMP.sha256[f]) throw new Error(`CM-1 refuses: ${f} no longer hashes to its stamp`); if (fs.existsSync(path.join(HERE, "results.json"))) throw new Error("CM-1 has run once already"); }
const OUT = DRY ?? HERE;

const SEEDS = Array.from({ length: 30 }, (_, k) => (DRY ? 1 + k : 20261129000 + k)), D = C.DIALS, ALL = C.NAMES, { Y: MSY } = C.msy(D);
const wilson = (x, n) => { if (n === 0) return [0, 0]; const z = 1.959963984540054, p = x / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), h = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)); return [(c - h) / d, (c + h) / d]; };
const disjointBelow = (a, b) => a.ci[1] < b.ci[0];   // a's interval wholly below b's

function fixed(inst, dials = D) {
  let alive = 0, started = 0, late = 0, groupSeasons = 0, net = 0, rounds = 0;
  for (const seed of SEEDS) {
    const r = C.evolve({ seed, dials, institution: inst, selection: "none", innovation: false, groups: 24, seasons: 20 }), ps = r.perSeason;
    started += 24; alive += ps.at(-1).alive - ps.at(-1).died; late += ps.slice(1).reduce((a, x) => a + x.died, 0);
    groupSeasons += ps.reduce((a, x) => a + x.alive, 0); net += ps.reduce((a, x) => a + x.yieldPerRound, 0); rounds += ps.reduce((a, x) => a + x.roundsRun, 0);
  }
  return { alive, started, survival: alive / started, ci: wilson(alive, started), lateDeaths: late, groupSeasons, yieldOverMSY: rounds ? net / rounds / MSY : null };
}
function evo(institution, selection, dials = D) {
  const per = [];
  for (const seed of SEEDS) {
    const r = C.evolve({ seed, dials, institution, selection, groups: 24, seasons: 200 }), ps = r.perSeason, f = r.final;
    const living = f.alive - f.died;
    per.push({ seed, extinct: r.extinct, freq: Object.fromEntries(ALL.map((c) => [c, f.alive ? f.inst[c] / f.alive : null])), deaths: ps.reduce((a, x) => a + x.died, 0),
      lateDeaths: ps.slice(1).reduce((a, x) => a + x.died, 0), groupSeasons: ps.slice(1).reduce((a, x) => a + x.alive, 0), greedyShare: f.agents ? f.greedy / f.agents : null, living,
      yieldOverMSY: ps.reduce((a, x) => a + x.roundsRun, 0) ? ps.reduce((a, x) => a + x.yieldPerRound, 0) / ps.reduce((a, x) => a + x.roundsRun, 0) / MSY : null });
  }
  return per;
}
function permTest(a, b, perms = 10000) {   // one-sided: mean(a) > mean(b); a, b arrays of numbers (nulls dropped)
  const xs = [...a, ...b], na = a.length, mean = (v) => v.reduce((s, x) => s + x, 0) / v.length, obs = mean(a) - mean(b), rng = C.lcg(20261129);
  let ge = 0; for (let k = 0; k < perms; k += 1) { const ys = [...xs]; for (let i = ys.length - 1; i > 0; i -= 1) { const j = Math.floor((rng() / 4294967296) * (i + 1)); [ys[i], ys[j]] = [ys[j], ys[i]]; } if (mean(ys.slice(0, na)) - mean(ys.slice(na)) >= obs) ge += 1; }
  return { diff: obs, p: (ge + 1) / (perms + 1) };
}
const spearman = (xs, ys) => { const rank = (v) => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]), r = new Array(v.length); let i = 0; while (i < o.length) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j += 1; for (let k = i; k <= j; k += 1) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; }; const a = rank(xs), b = rank(ys), m = (v) => v.reduce((s, x) => s + x, 0) / v.length, ma = m(a), mb = m(b); let n = 0, da = 0, db = 0; for (let i = 0; i < a.length; i += 1) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db); };

const out = { experiment: "CM-1", stamp: STAMP, split: "FRESH-SEEDS (never run before), EXPLORATORY model", msy: MSY };
// A
out.A = { allCapDiesAtRound: C.allCapCollapse(D), capWeaklyDominant: [0, 1, 12, 29, 30, 100].every((S) => C.myopicTake({ n: D.n, cap: D.cap }, S).dominant) };
// B
out.B = { NONE: fixed([]), ALL6: fixed(ALL), without: Object.fromEntries(ALL.map((c) => [c, fixed(ALL.filter((x) => x !== c))])), alone: Object.fromEntries(ALL.map((c) => [c, fixed([c])])) };
// C
const real = evo({ chance: [1, 2] }, "groups"), nul = evo({ chance: [1, 2] }, "revive");
const sel = Object.fromEntries(ALL.map((c) => { const a = real.map((x) => x.freq[c]).filter((x) => x !== null), b = nul.map((x) => x.freq[c]).filter((x) => x !== null), t = permTest(a, b); return [c, { real: a.reduce((s, x) => s + x, 0) / (a.length || 1), null: b.reduce((s, x) => s + x, 0) / (b.length || 1), nReal: a.length, nNull: b.length, ...t, selected: t.p < 0.05 / 6 }]; }));
const lateRate = (per) => { const d = per.reduce((s, x) => s + x.lateDeaths, 0), g = per.reduce((s, x) => s + x.groupSeasons, 0); return { deaths: d, groupSeasons: g, rate: g ? d / g : null, ci: wilson(d, g) }; };
out.C = { selection: sel, realLate: lateRate(real), nullLate: lateRate(nul), realExtinct: real.filter((x) => x.extinct).length, nullExtinct: nul.filter((x) => x.extinct).length,
  realYieldOverMSY: real.map((x) => x.yieldOverMSY), nullYieldOverMSY: nul.map((x) => x.yieldOverMSY), realGreedy: real.map((x) => x.greedyShare) };
// D
const nothing = evo([], "groups"); out.D = { extinct: nothing.filter((x) => x.extinct).length, of: nothing.length };
// E
const sizes = [3, 5, 6, 10, 15, 30]; out.E = Object.fromEntries(sizes.map((n) => [n, fixed(ALL, { ...D, n, cap: 30 / n })]));
out.E.spearman = spearman(sizes, sizes.map((n) => out.E[n].survival));
// F
const costly = evo({ chance: [1, 2] }, "groups", { ...D, levy: 1 });
out.F = { selectionWithLevy1: Object.fromEntries(ALL.map((c) => { const a = costly.map((x) => x.freq[c]).filter((x) => x !== null), b = nul.map((x) => x.freq[c]).filter((x) => x !== null), t = permTest(a, b); return [c, { real: a.reduce((s, x) => s + x, 0) / (a.length || 1), ...t }]; })), extinct: costly.filter((x) => x.extinct).length };

// verdicts
const V = [];
V.push(["P1", out.A.allCapDiesAtRound !== null && out.A.capWeaklyDominant, `all-cap dies at round ${out.A.allCapDiesAtRound}; cap weakly dominant: ${out.A.capWeaklyDominant}`]);
V.push(["P2", out.B.NONE.alive === 0, `NONE alive ${out.B.NONE.alive}/${out.B.NONE.started}`]);
V.push(["P3", disjointBelow(out.B.NONE, out.B.ALL6), `ALL6 ${out.B.ALL6.alive}/${out.B.ALL6.started} ${out.B.ALL6.ci.map((x) => x.toFixed(3))} vs NONE ${out.B.NONE.ci.map((x) => x.toFixed(3))}`]);
for (const c of ALL) V.push([`P4-${c}`, disjointBelow(out.B.without[c], out.B.ALL6), `ALL6-${c} ${out.B.without[c].alive}/${out.B.without[c].started} ${out.B.without[c].ci.map((x) => x.toFixed(3))}`]);
for (const c of ALL) V.push([`P5-${c}`, disjointBelow(out.B.alone[c], out.B.ALL6), `${c} alone ${out.B.alone[c].alive}/${out.B.alone[c].started}`]);
for (const c of ALL) V.push([`P6-${c}`, sel[c].selected, `freq real ${sel[c].real.toFixed(3)} null ${sel[c].null.toFixed(3)} p ${sel[c].p.toFixed(5)} (n ${sel[c].nReal}/${sel[c].nNull})`]);
V.push(["P7", out.C.realLate.ci[1] < out.C.nullLate.ci[0], `late deaths per group-season real ${out.C.realLate.rate?.toFixed(4)} ${out.C.realLate.ci.map((x) => x.toFixed(4))} null ${out.C.nullLate.rate?.toFixed(4)} ${out.C.nullLate.ci.map((x) => x.toFixed(4))}`]);
V.push(["P8", out.D.extinct === out.D.of, `extinct ${out.D.extinct}/${out.D.of}`]);
V.push(["P9", out.E.spearman < 0 && disjointBelow(out.E[30], out.E[3]), `spearman ${out.E.spearman.toFixed(3)}; survival by n ${sizes.map((n) => `${n}:${out.E[n].survival.toFixed(3)}`).join(" ")}`]);
out.verdicts = V.map(([id, held, detail]) => ({ id, held, detail }));
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(out, null, 1) + "\n");

const md = [`# CM-1 RESULTS — the commons, single turn against evolution`, ``, `Split: FRESH SEEDS (20261129000 + k, k = 0..29, never run before), EXPLORATORY model. Stamp ${STAMP.utc}; organ sha256 \`${STAMP.sha256["native/organs/commons.js"]}\`.`, `This is what FOLLOWS inside the model from declared conditions; it is not evidence about human groups (PREREG §0).`, ``, `| prediction | held | detail |`, `|---|---|---|`, ...out.verdicts.map((v) => `| ${v.id} | ${v.held ? "HELD" : "**FALSIFIED**"} | ${v.detail} |`), ``,
  `## Fixed institutions (24 groups x 20 seasons x 30 seeds)`, ``, `| arm | alive / started | Wilson 95% | late deaths | yield / MSY |`, `|---|---|---|---|---|`,
  ...[["NONE", out.B.NONE], ["ALL6", out.B.ALL6], ...ALL.map((c) => [`ALL6 − ${c}`, out.B.without[c]]), ...ALL.map((c) => [`${c} alone`, out.B.alone[c]])].map(([k, r]) => `| ${k} | ${r.alive} / ${r.started} | ${r.ci.map((x) => x.toFixed(3)).join("–")} | ${r.lateDeaths} | ${r.yieldOverMSY?.toFixed(3) ?? "—"} |`), ``,
  `## Evolution from a random start (200 seasons; REAL = group selection, NULL = revive)`, ``, `| condition | REAL freq | NULL freq | diff | p (one-sided, 10,000 perms) | selected (p < 0.05/6) |`, `|---|---|---|---|---|---|`,
  ...ALL.map((c) => `| ${c} | ${sel[c].real.toFixed(3)} | ${sel[c].null.toFixed(3)} | ${sel[c].diff.toFixed(3)} | ${sel[c].p.toFixed(5)} | ${sel[c].selected ? "yes" : "**no**"} |`), ``,
  `Extinct worlds: REAL ${out.C.realExtinct}/30, NULL ${out.C.nullExtinct}/30. From nothing: ${out.D.extinct}/${out.D.of} extinct.`, ``,
  `## Sensitivity (exploratory, no prediction): monitoring levy 1 a member a round`, ``, ...ALL.map((c) => `- ${c}: freq ${out.F.selectionWithLevy1[c].real.toFixed(3)}, p ${out.F.selectionWithLevy1[c].p.toFixed(5)}`), `- extinct ${out.F.extinct}/30`, ``];
fs.writeFileSync(path.join(OUT, "RESULTS.md"), md.join("\n"));
console.log(md.join("\n"));
