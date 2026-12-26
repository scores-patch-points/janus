// native/organs/nondeductive-math.test.mjs — enumerative evidence against a gold that never trial-divides.
// Gold: the sieve of Eratosthenes (and, above the sieve's limit, a deterministic Miller-Rabin written here) decides every primality the organ decided by trial
// division; every counterexample's factor is checked by division; every Goldbach witness is checked against the sieve. The real cases are textbook: Euler's
// n^2 + n + 41 (fails at 40), n^2 - 79n + 1601 (fails at 80), 2^p - 1 for prime p (fails at 11), Fermat's 2^(2^n) + 1 (fails at 5, Euler's 641), Goldbach's
// other conjecture (Stern's 5777 and 5993), and Goldbach's conjecture (holds to the bound, which is not a proof). EXPLORATORY: seeded fixtures, nothing held
// out. Run: node --test native/organs/nondeductive-math.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "./nondeductive-math.js";

const lcg = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const LIMIT = 200000, SV = M.sieve(LIMIT);
const modpow = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; };
/** deterministic Miller-Rabin for n < 3.3e24 (bases the first 13 primes) */
function millerRabin(n) {
  if (n < 2n) return false; const B = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
  for (const p of B) { if (n === p) return true; if (n % p === 0n) return false; }
  let d = n - 1n, s = 0; while (d % 2n === 0n) { d /= 2n; s += 1; }
  for (const a of B) { let x = modpow(a, d, n); if (x === 1n || x === n - 1n) continue; let comp = true; for (let i = 1; i < s; i += 1) { x = (x * x) % n; if (x === n - 1n) { comp = false; break; } } if (comp) return false; }
  return true;
}
const goldPrime = (n) => (n < 2n ? false : n <= BigInt(LIMIT) ? SV[Number(n)] === 1 : millerRabin(n));

test("PRIMALITY: trial division agrees with the sieve on every n up to 200,000 and with Miller-Rabin on 300 seeded n up to 10^9; every composite's factor divides it", () => {
  let primes = 0, comps = 0;
  for (let n = 0; n <= LIMIT; n += 1) { const t = M.isPrimeTD(n); assert.equal(t.prime, SV[n] === 1, `n = ${n}`); if (t.prime) primes += 1; else if (n >= 2) { comps += 1; assert.equal(BigInt(n) % t.factor, 0n); } }
  const r = lcg(101); let big = 0;
  for (let i = 0; i < 300; i += 1) { const n = BigInt(ri(r, 2, 1e9)); assert.equal(M.isPrimeTD(n).prime, millerRabin(n), String(n)); big += 1; }
  assert.equal(primes, 17984, "pi(200000) = 17984 (a published count)"); assert.ok(comps > 0 && big > 0);
  console.log(`primality: ${primes} primes, ${comps} composites up to ${LIMIT}; ${big} seeded large n agree with Miller-Rabin`);
});

test("SMALL-N EVIDENCE MISLEADS: every declared case confirms on its first instances and fails, with its certificate checked", () => {
  const cases = [
    ["euler-41", 100n, 40, 40n, 41n], ["euler-1601", 200n, 80, 80n, 41n], ["mersenne", 100n, 4, 11n, 23n], ["fermat", 5n, 5, 5n, 641n],
  ];
  for (const [code, to, conf, first, factor] of cases) {
    const res = M.enumerate(code, { to });
    assert.equal(res.status, "refuted"); assert.equal(res.confirmations, conf, code); assert.equal(res.firstCounterexample, first, code);
    assert.equal(res.certificate.factor, factor, code); assert.ok(M.checkFactor(res.certificate.cofactor * res.certificate.factor, res.certificate), code); assert.equal(goldPrime(res.certificate.cofactor * factor), false);
    const before = M.enumerate(code, { to: first - 1n }); assert.equal(before.status, "holds_to_bound"); assert.equal(before.proof, false, "holding to a bound is never a proof");
    console.log(`${code} (${M.CONJECTURES[code].says}): ${conf} confirmations, then fails at ${first} (factor ${factor})`);
  }
  // Mersenne beyond the first failure: 13, 17, 19, 31 give primes; 11, 23, 29 do not (the gold decides each value independently)
  const all = M.enumerate("mersenne", { to: 31n, stopAtFirst: false }); assert.deepEqual(all.counterexamples, [11n, 23n, 29n]);
  for (let p = 2n; p <= 31n; p += 1n) if (goldPrime(p)) assert.equal(all.counterexamples.includes(p), !goldPrime((1n << p) - 1n), `p = ${p}`);
  // Goldbach's other conjecture: Stern's two counterexamples, after thousands of confirmations; checked against the sieve
  const odd = M.enumerate("goldbach-odd", { to: 10000n, stopAtFirst: false }); assert.deepEqual(odd.counterexamples, [5777n, 5993n]);
  for (const n of odd.counterexamples) for (let k = 1n; 2n * k * k < n; k += 1n) assert.equal(goldPrime(n - 2n * k * k), false, "no prime plus twice a square, by the sieve");
  assert.ok(odd.confirmations > 1000); console.log(`goldbach-odd: ${odd.confirmations} confirmations to 10000, counterexamples ${odd.counterexamples.join(", ")}`);
});

test("HOLDS TO THE BOUND: Goldbach to 20,000, every witness checked by the sieve and every even n re-decided by the sieve; status says no proof", () => {
  const res = M.enumerate("goldbach", { to: 20000n }); assert.equal(res.status, "holds_to_bound"); assert.equal(res.proof, false); assert.equal(res.checked, 9999);
  let even = 0; for (let n = 4; n <= 20000; n += 2) { let found = false; for (let p = 2; p <= n / 2 && !found; p += 1) if (SV[p] && SV[n - p]) found = true; assert.ok(found, `gold: ${n}`); even += 1; }
  const w = M.CONJECTURES.goldbach.test(19998n, M.primeOracle()).witness; assert.ok(goldPrime(w[0]) && goldPrime(w[1]) && w[0] + w[1] === 19998n);
  assert.equal(even, res.confirmations); console.log(`goldbach: ${res.confirmations} even numbers to 20000 confirmed; holds_to_bound, proof false`);
});

test("SEEDED QUADRATICS, 600: the first n in 0..40 where a n^2 + b n + c is not prime agrees with the sieve; both refuted and held-to-bound occur", () => {
  const r = lcg(102); let refuted = 0, held = 0;
  for (let i = 0; i < 600; i += 1) {
    const a = BigInt(ri(r, 1, 3)), b = BigInt(ri(r, -12, 12)), c = BigInt(ri(r, -5, 80)), pred = { from: 0n, test: (n) => { const v = a * n * n + b * n + c; const t = M.isPrimeTD(v); return t.prime ? { ok: true } : { ok: false, value: v }; } };
    const res = M.enumerate(pred, { to: 40n });
    let gold = null; for (let n = 0n; n <= 40n; n += 1n) if (!goldPrime(a * n * n + b * n + c)) { gold = n; break; }
    assert.equal(res.firstCounterexample, gold, JSON.stringify({ a: String(a), b: String(b), c: String(c) }));
    if (gold === null) held += 1; else refuted += 1;
  }
  assert.ok(refuted > 0 && held > 0, `refuted ${refuted}, held ${held}`); console.log(`quadratics: ${refuted} refuted, ${held} held to 40 (none of the latter is proved)`);
});

test("OUT OF REACH is a typed gap, not a 'holds': Polya and Mertens refuse, and an undeclared code refuses", () => {
  assert.throws(() => M.enumerate("polya", { to: 100n }), /out of reach/); assert.throws(() => M.enumerate("mertens", { to: 100n }), /out of reach/);
  assert.throws(() => M.enumerate("collatz", { to: 100n }), /no declared conjecture/);
  assert.equal(M.OUT_OF_REACH.polya.firstFailure, 906150257n);
});

test("FALSIFIER: trial division stopping BELOW the square root calls squares of primes prime; the sieve gold catches it", () => {
  const broken = (n) => { if (n < 2) return false; if (n % 2 === 0) return n === 2; for (let d = 3; d * d < n; d += 2) if (n % d === 0) return false; return true; };
  let caught = 0; for (let n = 0; n <= 10000; n += 1) if (broken(n) !== (SV[n] === 1)) caught += 1;
  assert.ok(caught > 0, `caught ${caught}`); console.log(`falsifier: the broken bound mis-decides ${caught} n up to 10000 (9, 25, 49, ...)`);
});

test("cases made to try: where every shown case fills a line from its first place with no gap, none made has a gap", async () => {
  const { makerOf, rng } = await import("./nondeductive-math.js"), { frameOf } = await import("./rule-step.mjs");
  const places = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, at: [i] })), F = frameOf({ directions: [["x", 6]], places, sides: [], regions: [], marks: [{ id: "m", ordered: false, values: ["a", "b"] }] });
  const of = (n) => ({ things: Array.from({ length: n }, (_, i) => ({ at: `p${i}`, marks: { m: i % 2 ? "a" : "b" } })) }), M = makerOf(F, [of(2), of(4), of(3)]), r = rng("gap"), gapless = (c) => c.things.every((t, i) => t.at === `p${i}`);
  let c = of(4); for (let i = 0; i < 300; i++) { c = M.change(c, r); assert.ok(gapless(c)); assert.ok(gapless(M.afresh(r))); }
});
