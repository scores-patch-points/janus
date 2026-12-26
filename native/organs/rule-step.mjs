#!/usr/bin/env node
// janus/native/organs/rule-step.mjs — JANUS'S STEP ON THE LOG FOR A THING WHOSE RULES NOBODY SAID. One process, given the log's folder; it loads no other part and chooses nothing.
// Reason for this file: nothing on the log called the organs that do this. It reads the log into sets, calls them and writes; what each does is theirs:
//   action-logic.js                how one place stands to another        generalized-quantifiers.js   what is counted in a case, and a rule's comparison
//   abduction.js                   every rule, its price, which fit       causal-model.js              what a doing changes
//   nondeductive-math.js           cases to try, and seeded deals
// writes janus.rule_space SYN·Ground · janus.rule_checked SEG·Pattern · janus.rule_split CON·Pattern · janus.foretold SYN·Figure
// and     janus.constraint CON·Pattern, one for each thing at issue whose rule she holds (Penelope says which)
//   node native/organs/rule-step.mjs <logdir>     env: PHAROS_LIB. Run again it adds nothing.
import path from "node:path"; import { existsSync, realpathSync } from "node:fs"; import { fileURLToPath, pathToFileURL } from "node:url";
import { standRows } from "./action-logic.js"; import { measure, holds, textOf, formOfRule, NONE } from "./generalized-quantifiers.js";
import { spaceOf, luckBits, fitting, together, sayer, strictSlots, fromSlots, lg, KEEP } from "./abduction.js"; import { changeSpace, changes, become } from "./causal-model.js"; import { makerOf, rng } from "./nondeductive-math.js";
export { sayer, measure, luckBits, fitting };

// —— a thing met, read off the log into sets ——
const MOST = 32; // elements a domain may hold; beyond, refused and never cut
export function frameOf(f) {
  const at = f.places.map((p) => p.at), no = new Map(f.places.map((p, i) => [p.id, i])), n = at.length, dirs = f.directions.map((d) => d[1]), D = dirs.length;
  const near = at.map(() => new Set()); for (const [a, b] of f.sides) { near[no.get(a)].add(no.get(b)); near[no.get(b)].add(no.get(a)); }
  const region = new Int32Array(n).fill(-1); f.regions.forEach((r, i) => r.places.forEach((p) => { region[no.get(p)] = i; }));
  const byAt = new Map(at.map((a, i) => [a.join(), i])), marks = f.marks.map((m) => ({ ...m, no: new Map(m.values.map((v, i) => [v, i])) }));
  const F = { n, D, dirs, at, no, ids: f.places.map((p) => p.id), touches: (p, q) => near[p]?.has(q) ? 1 : 0, region, regions: f.regions.length, byAt, marks, doers: new Map((f.doers ?? []).map((d, i) => [d.who, { i, has: d.has }])), ground: null };
  F.occ = (things) => { const o = new Array(n).fill(null); for (const t of things) if (t.at != null) o[no.get(t.at)] = t; return o; };
  F.go = (p, d) => byAt.get(at[p].map((v, i) => v + d[i]).join()) ?? -1; // the place a displacement leads to
  F.round = (p, d) => byAt.get(at[p].map((v, i) => (((v + d[i]) % dirs[i]) + dirs[i]) % dirs[i]).join()) ?? -1; // the same, coming round again
  if (f.ground) F.ground = f.ground.things;
  return F;
}
const val = (m, t) => { const v = t?.marks?.[m.id]; return v === undefined ? -1 : m.ordered ? Number(v) : m.no.get(v) ?? -1; };

/** the domains a thing has, from its frame and the cases met: which there are, and the attributes of each. Order is the frame's, never a name's. */
export function domainsOf(F, cases) {
  const out = [], some = cases[0], placed = cases.some((c) => c.things.some((t) => t.at != null)), stepped = cases.some((c) => c.steps?.length), froms = cases.some((c) => c.steps?.length) && cases.every((c) => (c.steps ?? []).every((s) => F.no.has(s.from) && F.no.has(s.to))), later = cases.some((c) => c.after);
  const markA = F.marks.map((m, i) => ({ k: `mark${i}`, num: !!m.ordered, vals: m.ordered ? m.values.map(Number) : m.values.map((_, j) => j), cmp: true }));
  const where = placed || stepped ? F.dirs.map((n, d) => ({ k: `along${d}`, num: true, vals: [...Array(n).keys()], place: true })).filter((a) => a.vals.length > 1) : [];
  const reg = F.regions ? [{ k: "region", num: false, vals: [...Array(F.regions).keys()], place: true }] : [], own = F.doers.size ? [{ k: "own", num: false, vals: [0, 1], cmp: true }] : [];
  if (cases.some((c) => c.things.length)) out.push({ k: "things", placed, attrs: [...markA, ...own, ...(placed ? [...where, ...reg] : [])] });
  if (later) out.push({ k: "later", placed, attrs: [...markA, ...own, ...(placed ? [...where, ...reg] : [])] });
  if (froms) {
    const most = Math.max(...cases.map((c) => c.steps?.length ?? 0)), disp = []; const seen = new Set();
    for (const c of cases) for (const s of c.steps ?? []) if (s.from != null && s.to != null) { const a = F.at[F.no.get(s.from)], b = F.at[F.no.get(s.to)], k = b.map((v, i) => v - a[i]).join(); if (!seen.has(k)) { seen.add(k); disp.push(k); } }
    disp.sort(); F.disp = new Map(disp.map((k, i) => [k, i]));
    const time = most > 1 ? [{ k: "turn", num: true, vals: [0, 1], time: true }, { k: "turnBack", num: true, vals: [0, 1], time: true }] : [];
    if (most > 1) out.push({ k: "visits", placed: true, timed: true, attrs: [...markA, ...where, ...reg, ...time] });
    const span = [...Array(Math.max(...F.dirs)).keys()];
    out.push({ k: "steps", timed: most > 1, attrs: [...(disp.length <= 8 ? [{ k: "way", num: false, vals: disp.map((_, i) => i), cmp: true }] : []), ...F.dirs.flatMap((n, d) => [{ k: `far${d}`, num: true, vals: span }, { k: `gain${d}`, num: true, vals: [-1, 0, 1] }]), { k: "farAll", num: true, vals: span }, { k: "farMost", num: true, vals: span }, { k: "farLeast", num: true, vals: span },
      ...F.marks.flatMap((m, i) => [{ k: `from${i}`, num: !!m.ordered, vals: markA[i].vals }, { k: `to${i}`, num: !!m.ordered, vals: markA[i].vals }]), ...(F.ground ? [] : [{ k: "toHolds", num: false, vals: [0, 1, 2] }]), ...(F.doers.size > 1 ? [{ k: "who", num: false, vals: [...Array(F.doers.size).keys()] }] : []), ...time] });
  } else if (stepped && cases.some((c) => c.steps?.some((s) => F.no.has(s.to)))) out.push({ k: "visits", placed: true, attrs: [...markA, ...where, ...reg] });
  if (stepped) { const most = Math.max(...cases.map((c) => c.steps?.length ?? 0)), names = {}; for (const c of cases) for (const s of c.steps ?? []) for (const k of ["what", "who", "from", "to"]) if (s[k] != null && !F.no.has(s[k])) { const l = (names[k] ??= []); if (!l.includes(s[k])) l.push(s[k]); }
    const some = Object.keys(names).filter((k) => names[k].length > 1 && names[k].length <= 12); F.said = names; if (some.length) out.push({ k: "doings", timed: most > 1, attrs: [...some.map((k) => ({ k: `said:${k}`, num: false, vals: names[k].map((_, i) => i), cmp: true })), ...(most > 1 ? [{ k: "turn", num: true, vals: [0, 1], time: true }, { k: "turnBack", num: true, vals: [0, 1], time: true }] : [])] }); }
  return out;
}

/** elements(F, dom, c) → { n, a: [Int32Array per attribute], p: places, t: turns } ; -1000 is "has none" */
function elements(F, dom, c) {
  const own = (t) => { const w = c.steps?.[0] && F.doers.get(c.steps[0].who); return !w ? NONE : Object.entries(w.has).every(([k, v]) => t.marks[k] === v) ? 1 : 0; };
  let E;
  if (dom.k === "things" || dom.k === "later") E = (dom.k === "later" ? c.after ?? [] : c.things).map((t) => ({ t, p: t.at != null ? F.no.get(t.at) : -1 }));
  else if (dom.k === "doings") E = (c.steps ?? []).map((s, i, S) => ({ s, i, j: S.length - 1 - i, p: -1 }));
  else { const occ = (c.occ ??= F.occ(F.ground ?? c.things)), S = c.steps ?? [];
    if (dom.k === "visits") { const P = []; S.forEach((s, i) => { if (i === 0 && F.no.has(s.from)) P.push(F.no.get(s.from)); if (F.no.has(s.to)) P.push(F.no.get(s.to)); }); E = P.map((p, i) => ({ t: occ[p], p, i, j: P.length - 1 - i })); }
    else E = S.map((s, i) => ({ s, i, j: S.length - 1 - i, f: F.no.get(s.from), p: F.no.get(s.to), ft: occ[F.no.get(s.from)], tt: occ[F.no.get(s.to)] })); }
  if (E.length > MOST) throw new Error(`refused: ${E.length} elements; at most ${MOST}`);
  const n = E.length, a = dom.attrs.map((x) => { const o = new Int32Array(n), i = Number(x.k.at(-1));
    for (let e = 0; e < n; e++) { const y = E[e]; let v = NONE;
      if (x.k.startsWith("said:")) v = F.said[x.k.slice(5)].indexOf(y.s[x.k.slice(5)]);
      else if (dom.k === "steps") { const d = F.at[y.p].map((q, k) => q - F.at[y.f][k]), ab = d.map(Math.abs);
        v = x.k === "way" ? F.disp.get(d.join()) ?? NONE : x.k === "farAll" ? ab.reduce((s, q) => s + q, 0) : x.k === "farMost" ? Math.max(...ab) : x.k === "farLeast" ? Math.min(...ab) : x.k.startsWith("far") ? ab[i] : x.k.startsWith("gain") ? Math.sign(d[i]) : x.k.startsWith("from") ? val(F.marks[i], y.ft) : x.k === "toHolds" ? (!y.tt ? 0 : own(y.tt) === 1 ? 1 : 2) : x.k === "who" ? F.doers.get(y.s.who)?.i ?? NONE : x.k === "turn" ? y.i : x.k === "turnBack" ? y.j : val(F.marks[i], y.tt); }
      else v = x.k.startsWith("mark") ? val(F.marks[i], y.t) : x.k.startsWith("along") ? (y.p < 0 ? NONE : F.at[y.p][i]) : x.k === "region" ? (y.p < 0 ? NONE : F.region[y.p]) : x.k === "own" ? own(y.t) : x.k === "turn" ? y.i : y.j;
      o[e] = v === -1 && !x.k.startsWith("gain") ? NONE : v; }
    return o; });
  return { n, a, E };
}
/** what is worked out once for a case, for every quantity to be read off */
export function tableOf(F, doms, c) {
  return doms.map((dom) => { const X = elements(F, dom, c); return { ...X, full: X.n === 32 ? -1 : (1 << X.n) - 1, tests: dom.tests.map(([a, op, v]) => { const col = X.a[a]; let m = 0; for (let e = 0; e < X.n; e++) { const w = col[e]; if (w !== NONE && (op === "=" ? w === v : op === "≠" ? w !== v : op === "≥" ? w >= v : w <= v)) m |= 1 << e; } return m; }),
    stand: dom.stand.map((s) => standRows(F, s, X)), pair: dom.pair.map(([a, op, k]) => { const col = X.a[a], r = new Int32Array(X.n); for (let x = 0; x < X.n; x++) for (let y = 0; y < X.n; y++) { const p = col[x], q = col[y]; if (x !== y && p !== NONE && q !== NONE && (op === "same" ? p === q : op === "not" ? p !== q : op === "less" ? p < q : op === "more" ? p > q : q - p === k)) r[x] |= 1 << y; } return r; }) }; });
}

// —— a thing met, weighed whole ——
const H = (p) => (p <= 0 || p >= 1 ? 0 : -p * lg(p) - (1 - p) * lg(1 - p));
export const LINE = 5.6; // bits: under luck, passed at most about 1 time in 50
export class Weighing {
  /** F: frame; shown, tried: [{ case, result }] ; results: { answer, after, outcomes } */
  constructor(F, shown, seed, opts = {}) {
    this.F = F; this.seed = seed; this.opts = opts; this.shown = shown; this.tried = []; this.maker = makerOf(F, shown.map((x) => x.case)); const r = rng(`${seed}|pool`), cs = shown.map((x) => x.case), pool = []; for (let i = 0; i < 80; i++) pool.push(this.maker.afresh(r)); for (let i = 0; i < 80; i++) pool.push(this.maker.change(r.pick(cs), r));
    this.withAfter = F.n > 0 && shown.some((x) => x.result.after?.every((t) => F.no.has(t.at))); const inputs = [...shown.map((x) => ({ ...x.case, ...(x.result.after ? { after: x.result.after } : this.withAfter ? { after: x.case.things } : {}) })), ...pool.map((c) => ({ ...c, ...(this.withAfter ? { after: this.plausible(c, r) } : {}) }))];
    this.doms = domainsOf(F, inputs); this.read = (c) => tableOf(F, this.doms, c); this.S = spaceOf(F, this.doms, inputs, { ...opts, read: this.read }); this.S0 = { Q: this.S.Q, V: this.S.V, atoms: this.S.atoms.filter((a) => this.doms[this.S.Q[a.q].dom].k !== "later") }; /* whether a doing is allowed cannot rest on what comes after it */ this.inputs = inputs; this.pool = pool; this.rowOf = (k) => (k < shown.length ? k : inputs.length - this.tried.length + (k - shown.length)); this.moved = this.withAfter ? changeSpace(F, inputs.map((c) => ({ ...c, occ: F.occ(c.things) }))) : null; this.slots = null;
  }
  plausible(c, r) { const m = c.things.map((t) => ({ ...t })), s = c.steps?.[0]; if (s?.from != null) { const i = m.findIndex((t) => t.at === s.from), j = m.findIndex((t) => t.at === s.to); if (i >= 0) { const t = { ...m[i], at: s.to }; return [...m.filter((_, k) => k !== i && k !== j), t]; } } return m; } // only to see which quantities ever differ; no result is used
  add(c, result) { this.tried.push({ case: c, result }); const x = { ...c, ...(this.withAfter ? { after: result.after ?? c.things } : {}) }, t = tableOf(this.F, this.doms, x); this.inputs.push(x); this.S.Q.forEach((q, i) => { this.S.V[i].push(measure(this.F, q, t)); }); }
  weigh() {
    const all = [...this.shown, ...this.tried], ns = this.shown.length, yes = (x) => x.result.answer !== "not allowed", T = [];
    const target = (name, rows, y, when) => { const S = name === "answer" ? this.S0 : this.S; const ys = rows.map(y), s = rows.filter((k) => k < ns).map((k) => (y(k) ? 1 : 0)), t = rows.filter((k) => k >= ns).map((k) => (y(k) ? 1 : 0)), R = rows.map((k) => this.rowOf(k)), one = new Set(s).size < 2; let fit, worth, slots = null; const luck = luckBits(s, t);
      if (one && s[0] === 1 && name === "answer") { const goods = R.filter((_, i) => ys[i]); if (!this.slots || this.slots.taken.some((i) => goods.some((r) => !holds(S.atoms[i], S.V[S.atoms[i].q][r])))) this.slots = strictSlots({ F: this.F, read: this.read, maker: this.maker, inputs: this.inputs }, S, goods, ns, this.seed); slots = this.slots; if (slots.slots.length) { fit = fromSlots(S, slots.slots, R, ys); worth = fit.lw + luck; } else if (new Set(ys).size > 1) { fit = fitting(S, R, ys); worth = lg(fit.total) + luck; } else { fit = { hyps: [], total: 0, left_out: 0 }; worth = 0; } }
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
    const s = []; for (const h of t.fit.hyps.slice(0, 60)) { const tops = h.gs.map((g) => g.m.slice().sort((a, b) => atoms[b].w - atoms[a].w || a - b).slice(0, 2)); let mix = [[]]; for (const x of tops) mix = mix.flatMap((m) => x.map((i) => [...m, i])); for (const m of mix) { let w = h.w; m.forEach((i, k) => { w *= atoms[i].w / h.gs[k].w; }); s.push({ m, w, not: h.not }); } } s.sort((a, b) => b.w - a.w); return s.slice(0, n).map((x) => ({ share: x.w / t.fit.total, denied: x.not, all_of: x.m.map((i) => { const a = atoms[i]; return `${textOf(this.S.Q[a.q], this.doms)} ${a.op} ${a.n}`; }), classes: x.m.map((i) => this.S.Q[atoms[i].q].cls), forms: x.m.map((i) => formOfRule(this.S.Q[atoms[i].q], this.doms, atoms[i])), price: x.m.reduce((p, i) => p - lg(atoms[i].w), 0) })); }
}
export const keyOf = (c) => JSON.stringify([c.things.map((t) => [t.at ?? null, Object.values(t.marks)]), (c.steps ?? []).map((s) => [s.who, s.from ?? null, s.to])]);

// —— the step ——
export const KINDS = Object.freeze({ "janus.rule_space": "SYN·Ground", "janus.rule_checked": "SEG·Pattern", "janus.rule_split": "CON·Pattern", "janus.foretold": "SYN·Figure", "janus.constraint": "CON·Pattern" });
const r6 = (x) => (x == null ? null : Number.isFinite(x) ? Number(x.toPrecision(9)) : -999), caseOf = (b) => ({ things: b.things, ...(b.steps ? { steps: b.steps } : {}) });
const parts = (s) => ({ answer: r6(s.answer), ...(s.after === undefined ? {} : { after: s.after && { things: s.after.things, share: r6(s.after.share) } }), outcomes: s.outcomes.map((o) => ({ mark: o.mark, value: o.value, share: r6(o.share) })) });
const sayable = (c, F) => ({ things: c.things, steps: c.steps ?? null, uses: F.ground ? "ground" : null });
/** how likely it is, by all fitting rules, that this comes of it */
function wanted(s, w) { let p = 1; if (w.answer) p *= w.answer === "not allowed" ? 1 - (s.answer ?? 0) : s.answer ?? 0; else p *= s.answer ?? 0; for (const o of w.outcomes ?? []) p *= s.outcomes.find((x) => x.mark === o.mark && x.value === o.value)?.share ?? 0; return p; }
const sameThings = (a, b) => { const k = (x) => x.map((t) => `${t.at}|${JSON.stringify(t.marks)}`).sort().join(); return k(a) === k(b); };
function foretellAsked(W, F, q, seed) {
  const M = W.maker, tell = (c) => parts(W.foretell(c)), whole = (M.lens?.[1] ?? 0) > 1; // where she was shown several doings with one result, several are taken together
  if (q.ask === "outcome") return { cases: q.cases.map((c) => { let things = c.scene.things ?? [], steps = c.steps?.map((s) => s.doing) ?? null; if (!steps || F.ground || steps.length === 1 || whole) return { says: tell({ things, ...(steps ? { steps } : {}) }), sure: 1 }; let sure = 1, says = null; for (const s of steps) { says = tell({ things, steps: [s] }); if (s !== steps.at(-1)) { sure *= (says.answer ?? 0) * (says.after?.share ?? 0); things = says.after?.things ?? things; } } return { says, sure: r6(sure) }; }) };
  if (q.ask === "fill") { const open = Array.isArray(q.open) ? q.open : Array(q.open).fill(null), out = [], N = q.offers.length, base = q.scene.things; let total = N ** open.length; if (total > 20000) return { over: total, ways: [] };
    for (let k = 0; k < total; k++) { const pick = open.map((_, i) => Math.floor(k / N ** i) % N); if (open[0] === null && pick.some((v, i) => i && v < pick[i - 1])) continue; let things = [...base, ...pick.map((v, i) => ({ ...(open[i] ? { at: open[i] } : {}), marks: q.offers[v] }))]; if (open[0]) things = things.sort((a, b) => F.no.get(a.at) - F.no.get(b.at)); out.push({ value: open[0] ? open.map((at, i) => ({ at, marks: q.offers[pick[i]] })) : pick.map((v) => q.offers[v]), share: r6(wanted(W.foretell({ things }), q.wants)) }); }
    out.sort((a, b) => b.share - a.share); return { ways: out.slice(0, 5), of: out.length, likely: out.filter((x) => x.share >= 0.5).length }; }
  if (q.ask === "do") { const things = q.scene.things ?? [], out = [];
    if (q.start != null && q.end != null) { const end = F.no.get(q.end), least = q.least ?? 1, D = Math.max(...M.ways.map((d) => d.reduce((s, v) => s + Math.abs(v), 0))) || 1, far = (p) => F.at[p].reduce((s, v, i) => s + Math.abs(v - F.at[end][i]), 0) / D, all = [], who = M.whos[0], what = M.whats[0]; const go = (t) => { if (t.length - 1 >= least && t.at(-1) === end) all.push(t); if (t.length - 1 < q.most) for (const d of M.ways) { const n = F.go(t.at(-1), d); if (n >= 0 && far(n) <= q.most - t.length) go([...t, n]); } }; go([F.no.get(q.start)]); all.sort((a, b) => a.length - b.length); const r = rng(`${seed}|ways`); const some = all.length > 1500 ? [...all.slice(0, 500), ...r.shuffle(all.slice(500)).slice(0, 1000)] : all;
      for (const t of some) { const steps = t.slice(1).map((p, i) => ({ who, what, from: F.ids[t[i]], to: F.ids[p] })), share = wanted(W.foretell({ things, steps }), q.wants); out.push({ value: steps, share: r6(share) }); if (share > 0.9999) break; } out.sort((a, b) => b.share - a.share); return { ways: out.slice(0, 3), of: all.length, weighed: out.length }; }
    const who = q.who ?? M.whos[0], what = M.whats[0], doings = (T) => (S0from ? T.filter((t) => !F.doers.size || Object.entries(F.doers.get(who).has).every(([k, v]) => t.marks[k] === v)).flatMap((t) => F.ids.filter((p) => p !== t.at).map((to) => ({ who, what, from: t.at, to }))) : !M.onPlaces ? (M.heard.what.length ? M.heard.what : [undefined]).flatMap((w) => (M.heard.from.length ? M.heard.from : [undefined]).flatMap((a) => (M.heard.to.length ? M.heard.to : [undefined]).map((b) => ({ who, ...(w === undefined ? {} : { what: w }), ...(a === undefined ? {} : { from: a }), ...(b === undefined ? {} : { to: b }) })))).slice(0, 400) : (M.heard.what.length ? M.heard.what : [what]).flatMap((w) => F.ids.map((to) => ({ who, what: w, to })))), S0from = M.onPlaces && W.shown[0].case.steps[0].from != null;
    if (whole) { const D = doings(things); let rows = [[]]; for (let d = 1; d <= q.most; d++) { rows = rows.flatMap((v) => D.map((s) => [...v, s])); if (rows.length > 3000) rows = rng(`${seed}|rows|${d}`).shuffle(rows).slice(0, 3000); if (d < (q.least ?? 1)) continue; for (const v of rows) { const say = W.foretell({ things, steps: v }); if (!q.wants.after) out.push({ value: v, share: r6(wanted(say, q.wants)) }); } if (out.some((x) => x.share > 0.95)) break; } out.sort((a, b) => b.share - a.share); return { ways: out.slice(0, 3), of: out.length, likely: out.filter((x) => x.share >= 0.5).length }; }
    let edge = [{ things, value: [], share: 1 }]; const seen = new Set([JSON.stringify(things.map((t) => [t.at, t.marks]))]); // breadth first: the fewest doings
    for (let d = 1; d <= q.most && edge.length; d++) { const next = []; for (const e of edge) for (const s of doings(e.things)) { const say = W.foretell({ things: e.things, steps: [s] }); if (q.wants.after) { if (!say.after) continue; const share = e.share * (say.answer ?? 1) * say.after.share, x = { things: say.after.things, value: [...e.value, s], share }; if (sameThings(x.things, q.wants.after.things)) out.push({ value: x.value, share: r6(share) }); const k = JSON.stringify(x.things.map((t) => [t.at, t.marks])); if (!seen.has(k) || share > 0.9) { if (!seen.has(k)) { seen.add(k); next.push(x); } } } else out.push({ value: [...e.value, s], share: r6(e.share * wanted(say, q.wants)) }); } if (out.some((x) => x.share > 0.95)) break; edge = next.sort((a, b) => b.share - a.share).slice(0, 200); }
    out.sort((a, b) => b.share - a.share); return { ways: out.slice(0, 3), of: out.length, likely: out.filter((x) => x.share >= 0.5).length }; }
  return { ways: [], unknown_ask: true };
}
/** things that change but lie nowhere: each is then its own place, in the order they were listed */
function placeless(f, shown, afters) { if (f.places.length || !afters.some((a) => a?.length)) return null; const ids = shown[0].things.map((t) => t.id); if (!ids.length || ids.some((i) => i == null) || !shown.every((c) => c.things.length === ids.length && c.things.every((t, i) => t.id === ids[i]))) return null; return { ...f, places: ids.map((id, i) => ({ id, at: [i] })), directions: [["listed", ids.length]], sides: [], regions: [] }; }
const put_ = (x) => (Array.isArray(x) ? x.map(put_) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "things" && Array.isArray(v) ? v.map((t) => ({ ...t, at: t.id })) : put_(v)])) : x), drop_ = (x) => (Array.isArray(x) ? x.map(drop_) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === "things" && Array.isArray(v) ? v.map(({ at, ...t }) => t) : drop_(v)])) : x);
export function step({ P, h, memo = new Map(), habits = null, options = {} }) {
  for (const [name, cell] of Object.entries(KINDS)) if (!P.hasKind(h, name)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${name}`, body: { name, cell } });
  const all = P.entries(h), had = new Map(all.map((e) => [e.addr, e])); let added = 0; const put = (kind, addr, body, of) => { if (had.has(addr)) return had.get(addr); added++; const e = P.weave(h, { cell: KINDS[kind], kind, addr, body, of }); had.set(addr, e); return e; };
  for (const f of all.filter((e) => e.kind === "khora.frame" && e.body.marks)) { const doc = f.body.doc, shown = all.filter((e) => e.kind === "khora.shown" && e.body.doc === doc), res = (e) => had.get(`outcome:${doc}:${e.body.case}`), row = (e) => ({ case: caseOf(e.body), result: { answer: res(e).body.answer, after: res(e).body.after, outcomes: res(e).body.outcomes } }), given = shown.filter((e) => !e.body.by_trying), tries = shown.filter((e) => e.body.by_trying), n = shown.length, seed = `rules|${options.seed ?? 1}|${given.length}`; if (!given.length) continue;
    let W = memo.get(doc); const own = placeless(f.body, given.map((e) => e.body), given.map((e) => res(e).body.after)), inn = own ? put_ : (x) => x, out = own ? drop_ : (x) => x, rowIn = (e) => { const x = row(e); return own ? { case: put_(x.case), result: { ...x.result, after: x.result.after && x.result.after.map((t) => ({ ...t, at: t.id })) } } : x; };
    if (!W) { W = new Weighing(frameOf(own ?? f.body), given.map(rowIn), seed, { habits: habits ?? all.findLast((e) => e.kind === "penelope.rule_habit")?.body.counts ?? null, ...options }); memo.set(doc, W); }
    put("janus.rule_space", `rule_space:${doc}`, { doc, parts: W.doms.map((d) => ({ of: d.k, by: d.attrs.map((a) => a.k) })), ...W.S.tally, most_parts: 3, tables: W.moved ? W.moved.keys.length * (2 * W.moved.guards.length - 1) : 0, line: 5.6, seed }, [f.id, ...given.map((e) => e.id)]);
    while (W.tried.length < tries.length) { const x = rowIn(tries[W.tried.length]); W.add(x.case, x.result); W.weighed = null; } if (W.weighed !== n) { W.weigh(); W.weighed = n; }
    const done = all.find((e) => e.kind === "penelope.tries_done" && e.body.doc === doc), last = shown.at(-1), F = W.F;
    const chk = put("janus.rule_checked", `rule_checked:${doc}:${n}`, { doc, cases: n, at_issue: W.T.map((t) => ({ about: t.name, ...(t.when ?? {}), cases: t.n, varies: t.varies, strict: t.strict ?? 0, luck: r6(t.luck), worth: r6(t.worth), fits: t.fit.hyps.length, left_out: r6(t.fit.left_out ?? 0), best: W.best(t).map((b) => ({ ...b, share: r6(b.share), price: r6(b.price) })) })) }, [f.id, last.id, res(last).id]);
    if (!done && !had.has(`rule_split:${doc}:${n}`)) { const cs = W.makeTries(n), t = cs.map((c) => { const s = W.foretell(c); return { try: out(sayable(c, F)), tells: r6(W.tells(s)), says: { answer: r6(s.answer), after: s.after ? r6(s.after.share) : null, outcomes: s.outcomes.map((o) => r6(o.share)) } }; }).sort((a, b) => b.tells - a.tells); put("janus.rule_split", `rule_split:${doc}:${n}`, { doc, cases: n, made: cs.length, mean: { answer: r6(t.reduce((s, x) => s + Math.min(x.says.answer ?? 0.5, 1 - (x.says.answer ?? 0.5)), 0) / t.length), worst: r6(Math.max(...t.map((x) => Math.min(x.says.answer ?? 0.5, 1 - (x.says.answer ?? 0.5))))), after: r6(t.reduce((s, x) => s + (x.says.after == null ? 0 : 1 - x.says.after) * (x.says.answer ?? 1), 0) / t.length), outcomes: r6(t.reduce((s, x) => s + Math.max(0, ...x.says.outcomes.map((p) => (p == null ? 0.5 : Math.min(p, 1 - p)))) * (x.says.answer ?? 1), 0) / t.length) }, tries: t.slice(0, 12) }, [chk.id]); }
    // a rule she holds is written as a constraint, resting on the belief; if the belief is taken back, so is what rests on it
    for (const b of all.filter((e) => e.kind === "penelope.rule_belief" && e.body.doc === doc)) b.body.each.forEach((x, i) => { const best = x.standing === "held" ? x.best[0] : null; if (best?.forms) put("janus.constraint", `constraint:${doc}:${i}`, { doc, clause: null, about: x.about, ...(x.mark ? { mark: x.mark, value: x.value } : {}), denied: best.denied, all_of: best.forms, share: best.share, firm: best.share >= 0.95, rivals: x.best.length - 1 }, [b.id]); });
    if (done) for (const q of all.filter((e) => e.kind === "khora.asked" && e.body.doc === doc)) if (!had.has(`foretold:${doc}:${q.body.id}`)) put("janus.foretold", `foretold:${doc}:${q.body.id}`, { doc, id: q.body.id, ask: q.body.ask, wants: q.body.body.wants ?? null, ...out(foretellAsked(W, F, inn(q.body.body), seed)) }, [q.id, chk.id]); }
  return { added };
}
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) { const dir = process.argv[2], lib = process.env.PHAROS_LIB; if (!dir || !lib) { console.error("refused: usage: PHAROS_LIB=<log library> node native/organs/rule-step.mjs <logdir>"); process.exit(2); } const P = await import(lib.startsWith("file:") ? lib : pathToFileURL(path.resolve(lib)).href), h = P.open("reading", { dir: path.resolve(dir), writer: "janus" }); console.log(JSON.stringify({ janus: "weighed", ...step({ P, h }) })); }
