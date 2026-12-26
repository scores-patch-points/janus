// janus/native/organs/rule-weigh.mjs — WHICH RULES FIT, WHAT EACH IS WORTH, AND WHAT FOLLOWS FROM ALL OF THEM TOGETHER. PURE, seeded. Nothing is chosen here.
// A rule fits or it does not. Its share is its price turned round (2^-price), fixed before any result was looked at. Luck is weighed exactly: for results shown, how many ways there
// were to deal them among the cases; for tries, the best that one fixed chance could do for the whole run of answers. `worth` = log2 of the summed shares of all that fit, plus
// those bits: if luck alone were at work its power of two averages at most 1, however many rules were looked at. Rules that no case has told apart yet all stay.
import { tableOf, measure, holds, textOf, domainsOf } from "./rule-form.mjs"; import { spaceOf } from "./rule-space.mjs"; import { makerOf, rng } from "./rule-make.mjs";
const lg = Math.log2, lfact = (n) => { let s = 0; for (let i = 2; i <= n; i++) s += lg(i); return s; }, H = (p) => (p <= 0 || p >= 1 ? 0 : -p * lg(p) - (1 - p) * lg(1 - p));
/** the bits luck would need: shown results dealt among their cases, and tries as one fixed chance each */
export function luckBits(shown, tried) { const of = (xs) => { const m = new Map(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return [...m.values()]; }; const n = tried.length; return lfact(shown.length) - of(shown).reduce((s, k) => s + lfact(k), 0) + of(tried).reduce((s, k) => s - k * lg(k / n), 0); }

// —— rules for a yes or no about a whole case ——
const W32 = 32;
function signatures(S, rows) { // for every rule of one part, which of the rows it is true of
  const n = rows.length, w = Math.max(1, Math.ceil(n / W32)), G = new Map(); const vals = S.V;
  S.atoms.forEach((a, i) => { const v = vals[a.q], s = new Array(w).fill(0); for (let r = 0; r < n; r++) if (holds(a, v[rows[r]])) s[r >> 5] |= 1 << (r & 31); const k = s.join(); let g = G.get(k); if (!g) G.set(k, (g = { s, w: 0, m: [] })); g.w += a.w; g.m.push(i); }); return [...G.values()].sort((a, b) => b.w - a.w || a.m[0] - b.m[0]); }
const bitsOf = (ys) => { const w = Math.max(1, Math.ceil(ys.length / W32)), s = new Array(w).fill(0); ys.forEach((y, r) => { if (y) s[r >> 5] |= 1 << (r & 31); }); return s; };
export const KEEP = 6000;
/** fitting(S, rows, ys) → { hyps: [{ not, gs, w }], total, left_out } : rules of one, two and three parts, said or denied, that agree with every row */
export function fitting(S, rows, ys) {
  const G = signatures(S, rows), full = bitsOf(ys.map(() => 1)), hyps = []; let total = 0; const w = full.length, add = (h) => { total += h.w; hyps.push(h); };
  for (const not of [false, true]) { const P = bitsOf(ys.map((y) => (not ? !y : y))), N = P.map((x, i) => ~x & full[i]), C = G.filter((g) => P.every((p, i) => (p & ~g.s[i]) === 0)).slice(0, 5000), left = C.map((g) => g.s.map((x, i) => x & N[i])); let any = false;
    const n = C.length, L = left.map((l) => Int32Array.from(l)), zero = L.map((l) => l.every((x) => !x));
    for (let i = 0; i < n; i++) { if (zero[i]) { any = true; add({ not, gs: [C[i]], w: C[i].w / 4 }); }
      const a = L[i], wi = C[i].w; for (let j = i; j < n; j++) { const b = L[j]; let ok = true; for (let k = 0; k < w; k++) if (a[k] & b[k]) { ok = false; break; } if (ok) { any = true; add({ not, gs: i === j ? [C[i]] : [C[i], C[j]], w: (wi * C[j].w * (i === j ? 1 : 2)) / 8 }); } } if (hyps.length > 400000) { hyps.sort((x, y) => y.w - x.w); hyps.length = 50000; } }
    if (!any && !not) { const m = Math.min(n, 260); for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) { let r = false; const u = new Int32Array(w); for (let k = 0; k < w; k++) { u[k] = L[i][k] & L[j][k]; if (u[k]) r = true; } if (!r) continue; for (let l = j + 1; l < m; l++) { let ok = true; for (let k = 0; k < w; k++) if (u[k] & L[l][k]) { ok = false; break; } if (ok) add({ not, gs: [C[i], C[j], C[l]], w: (6 * C[i].w * C[j].w * C[l].w) / 16 }); } } } }
  hyps.sort((a, b) => b.w - a.w); const kept = hyps.slice(0, KEEP), sum = kept.reduce((s, h) => s + h.w, 0); return { hyps: kept, total, left_out: total ? 1 - sum / total : 0 };
}
/** several results of which one always comes: one quantity that settles them all, a number or a side of a number for each. The quantity is paid for once, each result's number on top */
export function together(S, rows, ys, values) {
  const by = S.Q.map(() => []); S.atoms.forEach((a, i) => by[a.q].push(i)); const fits = values.map(() => ({ hyps: [], total: 0, left_out: 0 })); let total = 0;
  by.forEach((A, q) => { const V = S.V[q], share = A.reduce((s, i) => s + S.atoms[i].w, 0), own = values.map((v) => A.filter((i) => rows.every((r, k) => holds(S.atoms[i], V[r]) === (ys[k] === v)))); if (own.some((m) => !m.length)) return;
    const g = own.map((m) => ({ m, w: m.reduce((s, i) => s + S.atoms[i].w, 0) })), w = g.reduce((s, x) => s * (x.w / share), share); total += w; g.forEach((x, k) => { fits[k].hyps.push({ not: false, gs: [x], w }); fits[k].total += w; }); });
  if (!total) return null; for (const f of fits) { f.hyps.sort((a, b) => b.w - a.w || a.gs[0].m[0] - b.gs[0].m[0]); const kept = f.hyps.slice(0, KEEP); f.left_out = 1 - kept.reduce((s, h) => s + h.w, 0) / total; f.hyps = kept; } return { fits, total };
}
/** the share of fitting rules that say yes of a new case, given a reader of quantities for that case */
export function sayer(S, fit) {
  const groups = [...new Set(fit.hyps.flatMap((h) => h.gs))], qs = [...new Set(groups.flatMap((g) => g.m.map((i) => S.atoms[i].q)))], all = fit.hyps.reduce((s, h) => s + h.w, 0);
  return { qs, share: (value) => { const f = new Map(); for (const g of groups) { let y = 0; for (const i of g.m) { const a = S.atoms[i]; if (holds(a, value(a.q))) y += a.w; } f.set(g, Math.min(1, y / g.w)); } let s = 0; for (const h of fit.hyps) { let p = 1; for (const g of h.gs) p *= f.get(g); s += h.w * (h.not ? 1 - p : p); } return all ? s / all : null; } };
}

// —— where only one result was ever shown: what never happens in it ——
/** strict(...) → slots: rules true of every shown case, each weighed by how seldom a dealt arrangement that keeps the earlier ones has it */
export function strictSlots(ctx, S, goods, ns, seed, { deals = 255, most = 4, line = 5.6 } = {}) {
  const { F, doms, maker } = ctx, taken = [], slots = []; let cand = S.atoms.map((_, i) => i).filter((i) => goods.every((r) => holds(S.atoms[i], S.V[S.atoms[i].q][r]))); const inputs = goods.filter((r) => r < ns).map((r) => ctx.inputs[r]); /* her own tries only strike rules out here: they were not drawn as the shown ones were */ if (!inputs.length) return { slots, taken };
  const keeps = (c) => { if (!taken.length) return true; const t = tableOf(F, doms, c); return taken.every((i) => holds(S.atoms[i], measure(F, S.Q[S.atoms[i].q], t))); };
  for (let level = 0; level < most; level++) {
    const r = rng(`${seed}|strict|${level}`), bits = new Float64Array(cand.length), qs = [...new Set(cand.map((i) => S.atoms[i].q))], per = Math.max(15, Math.floor((level ? deals * 2 : deals * 4) / inputs.length)); let moved = 0;
    for (const c0 of inputs) { const hit = new Int32Array(cand.length); let start = c0;
      const swaps = (c, n) => { for (let k = 0; k < n; k++) { const d = maker.clone(c); if (d.steps) { const e = maker.deal(d, r); if (keeps(e)) { c = e; moved++; } } else { const a = r.int(d.things.length), b = r.int(d.things.length); [d.things[a].marks, d.things[b].marks] = [d.things[b].marks, d.things[a].marks]; if (a !== b && keeps(d)) { c = d; moved++; } } } return c; };
      if (level) start = swaps(c0, 40); // back from the real case to a hidden start, then every deal forward from it: the real case is then one of them and the chance is exact
      for (let k = 0; k < per; k++) { const c = level ? swaps(start, 40) : maker.deal(c0, r), t = tableOf(F, doms, c), v = new Map(); for (const q of qs) v.set(q, measure(F, S.Q[q], t)); cand.forEach((i, j) => { if (holds(S.atoms[i], v.get(S.atoms[i].q))) hit[j]++; }); }
      cand.forEach((_, j) => { bits[j] += lg((per + 1) / (hit[j] + 1)); }); }
    if (level && !moved) break;
    const over = cand.map((i, j) => [i, bits[j] + lg(S.atoms[i].w), bits[j]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (!over.length) break;
    const worth = lg(over.reduce((s, x) => s + 2 ** x[1], 0)); if (worth < line) break; slots.push({ worth, bits: over[0][2], atoms: over.filter((x) => x[1] > over[0][1] - 10).slice(0, 40).map((x) => ({ i: x[0], over: x[1] })) }); taken.push(over[0][0]);
    cand = over.filter((x) => x[2] > 0 || level === 0).slice(0, 6000).map((x) => x[0]).filter((i) => !taken.includes(i)); }
  return { slots, taken };
}
/** rules made of one from each slot, that also refuse every try that was refused */
function fromSlots(S, slots, rows, ys) {
  const G = new Map(), g = (i) => { if (!G.has(i)) G.set(i, { m: [i], w: S.atoms[i].w }); return G.get(i); }, T = (i, r) => holds(S.atoms[i], S.V[S.atoms[i].q][r]), bad = rows.filter((_, k) => !ys[k]), good = rows.filter((_, k) => ys[k]); let H0 = [{ gs: [], lw: 0 }];
  const lists = slots.map((s) => s.atoms.filter((a) => good.every((r) => T(a.i, r))).slice(0, 24)); lists.forEach((L) => { if (!L.length) return; H0 = H0.flatMap((h) => L.map((a) => ({ gs: [...h.gs, g(a.i)], lw: h.lw + a.over }))); if (H0.length > 20000) { H0.sort((a, b) => b.lw - a.lw); H0.length = 20000; } });
  const ok = []; for (const h of H0) { const miss = bad.filter((r) => h.gs.every((x) => T(x.m[0], r))); if (!miss.length && h.gs.length) ok.push(h); else if (h.gs.length < 5 && miss.length) h.miss = miss; }
  if (!ok.length) { const goodAtoms = S.atoms.map((_, i) => i).filter((i) => good.every((r) => T(i, r))); H0.sort((a, b) => b.lw - a.lw); for (const h of H0.slice(0, 60)) if (h.miss) for (const i of goodAtoms) if (h.miss.every((r) => !T(i, r))) ok.push({ gs: [...h.gs, g(i)], lw: h.lw + lg(S.atoms[i].w) }); }
  ok.sort((a, b) => b.lw - a.lw); const top = ok.slice(0, KEEP), m = top[0]?.lw ?? 0, hyps = top.map((h) => ({ not: false, gs: h.gs, w: 2 ** (h.lw - m) })); return { hyps, lw: top.length ? m + lg(hyps.reduce((s, h) => s + h.w, 0)) : -Infinity, total: hyps.reduce((s, h) => s + h.w, 0), left_out: 0 };
}

// —— rules for what a doing changes: from where a place stands to the doing, onto what becomes of it ——
function changeSpace(F, cases) {
  const nv = F.marks.reduce((a, m) => a * m.values.length, 1), code = (t) => (t ? F.marks.reduce((a, m) => a * m.values.length + (m.no.get(t.marks[m.id]) ?? 0), 0) : nv), some = cases.every((c) => F.no.has(c.steps?.[0]?.to)), from = cases.every((c) => F.no.has(c.steps?.[0]?.from)), empty = cases.some((c) => c.things.length < F.n), V = nv + (empty ? 1 : 0);
  const K = [], D = (p, q) => F.at[p].map((v, i) => v - F.at[q][i]).join(), Dr = (p, q) => F.at[p].map((v, i) => (((v - F.at[q][i]) % F.dirs[i]) + F.dirs[i]) % F.dirs[i]).join();
  const to = (c) => F.no.get(c.steps[0].to), fr = (c) => F.no.get(c.steps[0].from), units = F.dirs.flatMap((_, d) => [1, -1].map((s) => F.dirs.map((__, j) => (j === d ? s : 0))));
  if (some) { K.push(["stands to where it is done", (c, p) => D(p, to(c))], ["stands, coming round, to where it is done", (c, p) => Dr(p, to(c))], ["is, or touches, where it is done", (c, p) => (p === to(c) ? 1 : F.touches(p, to(c)) ? 2 : 0)], ["is where it is done", (c, p) => (p === to(c) ? 1 : 0)], ["steps from where it is done", (c, p) => F.at[p].reduce((s, v, i) => s + Math.abs(v - F.at[to(c)][i]), 0)]);
    F.dirs.forEach((n, d) => { if (F.D > 1) K.push([`along${d} the same as where it is done`, (c, p) => (F.at[p][d] === F.at[to(c)][d] ? 1 : 0)]); }); if (F.regions) K.push(["in one region with where it is done", (c, p) => (F.region[p] === F.region[to(c)] ? 1 : 0)]); if (from) K.push(["is where the doing starts or ends", (c, p) => (p === fr(c) ? 1 : p === to(c) ? 2 : 0)]); }
  for (const k of ["what", "who", "from", "to"]) if ((F.said?.[k]?.length ?? 0) > 1) K.push([`the doing's ${k}`, (c) => F.said[k].indexOf(c.steps?.[0]?.[k])]);
  const N0 = K.length - (F.said ? ["what", "who", "from", "to"].filter((k) => (F.said[k]?.length ?? 0) > 1).length : 0); K.push(["what is there", (c, p) => code(c.occ[p])]); units.forEach((u) => { const t = `(${u})`; K.push([`what is at ${t} of it`, (c, p) => { const q = F.go(p, u); return q < 0 ? -1 : code(c.occ[q]); }], [`what is, coming round, at ${t} of it`, (c, p) => code(c.occ[F.round(p, u)])]); });
  for (let v = 0; v < Math.min(V, 6); v++) K.push([`how many touching it hold ${v}`, (c, p) => { let k = 0; for (let q = 0; q < F.n; q++) if (F.touches(p, q) && code(c.occ[q]) === v) k++; return k; }]);
  F.dirs.forEach((n, d) => K.push([`along${d}`, (c, p) => F.at[p][d]])); if (F.regions) K.push(["region", (c, p) => F.region[p]]);
  const keys = K.map((_, i) => [i]); for (let i = N0; i < K.length; i++) for (let j = 0; j < i; j++) keys.push([j, i]);
  const guards = [null]; if (some) { const n = F.dirs, all = F.at.map((a) => a); const off = new Set(); for (const a of all) for (const b of all) off.add(a.map((v, i) => v - b[i]).join()); const O = [...off].filter((o) => F.D === 1 || o.split(",").reduce((s, v) => s + Math.abs(v), 0) <= 1); for (const o of O) for (let v = 0; v < V; v++) { const d = o.split(",").map(Number); guards.push([`(${o}) of where it is done holds ${v}`, (c) => { const q = F.go(to(c), d); return q >= 0 && code(c.occ[q]) === v; }]); if (F.D === 1 && d[0] > 0) guards.push([`(${o}), coming round, of where it is done holds ${v}`, (c) => code(c.occ[F.round(to(c), d)]) === v]); } }
  const acts = [["stays", (b) => b]]; for (let v = 0; v < V; v++) acts.push([v === nv ? "is emptied" : `becomes ${v}`, () => v]); if (nv > 1 && nv <= 8) for (let k = 1; k < nv; k++) acts.push([nv === 2 ? "turns over" : `goes on by ${k}`, (b) => (b === nv ? b : (b + k) % nv)]); if (from) acts.push(["takes what was where the doing starts", (b, c) => code(c.occ[fr(c)])]);
  units.forEach((u) => acts.push([`takes what was at (${u}) of it`, (b, c, p) => { const q = F.go(p, u); return q < 0 ? b : code(c.occ[q]); }]));
  return { nv, V, code, K, keys, guards, acts };
}
function changes(F, C, cases, afters) { // every table that agrees with every case met
  const { K, keys, guards, acts, code } = C, n = cases.length, P = F.n, before = [], res = [], val = K.map(([, f]) => cases.map((c) => Array.from({ length: P }, (_, p) => f(c, p)))), G = guards.map((g) => cases.map((c) => (g ? g[1](c) : true)));
  cases.forEach((c, i) => { before.push(Array.from({ length: P }, (_, p) => code(c.occ[p]))); const o = F.occ(afters[i]); res.push(Array.from({ length: P }, (_, p) => code(o[p]))); });
  const okAct = cases.map((c, i) => Array.from({ length: P }, (_, p) => { let m = 0; acts.forEach((a, k) => { if (a[1](before[i][p], c, p) === res[i][p]) m |= 1 << k; }); return m; })), wa = acts.map((_, k) => (k ? 1 / (acts.length - 1) : 1)), out = []; let total = 0;
  const same = cases.map((_, i) => before[i].every((v, p) => v === res[i][p]));
  guards.forEach((g, gi) => { for (const pol of g ? [true, false] : [true]) { if (g && cases.some((_, i) => G[gi][i] !== pol && !same[i])) continue; const on = cases.map((_, i) => i).filter((i) => G[gi][i] === pol); if (!on.length || (g && on.length === n)) continue;
    keys.forEach((key, ki) => { const cls = new Map(); for (const i of on) for (let p = 0; p < P; p++) { const k = key.length === 1 ? val[key[0]][i][p] : `${val[key[0]][i][p]}/${val[key[1]][i][p]}`, m = cls.get(k); const x = m === undefined ? okAct[i][p] : m & okAct[i][p]; if (!x) return; cls.set(k, x); }
      let kept = 0; for (const m of cls.values()) if (m & 1) kept++; const t = cls.size, theta = (kept + 1) / (t + 2); let w = 1 / keys.length / (g ? 4 * (guards.length - 1) : 2); const table = new Map(); // which are left as they are is paid for as one choice among so many
      let lw = Math.log2(w) - Math.log2(t + 1) - (lfact(t) - lfact(kept) - lfact(t - kept)); for (const [k, m] of cls) { let s = 0; const ws = acts.map((_, a) => ((m >>> a) & 1 ? (a ? (1 - theta) : theta) * wa[a] : 0)); s = ws.reduce((x, y) => x + y, 0); if (!(m & 1)) { let y = 0; for (let a = 1; a < acts.length; a++) if ((m >>> a) & 1) y += wa[a]; lw += Math.log2(y); } table.set(k, ws.map((x) => x / s)); }
      out.push({ gi, pol, ki, lw, table, theta }); }); } });
  out.sort((a, b) => b.lw - a.lw || a.ki - b.ki || a.gi - b.gi); const top = out[0]?.lw ?? 0; out.length = Math.min(out.length, 400); for (const h of out) h.w = 2 ** (h.lw - top); total = out.reduce((s, h) => s + h.w, 0); return { hyps: out, lw: out.length ? top + lg(total) : -Infinity, total };
}
/** what a doing makes of a case: the likeliest after, and the share of fitting tables that say exactly that */
function become(F, C, fit, c) {
  c.occ ??= F.occ(F.ground ?? c.things); const { K, keys, guards, acts, code } = C, P = F.n, dist = [], before = Array.from({ length: P }, (_, p) => code(c.occ[p])), val = new Map(), v = (k, p) => { const q = k * 64 + p; if (!val.has(q)) val.set(q, K[k][1](c, p)); return val.get(q); }, res = acts.map((a) => before.map((b, p) => a[1](b, c, p)));
  const per = fit.hyps.map((h) => { const g = guards[h.gi]; if (g && g[1](c) !== h.pol) return null; const key = keys[h.ki]; return Array.from({ length: P }, (_, p) => h.table.get(key.length === 1 ? v(key[0], p) : `${v(key[0], p)}/${v(key[1], p)}`) ?? null); });
  const probOf = (h, x, p, r) => { if (!x) return r === before[p] ? 1 : 0; const t = x[p]; if (!t) { let s = 0; acts.forEach((_, a) => { if (res[a][p] === r) s += a ? (1 - h.theta) / (acts.length - 1) : h.theta; }); return s; } let s = 0; for (let a = 0; a < acts.length; a++) if (t[a] && res[a][p] === r) s += t[a]; return s; };
  const guess = before.map((b, p) => { const m = new Map(); for (let r = 0; r < C.V; r++) { let s = 0; fit.hyps.forEach((h, i) => { s += h.w * probOf(h, per[i], p, r); }); m.set(r, s); } return [...m].sort((x, y) => y[1] - x[1] || x[0] - y[0])[0][0]; });
  let share = 0; fit.hyps.forEach((h, i) => { let q = h.w; for (let p = 0; p < P && q; p++) q *= probOf(h, per[i], p, guess[p]); share += q; });
  return { guess, share: share / fit.total, things: undo(F, C, guess, c) };
}
function undo(F, C, codes, c) { const ids = new Map(c.things.map((t) => [t.at, t.id])); return codes.flatMap((v, p) => { if (v === C.nv) return []; const marks = {}; let x = v; for (let i = F.marks.length - 1; i >= 0; i--) { const m = F.marks[i]; marks[m.id] = m.values[x % m.values.length]; x = Math.floor(x / m.values.length); } return [{ ...(ids.get(F.ids[p]) ? { id: ids.get(F.ids[p]) } : {}), at: F.ids[p], marks }]; }); }

// —— a thing met, weighed whole ——
export const LINE = 5.6; // bits: under luck, passed at most about 1 time in 50
export class Weighing {
  /** F: frame; shown, tried: [{ case, result }] ; results: { answer, after, outcomes } */
  constructor(F, shown, seed, opts = {}) {
    this.F = F; this.seed = seed; this.opts = opts; this.shown = shown; this.tried = []; this.maker = makerOf(F, shown.map((x) => x.case)); const r = rng(`${seed}|pool`), cs = shown.map((x) => x.case), pool = []; for (let i = 0; i < 80; i++) pool.push(this.maker.afresh(r)); for (let i = 0; i < 80; i++) pool.push(this.maker.change(r.pick(cs), r));
    this.withAfter = F.n > 0 && shown.some((x) => x.result.after?.every((t) => F.no.has(t.at))); const inputs = [...shown.map((x) => ({ ...x.case, ...(x.result.after ? { after: x.result.after } : this.withAfter ? { after: x.case.things } : {}) })), ...pool.map((c) => ({ ...c, ...(this.withAfter ? { after: this.plausible(c, r) } : {}) }))];
    this.doms = domainsOf(F, inputs); this.S = spaceOf(F, this.doms, inputs, opts); this.S0 = { Q: this.S.Q, V: this.S.V, atoms: this.S.atoms.filter((a) => this.doms[this.S.Q[a.q].dom].k !== "later") }; /* whether a doing is allowed cannot rest on what comes after it */ this.inputs = inputs; this.pool = pool; this.rowOf = (k) => (k < shown.length ? k : inputs.length - this.tried.length + (k - shown.length)); this.moved = this.withAfter ? changeSpace(F, inputs.map((c) => ({ ...c, occ: F.occ(c.things) }))) : null; this.slots = null;
  }
  plausible(c, r) { const m = c.things.map((t) => ({ ...t })), s = c.steps?.[0]; if (s?.from != null) { const i = m.findIndex((t) => t.at === s.from), j = m.findIndex((t) => t.at === s.to); if (i >= 0) { const t = { ...m[i], at: s.to }; return [...m.filter((_, k) => k !== i && k !== j), t]; } } return m; } // only to see which quantities ever differ; no result is used
  add(c, result) { this.tried.push({ case: c, result }); const x = { ...c, ...(this.withAfter ? { after: result.after ?? c.things } : {}) }, t = tableOf(this.F, this.doms, x); this.inputs.push(x); this.S.Q.forEach((q, i) => { this.S.V[i].push(measure(this.F, q, t)); }); }
  weigh() {
    const all = [...this.shown, ...this.tried], ns = this.shown.length, yes = (x) => x.result.answer !== "not allowed", T = [];
    const target = (name, rows, y, when) => { const S = name === "answer" ? this.S0 : this.S; const ys = rows.map(y), s = rows.filter((k) => k < ns).map((k) => (y(k) ? 1 : 0)), t = rows.filter((k) => k >= ns).map((k) => (y(k) ? 1 : 0)), R = rows.map((k) => this.rowOf(k)), one = new Set(s).size < 2; let fit, worth, slots = null; const luck = luckBits(s, t);
      if (one && s[0] === 1 && name === "answer") { const goods = R.filter((_, i) => ys[i]); if (!this.slots || this.slots.taken.some((i) => goods.some((r) => !holds(S.atoms[i], S.V[S.atoms[i].q][r])))) this.slots = strictSlots({ F: this.F, doms: this.doms, maker: this.maker, inputs: this.inputs }, S, goods, ns, this.seed); slots = this.slots; if (slots.slots.length) { fit = fromSlots(S, slots.slots, R, ys); worth = fit.lw + luck; } else if (new Set(ys).size > 1) { fit = fitting(S, R, ys); worth = lg(fit.total) + luck; } else { fit = { hyps: [], total: 0, left_out: 0 }; worth = 0; } }
      else { if (new Set(ys).size < 2) { fit = { hyps: [], total: 0, left_out: 0 }; worth = 0; } else { fit = fitting(S, R, ys); worth = fit.total ? lg(fit.total) + luck : -Infinity; } }
      T.push({ name, when, S, n: rows.length, yes: ys.filter(Boolean).length, luck, worth, fit, varies: new Set(ys).size > 1, only: ys[0], rate: (ys.filter(Boolean).length + 0.5) / (rows.length + 1), say: fit.hyps.length ? sayer(S, fit) : null, strict: slots?.slots.length ?? 0 }); };
    const idx = all.map((_, i) => i); target("answer", idx, (k) => yes(all[k])); const did = idx.filter((k) => yes(all[k])), outs = []; for (const k of did) for (const o of all[k].result.outcomes ?? []) if (!outs.some((x) => x.mark === o.mark && x.value === o.value)) outs.push({ mark: o.mark, value: o.value });
    for (const o of outs) target("outcome", did, (k) => (all[k].result.outcomes ?? []).some((x) => x.mark === o.mark && x.value === o.value), o); this.outs = outs;
    if (this.opts.together !== false) for (const mark of new Set(outs.map((o) => o.mark))) { const ts = T.filter((t) => t.name === "outcome" && t.when.mark === mark), of = did.map((k) => (all[k].result.outcomes ?? []).filter((x) => x.mark === mark).map((x) => x.value)); if (ts.length < 3 || of.some((v) => v.length !== 1)) continue; // of two results each is the other denied
      const one = together(this.S, did.map((k) => this.rowOf(k)), of.map((v) => v[0]), ts.map((t) => t.when.value)), luck = luckBits(did.flatMap((k, i) => (k < ns ? [of[i][0]] : [])), did.flatMap((k, i) => (k >= ns ? [of[i][0]] : []))), worth = one ? lg(one.total) + luck - 1 : -Infinity; // looked at in two ways, so each way pays one bit
      for (const t of ts) t.worth -= 1; if (one && worth >= Math.min(...ts.map((t) => t.worth))) ts.forEach((t, i) => Object.assign(t, { luck, worth, fit: one.fits[i], say: sayer(this.S, one.fits[i]) })); }
    if (this.moved && did.length) { const cs = did.map((k) => { const c = all[k].case; return { ...c, occ: this.F.occ(c.things) }; }), af = did.map((k) => all[k].result.after), key = (a) => { const o = this.F.occ(a); return o.map((t) => this.moved.code(t)).join(); }, fit = changes(this.F, this.moved, cs, af), luck = luckBits(did.map((k, i) => [k, i]).filter(([k]) => k < ns).map(([, i]) => key(af[i])), did.map((k, i) => [k, i]).filter(([k]) => k >= ns).map(([, i]) => key(af[i]))); T.push({ name: "after", n: did.length, luck, worth: fit.hyps.length ? fit.lw + luck : -Infinity, fit, varies: true }); }
    this.T = T; return T;
  }
  /** what all fitting rules together say would come of a case: shares, never a choice */
  foretell(c) {
    const F = this.F, tab0 = () => { const cache = new Map(); let t = null; const x = { ...c, ...(this.withAfter ? { after: c.after ?? c.things } : {}) }; return (q) => { if (!cache.has(q)) { t ??= tableOf(F, this.doms, x); cache.set(q, measure(F, this.S.Q[q], t)); } return cache.get(q); }; };
    const A = this.T[0], say = {}; say.answer = A.say ? A.say.share(tab0()) : A.varies ? null : A.only ? 1 : 0; const M = this.T.find((t) => t.name === "after"); let c2 = c; if (M) { if (M.fit.hyps.length) { say.after = become(F, this.moved, M.fit, c); c2 = { ...c, after: say.after.things }; } else say.after = null; }
    const value = (() => { const cache = new Map(); let t = null; const x = { ...c2, ...(this.withAfter && !c2.after ? { after: c2.things } : {}) }; return (q) => { if (!cache.has(q)) { t ??= tableOf(F, this.doms, x); cache.set(q, measure(F, this.S.Q[q], t)); } return cache.get(q); }; })();
    say.outcomes = this.T.filter((t) => t.name === "outcome").map((t) => ({ ...t.when, share: t.say ? t.say.share(value) : t.varies ? null : t.only ? 1 : 0 })); return say;
  }
  /** how much a try would tell, in bits: over every rule that fits, weighed against luck having done it all. Where nobody ever showed a refusal, that what breaks her rule is refused
   *  is itself untried: it stands at evens until tried, and each trial that bears it out makes the next one tell less; the same where nothing was
   *  ever refused and she has no rule at all */
  tells(say) { let s = 0; const one = (t, p) => { if (p == null) return H(t.rate) / 2; const W = 2 ** Math.max(0, Math.min(40, t.worth)), none = 1 / (1 + W), q = p * (1 - none) + t.rate * none; return H(q) - none * H(t.rate); }; for (const t of this.T) { if (t.name === "answer") { if (t.strict && say.answer != null) { const no = this.tried.filter((x) => x.result.answer === "not allowed").length, ok = this.tried.length - no, p = say.answer; s += H(p * (1 - 1 / (ok + 2)) + (1 - p) / (no + 2)); } else if (t.say || t.varies) s += one(t, say.answer); else if (this.T.length === 1) s += H(1 / (this.tried.length + 2)); } } const go = say.answer ?? 0.5; let i = 0; for (const t of this.T) if (t.name === "outcome") s += go * one(t, say.outcomes[i++].share); const M = this.T.find((t) => t.name === "after"); if (M && say.after) { const W = 2 ** Math.max(0, Math.min(40, M.worth)), none = 1 / (1 + W); s += go * (H(say.after.share) + (1 - say.after.share) * 1 + none * 2); } return s; }
  /** cases she might try: made afresh, one change from what was allowed, and wanderings that most rules still allow */
  makeTries(round, k = 40) { const r = rng(`${this.seed}|tries|${round}`), all = [...this.shown, ...this.tried], good = all.filter((x) => x.result.answer !== "not allowed").map((x) => x.case), base = good.length ? good : all.map((x) => x.case), o = []; for (let i = 0; i < k; i++) o.push(this.maker.afresh(r)); for (let i = 0; i < k * 2; i++) o.push(this.maker.change(r.pick(base), r)); for (let i = 0; i < k / 5; i++) { let c = r.pick(base); for (let j = 0; j < 12; j++) { const d = this.maker.change(c, r); if ((this.foretell(d).answer ?? 0) > 0.3) c = d; } o.push(c); } const seen = new Set(all.map((x) => keyOf(x.case))); return o.filter((c) => { const y = keyOf(c); if (seen.has(y)) return false; seen.add(y); return true; }); }
  /** the best few rules of a target, in words of no language */
  best(t, n = 4) { const atoms = (t.S ?? this.S).atoms; if (t.name === "after") return t.fit.hyps.slice(0, n).map((h) => ({ share: h.w / t.fit.total, when: this.moved.guards[h.gi] ? `${h.pol ? "" : "not "}${this.moved.guards[h.gi][0]}` : null, by: this.moved.keys[h.ki].map((k) => this.moved.K[k][0]), table: [...h.table].map(([k, w]) => [String(k), this.moved.acts[w.indexOf(Math.max(...w))][0]]).filter(([, a]) => a !== "stays"), price: -h.lw }));
    const s = []; for (const h of t.fit.hyps.slice(0, 60)) { const tops = h.gs.map((g) => g.m.slice().sort((a, b) => atoms[b].w - atoms[a].w || a - b).slice(0, 2)); let mix = [[]]; for (const x of tops) mix = mix.flatMap((m) => x.map((i) => [...m, i])); for (const m of mix) { let w = h.w; m.forEach((i, k) => { w *= atoms[i].w / h.gs[k].w; }); s.push({ m, w, not: h.not }); } } s.sort((a, b) => b.w - a.w); return s.slice(0, n).map((x) => ({ share: x.w / t.fit.total, denied: x.not, all_of: x.m.map((i) => { const a = atoms[i]; return `${textOf(this.S.Q[a.q], this.doms)} ${a.op} ${a.n}`; }), classes: x.m.map((i) => this.S.Q[atoms[i].q].cls), price: x.m.reduce((p, i) => p - lg(atoms[i].w), 0) })); }
}
export const keyOf = (c) => JSON.stringify([c.things.map((t) => [t.at ?? null, Object.values(t.marks)]), (c.steps ?? []).map((s) => [s.who, s.from ?? null, s.to])]);
