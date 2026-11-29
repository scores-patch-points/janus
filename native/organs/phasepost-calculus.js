// janus/native/organs/phasepost-calculus.js — MATHEMATICAL FUNCTIONS BUILT ON THE PHASEPOSTS (the owner, 2026-11-29: "think about how all mathematical functions can
// be built atop our phaseposts"). Pure; imports only eo.js. A CONSTRUCTION, never a classifier: each primitive DECLARES its phasepost (khora legacy
// engine/operators.js records that deriving a cell FROM content was measured and refuted; declaring the cell an act occupies is the use that stands).
//
// Kleene's six schemes generate every partial recursive (computable) function on the naturals; each is one operator at a grain, and they fall in helix order:
//   Z  zero               NUL·Figure  hold: the empty, nothing transformed            Z_n(x1..xn) = 0
//   S  successor          INS·Figure  a new instance with its own identity            S(x) = x + 1
//   P  projection         SEG·Figure  a boundary cutting one coordinate out           P_i^n(x1..xn) = xi
//   C  composition        CON·Figure  outputs bonded to inputs across a boundary      C(f; g1..gk)(x) = f(g1(x)..gk(x))
//   R  primitive recursion SYN·Pattern a whole composed by iterating its parts        R(f, g)(0, x) = f(x); R(f, g)(n+1, x) = g(n, R(f,g)(n, x), x)
//   M  minimisation       EVA·Pattern tested against a definition until it holds      M(f)(x) = least y with f(y, x) = 0 (search: partial)
// The other three operators are how mathematics is STATED, not what it computes: SIG (a predicate: a difference registered), DEF (naming a function in a frame,
// `define`), REC (extending the frame: here, the integers built as a quotient of pairs of naturals, `Z_FROM_N`). Grains: Figure an element, Pattern a whole.
// GIVER: Kleene (1936, 1952) for the schemes (received); the cell each scheme occupies is OURS (a candidate), declared here and tested by eo.js's helix order.
// NOT: real numbers or measure in general (a finite measure on a partition only, `integrate`), nor any claim beyond what the tests measure.
import { mark, chain, rank, OPS } from "./eo.js";

export const CELL = Object.freeze({ Z: mark("NUL", "Figure"), S: mark("INS", "Figure"), P: mark("SEG", "Figure"), C: mark("CON", "Figure"), R: mark("SYN", "Pattern"), M: mark("EVA", "Pattern") });
export const DESERT = Object.freeze({ op: "SYN", grain: "Ground" });   // synthesis straight from the ambient: empty in every language EO measured; no construction lands here
export const FUEL = 20000;   // a declared bound on steps for minimisation and evaluation: a search past it is the typed outcome `beyond_fuel`, never "undefined"

class BeyondFuel extends Error { constructor() { super("beyond_fuel"); this.code = "beyond_fuel"; } }
const fn = (kind, arity, run, parts = []) => Object.freeze({ kind, arity, run, parts, cell: CELL[kind] });

export const Z = (n = 1) => fn("Z", n, () => 0n);
export const S = () => fn("S", 1, ([x]) => x + 1n);
export const P = (i, n) => { if (!(i >= 1 && i <= n)) throw new RangeError("P: 1 <= i <= n"); return fn("P", n, (xs) => xs[i - 1], [], { i }); };
export function C(f, gs) {
  if (gs.length !== f.arity) throw new TypeError(`C: ${f.arity} inner functions for an outer of arity ${f.arity}`);
  const n = gs[0]?.arity ?? 0; if (!gs.every((g) => g.arity === n)) throw new TypeError("C: inner functions share one arity");
  return fn("C", n, (xs, fuel) => f.run(gs.map((g) => g.run(xs, fuel)), fuel), [f, ...gs]);
}
export function R(f, g) {
  if (g.arity !== f.arity + 2) throw new TypeError("R: g takes (n, previous, ...x)");
  return fn("R", f.arity + 1, ([n, ...xs], fuel) => { let acc = f.run(xs, fuel); for (let k = 0n; k < n; k += 1n) { spend(fuel); acc = g.run([k, acc, ...xs], fuel); } return acc; }, [f, g]);
}
export function M(f) {
  if (f.arity < 1) throw new TypeError("M: f takes (y, ...x)");
  return fn("M", f.arity - 1, (xs, fuel) => { for (let y = 0n; ; y += 1n) { spend(fuel); if (f.run([y, ...xs], fuel) === 0n) return y; } }, [f]);
}
function spend(fuel) { if (fuel) { fuel.left -= 1; if (fuel.left < 0) throw new BeyondFuel(); } }

/** run(f, args, { fuel }) -> { value } | { outcome: "beyond_fuel" } ; args are naturals (BigInt or number) */
export function run(f, args, { fuel = FUEL } = {}) {
  if (args.length !== f.arity) throw new TypeError(`run: ${f.kind} takes ${f.arity} argument(s)`);
  const xs = args.map((a) => { const b = BigInt(a); if (b < 0n) throw new RangeError("naturals only"); return b; });
  try { return { value: f.run(xs, { left: fuel }) }; } catch (e) { if (e.code === "beyond_fuel") return { outcome: "beyond_fuel" }; throw e; }
}

/** cellsOf(f) -> the multiset of phaseposts a construction uses, and its size */
export function cellsOf(f) { const count = {}; let size = 0; (function walk(g) { size += 1; count[g.cell.cell] = (count[g.cell.cell] ?? 0) + 1; g.parts.forEach(walk); })(f); return { count, size, ops: [...new Set(Object.keys(count).map((c) => c.split("·")[0]))].sort((a, b) => OPS.indexOf(a) - OPS.indexOf(b)) }; }
/** the operators a construction uses, as an EO concept in helix order (eo.chain). MEASURED, not assumed: the operators one construction needs are NOT always a
 *  prefix of the helix (pred = R(Z, P) uses NUL, SEG, SYN and neither INS nor CON); the helix orders the schemes, it is not a per-function dependency. */
export const conceptOf = (f) => chain(...cellsOf(f).ops.map((op) => Object.values(CELL).find((c) => c.op === op)));

// ---- DEF: naming in a frame (a registry; defining never computes) ----
export function define(frame, name, f) { if (frame.has(name)) throw new Error(`DEF: ${name} already holds in this frame`); frame.set(name, f); return f; }

// ---- a library, every function built from the six only ----
export function library() {
  const L = new Map(), d = (n, f) => define(L, n, f);
  const id = d("id", P(1, 1));
  const add = d("add", R(P(1, 1), C(S(), [P(2, 3)])));                                       // add(n, x)
  const mul = d("mul", R(Z(1), C(add, [P(3, 3), P(2, 3)])));                                 // mul(n, x): n times, acc = add(x, acc) (iterates over x, not the growing acc)
  const pow = d("pow", C(R(C(S(), [Z(1)]), C(mul, [P(3, 3), P(2, 3)])), [P(2, 2), P(1, 2)])); // pow(x, n) = x^n: acc = mul(x, acc)
  const pred = d("pred", R(Z(0), P(1, 2)));                                                  // pred(n)
  const monusR = R(P(1, 1), C(pred, [P(2, 3)]));                                             // (n, x) -> x - n
  const monus = d("monus", C(monusR, [P(2, 2), P(1, 2)]));                                   // monus(x, y) = max(0, x - y)
  const sg = d("sg", R(Z(0), C(S(), [Z(2)])));                                               // SIG: 0 -> 0, else 1
  const nsg = d("nsg", R(C(S(), [Z(0)]), Z(2)));                                             // 0 -> 1, else 0
  const absdiff = d("absdiff", C(add, [monus, C(monus, [P(2, 2), P(1, 2)])]));
  d("eq", C(nsg, [absdiff]));                                                                // SIG·Figure, declared: equality as a difference registered
  d("lt", C(sg, [C(monus, [P(2, 2), P(1, 2)])]));                                            // lt(x, y) = 1 iff x < y
  d("fact", R(C(S(), [Z(0)]), C(mul, [C(S(), [P(1, 2)]), P(2, 2)])));                        // fact(n)
  // EVA (minimisation): division as a search; half as a PARTIAL function (defined on even numbers only)
  const lt = L.get("lt");
  d("div", M(C(nsg, [C(lt, [P(2, 3), C(mul, [C(S(), [P(1, 3)]), P(3, 3)])])])));             // div(x, y) = least q with x < (q+1)·y; y = 0 searches forever
  d("half", M(C(absdiff, [C(add, [P(1, 2), P(1, 2)]), P(2, 2)])));                           // least y with 2y = x
  return L;
}

// ---- REC: extending the frame. The integers as pairs (a, b) of naturals read as a - b, a SEG quotient (pairs with equal a + b' = a' + b are one integer) ----
export const Z_FROM_N = Object.freeze({
  cell: mark("REC", "Pattern"),
  of: (a, b) => [BigInt(a), BigInt(b)], same: ([a, b], [c, d]) => a + d === c + b,
  add: ([a, b], [c, d]) => [a + c, b + d], mul: ([a, b], [c, d]) => [a * c + b * d, a * d + b * c], neg: ([a, b]) => [b, a], value: ([a, b]) => a - b,
});

// ---- a finite measure: integration ONLY through a partition (SEG) then a composed sum (SYN·Pattern); there is no SYN·Ground step to take ----
/** integrate(f, { partition, measure }) -> { value, chain }: f a natural-valued function of one argument (a construction or a plain function), partition a list of
 *  cells (each a list of points), measure(cell) a natural weight; the value is the sum over cells of f(representative) * measure(cell) (a Riemann sum). */
export function integrate(f, { partition, measure }) {
  if (!Array.isArray(partition) || !partition.length) return { gap: "no_partition", why: "a whole from the ambient is the desert cell (SYN·Ground): cut first, then compose" };
  const at = (x) => (typeof f === "function" ? BigInt(f(x)) : run(f, [x]).value);
  let v = 0n; for (const cell of partition) v += at(cell[0]) * BigInt(measure(cell));
  return { value: v, chain: chain(mark("SEG", "Pattern"), mark("SYN", "Pattern")) };
}

// ---- the knockout search: every construction up to a size, from a SET of schemes, and the targets it reaches on a test grid ----
/** constructions(schemes, { maxSize, maxArity }) -> constructions of arity 0..maxArity up to maxSize nodes, built only from the named schemes (no M: the search is total) */
export function constructions(schemes, { maxSize = 7, maxArity = 2 } = {}) {
  const has = new Set(schemes), by = new Map(); // key `${size}|${arity}` -> list
  const put = (s, a, f) => { const k = `${s}|${a}`; if (!by.has(k)) by.set(k, []); by.get(k).push(f); };
  const get = (s, a) => by.get(`${s}|${a}`) ?? [];
  const A = maxArity + 2;
  for (let size = 1; size <= maxSize; size += 1) {
    if (size === 1) {
      for (let a = 0; a <= A; a += 1) { if (has.has("Z")) put(1, a, Z(a)); if (has.has("P")) for (let i = 1; i <= a; i += 1) put(1, a, P(i, a)); }
      if (has.has("S")) put(1, 1, S());
      continue;
    }
    for (let a = 0; a <= A; a += 1) {
      if (has.has("C")) for (let fs = 1; fs < size; fs += 1) for (let k = 1; k <= 2; k += 1) for (const f of get(fs, k)) {
        const rest = size - 1 - fs; if (rest < k) continue;
        if (k === 1) for (const g of get(rest, a)) put(size, a, C(f, [g]));
        else for (let s1 = 1; s1 < rest; s1 += 1) for (const g1 of get(s1, a)) for (const g2 of get(rest - s1, a)) put(size, a, C(f, [g1, g2]));
      }
      if (has.has("R") && a >= 1) for (let fs = 1; fs < size - 1; fs += 1) for (const f of get(fs, a - 1)) for (const g of get(size - 1 - fs, a + 1)) put(size, a, R(f, g));
    }
  }
  const out = []; for (const [k, v] of by) { const [, a] = k.split("|").map(Number); if (a <= maxArity) out.push(...v); } return out;
}
/** reaches(cands, target, arity, grid) -> the first construction equal to target on every grid point, or null */
export function reaches(cands, target, arity, grid) {
  for (const f of cands) { if (f.arity !== arity) continue; let ok = true; for (const xs of grid) { const r = run(f, xs, { fuel: 500 }); if (r.value === undefined || r.value !== BigInt(target(...xs))) { ok = false; break; } } if (ok) return f; }
  return null;
}
export { rank };
