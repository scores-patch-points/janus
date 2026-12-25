// janus/native/organs/rule-form.mjs — WHAT CAN BE SAID OF A CASE: A QUANTITY OVER WHAT IS IN IT. PURE; it loads nothing and knows no kind of thing.
// A case is things (perhaps at places), perhaps doings one after another, perhaps what lies there afterwards. It is taken as up to four DOMAINS of elements:
//   things: what is there · visits: the places a doing starts from and comes to, in order · steps: the doings · later: what is there afterwards
// Every element has the same sort of ATTRIBUTES: its marks, where it is along each direction, its region, its turn in time, how far a doing goes, whose it is.
// THE FLOOR (declared; each is something already on her log): same, not same, more, less (marks and measures) · along a direction, next to, in one region (khora.frame, side,
// janus.region) · before, just before (khora.step) · how many, how many different, how much together, the longest run (counts) · an amount nobody showed, supposed for each value.
// A QUANTITY is one of these over a domain; a rule compares it with a number met, or with its sibling (the same quantity about another value).
const pop = (x) => { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
export const MOST = 32; // elements a domain may hold; beyond, refused and never cut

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
const NONE = -1000;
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
/** the ways two elements of a domain may stand to each other before anything is said of their marks */
export function standings(F, dom) {
  const o = [{ k: "both" }]; if (dom.placed) { F.dirs.forEach((n, d) => { if (F.D > 1 && n > 1) o.push({ k: "line", d }); if (n > 1) o.push({ k: "next", d, dir: true }); if (n > 2) o.push({ k: "ahead", d, dir: true }); }); if (F.D > 1) o.push({ k: "touch" }, { k: "corner" }); if (F.regions && dom.attrs.some((x) => x.k === "region")) o.push({ k: "region" }); }
  if (dom.timed) o.push({ k: "then", dir: true }, { k: "after", dir: true }); if (dom.timed && dom.placed) o.push({ k: "place" }); return o;
}
function standRows(F, s, X) {
  const r = new Int32Array(X.n);
  for (let x = 0; x < X.n; x++) for (let y = 0; y < X.n; y++) { if (x === y) continue; const p = X.E[x].p, q = X.E[y].p; let ok = false;
    switch (s.k) { case "both": ok = x < y; break; case "line": ok = x < y && F.at[p][s.d] === F.at[q][s.d]; break; case "next": ok = F.at[q].every((v, i) => v - F.at[p][i] === (i === s.d ? 1 : 0)); break; case "ahead": ok = F.at[q].every((v, i) => (i === s.d ? v > F.at[p][i] : v === F.at[p][i])); break;
      case "touch": ok = x < y && !!F.touches(p, q); break; case "corner": ok = x < y && F.at[p].every((v, i) => Math.abs(v - F.at[q][i]) === 1); break; case "region": ok = x < y && F.region[p] === F.region[q]; break; case "place": ok = x < y && p === q; break; case "then": ok = y === x + 1; break; case "after": ok = y > x; break; default: }
    if (ok) r[x] |= 1 << y; }
  return r;
}
/** what is worked out once for a case, for every quantity to be read off */
export function tableOf(F, doms, c) {
  return doms.map((dom) => { const X = elements(F, dom, c); return { ...X, full: X.n === 32 ? -1 : (1 << X.n) - 1, tests: dom.tests.map(([a, op, v]) => { const col = X.a[a]; let m = 0; for (let e = 0; e < X.n; e++) { const w = col[e]; if (w !== NONE && (op === "=" ? w === v : op === "≠" ? w !== v : op === "≥" ? w >= v : w <= v)) m |= 1 << e; } return m; }),
    stand: dom.stand.map((s) => standRows(F, s, X)), pair: dom.pair.map(([a, op, k]) => { const col = X.a[a], r = new Int32Array(X.n); for (let x = 0; x < X.n; x++) for (let y = 0; y < X.n; y++) { const p = col[x], q = col[y]; if (x !== y && p !== NONE && q !== NONE && (op === "same" ? p === q : op === "not" ? p !== q : op === "less" ? p < q : op === "more" ? p > q : q - p === k)) r[x] |= 1 << y; } return r; }) }; });
}
const maskOf = (T, U) => { let m = T.full; for (const u of U) m &= T.tests[u]; return m; };
function run(F, T, m, d) { // the longest run of elements in m, each the next along d
  let best = 0; const at = new Map(); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1) at.set(d === "turn" ? e : T.E[e].p, e);
  if (d === "turn") { let k = 0; for (let e = 0; e < T.n; e++) { k = (m >>> e) & 1 ? k + 1 : 0; if (k > best) best = k; } return best; }
  for (const p of at.keys()) for (const v of d) { let k = 1, q = p; while ((q = F.go(q, v)) >= 0 && at.has(q)) k++; if (k > best) best = k; } return best;
}
/** measure(F, q, tables) → a whole number, or null where the case has nothing to measure */
export function measure(F, q, tables) {
  const T = tables[q.dom]; if (!T.n) return q.need ? null : 0;
  switch (q.t) {
    case "count": return pop(maskOf(T, q.u));
    case "gap": return pop(maskOf(T, q.u)) - pop(maskOf(T, q.w));
    case "pairs": { const R = T.stand[q.s], P = q.p == null ? null : T.pair[q.p], ux = maskOf(T, q.u), uy = maskOf(T, q.w); let k = 0; for (let x = 0; x < T.n; x++) if ((ux >>> x) & 1) k += pop(R[x] & (P ? P[x] : -1) & uy); if (q.either) for (let x = 0; x < T.n; x++) if ((uy >>> x) & 1) k += pop(R[x] & ux); return k; } // either: a standing with no direction holds whichever of the two is named first
    case "without": { const R = T.stand[q.s], ux = maskOf(T, q.u), uy = maskOf(T, q.w); let met = 0; for (let y = 0; y < T.n; y++) if ((uy >>> y) & 1) met |= R[y]; return pop(ux & ~met); } // in u, with none of w standing so before it
    case "different": { const m = maskOf(T, q.u), s = new Set(); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1 && T.a[q.a][e] !== NONE) s.add(T.a[q.a][e]); return s.size; }
    case "together": { const m = maskOf(T, q.u); let s = 0; for (let e = 0; e < T.n; e++) if ((m >>> e) & 1 && T.a[q.a][e] !== NONE) s += T.a[q.a][e]; return s; }
    case "balance": { const m = maskOf(T, q.u), w = maskOf(T, q.w), col = T.a[q.a]; let s = 0; for (let e = 0; e < T.n; e++) { const v = col[e] === NONE ? 0 : q.amount ? q.amount[col[e]] : col[e]; if ((m >>> e) & 1) s += v; if ((w >>> e) & 1) s -= v; } return s; }
    case "each": { const m = maskOf(T, q.u), col = T.a[q.a], k = new Int32Array(q.of.length); for (let e = 0; e < T.n; e++) if ((m >>> e) & 1) { const i = q.of.indexOf(col[e]); if (i >= 0) k[i]++; } let s = 0; for (const v of k) if (q.has === "=" ? v === q.k : q.has === "≥" ? v >= q.k : v <= q.k) s++; return s; } // of the lines (or regions, or sorts), how many hold so many of these
    case "run": return run(F, T, maskOf(T, q.u), q.d);
    default: throw new Error("a quantity this organ does not know");
  }
}
const cmp = { "=": (v, n) => v === n, "≥": (v, n) => v >= n, "≤": (v, n) => v <= n };
export const holds = (atom, v) => v !== null && cmp[atom.op](v, atom.n);
/** a form as plain nameless text, for the log and for a reader of it */
export function textOf(q, doms) {
  const d = doms[q.dom], a = (i) => d.attrs[i].k, U = (us) => us.map((u) => { const [x, op, v] = d.tests[u]; return `${a(x)}${op}${v}`; }).join("&") || "any", s = q.s == null ? "" : `${d.stand[q.s].k}${d.stand[q.s].d ?? ""}`;
  return q.t === "count" ? `how many ${d.k}[${U(q.u)}]` : q.t === "gap" ? `how many more ${d.k}[${U(q.u)}] than [${U(q.w)}]` : q.t === "pairs" ? `how many pairs of ${d.k} ${s}[${U(q.u)};${U(q.w)}]${q.p == null ? "" : ` ${d.pair[q.p][1]}${d.pair[q.p][2] ?? ""} ${a(d.pair[q.p][0])}`}` : q.t === "without" ? `how many ${d.k}[${U(q.u)}] with no [${U(q.w)}] ${s} it` : q.t === "each" ? `in how many of the ${q.of.length} ${a(q.a)} lie ${q.has}${q.k} ${d.k}[${U(q.u)}]` : q.t === "different" ? `how many different ${a(q.a)} in ${d.k}[${U(q.u)}]` : q.t === "together" ? `${a(q.a)} together in ${d.k}[${U(q.u)}]` : q.t === "balance" ? `${q.amount ? `amount(${q.amount.join(",")}) of ` : ""}${a(q.a)} in ${d.k}[${U(q.u)}] less [${U(q.w)}]` : `longest run ${q.name} of ${d.k}[${U(q.u)}]`;
}
