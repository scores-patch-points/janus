// janus/native/organs/bayes.js — Bayes' rule and Simpson's reversal, in EXACT rationals, no model, no reader, no imports.
// Giver: Stanford Encyclopedia of Philosophy, "Bayes' Theorem" §1 "Conditional Probabilities and Bayes' Theorem" and §2 "Special Forms of Bayes' Theorem";
// "Inductive Logic" §1.4-1.5 (ratio and odds forms); "Simpson's Paradox" §2 "Definition and Mathematical Characterization" (priors/reasoning-taxonomy.json).
// NOT a calibration claim: this applies the rule to probabilities a caller declares. Where they come from is the caller's, as prior-query.js already says of itself.
// A fraction is a BigInt pair [n, d] with d > 0, always reduced. Nothing is a float.
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export const frac = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d === 0n) throw new RangeError("bayes: a denominator of zero"); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return Object.freeze([n / g, d / g]); };
export const add = ([a, b], [c, d]) => frac(a * d + c * b, b * d);
export const mul = ([a, b], [c, d]) => frac(a * c, b * d);
export const div = ([a, b], [c, d]) => { if (c === 0n) throw new RangeError("bayes: division by a zero probability"); return frac(a * d, b * c); };
export const sub = ([a, b], [c, d]) => frac(a * d - c * b, b * d);
export const eq = (x, y) => x[0] === y[0] && x[1] === y[1];
export const cmp = ([a, b], [c, d]) => { const l = a * d, r = c * b; return l < r ? -1 : l > r ? 1 : 0; };
export const ZERO = frac(0), ONE = frac(1);
export const show = ([n, d]) => (d === 1n ? String(n) : `${n}/${d}`);
const prob = (x, name) => { if (!Array.isArray(x) || cmp(x, ZERO) < 0 || cmp(x, ONE) > 0) throw new RangeError(`bayes: ${name} is a probability in [0, 1]`); return x; };

/** Ratio form (SEP Bayes' Theorem §1): P(H|E) = P(E|H)P(H) / [P(E|H)P(H) + P(E|not H)P(not H)]. Refuses a zero total P(E). */
export function posterior({ prior, likelihood, likelihoodNot }) {
  prob(prior, "prior"); prob(likelihood, "likelihood P(E|H)"); prob(likelihoodNot, "likelihoodNot P(E|not H)");
  const num = mul(likelihood, prior), den = add(num, mul(likelihoodNot, sub(ONE, prior)));
  if (eq(den, ZERO)) throw new RangeError("bayes: P(E) is zero, so P(H|E) is undefined");
  return div(num, den);
}
/** Odds form (SEP Inductive Logic §1.5): posterior odds = prior odds x likelihood ratio. Returns odds, not a probability. */
export function posteriorOdds({ prior, likelihood, likelihoodNot }) {
  prob(prior, "prior"); if (eq(prior, ONE)) throw new RangeError("bayes: prior odds are infinite at prior 1");
  const priorOdds = div(prior, sub(ONE, prior));
  if (eq(likelihoodNot, ZERO)) throw new RangeError("bayes: the likelihood ratio is infinite at P(E|not H) = 0");
  return mul(priorOdds, div(likelihood, likelihoodNot));
}
export const oddsToProb = (o) => div(o, add(ONE, o));
/** Independent pieces of evidence, conditioned on one at a time, in the order given. */
export function sequential({ prior, evidence }) { let p = prior; for (const e of evidence) p = posterior({ prior: p, ...e }); return p; }

/**
 * Simpson's reversal (SEP Simpson's Paradox §2): strata = [{ a: { yes, n }, b: { yes, n } }...], the success counts of two groups in each stratum.
 * Returns each stratum's winner (the group with the higher rate, or "tie"), the pooled winner, and whether the pooled winner differs from a unanimous
 * stratum winner. Rates are compared by exact cross-multiplication.
 */
export function simpson(strata) {
  const winner = (A, B) => { const l = BigInt(A.yes) * BigInt(B.n), r = BigInt(B.yes) * BigInt(A.n); return l > r ? "a" : l < r ? "b" : "tie"; };
  for (const s of strata) for (const g of [s.a, s.b]) if (!(g.n > 0 && g.yes >= 0 && g.yes <= g.n)) throw new RangeError("bayes: each group needs 0 <= yes <= n and n > 0");
  const per = strata.map((s) => winner(s.a, s.b));
  const sum = (k) => strata.reduce((acc, s) => ({ yes: acc.yes + s[k].yes, n: acc.n + s[k].n }), { yes: 0, n: 0 });
  const pooled = winner(sum("a"), sum("b"));
  const unanimous = per.length > 0 && per.every((w) => w === per[0]) && per[0] !== "tie" ? per[0] : null;
  return { strata: per, pooled, unanimous, reversal: unanimous !== null && pooled !== "tie" && pooled !== unanimous };
}
