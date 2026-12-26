// janus/native/organs/reasoning-problems.js — seeded generators of problems for each head of reasoning-library.js, so a test or an experiment in any repo builds the SAME families.
// Pure; imports only the exact-fraction helper. A generator takes a seeded `r` (see lcg) and a size knob; the knob is the only thing a caller tunes, and it is declared at the call.
import { frac } from "./bayes.js";
export const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
export const GEN = {
  grounded: (r, max = 9) => { const n = ri(r, 1, max), args = Array.from({ length: n }, (_, i) => "a" + i), attacks = []; for (const x of args) for (const y of args) if (r() < 0.2) attacks.push([x, y]); return { af: { args, attacks } }; },
  "entails-fde": (r, maxAtoms = 3) => { const at = ["p", "q", "r", "s"].slice(0, maxAtoms); const f = (d) => (d === 0 || r() < 0.3 ? { atom: pick(r, at) } : (() => { const k = ri(r, 0, 2); return k === 0 ? { not: f(d - 1) } : k === 1 ? { and: [f(d - 1), f(d - 1)] } : { or: [f(d - 1), f(d - 1)] }; })()); return { premises: Array.from({ length: ri(r, 0, 2) }, () => f(2)), conclusion: f(2) }; },
  posterior: (r, maxDen = 12) => { const q = () => { const d = ri(r, 1, maxDen); return [ri(r, 0, d), d]; }; return { prior: q(), like: q(), likeNot: q() }; },
  "eu-maximal": (r) => { const n = ri(r, 1, 4), m = ri(r, 1, 5), den = ri(r, 2, 9), cuts = [0, ...Array.from({ length: n - 1 }, () => ri(r, 0, den)).sort((x, y) => x - y), den]; const states = Array.from({ length: n }, (_, i) => ({ id: "s" + i, p: frac(cuts[i + 1] - cuts[i], den) })); return { states, actions: Array.from({ length: m }, (_, j) => ({ id: "a" + j, u: Object.fromEntries(states.map((s) => [s.id, frac(ri(r, -20, 20), ri(r, 1, 6))])) })) }; },
  deduction: (r) => { const f = (d) => (d === 0 || r() < 0.3 ? { atom: pick(r, ["p", "q", "r"]) } : (() => { const k = ri(r, 0, 3), g = () => f(d - 1); return k === 0 ? { not: g() } : k === 1 ? { and: [g(), g()] } : k === 2 ? { or: [g(), g()] } : { imp: [g(), g()] }; })()); return { premises: Array.from({ length: ri(r, 1, 3) }, () => f(2)), conclusion: f(1) }; },
  announce: (r) => { const n = ri(r, 2, 5), worlds = Array.from({ length: n }, (_, i) => "w" + i); const val = Object.fromEntries(worlds.map((w) => [w, ["p", "q"].filter(() => r() < 0.5)])); const acc = {}; for (const a of ["a", "b"]) { const rel = []; for (const x of worlds) for (const y of worlds) if (x === y || r() < 0.4) rel.push([x, y]); acc[a] = rel; }
    const f = (d) => (d === 0 || r() < 0.2 ? { p: pick(r, ["p", "q"]) } : (() => { const k = ri(r, 0, 3), g = () => f(d - 1); return k === 0 ? { not: g() } : k === 1 ? { and: [g(), g()] } : k === 2 ? { K: [pick(r, ["a", "b"]), g()] } : { ann: [g(), g()] }; })()); return { M: { worlds, val, acc }, w: pick(r, worlds), f: f(3) }; },
};

