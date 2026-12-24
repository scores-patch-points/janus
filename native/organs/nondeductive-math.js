// janus/native/organs/nondeductive-math.js — ENUMERATIVE evidence for a conjecture over the integers: test a declared predicate on every n up to a bound,
// count the confirmations, report the first counterexample with a certificate. Exact BigInt arithmetic; no model, no reader, no floats.
//
// Giver (priors/reasoning-taxonomy.json, row M6; a hashed SEP page, the heading verbatim):
//   sep:mathematics-nondeductive «2. Non-deductive Aspects of the Deductive Method»   mathematics as practised leans on evidence that is not proof
//   (the same page's «3.2 Enumerative Induction» treats Goldbach's conjecture and how far instances support it; used here, not claimed as row M6's heading)
//
// What a run says. status "refuted" carries the first counterexample and its certificate (for a primality claim, a nontrivial factor f with f | value,
// checked by division); status "holds_to_bound" carries the count of confirmations and proof: false, ALWAYS. Evidence up to N is not proof: the declared
// cases below include conjectures whose first 5, 10, 40, 80 or 2,900 instances all confirm and which are false.
//
// Primality, two methods: isPrimeTD (trial division by 2 and the odd numbers up to the square root, returning the least factor) and sieve(limit) (the
// sieve of Eratosthenes). The organ decides with trial division; a test decides again with the sieve (and Miller-Rabin above the sieve's limit).
//
// WHAT THIS IS NOT. It proves nothing; it does not estimate the probability that a conjecture is true (SEP §3.2 discusses whether instances can confirm a
// universal claim over an infinite domain); it does not reach counterexamples beyond the bound a caller can afford: Polya's conjecture (first failure at
// 906,150,257) and Mertens' (no explicit counterexample known) are OUT OF REACH here and are a typed gap, not a "holds".
const isqrt = (n) => { if (n < 2n) return n; let x = n, y = (x + 1n) / 2n; while (y < x) { x = y; y = (x + n / x) / 2n; } return x; };
export { isqrt };

/** trial division: { prime, factor } where factor is the least prime factor of a composite (null for a prime or for n < 2) */
export function isPrimeTD(n) {
  n = BigInt(n); if (n < 2n) return { prime: false, factor: null };
  if (n % 2n === 0n) return n === 2n ? { prime: true, factor: null } : { prime: false, factor: 2n };
  const r = isqrt(n); for (let d = 3n; d <= r; d += 2n) if (n % d === 0n) return { prime: false, factor: d };
  return { prime: true, factor: null };
}
/** the sieve of Eratosthenes: a Uint8Array, 1 at every prime index up to limit */
export function sieve(limit) { const L = Number(limit), s = new Uint8Array(L + 1).fill(1); s[0] = 0; if (L >= 1) s[1] = 0; for (let i = 2; i * i <= L; i += 1) if (s[i]) for (let j = i * i; j <= L; j += i) s[j] = 0; return s; }

/** a primality cache over trial division, so a bound of tens of thousands stays cheap */
export function primeOracle() { const memo = new Map(); return (n) => { n = BigInt(n); const k = n.toString(); if (!memo.has(k)) memo.set(k, isPrimeTD(n).prime); return memo.get(k); }; }
const primeClaim = (value) => { const t = isPrimeTD(value); return t.prime ? { ok: true } : { ok: false, value, certificate: t.factor === null ? { below2: true } : { factor: t.factor, cofactor: value / t.factor } }; };

/**
 * The declared conjectures. Each: domain(n) (is n an instance), test(n, isPrime) -> { ok, witness? | certificate? }, and `from` (the first n tried).
 * Codes, never sentences: the statement is in `says` for a reader of the code.
 */
export const CONJECTURES = Object.freeze({
  "euler-41": { from: 0n, says: "n^2 + n + 41 is prime", domain: () => true, test: (n) => primeClaim(n * n + n + 41n) },
  "euler-1601": { from: 0n, says: "n^2 - 79n + 1601 is prime", domain: () => true, test: (n) => primeClaim(n * n - 79n * n + 1601n) },
  "mersenne": { from: 2n, says: "for a prime p, 2^p - 1 is prime", domain: (n, isPrime) => isPrime(n), test: (p) => primeClaim((1n << p) - 1n) },
  "fermat": { from: 0n, says: "2^(2^n) + 1 is prime", domain: () => true, test: (n) => primeClaim((1n << (1n << n)) + 1n) },
  "goldbach": { from: 4n, says: "every even n >= 4 is the sum of two primes", domain: (n) => n % 2n === 0n,
    test: (n, isPrime) => { for (let p = 2n; p <= n / 2n; p += 1n) if (isPrime(p) && isPrime(n - p)) return { ok: true, witness: [p, n - p] }; return { ok: false, certificate: { exhaustive: true } }; } },
  "goldbach-odd": { from: 9n, says: "every odd composite n is a prime plus twice a square", domain: (n, isPrime) => n % 2n === 1n && !isPrime(n),
    test: (n, isPrime) => { for (let k = 1n; 2n * k * k < n; k += 1n) if (isPrime(n - 2n * k * k)) return { ok: true, witness: [n - 2n * k * k, k] }; return { ok: false, certificate: { exhaustive: true } }; } },
});

export const OUT_OF_REACH = Object.freeze({
  polya: { says: "for n >= 2, at least half the numbers up to n have an odd number of prime factors", firstFailure: 906150257n, gap: "beyond_enumeration_bound" },
  mertens: { says: "|M(n)| < sqrt(n) for n > 1", firstFailure: null, gap: "no_explicit_counterexample_known" },
});

/**
 * enumerate(pred, { from, to, domain, stopAtFirst = true }): test pred(n, isPrime) on every n in [from, to] that the domain admits.
 * pred may be a code of CONJECTURES or a declared { from, domain, test }. Returns { checked, confirmations, firstCounterexample, certificate, status, proof: false }.
 */
export function enumerate(pred, { to, from, stopAtFirst = true, isPrime = primeOracle() } = {}) {
  if (typeof pred === "string" && OUT_OF_REACH[pred]) throw new RangeError(`nondeductive-math: ${pred} is out of reach (${OUT_OF_REACH[pred].gap})`);
  const c = typeof pred === "string" ? CONJECTURES[pred] : pred;
  if (!c) throw new RangeError(`nondeductive-math: no declared conjecture ${pred} (a typed gap: declare its domain and test)`);
  const lo = BigInt(from ?? c.from ?? 1n), hi = BigInt(to); let checked = 0, confirmations = 0, first = null, certificate = null; const counterexamples = [];
  for (let n = lo; n <= hi; n += 1n) {
    if (!(c.domain ? c.domain(n, isPrime) : true)) continue;
    checked += 1; const t = c.test(n, isPrime);
    if (t.ok) confirmations += 1; else { counterexamples.push(n); if (first === null) { first = n; certificate = t.certificate ?? null; } if (stopAtFirst) break; }
  }
  return { checked, confirmations, firstCounterexample: first, certificate, counterexamples, status: first === null ? "holds_to_bound" : "refuted", bound: hi, proof: false };
}
/** verify a factor certificate by division: f is nontrivial and divides the value */
export const checkFactor = (value, cert) => !!cert && typeof cert.factor === "bigint" && cert.factor > 1n && cert.factor < value && value % cert.factor === 0n && cert.factor * cert.cofactor === value;
