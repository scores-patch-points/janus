// native/organs/referent-stops.mjs — THE NIGHT'S WORK ON SAMENESS (2026-11-28): which referents of DIFFERENT texts might be one, and, for such a pair, where the two
// part and what stands on each side under each declared ground. Janus bonds and never decides: this is geometry. The verdict over the grounds is Penelope's
// (penelope organs/equivalence.mjs judge: "same up to <rung>", never "same" bare), in her audience.
//
// PURE. It reads no text and no log and calls no reader: it is handed FACTS another holon read off the codec's rows (khora the-fold/fold-assertions.mjs
// factsOfReferents): for each referent its key inside its own text, the Gender and Number its mentions and bound pronouns carry, the typed assertions made of it
// (kind, state, quality, of, acts, ...) each with its frame, and the keys of referents its text's parse states are the same thing. Values are lemmas from the rows,
// compared exactly; nothing is matched on a surface string and there is no regular expression.
//
//   nominate(texts)          -> [{ a: { text, ref }, b: { text, ref }, key }]   every pair of referents of two different texts that carry one key. A NOMINATION:
//                               two texts' "John Smith" share a key and may be two people. The keys of I / we / you (DEICTIC) are not nominated: every text has an "I".
//   stopsFor(fa, fb)         -> { <ground>: stop }   the finder's stop for the pair under each ground of GROUNDS, in the shape equivalence.mjs readStop takes:
//                               { verdict4: { value: "is" | "is-not" } | { unsaid: true }, why, distinctions: [{ layer, kind, a: { text }, b: { text }, survives }] }
//
// THE GROUNDS, loosest to strictest (the ladder is Penelope's to declare; this is the order the stops are built for):
//   key            the two carry one key (the same name lemmas, or the same head noun lemma). is / is-not.
//   agreement      Gender and Number on both sides. is-not when both sides say a value and share none (he against she; Sing against Plur); is when both say and
//                  share one; unsaid when a side says nothing (a HOLE is not a mismatch).
//   kind           what each is said to BE (kind assertions). is when they share a kind value; unsaid when a side has none, and ALSO when both have kinds and
//                  share none: with no kind giver, "doctor" and "surgeon" cannot be told from "doctor" and "river" (typed: no_kind_giver). Never is-not here.
//   corroboration  a fact beyond the key and the kind that both texts say of it: the same `of`, quality, or role value (acts, undergoes, receives, source,
//                  instrument), or a same-thing key in common. is when one is shared; unsaid otherwise. Never is-not: silence is not difference.
// No number here is a threshold. "At least one shared value" is the rule on kind and corroboration, declared here and falsifiable by the split-document control
// (khora identity/novels/round38-audience-probe.mjs).
export const STOPS_SCHEMA = "ReferentStops@1";
export const GROUNDS = Object.freeze(["key", "agreement", "kind", "corroboration"]);
export const KIND = "sameness-candidate", CELL = "CON·Figure";
const CORROBORATING = Object.freeze(["of", "quality", "acts", "undergoes", "receives", "source", "instrument"]);
const is = (why, distinctions = []) => ({ verdict4: { value: "is" }, why, distinctions });
const isNot = (why, distinctions = []) => ({ verdict4: { value: "is-not" }, why, distinctions });
const unsaid = (why, distinctions = []) => ({ verdict4: { unsaid: true }, why, distinctions });
const shared = (xs, ys) => { const s = new Set(ys); return [...new Set(xs)].filter((x) => s.has(x)); };
export const DEICTIC = Object.freeze(["speaker", "speakers", "addressee"]);   // the fold's keys for I / we / you: who they are is set by who is speaking, never by the key
const keyKind = (key) => String(key ?? "").split(":")[1] ?? null;

export function nominate(texts = []) {
  const byKey = new Map(), out = [];
  for (const t of texts) for (const f of t.facts ?? []) { if (!f.key || DEICTIC.includes(keyKind(f.key))) continue; (byKey.get(f.key) ?? byKey.set(f.key, []).get(f.key)).push({ text: t.text, ref: f.ref }); }
  for (const [key, xs] of byKey) for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) if (xs[i].text !== xs[j].text) out.push({ a: xs[i], b: xs[j], key });
  return out;
}

export function stopsFor(fa, fb) {
  if (!fa || !fb) return Object.fromEntries(GROUNDS.map((g) => [g, { refused: true, why: "a side has no facts" }]));
  const dist = (kind, a, b, survives) => ({ layer: "referent", kind, a: { text: a.join(",") }, b: { text: b.join(",") }, survives });
  const key = fa.key === fb.key ? is("one key") : isNot("two keys", [dist("key", [String(fa.key)], [String(fb.key)], true)]);
  const agree = (name, xa, xb) => (!xa.length || !xb.length ? null : shared(xa, xb).length ? true : false);
  const g = agree("gender", fa.gender ?? [], fb.gender ?? []), n = agree("number", fa.number ?? [], fb.number ?? []), ds = [];
  if (g === false) ds.push(dist("gender", fa.gender, fb.gender, true)); if (n === false) ds.push(dist("number", fa.number, fb.number, true));
  const agreement = ds.length ? isNot("a value on both sides and none shared", ds) : g === true || n === true ? is(`shared ${[g === true ? "gender" : null, n === true ? "number" : null].filter(Boolean).join(" and ")}`) : unsaid("a side carries no gender or number");
  const vals = (f, types) => (f.assertions ?? []).filter((x) => types.includes(x.type)).map((x) => `${x.type}=${x.value}`);
  const ka = vals(fa, ["kind"]), kb = vals(fb, ["kind"]), ks = shared(ka, kb);
  const kind = ks.length ? is(`both are said to be: ${ks.join(", ")}`) : !ka.length || !kb.length ? unsaid("a side is not said to be anything") : unsaid("both are said to be something and no value is shared; no kind giver to say whether they clash (no_kind_giver)", [dist("kind", ka, kb, false)]);
  const ca = [...vals(fa, CORROBORATING), ...(fa.sameKeys ?? []).map((k) => `same=${k}`)], cb = [...vals(fb, CORROBORATING), ...(fb.sameKeys ?? []).map((k) => `same=${k}`)], cs = shared(ca, cb);
  const corroboration = cs.length ? is(`both texts say of it: ${cs.join(", ")}`) : unsaid(!ca.length || !cb.length ? "a side says nothing more of it" : "nothing said of it is shared");
  return { key, agreement, kind, corroboration };
}

/** candidateEntries(pairs, factsOf) -> entries for the log (CON·Figure, kind sameness-candidate): the pair, its key and its stops. No choice is made. */
export function candidateEntries(pairs, factsOf, { by = "janus.referent-stops" } = {}) {
  return pairs.map((p) => { const pid = [`${p.a.text}/${p.a.ref}`, `${p.b.text}/${p.b.ref}`].sort().join("="); return { cell: CELL, kind: KIND, addr: `candidate:${pid}`, body: { by, schema: STOPS_SCHEMA, pid, a: p.a, b: p.b, key: p.key, stops: stopsFor(factsOf(p.a), factsOf(p.b)) } }; });
}
