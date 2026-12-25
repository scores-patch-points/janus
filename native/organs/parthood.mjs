// parthood.mjs — IS WHAT ONE SPAN CLAIMS A PART OF WHAT A SOURCE CLAIMS? Mereology over the claim tree clauses.mjs builds (`identity`): parthood is the
// dependency tree, a part being a head with everything under it (the reading Zenodotus text-mereology.mjs takes). So a summary is the source's claim with branches
// cut and nothing added. A cut is judged, never assumed harmless:
//   conjunct   one of a coordinated set. Safe out of an affirmed claim joined by a "both" word, out of a denied one joined by an "either" word, or inside a
//              total quantifier. Which words are which is the caller's (a grammar pack's `both` / `either`); a set joined by neither is not judged safe.
//   qualifier  any other modifier or adjunct. NOT safe by itself: "a fake dog" is no dog, "almost left" is not "left", "rarely eats" is not "eats", and in no language
//              does the tree tell these from "a big dog". Safe only when a giver the caller hands in (`still`) says that the whole with this modifier is still a case of
//              the whole without it, and then only where the claim is not denied and the cut is not inside a total quantifier: there, cutting claims MORE. With no such
//              giver the cut is named and nothing is drawn from it.
//   condition  an adverbial clause. Never judged safe: a condition cannot be told from a reason without words.
//   clause     a whole coordinated claim left out. Safe unless the source's claims are joined by other than a "both" word.
//   gathers    a word that names the whole of a coordinated set ("a parent and a child" -> "a family"), by a tie a named giver states. Never safe: what holds
//              of the parts need not hold of the whole. It is evidence, not a verdict.
// A subject, object or complement that is not one of a coordinated set cannot be cut: what is left is not a part of the same claim.
// No word of any language is typed here.

// the UD relations whose dependents a claim cannot lose
const CORE = new Set(["nsubj", "obj", "iobj", "csubj", "ccomp", "xcomp", "expl"]);
const kind = (rel) => String(rel).split(":")[0];
const cc = (t) => t.markers.filter((m) => m.startsWith("cc:")).map((m) => m.slice(3).toLowerCase());
const bare = (t) => t.markers.filter((m) => !m.startsWith("cc:"));
const eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const label = (s, a) => s.lemma === a.lemma && s.upos === a.upos && eq(s.feats, a.feats) && eq(bare(s), bare(a));
const cost = (cuts) => cuts.filter((c) => !c.safe).length * 1000 + cuts.length;
const better = (x, y) => (y === null || (x !== null && cost(x) < cost(y)) ? x : y);

function judge({ both, either, still }) {
  const join = (members) => { const w = members.flatMap(cc); return !w.length ? "unmarked" : w.every((x) => both.has(x)) ? "both" : w.every((x) => either.has(x)) ? "either" : "unmarked"; };
  return {
    conjunct: (members, lemma, rel, { denied, inTotal }) => { const j = join(members); return { kind: "conjunct", lemma, rel, joined: j, safe: j !== "unmarked" && (inTotal || j === (denied ? "either" : "both")) }; },
    qualifier: (lemma, rel, { denied, inTotal }, whole) => { if (kind(rel) === "advcl") return { kind: "condition", lemma, rel, safe: false }; const giver = still?.({ modifier: lemma, whole, rel }) ?? null; return { kind: "qualifier", lemma, rel, ...(giver ? { giver } : {}), safe: !!giver && !denied && !inTotal }; },
    join,
  };
}

/** embed(s, a, ctx, tools) -> the cuts that make `s` out of `a` (fewest unsafe first), or null when `s` is not a part of `a`. */
function embed(s, a, ctx, tools) {
  if (!label(s, a)) return null;
  const inside = { ...ctx, inTotal: ctx.inTotal || a.total };
  const { J, ties } = tools;
  let best = null;
  const used = new Set();
  const conjOf = (t) => t.children.map((c, i) => [c, i]).filter(([c]) => kind(c.rel) === "conj");
  const rest = (cuts) => {
    const all = [...cuts];
    for (let i = 0; i < a.children.length; i += 1) {
      if (used.has(i)) continue;
      const c = a.children[i];
      if (kind(c.rel) === "conj") all.push(J.conjunct([a, ...conjOf(a).map(([x]) => x.node)], c.node.lemma, c.rel, inside));
      else if (CORE.has(kind(c.rel))) {
        // two subjects (or objects) of one predicate are a coordinated set spread over it: one may go while another stays
        const peers = a.children.map((x, k) => [x, k]).filter(([x, k]) => k !== i && x.rel === c.rel);
        if (!peers.some(([, k]) => used.has(k))) return null;
        all.push(J.conjunct([a, c.node, ...peers.map(([x]) => x.node)], c.node.lemma, c.rel, inside));
      } else all.push(J.qualifier(c.node.lemma, c.rel, inside, a.lemma));
    }
    return all;
  };
  const walk = (i, cuts) => {
    if (i === s.children.length) { best = better(rest(cuts), best); return; }
    const sc = s.children[i];
    for (let j = 0; j < a.children.length; j += 1) {
      if (used.has(j) || a.children[j].role !== sc.role) continue;
      const ac = a.children[j];
      const direct = embed(sc.node, ac.node, inside, tools);
      if (direct) { used.add(j); walk(i + 1, [...cuts, ...direct]); used.delete(j); }
      // the first of a coordinated set may itself be the part cut away: the span keeps a later one
      const set = [ac.node, ...conjOf(ac.node).map(([x]) => x.node)];
      for (const x of set.slice(1)) {
        const later = embed(sc.node, x, inside, tools);
        if (!later) continue;
        used.add(j); walk(i + 1, [...cuts, ...later, ...set.filter((y) => y !== x).map((y) => J.conjunct(set, y.lemma, "conj", inside))]); used.delete(j);
      }
      // a word naming the whole of the set, where a giver ties every member to it as a part
      const peers = a.children.map((c, k) => [c, k]).filter(([c, k]) => k !== j && !used.has(k) && c.rel === ac.rel && CORE.has(kind(c.rel)));
      const members = set.length > 1 ? set : peers.length ? [ac.node, ...peers.map(([c]) => c.node)] : [];
      if (ties && !sc.node.children.length && members.length > 1 && members.every((m) => m.lemma !== sc.node.lemma)) {
        const givers = members.map((m) => ties(m.lemma, sc.node.lemma));
        if (givers.every(Boolean)) {
          const took = set.length > 1 ? [j] : [j, ...peers.map(([, k]) => k)];
          took.forEach((k) => used.add(k));
          walk(i + 1, [...cuts, { kind: "gathers", lemma: sc.node.lemma, rel: sc.rel, parts: members.map((m) => m.lemma), givers: [...new Set(givers)].sort(), safe: false }]);
          took.forEach((k) => used.delete(k));
        }
      }
    }
  };
  walk(0, []);
  return best;
}

/**
 * partOf(span, anchor, { both, either, ties, still }) -> { proper, safe, cuts } when every asserted claim of `span` is a part of (or is) an asserted claim of `anchor`;
 * null otherwise. `span` and `anchor` are clauses as clausesOf gives them ({ identity, polarity, asserted }). ties(partLemma, wholeLemma) -> a giver's name or null.
 *   still({ modifier, whole, rel }) -> the name of a giver who says that a `whole` so modified is still a `whole`, or null.
 *   proper  something was left out (not a restatement)      safe  everything left out was left out where the claim left still follows
 */
export function partOf(span, anchor, { both = new Set(), either = new Set(), ties = null, still = null } = {}) {
  const S = span.filter((c) => c.asserted), A = anchor.filter((c) => c.asserted);
  if (!S.length || [...S, ...A].some((c) => !c.identity)) return null;
  const tools = { J: judge({ both, either, still }), ties };
  const fits = S.map((s) => A.map((a) => (s.polarity !== a.polarity || s.identity.tense !== a.identity.tense ? null : embed(s.identity.tree, a.identity.tree, { denied: a.polarity === "deny", inTotal: false }, tools))));
  let best = null;
  const taken = new Set();
  const assign = (i, cuts) => {
    if (i === S.length) {
      const left = A.filter((_, k) => !taken.has(k));
      const joined = A.flatMap((a) => cc(a.identity.tree)).every((w) => both.has(w));
      best = better([...cuts, ...left.map((a) => ({ kind: "clause", lemma: a.identity.tree.lemma, rel: "conj", safe: joined }))], best);
      return;
    }
    fits[i].forEach((f, k) => { if (f && !taken.has(k)) { taken.add(k); assign(i + 1, [...cuts, ...f]); taken.delete(k); } });
  };
  assign(0, []);
  return best === null ? null : { proper: best.length > 0, safe: best.every((c) => c.safe), cuts: best };
}
