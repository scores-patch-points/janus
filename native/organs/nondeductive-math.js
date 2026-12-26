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

// ═══ RULES OF A THING NOBODY EXPLAINED: instances to try a conjecture on, made from those met, and seeded deals
export function rng(seed) { let a = 2166136261; for (const c of String(seed)) a = Math.imul(a ^ c.codePointAt(0), 16777619); a >>>= 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { f, int: (n) => Math.floor(f() * n), pick: (x) => x[Math.floor(f() * x.length)], shuffle: (x) => { const b = x.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; } }; }
export function makerOf(F, shown) {
  const S = shown.filter((c) => c.steps?.length), chained = S.length > 0 && S.every((c) => c.steps.every((s) => F.no.has(s.from) && F.no.has(s.to))) && S.every((c) => c.steps.every((s, i) => !i || (s.from != null && s.from === c.steps[i - 1].to))) && S.some((c) => c.steps.length > 1), placed = shown.some((c) => c.things.some((t) => t.at != null)), full = placed && shown.every((c) => c.things.length === F.n);
  const lens = S.length ? [Math.min(...S.map((c) => c.steps.length)), Math.max(...S.map((c) => c.steps.length))] : null, ways = [], seen = new Set(), whos = [...new Set(S.flatMap((c) => c.steps.map((s) => s.who)))], whats = [...new Set(S.flatMap((c) => c.steps.map((s) => s.what)))];
  whos.sort((a, b) => (F.doers.get(a)?.i ?? 0) - (F.doers.get(b)?.i ?? 0)); for (const c of S) for (const s of c.steps) if (F.no.has(s.from) && F.no.has(s.to)) { const a = F.at[F.no.get(s.from)], d = F.at[F.no.get(s.to)].map((v, i) => v - a[i]), k = d.join(); if (!seen.has(k)) { seen.add(k); ways.push(d); } }
  const others = (m, v) => m.values.filter((x) => x !== v), marksOf = (r) => Object.fromEntries(F.marks.map((m) => [m.id, r.pick(m.values)])), kinds = shown.some((c) => c.things.length) && !full && placed; // how many of each lies about changes from case to case only where places may be empty
  const ownFrom = S.length > 0 && S.some((c) => c.steps.some((s) => F.no.has(s.from))) && !F.ground && F.doers.size > 0 && S.every((c) => c.steps.every((s) => { const t = c.things.find((x) => x.at === s.from); return s.from == null || (t && Object.entries(F.doers.get(s.who)?.has ?? {}).every(([k, v]) => t.marks[k] === v)); }));
  const clone = (c) => ({ things: c.things.map((t) => ({ ...t, marks: { ...t.marks } })), ...(c.steps ? { steps: c.steps.map((s) => ({ ...s })) } : {}) });
  const heard = (k) => [...new Set(S.flatMap((c) => c.steps.map((s) => s[k])))].filter((x) => x != null), H = { what: heard("what"), from: heard("from"), to: heard("to") }; // what was ever said in that part of a doing
  const onPlaces = S.length > 0 && S.every((c) => c.steps.every((s) => s.from == null || F.no.has(s.from))) && S.every((c) => c.steps.every((s) => F.no.has(s.to)));
  const aim = (c, s, r) => { if (H.what.length > 1 && r.f() < 0.5) s.what = r.pick(H.what); if (!onPlaces) { const k = r.pick(["from", "to"].filter((x) => H[x].length > 1).concat(H.what.length > 1 ? ["what"] : [])); if (k) s[k] = r.pick(H[k]); return s; } if (s.from == null) { s.to = F.ids[r.int(F.n)]; return s; } if (ownFrom && r.f() < 0.5) { const mine = c.things.filter((t) => Object.entries(F.doers.get(s.who).has).every(([k, v]) => t.marks[k] === v)); if (mine.length) s.from = r.pick(mine).at; }
    const p = F.no.get(s.from); for (let k = 0; k < 20; k++) { const q = r.f() < 0.85 ? F.go(p, r.pick(ways)) : r.int(F.n); if (q >= 0 && q !== p) { s.to = F.ids[q]; return s; } } return s; };
  const walk = (from, k, r) => { const o = []; let p = F.no.get(from); for (let i = 0; i < k; i++) { let q = -1, g = 0; while (q < 0 && g++ < 40) q = F.go(p, r.pick(ways)); if (q < 0) return null; o.push({ who: S[0].steps[0].who, what: S[0].steps[0].what, from: F.ids[p], to: F.ids[q] }); p = q; } return o; };
  // along one line, where every shown case fills places from the first with no gap, a case made with a gap is no case of this thing
  const gapless = placed && !full && F.D === 1 && shown.every((c) => { const s = new Set(c.things.map((t) => F.no.get(t.at))); return c.things.every((_, i) => s.has(i)); });
  const close = (c) => { if (!gapless) return c; const order = c.things.map((t) => F.no.get(t.at)).sort((a, b) => a - b), to = new Map(order.map((p, i) => [F.ids[p], F.ids[i]])), move = (x) => (to.has(x) ? to.get(x) : x); for (const t of c.things) t.at = move(t.at); for (const s of c.steps ?? []) { if (s.from != null) s.from = move(s.from); if (s.to != null) s.to = move(s.to); } return c; };
  function change(c0, r) { return close(changed(c0, r)); }
  const afresh = (r) => close(made(r));
  function changed(c0, r) { // one thing different
    const c = clone(c0), T = c.things, can = []; if (T.length) { can.push("mark", "mark"); if (T.length > 1) can.push("swap"); if (placed && !full) can.push("move", "add", "drop"); } if (c.steps) can.push("aim", ...(chained ? ["aim", "aim"] : ["aim"]), ...(whos.length > 1 ? ["who"] : []));
    switch (r.pick(can)) {
      case "mark": { const t = r.pick(T), m = r.pick(F.marks); if (m.values.length > 1) t.marks[m.id] = r.pick(others(m, t.marks[m.id])); break; }
      case "swap": { const a = r.int(T.length), b = r.int(T.length); [T[a].marks, T[b].marks] = [T[b].marks, T[a].marks]; break; }
      case "move": { const t = r.pick(T), free = F.ids.filter((p) => !T.some((x) => x.at === p)); if (free.length) { const was = t.at; t.at = r.pick(free); for (const s of c.steps ?? []) if (s.from === was) s.from = t.at; } break; }
      case "add": { const free = F.ids.filter((p) => !T.some((x) => x.at === p)); if (free.length) T.push({ at: r.pick(free), marks: marksOf(r) }); break; }
      case "drop": { const k = T.map((t, i) => i).filter((i) => !(c.steps ?? []).some((s) => s.from === T[i].at)); if (k.length > 1) T.splice(r.pick(k), 1); break; }
      case "who": { const s = c.steps[0], w = r.pick(whos.filter((x) => x !== s.who)); s.who = w; if (ownFrom) { const mine = T.filter((t) => Object.entries(F.doers.get(w).has).every(([k, v]) => t.marks[k] === v)); if (!mine.length) return clone(c0); s.from = r.pick(mine).at; aim(c, s, r); } break; }
      case "aim": if (chained) { const n = c.steps.length, k = r.int(n), L = lens[0] + r.int(lens[1] - lens[0] + 1), tail = walk(c.steps[k].from, Math.max(1, L - k), r); if (tail) c.steps = [...c.steps.slice(0, k), ...tail]; } else aim(c, r.pick(c.steps), r); break;
      default: }
    if (F.places !== 0 && placed) c.things.sort((a, b) => (F.no.get(a.at) ?? 0) - (F.no.get(b.at) ?? 0)); return c; }
  /** a case made afresh: every mark drawn again, every doing aimed again */
  function made(r) { const c = clone(r.pick(shown)); for (const t of c.things) t.marks = marksOf(r); if (kinds) { const at = r.shuffle(F.ids).slice(0, c.things.length); c.things.forEach((t, i) => { t.at = at[i]; }); c.things.sort((a, b) => F.no.get(a.at) - F.no.get(b.at)); }
    if (c.steps) { if (chained) c.steps = walk(F.ids[r.int(F.n)], lens[0] + r.int(lens[1] - lens[0] + 1), r) ?? c.steps; else for (const s of c.steps) { if (whos.length) s.who = r.pick(whos); if (onPlaces && s.from != null) { const mine = c.things.filter((t) => !ownFrom || Object.entries(F.doers.get(s.who).has).every(([k, v]) => t.marks[k] === v)); if (!mine.length) return made(r); s.from = r.pick(mine).at; } aim(c, s, r); } } return c; }
  /** the same case with what was laid out dealt again: marks among the things; where there are doings, the doings */
  function deal(c0, r) { const c = clone(c0); if (c.steps) { if (chained) c.steps = walk(F.ids[r.int(F.n)], c.steps.length, r) ?? c.steps; else if (!onPlaces) for (const s of c.steps) aim(c, s, r); else { const s = c.steps[0]; if (s.from == null) s.to = F.ids[r.int(F.n)]; else { const mine = c.things.filter((t) => !ownFrom || Object.entries(F.doers.get(s.who).has).every(([k, v]) => t.marks[k] === v)); s.from = r.pick(mine).at; s.to = r.pick(F.ids.filter((p) => p !== s.from)); } } } else { const m = r.shuffle(c.things.map((t) => t.marks)); c.things.forEach((t, i) => { t.marks = m[i]; }); } return c; }
  return { change, afresh, deal, clone, chained, placed, full, lens, ways, whos, whats, ownFrom, onPlaces, heard: H };
}
