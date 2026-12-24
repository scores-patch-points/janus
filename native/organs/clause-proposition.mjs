// clause-proposition.mjs — a reported clause becomes a proposition over "is this speaker truthful". EXPLORATORY first step.
// Input is a parse record (meaning nodes/arcs/markers), never the text. Output { speaker, expr } or { gap }. A gap is never guessed past.
// DECLARED GAP: the predicate table below is hand-typed English lemmas, not learned or read from a prior.
const PRED = { lie: false, liar: false, honest: true, truthful: true };
const NEG = new Set(["not", "never", "n't"]);
const low = (s) => String(s ?? "").toLowerCase(), base = (r) => String(r).split(":")[0];

// isSpeech: which verbs report speech is a prior's answer, handed in by the caller (Panini speechVerbFromActPrior). Without one, only "say".
export function propositionOf(record, { isSpeech = (l) => l === "say" } = {}) {
  const { nodes, arcs, markers = [] } = record.meaning, node = new Map(nodes.map((n) => [n.key, n]));
  const kids = (k, rel) => arcs.filter((a) => a.from === k && base(a.rel) === rel).map((a) => node.get(a.to));
  const root = node.get(arcs.find((a) => a.from == null)?.to);
  if (!isSpeech(low(root?.lemma))) return { gap: "not_a_report" };
  const speaker = kids(root.key, "nsubj")[0], body = kids(root.key, "ccomp")[0];
  if (!speaker || !body) return { gap: "no_speaker_or_clause" };
  const subj = kids(body.key, "nsubj")[0];
  if (!subj) return { gap: "no_subject" };
  if ([speaker, subj].some((n) => n.upos === "PRON")) return { gap: "unbound_pronoun" };
  const who = [subj, ...kids(subj.key, "conj")].map((n) => low(n.lemma));
  const negs = [...markers.filter((m) => m.attachedTo === body.key), ...kids(body.key, "advmod")].filter((x) => NEG.has(low(x.lemma))).length;
  const lemma = low(body.lemma), objs = kids(body.key, "obj").map((n) => low(n.lemma)), mods = kids(body.key, "amod").map((n) => low(n.lemma));
  let expr;
  const two = mods.concat(lemma).find((w) => w === "same" || w === "different" || w === "alike");
  if (two) { if (who.length !== 2) return { gap: "comparison_needs_two" }; expr = { op: two === "different" ? "differ" : "same", who }; }
  else if (who.length !== 1) return { gap: "several_subjects" };
  else if (lemma === "tell" && objs.includes("truth")) expr = { op: "is", who, value: true };
  else if (lemma === "tell" && objs.includes("lie")) expr = { op: "is", who, value: false };
  else if (lemma in PRED) expr = { op: "is", who, value: PRED[lemma] };
  else return { gap: `unknown_predicate:${lemma}` };
  return { speaker: low(speaker.lemma), expr, negated: negs % 2 === 1 };
}

export const holds = (p, world) => {
  const v = p.expr.op === "is" ? world[p.expr.who[0]] === p.expr.value : (world[p.expr.who[0]] === world[p.expr.who[1]]) === (p.expr.op === "same");
  return p.negated ? !v : v;
};

/** solve(propositions) — the frame "truth-tellers speak truly, liars falsely" is GIVEN by the caller's puzzle, not read from text. */
export function solve(props) {
  const unread = props.filter((p) => p.gap);
  if (unread.length) return { verdict: "cannot tell", unread: unread.map((p) => p.gap) };
  const names = [...new Set(props.flatMap((p) => [p.speaker, ...p.expr.who]))];
  const worlds = Array.from({ length: 2 ** names.length }, (_, i) => Object.fromEntries(names.map((n, j) => [n, Boolean((i >> j) & 1)])))
    .filter((w) => props.every((p) => w[p.speaker] === holds(p, w)));
  return { verdict: worlds.length === 1 ? "solved" : worlds.length ? "several" : "contradiction", worlds };
}
