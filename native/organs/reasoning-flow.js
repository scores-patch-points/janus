// janus/native/organs/reasoning-flow.js — THE PATH THAT MAKES THE MOST SENSE OF A STATEMENT. Not a router: nothing here says which reasoning a word
// gets. Readings COMPETE; the one that leaves the least of the statement unexplained, through organs that have shown they can take that shape, wins.
//
//   MARKS     what the reader saw (an EOTRich@1 record, khora kernel/eot-rich.js::toEot over the reader's own UD rows; THE LAW OF TEXT: marks, never
//             strings). A mark that bears on reasoning is a CUE: a UD feature the UD v2 guidelines give a logical reading (PronType, Polarity, Mood,
//             Degree, NumType), a function word the language's grammar prior gives a SENSE (priors/reasoning-cues-<code>.json: only what a word CAN
//             mean, never which organ), a clausal arc (how two clauses relate must be explained), and a bare plural subject of a present predicate.
//   READINGS  every organ declares what it can TAKE (CLAIMS below: its own input shape, the way an organ's API is its own). A reading claims some cue
//             marks and may take whole clauses as its arguments (holes): nesting is which reading takes which clause, found, not ranked.
//   SURPRISE  of a path = sum over its readings of -log2 P(the organ is competent on a shape like this) + sum over the cues no reading explains of
//             -log2 P(a cue of this kind is idle). Both probabilities are Laplace estimates (k+1)/(n+2) from TRAILS (makeTrails), which start empty
//             (every estimate 1/2, one bit) and fade (evaporation, a declared dial). Cold, a reading that explains two cues beats leaving them (1 bit
//             against 2); a reading that explains one TIES with leaving it, and the tie is reported CONTESTED with its width, never broken by a table.
//   COMPETENCY  the trails learn from outcomes (learn(): a confirmed reading deposits on its shape; the readings it beat on the same cue are marked
//             tried and failed; a cue no confirmed reading used deposits as idle). A shape is the reading's kind plus the grammatical context the reader
//             saw (the clauses' tense and aspect, the conditional consequent, the subject's person): never a word list.
// The search is exact (every compatible set of readings), and the result carries the runners-up and the margin in bits: the contested band.
// Every status is an EO concept (eo.js): the operator that happened and its grain. Formalising a reading's clauses into its organ's input is the next step and is said, not hidden (`content_not_formalised`).

/** what each reading kind is done by: taxonomy rows and the janus organ (a path naming khora for a row janus does not hold) */
import { STATUS } from "./eo.js";
export const ORGANS = Object.freeze({
  universal: ["Q2", "native/organs/generalized-quantifiers.js"], existential: ["Q2", "native/organs/generalized-quantifiers.js"], generalized_quantifier: ["Q2", "native/organs/generalized-quantifiers.js"],
  negated_quantifier: ["Q2", "native/organs/generalized-quantifiers.js"], negation: ["P2", "native/organs/many-valued.js"], count: ["Q1", "native/organs/phasepost-calculus.js"],
  comparison: ["D1", "khora native/organs/derivation.js"], superlative: ["D3", null], default: ["N3", "native/organs/default-logic.js"], default_negative: ["N3", "native/organs/default-logic.js"], generic: ["N3", "native/organs/default-logic.js"],
  condition: ["X2", "native/organs/proof-search.js"], condition_negative: ["X2", "native/organs/proof-search.js"], counterfactual: ["C2", "native/organs/causal-model.js"],
  hypothetical: ["C1", "native/organs/causal-model.js"], cause: ["C2", "native/organs/causal-model.js"], causation: ["C2", "native/organs/causal-model.js"], result: ["X1", "native/organs/explanation-dn.js"],
  inference: ["X2", "native/organs/proof-search.js"], concession: ["E3", "native/organs/argument-schemes.js"], contrast: ["E3", "native/organs/argument-schemes.js"], temporal: ["M3", null],
  purpose: ["T2", "native/organs/practical-reason.js"], manner: [null, null], alternative: ["P2", "native/organs/many-valued.js"], conjunction: ["P2", "native/organs/many-valued.js"],
  disjunction: ["P2", "native/organs/many-valued.js"], joint_denial: ["P2", "native/organs/many-valued.js"], necessity: ["M1", "native/organs/action-logic.js"], possibility: ["M1", "native/organs/action-logic.js"],
  obligation: ["M2", "native/organs/practical-reason.js"], permission: ["M2", null], ability: ["T4", "native/organs/action-logic.js"], expectation: ["I1", "native/organs/bayes.js"], future: ["M3", null],
  conditional_consequent: ["C1", "native/organs/causal-model.js"], probability: ["I1", "native/organs/bayes.js"], universal_time: ["Q2", "native/organs/generalized-quantifiers.js"],
  existential_time: ["Q2", "native/organs/generalized-quantifiers.js"], knowledge: ["E2", "native/organs/public-announcement.js"], belief: ["B5", "native/organs/conditionalization.js"],
  hypothesis: ["A1", "native/organs/abduction.js"], report: ["N5", null], practical: ["T2", "native/organs/practical-reason.js"], question: [null, null], question_reason: ["X1", "native/organs/abduction.js"],
});
const organOf = (k) => { const o = ORGANS[k] ?? [null, null]; return { row: o[0], organ: o[1] }; };
// UD v2 universal features with a logical reading (giver: universaldependencies.org/u/feat, received). A feature names what it CAN be; readings compete.
const FEATURE_READS = Object.freeze({ "PronType=Tot": ["universal"], "PronType=Ind": ["existential"], "PronType=Neg": ["negation"], "Polarity=Neg": ["negation"], "PronType=Int": ["question"], "Mood=Cnd": ["hypothetical"], "Mood=Sub": ["hypothetical"], "Degree=Cmp": ["comparison"], "Degree=Sup": ["superlative"], "NumType=Card": ["count"] });
const CLAUSAL = new Set(["advcl", "ccomp", "xcomp", "csubj", "acl", "parataxis"]);
const base = (rel) => String(rel ?? "").split(":")[0];
const featOf = (x, name) => (x?.feats ?? []).find((f) => f.name === name)?.value ?? null;
const lo = (s) => String(s ?? "").toLowerCase();

/** cueTable(json): a language's grammar prior (what each function word CAN mean). The caller reads the file; this organ touches no disk. */
export function cueTable(json) {
  if (!json || json.schema !== "ReasoningCues@1") return null;
  const m = (o) => new Map(Object.entries(o ?? {}));
  // whose senses these are: carried over from the dictionary, received from a book that was read, or only a candidate (every giver named says that it was not read)
  const giver = json.standing === "derived" ? "derived" : (json.givers ?? []).some((g) => g.read !== false) ? "received" : "candidate";
  return { language: json.language, giver, connectives: m(json.connectives), coordinators: m(json.coordinators), inference: m(json.inference_adverbs), modals: m(json.modals), adverbs: m(json.sentence_adverbs), attitudes: m(json.attitudes), quantifiers: m(json.quantifiers), supposes: m(json.supposes) };
}

// ---------------------------------------------------------------- trails: competency, learned and fading
/** makeTrails({ evaporate }) — counts per reading shape (tried, confirmed) and per cue kind (seen, idle); Laplace estimates; evaporation multiplies every count. */
export function makeTrails({ evaporate = [1, 100] } = {}) {
  const shape = new Map(), cue = new Map(), [en, ed] = evaporate;
  const get = (m, k) => { if (!m.has(k)) m.set(k, { n: 0, k: 0 }); return m.get(k); };
  const bits = (c) => -Math.log2((c.k + 1) / (c.n + 2));
  return {
    bitsReading: (s) => bits(get(shape, s)), bitsIdle: (k) => bits(get(cue, k)),
    /** learn(result, confirmed): confirmed = Set of reading ids (anchor mark + kind) a giver or the record confirmed for this statement */
    learn(result, confirmed) {
      for (const c of [...shape.values(), ...cue.values()]) { c.n *= 1 - en / ed; c.k *= 1 - en / ed; }
      const used = new Set();
      for (const r of result.readings) { const s = get(shape, r.shape); s.n += 1; if (confirmed.has(r.id)) { s.k += 1; for (const m of r.consumes) used.add(m); } }
      for (const m of result.cues) { const c = get(cue, m.kind); c.n += 1; if (!used.has(m.id)) c.k += 1; }
    },
    /** creditIdle(kind, idle): one cue's outcome: it was left unexplained by the confirmed path (idle) or explained (not idle) */
    creditIdle(k, idle) { const c = get(cue, k); c.n += 1; if (idle) c.k += 1; },
    /** fade(): one step of evaporation (a replay calls it once per statement) */
    fade() { for (const c of [...shape.values(), ...cue.values()]) { c.n *= 1 - en / ed; c.k *= 1 - en / ed; } },
    /** credit(shape, ok): ONE reading's outcome, from use (an asker confirmed or denied it, or a record collapsed its slot); added after RF-1's stamp, additive */
    credit(s, ok) { const c = get(shape, s); c.n += 1; if (ok) c.k += 1; },
    snapshot: () => ({ shapes: Object.fromEntries([...shape].map(([k, v]) => [k, { tried: +v.n.toFixed(3), confirmed: +v.k.toFixed(3) }])), cues: Object.fromEntries([...cue].map(([k, v]) => [k, { seen: +v.n.toFixed(3), idle: +v.k.toFixed(3) }])) }),
  };
}

/** trailsFromCredits(credits, opts) — competency READ BACK from the log: the credits (each { statement, shape, ok } or { statement, cue, idle }) in log order,
 *  replayed into fresh trails, fading once each time the statement changes. The trails a session holds are then a fold of the shared record, never its own. */
export function trailsFromCredits(credits, opts = {}) {
  const T = makeTrails(opts); let last = null;
  for (const c of credits ?? []) {
    if (c.statement !== last) { if (last !== null) T.fade(); last = c.statement; }
    if (typeof c.shape === "string") T.credit(c.shape, !!c.ok); else if (typeof c.cue === "string") T.creditIdle(c.cue, !!c.idle);
  }
  return T;
}

// ---------------------------------------------------------------- the statement as marks
/** staged for janus/spine (SEG/CON/SYN call these directly; flow() itself is unchanged). */
export function structureOf(record) {
  const m = record.meaning, node = new Map(m.nodes.map((n) => [n.key, n])), parent = new Map(), kids = new Map();
  for (const a of m.arcs) { if (a.from == null) continue; parent.set(a.to, a); if (!kids.has(a.from)) kids.set(a.from, []); kids.get(a.from).push(a); }
  const root = m.arcs.find((a) => a.from == null && a.rel === "root")?.to ?? m.nodes[0]?.key;
  const isClause = (k) => { if (k === root) return true; const a = parent.get(k); if (!a) return false; const r = base(a.rel); if (CLAUSAL.has(r)) return true; if (r === "conj") { const n = node.get(k); return ["VERB", "AUX", "ADJ"].includes(n?.upos) && (kids.get(k) ?? []).some((c) => base(c.rel) === "nsubj"); } return false; };
  const clauseOf = (k) => { let x = k, g = 0; while (x && !isClause(x) && g++ < 999) x = parent.get(x)?.from ?? null; return x ?? root; };
  const markers = m.markers ?? [], markedOn = (k) => markers.filter((x) => x.attachedTo === k);
  const clauses = [...new Set([root, ...m.nodes.map((n) => n.key).filter(isClause)])];
  // grammatical context of a clause, read off features only: tense, aspect (a perfect or progressive auxiliary), the conditional consequent, the subject's person
  const ctx = (c) => {
    const h = node.get(c), mk = markedOn(c), aux = mk.filter((x) => base(x.rel) === "aux" || base(x.rel) === "cop");
    const tense = featOf(h, "Tense") ?? aux.map((x) => featOf(x, "Tense")).find(Boolean) ?? (featOf(h, "VerbForm") === "Inf" ? "Inf" : null);
    const aspect = featOf(h, "VerbForm") === "Part" && aux.length ? "Perf" : featOf(h, "VerbForm") === "Ger" && aux.length ? "Prog" : featOf(h, "Aspect") ?? null;
    const subj = (kids.get(c) ?? []).find((a) => base(a.rel) === "nsubj"), sn = subj ? node.get(subj.to) : null;
    return { tense, aspect, copula: mk.some((x) => base(x.rel) === "cop") || h?.upos === "AUX" || h?.upos === "ADJ", person: featOf(sn, "Person") ?? (sn ? "3" : null) };
  };
  return { m, node, parent, kids, root, isClause, clauseOf, markers, markedOn, clauses, ctx };
}
/** staged for janus/spine (SEG/CON/SYN call these directly; flow() itself is unchanged). */
export function cuesOf(S, T, question) {
  const out = [], add = (id, kind, at, extra = {}) => out.push({ id, kind, at, clause: S.clauseOf(at), ...extra });
  for (const n of [...S.m.nodes, ...S.markers]) for (const f of n.feats ?? []) { const k = `${f.name}=${f.value}`; if (FEATURE_READS[k]) add(`f:${n.key}:${k}`, `feature:${k}`, n.attachedTo ?? n.key, { node: n.key, reads: FEATURE_READS[k] }); }
  for (const x of S.markers) {
    const r = base(x.rel), table = r === "mark" ? T?.connectives : r === "cc" ? T?.coordinators : r === "aux" ? T?.modals : null, s = table?.get(lo(x.lemma));
    if (s) add(`m:${x.key}`, `${r}:${lo(x.lemma)}`, x.attachedTo, { node: x.key, reads: s, rel: r });
  }
  for (const n of S.m.nodes) {
    if (n.upos === "ADV") { const s = T?.adverbs.get(lo(n.lemma)) ?? T?.inference.get(lo(n.lemma)); if (s) add(`n:${n.key}`, `adv:${lo(n.lemma)}`, n.key, { node: n.key, reads: s }); }
    if (["ADJ", "DET"].includes(n.upos)) { const s = T?.quantifiers.get(lo(n.lemma)); if (s) add(`q:${n.key}`, `quant:${lo(n.lemma)}`, n.key, { node: n.key, reads: ["generalized_quantifier"], quantifier: s[0] }); }
    if (n.upos === "NUM" && !(n.feats ?? []).some((f) => f.name === "NumType")) add(`f:${n.key}:NumType=Card`, "feature:NumType=Card", n.key, { node: n.key, reads: ["count"] });
  }
  for (const c of S.clauses) {
    if (c === S.root) continue; const a = S.parent.get(c); add(`a:${c}`, `arc:${base(a.rel)}`, a.from, { child: c, rel: base(a.rel) });
    const head = S.node.get(a.from);
    if (["ccomp", "xcomp", "csubj"].includes(base(a.rel)) && T?.attitudes.has(lo(head?.lemma))) add(`v:${a.from}`, `attitude:${lo(head.lemma)}`, a.from, { node: a.from, reads: T.attitudes.get(lo(head.lemma)), child: c });
  }
  // a bare plural subject of a present predicate: no determiner, no quantifying feature (Carlson's generic reading competes with a universal one)
  for (const c of S.clauses) for (const a of S.kids.get(c) ?? []) {
    if (base(a.rel) !== "nsubj") continue; const s = S.node.get(a.to); if (s?.upos !== "NOUN" || featOf(s, "Number") !== "Plur") continue;
    const det = (S.kids.get(a.to) ?? []).some((x) => ["det", "amod", "nummod"].includes(base(x.rel)) && (S.node.get(x.to)?.feats ?? []).some((f) => f.name === "PronType" || f.name === "NumType")) || S.markedOn(a.to).some((x) => base(x.rel) === "det") || (S.kids.get(a.to) ?? []).some((x) => T?.quantifiers.has(lo(S.node.get(x.to)?.lemma)));
    const t = S.ctx(c).tense; if (!det && (t === "Pres" || t === "Inf")) add(`g:${a.to}`, "bare-plural-subject", a.to, { node: a.to, reads: ["generic", "universal"] });
  }
  if (question?.form && question.form !== "statement" && !out.some((x) => x.kind === "feature:PronType=Int")) add(`Q:${S.root}`, `question:${question.form}`, S.root, { reads: [question.admits === "reason" ? "question_reason" : "question"] });
  return out;
}

// ---------------------------------------------------------------- readings: what each organ can TAKE (its own input shape)
/** staged for janus/spine (SEG/CON/SYN call these directly; flow() itself is unchanged). */
export function readingsOf(S, cues) {
  const R = [], byId = new Map(cues.map((c) => [c.id, c])), shapeCtx = (c) => { const x = S.ctx(c); return `t=${x.tense ?? "-"},a=${x.aspect ?? "-"},cop=${x.copula ? 1 : 0},p=${x.person ?? "-"}`; };
  const push = (kind, consumes, extra = {}) => { const anchor = consumes[0]; R.push({ id: `${anchor}#${kind}`, kind, ...organOf(kind), consumes, holes: extra.holes ?? [], shape: `${kind}|${extra.shape ?? byId.get(anchor)?.kind}`, why: extra.why ?? null, at: byId.get(anchor)?.clause ?? null, quantifier: extra.quantifier ?? null }); };
  for (const c of cues) {
    if (c.id.startsWith("a:")) continue;
    const clauseShape = shapeCtx(c.clause);
    // a subordinator or coordinator takes the clause it opens (and its parent) as arguments, and explains the arc between them
    if (c.rel === "mark" || c.rel === "cc") {
      const child = S.clauseOf(c.at) === c.at ? c.at : S.clauseOf(c.at), arc = byId.get(`a:${child}`), par = arc ? S.clauseOf(S.parent.get(child).from) : null;
      for (const k of c.reads) push(k, arc ? [c.id, arc.id] : [c.id], { holes: arc ? [child, par] : [], shape: `${c.kind}|child:${shapeCtx(child)}|parent:${par ? shapeCtx(par) : "-"}` });
      // the conditional with a conditional consequent: one reading takes the subordinator, the arc and the consequent's modal together
      if (arc && c.reads.some((k) => k === "condition" || k === "condition_negative")) {
        const cons = cues.find((x) => x.rel === "aux" && S.clauseOf(x.at) === par && x.reads.includes("conditional_consequent"));
        if (cons) { const pc = S.ctx(child), past = pc.tense === "Past" || pc.aspect === "Perf"; push(past ? "counterfactual" : "hypothetical", [c.id, arc.id, cons.id], { holes: [child, par], shape: `${c.kind}+consequent|child:${shapeCtx(child)}`, why: past ? "antecedent past, conditional consequent" : "present antecedent, conditional consequent" }); }
      }
      continue;
    }
    if (c.id.startsWith("v:")) { const arc = byId.get(`a:${c.child}`); for (const k of c.reads) push(k, arc ? [c.id, arc.id] : [c.id], { holes: [c.child], shape: `${c.kind}|child:${shapeCtx(c.child)}` }); continue; }
    if (c.rel === "aux") { for (const k of c.reads) push(k, [c.id], { shape: `${c.kind}|${clauseShape}` }); continue; }
    if (c.id.startsWith("q:")) { push("generalized_quantifier", [c.id], { quantifier: c.quantifier, shape: `${c.kind}|${clauseShape}` }); continue; }
    if (c.id.startsWith("g:")) { for (const k of c.reads) push(k, [c.id], { shape: `${c.kind}|${clauseShape}` }); continue; }
    for (const k of c.reads) push(k, [c.id], { shape: `${c.kind}|${clauseShape}` });
  }
  // a negation on the same node as a quantifying feature, or on the determiner of a quantified noun: the quantifier organ takes both (NOT_EVERY and its kin)
  const negs = cues.filter((c) => c.reads?.includes("negation")), qs = cues.filter((c) => c.reads?.includes("universal") || c.reads?.includes("existential") || c.id.startsWith("q:"));
  for (const n of negs) for (const q of qs) if (n !== q && (n.at === q.at || n.node === q.node || S.parent.get(q.node)?.from === n.node || S.parent.get(n.node)?.from === q.node)) push("negated_quantifier", [q.id, n.id], { shape: `negated_quantifier|${q.kind}` });
  // an arc no reading explains is surprising; every clausal arc also has the reading "an embedded clause of unknown kind" through no organ (so nothing is forced)
  return R;
}

// ---------------------------------------------------------------- the search: every compatible set of readings, scored in bits
/**
 * flow(record, { cues, trails, question, keep, admit }) -> { least, ties, alternatives, margin, tied, unclaimed, cues, readings, gaps }
 *   least = { status SYN·Figure (a composed path), surprise, readings, tree, show }: the path of least surprise UNDER the cue prior and trails handed in (a
 *   computed relation, not a verdict: which reading was MEANT is Penelope's EVA); tied = cues on which the least paths differ (status SIG·Figure: a difference
 *   registered, left open); unclaimed = cues no reading of that path claims (NUL·Figure); margin = bits to the first path beyond the tie.
 *   admit(shape) -> boolean: which reading shapes' learned trails may count (the standing a caller hands in; a shape not admitted costs the cold bit)
 */
export function flow(record, { cues = null, trails = makeTrails(), question = null, keep = 4, admit = null } = {}) {
  if (!record?.meaning) return { least: null, ties: 0, alternatives: [], margin: null, tied: [], unclaimed: [], cues: [], readings: [], gaps: [{ gap: "no_meaning" }] };
  const S = structureOf(record), C = cuesOf(S, cues, question), R = readingsOf(S, C), gaps = [];
  if (!cues) gaps.push({ gap: "no_reasoning_cues", language: record.language });
  const { paths: uniq, capped } = searchPaths(C, R, (c) => trails.bitsIdle(c.kind), (r) => (admit && !admit(r.shape) ? 1 : trails.bitsReading(r.shape)));
  if (capped) gaps.push({ gap: "search_capped" });
  const cover = new Map(C.map((c) => [c.id, R.filter((r) => r.consumes.includes(c.id))]));
  const eps = 1e-9, top = uniq[0], tied = uniq.filter((p) => p.surprise <= top.surprise + eps), runner = uniq.find((p) => p.surprise > top.surprise + eps);
  const inAll = (id) => tied.every((p) => p.readings.some((r) => r.id === id));
  const contested = [...new Set(tied.flatMap((p) => p.readings.map((r) => r.id)))].filter((id) => !inAll(id));
  const least = tied.find((p) => p.readings.every((r) => inAll(r.id))) ?? top;
  const used = new Set(least.readings.flatMap((r) => r.consumes)), unclaimed = C.filter((c) => !used.has(c.id)).map((c) => ({ id: c.id, kind: c.kind, status: STATUS.untaken }));
  const tiedCues = C.filter((c) => tied.some((p) => !p.readings.some((r) => r.consumes.includes(c.id))) && tied.some((p) => p.readings.some((r) => r.consumes.includes(c.id))) || cover.get(c.id).filter((r) => contested.includes(r.id)).length > 0)
    .map((c) => ({ cue: c.id, kind: c.kind, status: STATUS.tie, readings: [...new Set(tied.map((p) => p.readings.find((r) => r.consumes.includes(c.id))?.kind ?? "idle"))] }));
  const tree = treeOf(S, least.readings);
  if (least.readings.length) gaps.push({ gap: "content_not_formalised", note: "the path names the reasoning and its nesting; each clause is not yet put into its organ's input" });
  return { least: { status: STATUS.composed, surprise: least.surprise, readings: least.readings, tree, show: show(tree) }, ties: tied.length, alternatives: uniq.slice(1, 1 + keep).map((p) => ({ surprise: p.surprise, readings: p.readings.map((r) => r.id) })),
    margin: runner ? runner.surprise - top.surprise : null, tied: tiedCues, unclaimed, cues: C, readings: R, gaps };
}


/** searchPaths(cues, readings, bitsIdle, bitsReading) -> { paths (every distinct compatible set of readings, cheapest first), capped }.
 *  Exact: each cue is either claimed by exactly one reading or left idle (and then no reading may claim it). */
export function searchPaths(C, R, bitsIdle, bitsReading, { cap = 4096 } = {}) {
  const idle = new Map(C.map((c) => [c.id, bitsIdle(c)])), cost = new Map(R.map((r) => [r.id, bitsReading(r)]));
  const order = [...C].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), cover = new Map(C.map((c) => [c.id, R.filter((r) => r.consumes.includes(c.id))]));
  const paths = [];
  const dfs = (i, used, chosen, bits) => {
    if (paths.length > cap) return;
    if (i === order.length) { paths.push({ surprise: bits, readings: [...chosen] }); return; }
    const c = order[i]; if (used.has(c.id)) return dfs(i + 1, used, chosen, bits);
    for (const r of cover.get(c.id)) { if (r.consumes.some((m) => used.has(m))) continue; const u = new Set(used); r.consumes.forEach((m) => u.add(m)); chosen.push(r); dfs(i + 1, u, chosen, bits + cost.get(r.id)); chosen.pop(); }
    const u = new Set(used); u.add(c.id); dfs(i + 1, u, chosen, bits + idle.get(c.id)); // leave the cue unexplained: no later reading may claim it
  };
  dfs(0, new Set(), [], 0);
  const key = (p) => p.readings.map((r) => r.id).sort().join(" "), cheapest = new Map();
  for (const p of paths) { const k = key(p); if (!cheapest.has(k) || cheapest.get(k).surprise > p.surprise) cheapest.set(k, p); }
  return { paths: [...cheapest.values()].sort((a, b) => a.surprise - b.surprise || a.readings.length - b.readings.length), capped: paths.length > cap };
}

/** the nesting the chosen readings make: a reading that takes a clause as its argument is that clause's parent */
/** staged for janus/spine (SEG/CON/SYN call these directly; flow() itself is unchanged). */
export function treeOf(S, readings) {
  const holeOf = new Map(); for (const r of readings) if (r.holes.length) holeOf.set(r.holes[0], r);
  const build = (c, depth) => {
    const own = readings.filter((r) => r.at === c && !(r.holes.length && r.holes[0] !== c && holeOf.get(r.holes[0]) === r && false));
    const ops = own.filter((r) => !r.holes.length || r.holes[0] === c ? !r.holes.length : false);
    const children = S.clauses.filter((k) => k !== c && S.parent.get(k) && S.clauseOf(S.parent.get(k).from) === c).map((k) => ({ via: holeOf.get(k) ?? null, clause: build(k, depth + 1) }));
    return { clause: c, head: S.node.get(c)?.lemma ?? null, depth, ops, children };
  };
  return build(S.root, 0);
}
export function show(t) {
  const own = t.ops.map((r) => r.kind + (r.quantifier ? ":" + r.quantifier : ""));
  const inner = t.children.map((ch) => `${ch.via ? ch.via.kind : "?unexplained"}(${show(ch.clause)})`);
  return [t.head ?? "?", own.length ? `[${own.join(",")}]` : "", ...inner].filter(Boolean).join(" ");
}

// ---------------------------------------------------------------- how one clause follows another (clauses.mjs writes it on the log: writeFollowsOn)
const FOLLOWING = new Set(["advcl", "conj", "parataxis"]);
/** joinOf(meaning, head, cues) → { key, senses } the joining word on the clause headed at `head`: its marker, its coordinator, or an adverb on it that the table reads or that points back */
export function joinOf(m, head, cues) {
  const read = (x) => cues?.connectives?.get(lo(x.lemma)) ?? cues?.coordinators?.get(lo(x.lemma)) ?? null, adverb = (x) => cues?.inference?.get(lo(x.lemma)) ?? null;
  const marks = (m.markers ?? []).filter((x) => x.attachedTo === head && ["mark", "cc"].includes(base(x.rel))), hung = m.arcs.filter((a) => a.from === head).map((a) => m.nodes.find((n) => n.key === a.to)).filter((n) => n && (["SCONJ", "CCONJ"].includes(n.upos) || (n.upos === "ADV" && (adverb(n) || featOf(n, "PronType") === "Dem"))));
  const all = [...marks, ...hung].map((x) => ({ key: x.key, senses: read(x) ?? adverb(x) ?? [] })); return all.find((x) => x.senses.length) ?? all[0] ?? null;
}
/** joinsOf(meaning, heads, cues) → [{ from, to, rel, key, senses }] of one record: each clause head and the clause head it follows */
export function joinsOf(m, heads, cues) {
  const up = new Map(m.arcs.map((a) => [a.to, a])), is = new Set(heads), out = [];
  for (const to of heads) { const a = up.get(to); if (!a || a.from == null || !FOLLOWING.has(base(a.rel))) continue; let from = a.from; const seen = new Set(); while (from != null && !is.has(from) && !seen.has(from)) { seen.add(from); from = up.get(from)?.from ?? null; } if (from == null || !is.has(from)) continue;
    const j = joinOf(m, to, cues); out.push({ from, to, rel: a.rel, key: j?.key ?? null, senses: j?.senses ?? [] }); }
  return out;
}
