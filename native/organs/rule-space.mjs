// janus/native/organs/rule-space.mjs — EVERY RULE SHE COULD THINK OF FOR A THING, COUNTED AND PRICED BEFORE ANY RESULT IS LOOKED AT. PURE.
// Built from the frame and from the cases without their results. The price of a rule is how many choices it took to say it, in bits; the shares of all quantities sum to at most 1.
import { standings, tableOf, measure } from "./rule-form.mjs";
export const LIMIT = 200000; // rules of one part; past it the dearest class is left out and named, never cut in silence
const pairsOf = (xs, f) => { const o = []; for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (f(xs[i], xs[j])) o.push([xs[i], xs[j]]); return o; };
/** gives each domain its tests, standings and comparisons, and lists the quantities by class */
export function quantitiesOf(F, doms, { amounts = true } = {}) {
  const Q = []; doms.forEach((d, dom) => {
    d.tests = []; d.attrs.forEach((x, a) => { for (const v of x.vals) if (!(x.time && v > 1)) d.tests.push([a, "=", v]); if (!x.time && x.vals.length > 2) for (const v of x.vals) { if (!x.num) d.tests.push([a, "≠", v]); else if (v !== x.vals[0]) { d.tests.push([a, "≥", v]); } if (x.num && v !== x.vals.at(-1) && v !== x.vals[0]) d.tests.push([a, "≤", v]); } });
    d.stand = standings(F, d); d.pair = []; d.attrs.forEach((x, a) => { if (!x.cmp) return; d.pair.push([a, "same"], [a, "not"]); if (x.num) { d.pair.push([a, "less"], [a, "more"]); for (let k = -3; k <= 3; k++) if (k && x.vals.length > 2) d.pair.push([a, "gap", k]); } });
    const T = d.tests.map((_, i) => i), at = (i) => d.tests[i], eq = T.filter((i) => at(i)[1] === "="), put = (cls, q) => Q.push({ dom, cls, ...q }), two = pairsOf(T, (i, j) => at(i)[0] !== at(j)[0]);
    for (const u of T) put("count1", { t: "count", u: [u] }); put("count1", { t: "count", u: [] }); for (const p of two) put("count2", { t: "count", u: p });
    for (const [u, w] of pairsOf(eq, (i, j) => at(i)[0] === at(j)[0])) { put("gap1", { t: "gap", u: [u], w: [w] }); for (const z of eq) if (at(z)[0] !== at(u)[0]) put("gap2", { t: "gap", u: [u, z], w: [w, z] }); }
    const few = T.filter((i) => at(i)[1] === "=" || at(i)[1] === "≠");
    if (d.k !== "steps" || d.timed) d.stand.forEach((s, si) => {
      d.pair.forEach((p, pi) => { if (p[1] === "gap" && !s.dir) return; if ((p[1] === "less" || p[1] === "more") && s.k === "both" && !d.placed && !d.timed) return; put("pairs1", { t: "pairs", s: si, p: pi, u: [], w: [] }); for (const u of few) { if (d.attrs[at(u)[0]].time) continue; put("pairs2", { t: "pairs", s: si, p: pi, u: [u], w: [] }); if (s.dir) put("pairs2", { t: "pairs", s: si, p: pi, u: [], w: [u] }); else put("pairs2", { t: "pairs", s: si, p: pi, u: [u], w: [u] }); } });
      const m = eq.filter((i) => d.attrs[at(i)[0]].cmp || /^(from|to)\d|toHolds/.test(d.attrs[at(i)[0]].k)); // regex-ok: an attribute's own id, not language
      if (s.k !== "both") for (const u of m) for (const w of m) { if (!s.dir && u > w) continue; put("marked", { t: "pairs", s: si, p: null, u: [u], w: [w], ...(!s.dir && u !== w ? { either: true } : {}) }); if (u !== w && (s.k === "after" || s.k === "ahead" || s.k === "then" || s.k === "next")) put("without", { t: "without", s: si, u: [u], w: [w] }); } });
    d.attrs.forEach((x, a) => { if (x.time) return; if (x.vals.length > 1 && d.k !== "steps") for (const u of [[], ...eq.filter((i) => at(i)[0] !== a).map((i) => [i])]) put("different", { t: "different", a, u }); if (x.num && x.cmp) { for (const u of [[], ...eq.filter((i) => at(i)[0] !== a).map((i) => [i])]) put("together", { t: "together", a, u }); for (const [u, w] of pairsOf(eq, (i, j) => at(i)[0] === at(j)[0] && at(i)[0] !== a)) put("gap1", { t: "balance", a, u: [u], w: [w] }); }
      if (amounts && !x.num && x.cmp && x.vals.length > 2 && x.vals.length < 6 && d.placed) { const cls = d.attrs.map((y, b) => [y, b]).filter(([y]) => y.place).flatMap(([, b]) => pairsOf(eq.filter((i) => at(i)[0] === b), () => true)); if (!cls.length || d.k !== "things") return; // an amount nobody showed: 0 to 3 for each value, the least 0 or 1, not all alike
        const N = x.vals.length; for (let c = 0; c < 4 ** N; c++) { const w = Array.from({ length: N }, (_, i) => Math.floor(c / 4 ** i) % 4), lo = Math.min(...w); if (lo > 1 || w.every((v) => v === w[0])) continue; for (const [u, z] of cls) put("amount", { t: "balance", a, amount: w, u: [u], w: [z] }); } } });
    if (d.k !== "steps") d.attrs.forEach((x, a) => { if (x.time || (!x.place && !x.cmp) || x.vals.length < 2) return; for (const u of [[], ...eq.filter((i) => at(i)[0] !== a && !d.attrs[at(i)[0]].time).map((i) => [i])]) for (const [has, k] of [["=", 1], ["=", 2], ["=", 3], ["≥", 1], ["≥", 2], ["≤", 1], ["≤", 2]]) put("each", { t: "each", a, of: x.vals, u, has, k }); });
    if (d.placed || d.timed) { const line = F.dirs.map((_, i) => F.dirs.map((__, j) => (i === j ? 1 : 0))), diag = F.D === 2 ? [[1, 1], [1, -1]] : [], ways = d.timed ? [["turn", "turn"]] : [...(F.D > 1 ? line.map((v, i) => [`along${i}`, [v]]) : []), ["straight", line], ...(F.D === 2 ? [["corner", diag], ["any", [...line, ...diag]]] : [])]; for (const [name, dd] of ways) for (const u of few) put("run", { t: "run", name, d: dd, u: [u] }); } });
  return Q;
}
/**
 * spaceOf(F, doms, inputs, { habits }) → { Q, V, atoms: { q, op, n }, w: Float64Array of shares, tally }
 * inputs: cases without results. A quantity that is the same in every one tells nothing apart and is left out (counted in the tally). habits: { class: how many held rules used it }.
 */
export function spaceOf(F, doms, inputs, { habits = null, amounts = true, numbers = "counted", limit = LIMIT } = {}) {
  let Q = quantitiesOf(F, doms, { amounts }); const offered = Q.length, tabs = inputs.map((c) => tableOf(F, doms, c)); const kept = [];
  for (const q of Q) { const vs = tabs.map((t) => measure(F, q, t)), got = [...new Set(vs.filter((v) => v !== null))].sort((a, b) => a - b); if (got.length > 1) kept.push([q, vs, got]); }
  const make = (list) => { const n = new Map(), A = []; for (const [q] of list) { const k = `${q.dom}|${q.cls}`; n.set(k, (n.get(k) ?? 0) + 1); } const cls = [...n.keys()], h = (k) => (habits?.[k.split("|")[1]] ?? 0) + 0.5, all = cls.reduce((s, k) => s + h(k), 0);
    list.forEach(([q, , got], i) => { const k = `${q.dom}|${q.cls}`, ops = []; if (q.t === "gap" || q.t === "balance") ops.push(["≥", 1], ["=", 0], ["≤", -1], ["≥", 0], ["≤", 0]); else for (const v of got) { ops.push(["=", v]); if (v !== got[0] && v !== got.at(-1)) ops.push(["≥", v], ["≤", v]); }
      const u = ops.map(([, v]) => { if (numbers === "flat" || q.t === "gap" || q.t === "balance") return 1; const j = got.indexOf(v), r = Math.min(j, got.length - 1 - j); return 1 / (r + 1) / (r + 2) / (r ? 3 : 1); }), sum = u.reduce((x, y) => x + y, 0); // a number costs what it takes to count to it from the nearer end of those met: none and all are short to say, seventeen is long
      ops.forEach(([op, v], j) => A.push({ q: i, op, n: v, w: (h(k) / all / n.get(k)) * (u[j] / sum) })); }); return A; };
  let list = kept, A = make(list); const left = []; while (A.length > limit) { const c = new Map(); for (const [q] of list) c.set(q.cls, (c.get(q.cls) ?? 0) + 1); const big = [...c].sort((a, b) => b[1] - a[1])[0][0]; left.push(big); list = list.filter(([q]) => q.cls !== big); A = make(list); }
  return { Q: list.map((x) => x[0]), V: list.map((x) => x[1]), atoms: A, tally: { quantities_offered: offered, tell_nothing: offered - kept.length, quantities: list.length, rules_of_one_part: A.length, share_sum: +A.reduce((s, a) => s + a.w, 0).toFixed(9), left_out: left } };
}
