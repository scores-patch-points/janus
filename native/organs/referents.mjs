// janus/native/organs/referents.mjs — CON (Structure · Relate): an EOT meaning with WHO written in. Where Penelope holds that a pronoun or a name is one
// with other mentions, and that being carries a proper name, the node is written as the name, so a claim made with "she" and one made with the name
// are the same claim. Nothing is decided here: which mentions are one is read from what she holds, and every join used is returned, so what is built on
// the result can rest on it and fall with it.
// Only a pronoun or a proper name is rewritten. A common noun keeps its own word: swapping "her brother" for a name would drop what was said.
// A name is its head word with its `flat` parts; of a being's names the one with the most parts, then the earliest, stands for it.
// Dropped from a rewritten node: its features and marks (how the referring was done), except a case word that carries a role, and a possessive mark.
//
// EVERY MENTION CARRIES ITS REFERENT (owner 2026-12-03: "Yes, add the IDs"), named or not: `node.referent` = the log address of the mention at the root of the being's
// held joins (a mention nothing is joined to is its own). It is an address, never a spelling: the node's word stays what was said of that referent, a description.
// A participant a verb carries unwritten is `node.unwritten` on that verb. It is as revisable as the joins: they are returned in `of`, and when one changes the
// sentences are written again with the new address.

const base = (r) => String(r ?? "").split(":")[0];

/** beingsFrom(joins) — joins: Map mention → { to, entry }. → Map mention → { root, entries: the joins on the way } */
export function beingsFrom(joins) {
  const rootOf = (m) => { const entries = [], seen = new Set(); while (joins.has(m) && !seen.has(m)) { seen.add(m); const j = joins.get(m); entries.push(j.entry); m = j.to; } return { root: m, entries }; };
  const out = new Map();
  for (const from of joins.keys()) { const r = rootOf(from); out.set(from, r); if (!out.has(r.root)) out.set(r.root, { root: r.root, entries: [] }); }
  return out;
}

const nodeAt = (rec, row) => { const key = rec.surface.keyOfId[row]; return key ? rec.meaning.nodes.find((n) => n.key === key) ?? null : null; };
const flatsOf = (rec, key) => rec.meaning.arcs.filter((a) => a.from === key && base(a.rel) === "flat").map((a) => a.to);
const nameAt = (rec, row) => {
  const n = nodeAt(rec, row); if (!n || n.upos !== "PROPN") return null;
  const parts = [n, ...flatsOf(rec, n.key).map((k) => rec.meaning.nodes.find((x) => x.key === k)).filter(Boolean)];
  return { node: n, lemma: parts.map((p) => p.lemma).join(" "), parts: parts.length };
};

/** referentIds(meaning) → what the meaning says of who is who, as one string (to tell whether a re-writing changed it). */
export const referentIds = (meaning) => JSON.stringify(meaning.nodes.map((n) => [n.referent ?? null, n.unwritten ?? null]));

/** referentsOf(records, mentions, joins, { only }) → [{ meaning, of: [join entry ids], rewritten: [{ was, is }], unplaced: [mention entry ids] }], one per record, in order.
 *    only: the records to write (a Set of positions); the others come back null, unworked
 *    mentions: khora's, [{ entry, order, row, kind }] */
export function referentsOf(records, mentions, joins, { only = null } = {}) {
  const beings = beingsFrom(joins), members = new Map();
  const written = mentions.filter((m) => m.kind === "written").sort((a, b) => a.order - b.order || +a.row - +b.row);
  for (const m of written) { const b = beings.get(m.entry); if (b) (members.get(b.root) ?? members.set(b.root, []).get(b.root)).push(m); }
  const names = new Map();
  for (const [root, ms] of members) {
    const found = ms.map((m) => ({ m, name: nameAt(records[m.order], m.row) })).filter((x) => x.name).sort((a, b) => b.name.parts - a.name.parts);
    if (found.length) names.set(root, found[0]);
  }
  return records.map((rec, order) => {
    if (only && !only.has(order)) return null;
    const meaning = structuredClone(rec.meaning), of = new Set(), rewritten = [];
    // every name is first written whole, joined or not, so the same name reads the same wherever it stands
    const gone = new Set();
    for (const n of meaning.nodes.filter((x) => x.upos === "PROPN")) {
      const flats = flatsOf(rec, n.key); if (!flats.length || gone.has(n.key)) continue;
      n.lemma = [n.lemma, ...flats.map((k) => meaning.nodes.find((x) => x.key === k)?.lemma)].filter(Boolean).join(" "); for (const k of flats) gone.add(k);
    }
    meaning.nodes = meaning.nodes.filter((n) => !gone.has(n.key)); meaning.arcs = meaning.arcs.filter((a) => !gone.has(a.to));
    const unplaced = [];
    for (const m of mentions.filter((x) => x.order === order)) {
      const key = rec.surface.keyOfId[m.row], n = meaning.nodes.find((x) => x.key === key);
      if (!n) { unplaced.push(m.entry); continue; } // a word the record's meaning has no node for (absorbed, or a later part of a name): named, not guessed
      const b = beings.get(m.entry);
      n[m.kind === "unwritten" ? "unwritten" : "referent"] = b?.root ?? m.entry;
      for (const e of b?.entries ?? []) of.add(e);
    }
    for (const m of written.filter((x) => x.order === order)) {
      const key = rec.surface.keyOfId[m.row], n = meaning.nodes.find((x) => x.key === key), b = beings.get(m.entry), named = b && names.get(b.root);
      if (!n || !named || (n.upos !== "PRON" && n.upos !== "PROPN")) continue;
      const arc = meaning.arcs.find((a) => a.to === key), possessor = String(arc?.rel) === "nmod:poss";
      const keep = new Set(meaning.markers.filter((x) => n.markers.includes(x.key) && base(x.rel) === "case" && !possessor).map((x) => x.key));
      const dropped = n.markers.filter((k) => !keep.has(k));
      if (n.lemma === named.name.lemma && n.upos === "PROPN" && !dropped.length && JSON.stringify(n.feats) === JSON.stringify(named.name.node.feats)) continue;
      const was = n.lemma;
      Object.assign(n, { lemma: named.name.lemma, upos: "PROPN", uposCell: named.name.node.uposCell, feats: structuredClone(named.name.node.feats), markers: [...keep] });
      meaning.markers = meaning.markers.filter((x) => !dropped.includes(x.key));
      for (const e of [...b.entries, ...beings.get(named.m.entry).entries]) of.add(e);
      if (was !== n.lemma) rewritten.push({ was, is: n.lemma });
    }
    return { meaning, of: [...of], rewritten, unplaced };
  });
}
