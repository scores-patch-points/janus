// janus/native/organs/commons.js — THE COMMONS: what the single-turn game predicts, and what follows when the users make, watch and enforce their own rules
// over many seasons and the groups that keep their resource are the ones that are copied. No model, no reader, no imports; integers only (payoffs in units of 1/n).
//
// Givers (priors/reasoning-taxonomy.json; each a hashed SEP page, the heading verbatim):
//   sep:prisoner-dilemma «5. Multiple Players, Tragedies of the Commons, Voting and Public Goods»  the many-player dilemma and the tragedy of the commons
//   sep:free-rider       «4. Solving Free Rider Problems»   Ostrom's SIX CONDITIONS (Ostrom 2010, as SEP states them), the switches below, word for word in CONDITIONS
//   sep:game-ethics      «5.3 Climate Change and the Environment»  common-pool resources; "the importance of monitoring and sanctions"
//   sep:prisoner-dilemma «16. Evolution»  replicator and switching dynamics (Bendor and Swistak: players switch to strategies that scored higher)
//   sep:prisoner-dilemma «21. Group Selection and the Haystack PD»  selection on groups as well as on the individuals within them
//
// Two answers to one question, side by side:
//   SINGLE TURN  stageGame*: the appropriation game of a common-pool resource, payoff_i = e + x_i (a - 1 - bX) (the share x_i/X of a concave return aX - bX^2).
//                Every pure Nash equilibrium is found by enumerating every profile; the optimum by scanning every total. myopicTake: inside one round of the
//                renewable commons, taking the cap is weakly dominant (checked by enumeration), so the single-turn prediction is "all take the cap".
//   EVOLUTION    season / evolve: a renewable stock with logistic regrowth; agents are greedy (G, the single-turn best response) or reciprocators (R); a group
//                carries a set of Ostrom's six conditions as its INSTITUTION; within a group strategies switch toward higher payoff at the end of a season;
//                across groups a group whose stock dies is replaced by a copy of a surviving group chosen in proportion to its yield.
//
// WHAT THIS IS NOT. It is a model: what FOLLOWS from declared conditions, the Relate mode. It is not evidence about human groups. SEP itself says solving a
// free-rider problem "is a topic for empirical investigation, rather than game-theoretic calculation" (free-rider §4); Ostrom's case is field and laboratory
// work, which this does not reproduce. Her 1990 eight design principles are RECEIVED, not read (no page of them is hashed here): graduated sanctions are a
// declared dial (fineSteps), not a citation. Every number below is a declared dial with its reason (DIALS), never tuned against a result.

export const CONDITIONS = Object.freeze({
  information: "reliable information is available to members of the group about the costs and benefits of different courses of action",
  importance: "individual group members see maintaining the common resource as important for their own achievements",
  reputation: "group members see their reputation as a trustworthy reciprocator as important",
  communication: "agents can communicate with each other",
  monitoring: "informal monitoring and sanctioning is feasible and considered appropriate",
  capital: "social capital and leadership exist, related to previous successes in solving joint problems",
});
export const NAMES = Object.freeze(Object.keys(CONDITIONS));
// How each condition acts in the model (the mapping is OURS, a candidate; the words above are SEP's):
//   information    the stock is known exactly; without it every estimate is the stock plus a uniform error of up to noise x stock
//   importance     a strategy is judged by its whole season's payoff (the shadow of the future); without it, by the last round only
//   reputation     a member who broke the rule last round is never copied, however much it earned (prestige goes to the trustworthy); without it, copying
//                  follows payoff alone. Either way a reciprocator trusts when a strict majority of the others kept the rule last round (it sees the count).
//   communication  the group states ONE quota from one shared estimate; without it each reciprocator guesses its own, and there is no rule to break
//   monitoring     with a stated rule, each over-taker is caught with chance `detect` and fined (graduated); every member pays the levy; fines are shared
//   capital        a group that survived its last season opens the next one trusting; without it, a reciprocator's first move is a coin

/** DIALS: every constant, with its reason. A run declares its own; these are the defaults the preregistration names. */
export const DIALS = Object.freeze({
  K: 100, r: [1, 2],          // logistic regrowth g(E) = floor(r E (K - E) / K): the textbook renewable stock; r = 1/2 gives a maximum sustainable yield of 12 at E = 50
  n: 6, cap: 5,               // six users, each able to take 5 a round: n x cap = 30 > 12, so there IS a dilemma (a run with n x cap <= MSY is reported as no dilemma)
  T: 10,                      // rounds in a season: long enough that all-greedy dies inside one season (it takes 5 rounds at these values)
  detect: [1, 2],             // a monitor catches an over-taker half the time: no reason to favour either side
  fineBase: 2, fineSteps: 4,  // graduated: 2, 4, 8, 16 for a first to fourth-and-later offence (a declared dial; Ostrom's principle is received, not read)
  levy: 0,                    // monitoring cost per member per round, in units; 0 by default and swept as a sensitivity arm
  noise: [1, 2],              // without information an estimate is off by up to half the stock
  imitate: [1, 5],            // after EVERY round a member looks at one other with chance 1/5 (about twice a season): a fine must be able to deter inside the horizon
  mutate: [1, 50], innovate: [1, 50],  // per season: strategy mutation per member and institution mutation per flag (rare, equal for every flag)
});

// ---- seeded randomness (the LCG derivation.js::redeal uses), integer draws only ----
export const lcg = (seed) => { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0); };
const below = (rng, k) => Math.floor((rng() * k) / 4294967296);
const chance = (rng, [num, den]) => rng() * den < num * 4294967296;

// =================================================================================== SINGLE TURN
/** payoffs of the appropriation game for a profile xs (tokens each player puts into the commons): e + x_i (a - 1 - b X). Integers. */
export function stagePayoffs({ e, a, b }, xs) { const X = xs.reduce((s, x) => s + x, 0); return xs.map((x) => e + x * (a - 1 - b * X)); }
/** every pure-strategy Nash equilibrium, by enumerating all (e+1)^n profiles and every unilateral deviation */
export function stageNash(G) {
  const { n, e } = G, out = [], xs = new Array(n).fill(0);
  const rec = (i) => {
    if (i === n) {
      const pay = stagePayoffs(G, xs);
      for (let j = 0; j < n; j += 1) { const keep = xs[j]; for (let d = 0; d <= e; d += 1) { if (d === keep) continue; xs[j] = d; const alt = stagePayoffs(G, xs)[j]; xs[j] = keep; if (alt > pay[j]) return; } }
      out.push([...xs]); return;
    }
    for (let v = 0; v <= e; v += 1) { xs[i] = v; rec(i + 1); }
  };
  rec(0); return out;
}
/** the best reply of player i to the others (lowest on a tie) */
export function maximalReply(G, xs, i) { let best = 0, bp = -Infinity; for (let d = 0; d <= G.e; d += 1) { const ys = [...xs]; ys[i] = d; const p = stagePayoffs(G, ys)[i]; if (p > bp) { bp = p; best = d; } } return best; }
/** sequential best-reply dynamics from everyone at zero: a profile where nobody moves, or null if it cycles (a SECOND method for an equilibrium) */
export function maximalReplyDynamics(G) {
  let xs = new Array(G.n).fill(0); const seen = new Set();
  for (;;) { const k = xs.join(","); if (seen.has(k)) return null; seen.add(k); let moved = false; for (let i = 0; i < G.n; i += 1) { const b = maximalReply(G, xs, i); if (b !== xs[i]) { xs = [...xs]; xs[i] = b; moved = true; } } if (!moved) return xs; }
}
/** the totals X that maximise the group's payoff n e + X (a - 1 - b X), by scanning every total */
export function stageOptimum({ n, e, a, b }) { let best = -Infinity, at = []; for (let X = 0; X <= n * e; X += 1) { const w = X * (a - 1 - b * X); if (w > best) { best = w; at = [X]; } else if (w === best) at.push(X); } return { totals: at, surplus: best }; }

// =================================================================================== THE RENEWABLE COMMONS
export const regrow = (E, { K, r: [rn, rd] }) => Math.min(K, E + Math.floor((rn * E * (K - E)) / (rd * K)));
/** maximum sustainable yield: the escapement E whose regrowth is largest (smallest such E), by scanning 0..K */
export function msy(R) { let E = 0, Y = -1; for (let x = 0; x <= R.K; x += 1) { const y = regrow(x, R) - x; if (y > Y) { Y = y; E = x; } } return { E, Y }; }
/** rationing when the takes exceed the stock: proportional floors, the remainder one unit at a time by largest fractional part, ties by index */
export function ration(takes, S) {
  const H = takes.reduce((s, x) => s + x, 0); if (H <= S) return [...takes];
  const base = takes.map((x) => Math.floor((x * S) / H)), rem = takes.map((x, i) => [(x * S) % H, i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  let left = S - base.reduce((s, x) => s + x, 0); for (const [, i] of rem) { if (left === 0) break; base[i] += 1; left -= 1; } return base;
}
/** the single-turn check: inside one round, is taking the cap weakly dominant for one user against EVERY profile of the others' takes? (enumeration) */
export function myopicTake({ n, cap }, S) {
  const others = n - 1, profiles = (cap + 1) ** others;
  for (let m = 0; m < profiles; m += 1) {
    const o = []; let x = m; for (let j = 0; j < others; j += 1) { o.push(x % (cap + 1)); x = Math.floor(x / (cap + 1)); }
    const got = (t) => ration([t, ...o], S)[0]; for (let t = 0; t < cap; t += 1) if (got(t) > got(cap)) return { dominant: false, against: o, take: t };
  }
  return { dominant: true, profiles };
}

// =================================================================================== ONE GROUP, ONE SEASON
/** a fresh group: n agents with strategies, an institution (a set of condition names), a full stock */
export function makeGroup({ strategies, institution = [], K }) {
  for (const c of institution) if (!(c in CONDITIONS)) throw new TypeError("commons: an institution is a subset of " + NAMES.join(", "));
  return { strategies: [...strategies], inst: new Set(institution), stock: K, capital: false, offences: strategies.map(() => 0) };
}
/**
 * season(group, dials, rng) -> { survived, rounds, harvest, net, pay, trace }. Mutates group (stock, offences, capital, strategies). Members may switch after every round.
 * pay[i] is in units of 1/n: n (h_i - levy - fine_i) + (fines shared). The trace keeps every round for auditSeason.
 */
export function season(g, D, rng) {
  const n = g.strategies.length, { E: Estar } = msy(D), has = (c) => g.inst.has(c);
  const rule = has("communication"), watching = rule && has("monitoring");
  const est = (S) => { if (has("information")) return S; const w = Math.floor((S * D.noise[0]) / D.noise[1]); return Math.max(0, S - w + below(rng, 2 * w + 1)); };
  const quotaOf = (estS) => Math.max(0, Math.floor((estS - Estar) / n));
  const pay = new Array(n).fill(0), trace = [];
  let last = null, harvest = 0, net = 0, survived = true, rounds = 0;
  for (let t = 0; t < D.T; t += 1) {
    const S = g.stock, shared = rule ? quotaOf(est(S)) : null, q = g.strategies.map(() => (rule ? shared : quotaOf(est(S))));
    const trusting = g.strategies.map((_, i) => {
      if (t === 0) return g.capital && has("capital") ? true : chance(rng, [1, 2]);
      const kept = last.complied.filter((c, j) => j !== i && c).length; return 2 * kept > n - 1;
    });
    const takes = g.strategies.map((s, i) => (s === "G" ? D.cap : trusting[i] ? Math.min(D.cap, q[i]) : D.cap));
    const h = ration(takes, S), H = h.reduce((s, x) => s + x, 0);
    const complied = takes.map((x, i) => (rule ? x <= shared : x < D.cap));
    const fine = new Array(n).fill(0);
    if (watching) for (let i = 0; i < n; i += 1) if (takes[i] > shared && chance(rng, D.detect)) { g.offences[i] += 1; fine[i] = D.fineBase * 2 ** (Math.min(g.offences[i], D.fineSteps) - 1); }
    const F = fine.reduce((s, x) => s + x, 0), levy = watching ? D.levy : 0;
    const roundPay = h.map((x, i) => n * (x - levy - fine[i]) + F);
    for (let i = 0; i < n; i += 1) pay[i] += roundPay[i];
    harvest += H; net += H - n * levy; rounds += 1;
    g.stock = regrow(S - H, D);
    trace.push({ S, shared, q, takes, h, complied, fine, levy, watching, after: g.stock, strategies: [...g.strategies] });
    last = { complied };
    if (g.stock === 0) { survived = false; break; }
    // after the round: a member may switch to another's strategy if it did better (over the season so far, or this round only), never to a known rule-breaker's
    const fit = has("importance") ? pay : roundPay, next = [...g.strategies];
    for (let i = 0; i < n; i += 1) {
      if (!chance(rng, D.imitate)) continue;
      let j = below(rng, n - 1); if (j >= i) j += 1;
      if (has("reputation") && !complied[j]) continue;
      if (fit[j] > fit[i]) next[i] = g.strategies[j];
    }
    g.strategies = next;
  }
  for (let i = 0; i < n; i += 1) if (chance(rng, D.mutate)) g.strategies[i] = chance(rng, [1, 2]) ? "G" : "R";
  g.capital = survived;
  return { survived, rounds, harvest, net, pay, trace };
}

/** auditSeason(trace, dials) -> list of violations (empty when the season kept its own accounts). The falsifier tampers with a trace and this must fire. */
export function auditSeason(trace, D) {
  const bad = [];
  trace.forEach((r, t) => {
    const n = r.h.length, H = r.h.reduce((s, x) => s + x, 0), sumTakes = r.takes.reduce((s, x) => s + x, 0);
    if (H !== Math.min(sumTakes, r.S)) bad.push(`round ${t}: harvest ${H} is not min(takes ${sumTakes}, stock ${r.S})`);
    r.h.forEach((x, i) => { if (x > r.takes[i] || x < 0) bad.push(`round ${t}: agent ${i} got ${x} for a take of ${r.takes[i]}`); });
    r.takes.forEach((x) => { if (x > D.cap || x < 0) bad.push(`round ${t}: a take of ${x} is outside 0..cap`); });
    r.fine.forEach((f, i) => { if (f > 0 && !(r.watching && r.takes[i] > r.shared)) bad.push(`round ${t}: agent ${i} fined ${f} without breaking a stated rule`); });
    if (!r.watching && r.levy !== 0) bad.push(`round ${t}: a levy with nobody watching`);
    if (r.after !== regrow(r.S - H, D)) bad.push(`round ${t}: the stock after is ${r.after}, regrowth gives ${regrow(r.S - H, D)}`);
    void n;
  });
  return bad;
}

// =================================================================================== MANY GROUPS, MANY SEASONS
/** an institution: a fixed list, or { chance: [num, den] } drawn per flag */
const instOf = (spec, rng) => (Array.isArray(spec) ? spec : NAMES.filter(() => chance(rng, spec.chance)));
/**
 * evolve({ groups, seasons, seed, dials, institution, greedyShare, selection }) -> { perSeason, final }
 *   institution  a list of condition names (every group the same) or { chance: [num, den] } per flag, drawn per group
 *   selection    "groups": a dead group is replaced by a copy of a surviving group drawn in proportion to its season's net yield (strategies AND institution);
 *                "revive": the NULL: the same deaths, but a dead group is restored with its OWN strategies and institution, so a death changes nothing about
 *                which institutions the world holds (only innovation moves them); "none": a dead group stays dead (fixed-institution arms).
 *                innovate flips each flag of each living group with a small chance.
 */
export function evolve({ groups = 24, seasons = 40, seed = 1, dials = DIALS, institution = [], greedyShare = [1, 2], selection = "groups", innovation = true } = {}) {
  const D = dials, rng = lcg(seed), mk = () => makeGroup({ strategies: Array.from({ length: D.n }, () => (chance(rng, greedyShare) ? "G" : "R")), institution: instOf(institution, rng), K: D.K });
  const world = Array.from({ length: groups }, mk), alive = world.map(() => true), perSeason = [], { Y } = msy(D);
  for (let s = 0; s < seasons; s += 1) {
    const res = world.map((g, k) => (alive[k] ? season(g, D, rng) : null));
    const died = res.map((r, k) => alive[k] && !r.survived);
    const living = world.map((_, k) => k).filter((k) => alive[k] && !died[k]);
    const instCount = Object.fromEntries(NAMES.map((c) => [c, world.filter((g, k) => alive[k] && g.inst.has(c)).length]));
    const agents = world.filter((_, k) => alive[k]).flatMap((g) => g.strategies);
    perSeason.push({ season: s, alive: alive.filter(Boolean).length, died: died.filter(Boolean).length, inst: instCount, greedy: agents.filter((x) => x === "G").length, agents: agents.length,
      yieldPerRound: res.filter(Boolean).reduce((a, r) => a + r.net, 0), roundsRun: res.filter(Boolean).reduce((a, r) => a + r.rounds, 0), msyPerRound: Y });
    if (selection === "none") { died.forEach((d, k) => { if (d) alive[k] = false; }); }
    else if (selection === "revive") { died.forEach((d, k) => { if (d) world[k] = makeGroup({ strategies: world[k].strategies, institution: [...world[k].inst], K: D.K }); }); }
    else if (living.length === 0) { died.forEach((d, k) => { if (d) alive[k] = false; }); }
    else {
      const w = living.map((k) => Math.max(0, res[k].net)), W = w.reduce((a, x) => a + x, 0);
      const pick = () => { if (W === 0) return living[below(rng, living.length)]; let x = below(rng, W); for (let i = 0; i < living.length; i += 1) { if (x < w[i]) return living[i]; x -= w[i]; } return living[living.length - 1]; };
      for (let k = 0; k < groups; k += 1) {
        if (!died[k]) continue;
        const src = world[pick()]; world[k] = makeGroup({ strategies: src.strategies, institution: [...src.inst], K: D.K });
      }
    }
    if (innovation) world.forEach((g, k) => { if (!alive[k]) return; for (const c of NAMES) if (chance(rng, D.innovate)) { if (g.inst.has(c)) g.inst.delete(c); else g.inst.add(c); } });
    if (!alive.some(Boolean)) break;
  }
  const lastS = perSeason[perSeason.length - 1];
  return { perSeason, final: lastS, extinct: !alive.some(Boolean) };
}

/** the single-turn prediction for the renewable commons: every user takes the cap; returns the round the stock dies, or null if it never does in `rounds` */
export function allCapCollapse(D, rounds = 1000) { let S = D.K; for (let t = 0; t < rounds; t += 1) { const h = ration(new Array(D.n).fill(D.cap), S); S = regrow(S - h.reduce((a, x) => a + x, 0), D); if (S === 0) return t + 1; } return null; }
