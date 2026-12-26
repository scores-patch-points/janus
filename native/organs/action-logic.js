// janus/native/organs/action-logic.js — THE LOGIC OF ACTION: propositional dynamic logic (PDL) model checking over a finite labelled transition system,
// and a one-moment "sees to it that" (stit) over agents' choice partitions. No model, no reader, no imports; booleans and integers only.
//
// Giver (priors/reasoning-taxonomy.json, row T4; a hashed SEP page, the heading verbatim):
//   sep:logic-action «1. The Logic of Action in Philosophy»   actions as transitions between states (the dynamic view) and agency as choice (the stit view)
// The PDL axioms checked in the test (K, sequence, choice, test, iteration and induction) are the standard Segerberg axiomatization (Harel, Kozen and
// Tiuryn, "Dynamic Logic", 2000): RECEIVED, not read off the hashed page. The stit clauses are Chellas' cstit and the deliberative dstit as the
// Belnap-Perloff-Xu literature states them at a single moment; also received.
//
// PDL. A model is { n, actions: { a: [[s, t], ...] }, val: { p: [s, ...] } } with states 0..n-1.
//   programs  { act: "a" } | { seq: [α, β] } | { choice: [α, β] } | { test: φ } | { star: α }
//   formulas  { top: true } | { bot: true } | { atom: "p" } | { neg: φ } | { and: [φ, ψ] } | { or: [φ, ψ] } | { imp: [φ, ψ] } | { iff: [φ, ψ] }
//             | { box: [α, φ] }  ("after every run of α, φ")  | { dia: [α, φ] }  ("some run of α ends where φ")
// relation(model, α) computes the input-output relation COMPOSITIONALLY: sequence is relational composition, choice is union, a test is the identity on
// the states where its formula holds, and iteration is the reflexive-transitive closure reached by a fixpoint (R* := I; R* := R* ∪ R*;R until stable).
// truthSet(model, φ) is the set of states where φ holds.
//
// STIT (one moment). A frame is { histories: [h, ...], choices: { agent: [[h, ...], ...] }, val: { p: [h, ...] } }: each agent's choices partition the
// histories through the moment. Formulas add { cstit: [i, φ] } (φ holds at every history of i's current choice), { dstit: [i, φ] } (cstit and φ is not
// settled) and { settled: φ } (φ holds at every history through the moment). independent(frame) checks the independence of agents (every selection of
// one choice per agent has a history in common).
//
// WHAT THIS IS NOT. It checks what holds in a DECLARED model; it does not build a model from a description of an action, does not read an action
// sentence (SEP §2.2 is linguistics, not here), and does not decide validity in general (the test checks the axioms on seeded finite models, which can
// refute a schema but only illustrates one). Branching time across moments, intentions (§1.3) and the special kinds of action (§1.4) are out of reach.
export const MAX_STATES = 196;   // declared bound: 14 by 14 places (was 64; a 9 by 9 plan has 81). Work grows with its cube

// ---------- PDL ----------
function checkModel(m) {
  if (!m || !Number.isInteger(m.n) || m.n < 1 || typeof m.actions !== "object" || typeof m.val !== "object") throw new TypeError("action-logic: a model is { n, actions, val }");
  if (m.n > MAX_STATES) throw new RangeError(`action-logic: at most ${MAX_STATES} states`);
  for (const [a, pairs] of Object.entries(m.actions)) for (const [s, t] of pairs) if (!(s >= 0 && s < m.n && t >= 0 && t < m.n)) throw new RangeError(`action-logic: action ${a} names a state outside 0..${m.n - 1}`);
  for (const [p, xs] of Object.entries(m.val)) for (const s of xs) if (!(s >= 0 && s < m.n)) throw new RangeError(`action-logic: atom ${p} names a state outside 0..${m.n - 1}`);
}
const empty = (n) => Array.from({ length: n }, () => new Uint8Array(n));
const identityOn = (n, T) => { const R = empty(n); for (let s = 0; s < n; s += 1) if (T[s]) R[s][s] = 1; return R; };
const compose = (n, R, S) => { const O = empty(n); for (let s = 0; s < n; s += 1) for (let u = 0; u < n; u += 1) if (R[s][u]) for (let t = 0; t < n; t += 1) if (S[u][t]) O[s][t] = 1; return O; };
const union = (n, R, S) => { const O = empty(n); for (let s = 0; s < n; s += 1) for (let t = 0; t < n; t += 1) O[s][t] = R[s][t] | S[s][t]; return O; };
const same = (n, R, S) => { for (let s = 0; s < n; s += 1) for (let t = 0; t < n; t += 1) if (R[s][t] !== S[s][t]) return false; return true; };

function rel(m, prog) {
  const n = m.n;
  if (!prog || typeof prog !== "object") throw new TypeError("action-logic: a program is an object");
  if ("act" in prog) { const R = empty(n); for (const [s, t] of m.actions[prog.act] ?? []) R[s][t] = 1; return R; }
  if ("seq" in prog) return compose(n, rel(m, prog.seq[0]), rel(m, prog.seq[1]));
  if ("choice" in prog) return union(n, rel(m, prog.choice[0]), rel(m, prog.choice[1]));
  if ("test" in prog) return identityOn(n, truth(m, prog.test));
  if ("star" in prog) {   // the least fixpoint of X = I ∪ X;R
    const R = rel(m, prog.star); let X = identityOn(n, new Uint8Array(n).fill(1));
    for (;;) { const Y = union(n, X, compose(n, X, R)); if (same(n, X, Y)) return X; X = Y; }
  }
  throw new TypeError("action-logic: an unknown program constructor: " + Object.keys(prog).join(","));
}
function truth(m, f) {
  const n = m.n, T = new Uint8Array(n);
  if (!f || typeof f !== "object") throw new TypeError("action-logic: a formula is an object");
  if ("top" in f) return T.fill(1);
  if ("bot" in f) return T;
  if ("atom" in f) { for (const s of m.val[f.atom] ?? []) T[s] = 1; return T; }
  if ("neg" in f) { const A = truth(m, f.neg); for (let s = 0; s < n; s += 1) T[s] = 1 - A[s]; return T; }
  for (const op of ["and", "or", "imp", "iff"]) if (op in f) {
    const A = truth(m, f[op][0]), B = truth(m, f[op][1]);
    for (let s = 0; s < n; s += 1) T[s] = op === "and" ? A[s] & B[s] : op === "or" ? A[s] | B[s] : op === "imp" ? (1 - A[s]) | B[s] : A[s] === B[s] ? 1 : 0;
    return T;
  }
  if ("box" in f || "dia" in f) {
    const [prog, g] = f.box ?? f.dia, R = rel(m, prog), A = truth(m, g), isBox = "box" in f;
    for (let s = 0; s < n; s += 1) { let all = 1, some = 0; for (let t = 0; t < n; t += 1) if (R[s][t]) { all &= A[t]; some |= A[t]; } T[s] = isBox ? all : some; }
    return T;
  }
  throw new TypeError("action-logic: an unknown formula constructor: " + Object.keys(f).join(","));
}
/** The input-output relation of a program, as sorted [s, t] pairs. */
export function relation(model, prog) { checkModel(model); const R = rel(model, prog), out = []; for (let s = 0; s < model.n; s += 1) for (let t = 0; t < model.n; t += 1) if (R[s][t]) out.push([s, t]); return out; }
/** The states where a formula holds, sorted. */
export function truthSet(model, f) { checkModel(model); const T = truth(model, f); return [...T.keys()].filter((s) => T[s]); }
export const holdsAt = (model, s, f) => truthSet(model, f).includes(s);
/** A formula is valid IN THIS MODEL when it holds at every state. */
export const validIn = (model, f) => truthSet(model, f).length === model.n;

// ---------- STIT at one moment ----------
function checkFrame(F) {
  if (!F || !Array.isArray(F.histories) || !F.histories.length || typeof F.choices !== "object" || typeof F.val !== "object") throw new TypeError("action-logic: a stit frame is { histories, choices, val }");
  const H = new Set(F.histories);
  for (const [i, cells] of Object.entries(F.choices)) {
    const seen = new Set(); for (const c of cells) { if (!c.length) throw new TypeError(`action-logic: agent ${i} has an empty choice`); for (const h of c) { if (!H.has(h) || seen.has(h)) throw new TypeError(`action-logic: agent ${i}'s choices do not partition the histories`); seen.add(h); } }
    if (seen.size !== H.size) throw new TypeError(`action-logic: agent ${i}'s choices do not cover every history`);
  }
}
function stitTruth(F, f) {
  const H = F.histories, T = new Set();
  if ("top" in f) return new Set(H);
  if ("bot" in f) return T;
  if ("atom" in f) return new Set((F.val[f.atom] ?? []).filter((h) => H.includes(h)));
  if ("neg" in f) { const A = stitTruth(F, f.neg); return new Set(H.filter((h) => !A.has(h))); }
  for (const op of ["and", "or", "imp", "iff"]) if (op in f) {
    const A = stitTruth(F, f[op][0]), B = stitTruth(F, f[op][1]);
    return new Set(H.filter((h) => (op === "and" ? A.has(h) && B.has(h) : op === "or" ? A.has(h) || B.has(h) : op === "imp" ? !A.has(h) || B.has(h) : A.has(h) === B.has(h))));
  }
  if ("settled" in f) { const A = stitTruth(F, f.settled); return A.size === H.length ? new Set(H) : T; }
  if ("cstit" in f || "dstit" in f) {
    const [i, g] = f.cstit ?? f.dstit, A = stitTruth(F, g), settled = A.size === H.length;
    // the union of i's choices that lie wholly inside φ; dstit also asks that φ not be settled (a real alternative)
    if (!F.choices[i]) throw new TypeError("action-logic: an unknown agent " + i);
    for (const c of F.choices[i]) if (c.every((h) => A.has(h))) for (const h of c) T.add(h);
    return "dstit" in f && settled ? new Set() : T;
  }
  throw new TypeError("action-logic: an unknown stit formula constructor: " + Object.keys(f).join(","));
}
/** The histories (through the one moment) where a stit formula holds, in the frame's order. */
export function stitTruthSet(frame, f) { checkFrame(frame); const T = stitTruth(frame, f); return frame.histories.filter((h) => T.has(h)); }
/** Independence of agents: every selection of one choice per agent shares a history. */
export function independent(frame) {
  checkFrame(frame);
  const agents = Object.keys(frame.choices);
  const rec = (k, live) => { if (!live.length) return false; if (k === agents.length) return true; return frame.choices[agents[k]].every((c) => rec(k + 1, live.filter((h) => c.includes(h)))); };
  return rec(0, frame.histories);
}

// ═══ RULES OF A THING NOBODY EXPLAINED: the ways two elements may stand to each other, the places' own worked out as programs over moves
/** the ways two elements of a domain may stand to each other before anything is said of their marks */
export function standings(F, dom) {
  const o = [{ k: "both" }]; if (dom.placed) { F.dirs.forEach((n, d) => { if (F.D > 1 && n > 1) o.push({ k: "line", d }); if (n > 1) o.push({ k: "next", d, dir: true }); if (n > 2) o.push({ k: "ahead", d, dir: true }); }); if (F.D > 1) o.push({ k: "touch" }, { k: "corner" }); if (F.regions && dom.attrs.some((x) => x.k === "region")) o.push({ k: "region" }); }
  if (dom.timed) o.push({ k: "then", dir: true }, { k: "after", dir: true }); if (dom.timed && dom.placed) o.push({ k: "place" }); return o;
}
const movesOf = (F) => { // next along d is the place one on; `on` goes to the next place there is, over any gap; touch is the frame's sides
  const P = [...Array(F.n).keys()], actions = { touch: [] }, key = (p, d) => F.at[p].filter((_, i) => i !== d).join();
  for (const p of P) for (const q of P) if (F.touches(p, q)) actions.touch.push([p, q]);
  for (let d = 0; d < F.D; d++) { actions[`next${d}`] = []; actions[`on${d}`] = []; actions[`back${d}`] = []; const lines = new Map(); for (const p of P) { const k = key(p, d); if (!lines.has(k)) lines.set(k, []); lines.get(k).push(p); const q = F.go(p, F.dirs.map((_, i) => (i === d ? 1 : 0))); if (q >= 0) actions[`next${d}`].push([p, q]); }
    for (const l of lines.values()) { l.sort((a, b) => F.at[a][d] - F.at[b][d]); for (let i = 1; i < l.length; i++) { actions[`on${d}`].push([l[i - 1], l[i]]); actions[`back${d}`].push([l[i], l[i - 1]]); } } }
  return actions;
};
const act = (a) => ({ act: a }), either = (xs) => xs.reduce((a, b) => ({ choice: [a, b] }));
const programOf = (F, s) => { const d = s.d; if (s.k === "next") return act(`next${d}`); if (s.k === "ahead") return { seq: [act(`on${d}`), { star: act(`on${d}`) }] }; if (s.k === "touch") return act("touch");
  if (s.k === "line") return { star: either(F.dirs.flatMap((_, e) => (e === d ? [] : [act(`on${e}`), act(`back${e}`)]))) };
  return either(["next", "back1"].flatMap((a) => ["next", "back1"].map((b) => { const way = (w, e) => (w === "next" ? act(`on${e}`) : act(`back${e}`)); return { seq: [way(a, 0), way(b, 1)] }; }))); }; // corner
const between = (F, s) => { const k = `${s.k}${s.d ?? ""}`, held = (F.between ??= new Map()); if (!held.has(k)) { const m = new Set(relation({ n: F.n, actions: (F.moves ??= movesOf(F)), val: {} }, programOf(F, s)).map(([p, q]) => p * F.n + q));
  if (s.k === "corner") for (const x of [...m]) { const p = Math.floor(x / F.n), q = x % F.n; if (!F.at[p].every((v, i) => Math.abs(v - F.at[q][i]) === 1)) m.delete(x); } held.set(k, m); } return held.get(k); };
export function standRows(F, s, X) {
  const r = new Int32Array(X.n), moves = s.k === "line" || s.k === "next" || s.k === "ahead" || s.k === "touch" || s.k === "corner", m = moves && X.n > 1 ? between(F, s) : null, ordered = s.k === "next" || s.k === "ahead";
  for (let x = 0; x < X.n; x++) for (let y = 0; y < X.n; y++) { if (x === y) continue; const p = X.E[x].p, q = X.E[y].p; let ok = false;
    if (m) ok = (ordered || x < y) && p >= 0 && q >= 0 && m.has(p * F.n + q);
    else switch (s.k) { case "both": ok = x < y; break; case "region": ok = x < y && F.region[p] === F.region[q]; break; case "place": ok = x < y && p === q; break; case "then": ok = y === x + 1; break; case "after": ok = y > x; break; default: }
    if (ok) r[x] |= 1 << y; }
  return r;
}
