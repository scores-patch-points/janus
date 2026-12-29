// janus/native/organs/aliases.mjs — A CLAIM IS REFERENTS AND ROLES; EVERY WORD IS AN ALIAS. (owner 2026-12-04: "EOT thinks in referents not spans"; "if we read
// EOT without aliases on it should also be illegible because it's just guids with roles".)
// split(meaning, at) takes an EOT meaning apart:
//   claim    only what holds the structure: node and marker keys, a referent address for every one, part of speech, features, relations, cube cells, roles
//   aliases  { address, key, lemma, ... }: what this saying called that referent. Everything not named as structure goes here, so nothing leaks by default
//            (a role's provenance such as "learned-role:V|purchase|..." holds a word, so it is on this side).
// A CLAIM IS NEVER REWRITTEN BY A MERGE. It holds each mention's own address (a digest of where it was said, never of how it was spelled). That two addresses
// are one referent is a separate saying (`same_referent`, by someone, affirm or deny). janus only records sayings; what is held, for whom, and whether a chain
// of them amounts to anything is Penelope's (organs/referent-beliefs.mjs). A link janus had already written on a node becomes such a saying, by janus.
// THE CHECK (aliasesOff): change every word, and the claim must not change by one byte.
// NOT DONE: Penelope, the story chain and the sameness judge still read words from the old meaning; nothing yet decides that two referents are one
// across texts. Features stay on the claim: they are the grammar's closed values, not words.
import { createHash } from "node:crypto";

const NODE = ["key", "upos", "uposCell", "markers"], ARC = ["from", "to", "rel", "cell", "panini", "karaka"], MARK = ["key", "attachedTo", "upos", "rel", "cell", "panini", "karaka"], FEAT = ["name", "dim", "value", "cell", "cells", "layer", "basis"];
const pick = (o, names) => Object.fromEntries(names.filter((n) => o[n] !== undefined).map((n) => [n, o[n]]));
const rest = (o, names) => Object.fromEntries(Object.entries(o).filter(([k]) => !names.includes(k)));
const address = (at, key) => createHash("sha256").update(`referent\u0000${at}\u0000${key}`).digest("hex");

export function split(meaning, at) {
  if (!at) throw new TypeError("split: where it was said (an address) is needed; a referent is never made from its spelling");
  const aliases = [];
  const word = (item, o, names) => { const r = rest(o, [...names, "feats"]), bare = pick(o, names), ref = address(at, o.key);
    if (o.feats) bare.feats = o.feats.map((f) => pick(f, FEAT));
    const extraFeats = o.feats?.map((f) => rest(f, FEAT)); if (extraFeats?.some((x) => Object.keys(x).length)) r.featsExtra = extraFeats;
    aliases.push({ item, key: o.key, address: ref, ...r });
    return { ...bare, referent: ref }; };
  const nodes = meaning.nodes.map((n) => word("node", n, NODE)), markers = (meaning.markers ?? []).map((m) => word("marker", m, MARK));
  const arcs = meaning.arcs.map((a, i) => { const r = rest(a, ARC); if (Object.keys(r).length) aliases.push({ item: "arc", key: i, ...r }); return pick(a, ARC); });
  return { claim: { ...rest(meaning, ["nodes", "markers", "arcs"]), nodes, markers, arcs }, aliases };
}

export function join(claim, aliases) {
  const by = new Map(aliases.map((a) => [`${a.item}:${a.key}`, a]));
  const back = (item, o) => { const a = by.get(`${item}:${o.key}`); if (!a) throw new Error(`join: no alias record for ${item} ${o.key}; a claim alone cannot be read`);
    const { item: _i, key: _k, address: _ref, featsExtra, ...words } = a, { referent: _own, ...bare } = o;
    const feats = bare.feats?.map((f, i) => ({ ...f, ...(featsExtra?.[i] ?? {}) }));
    return { ...bare, ...words, ...(feats ? { feats } : {}) }; };
  return { ...claim, nodes: claim.nodes.map((n) => back("node", n)), markers: claim.markers.map((m) => back("marker", m)), arcs: claim.arcs.map((a, i) => { const { item: _i, key: _k, ...x } = by.get(`arc:${i}`) ?? {}; return { ...a, ...x }; }) };
}

/** the identity of a claim: its structure and its referents, no word in it. Never stored. */
export const claimKey = (claim) => createHash("sha256").update(JSON.stringify([claim.arcs.map((a) => { const at = new Map([...claim.nodes, ...claim.markers].map((n) => [n.key, n.referent])); return [a.from ? at.get(a.from) : null, a.rel, a.karaka ?? null, at.get(a.to)]; }).sort(), claim.nodes.map((n) => [n.referent, n.upos, (n.feats ?? []).map((f) => `${f.name}=${f.value}`).sort()]).sort()])).digest("hex");

/** aliasesOff(meaning, at) -> true when the claim is the same whatever the words were */
export function aliasesOff(meaning, at) {
  let i = 0;
  const scramble = (v, k) => (Array.isArray(v) ? v.map((x) => scramble(x, k)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, scramble(b, a)])) : typeof v === "string" && ["lemma", "form", "text", "karakaVia", "translit"].includes(k) ? `w${i++}` : v);
  return JSON.stringify(split(meaning, at).claim) === JSON.stringify(split(scramble(meaning), at).claim);
}

export const ALIAS_KINDS = Object.freeze({ referent_claim: "CON·Figure", aliases: "SIG·Figure", same_referent: "CON·Figure" });
const kinds = (P, h) => { for (const [kind, cell] of Object.entries(ALIAS_KINDS)) if (!P.hasKind(h, kind)) P.weave(h, { cell: "DEF·Figure", kind: "kind", addr: `kind:${kind}`, body: { name: kind, cell } }); };
/** write(P, h, { at, meaning, source }) -> the claim and, as a separate entry, the words this source used. Written once per address. */
export function write(P, h, { at, meaning, source }) {
  kinds(P, h);
  const s = split(meaning, at), c = P.weave(h, { cell: ALIAS_KINDS.referent_claim, kind: "referent_claim", addr: `claim:${at}`, body: { at, claim: s.claim } });
  P.weave(h, { cell: ALIAS_KINDS.aliases, kind: "aliases", addr: `aliases:${at}`, of: [c.id ?? c], body: { at, source, aliases: s.aliases } });
  for (const a of s.aliases) if (a.referent !== undefined) sameReferent(P, h, { a: a.address, b: a.referent, by: "janus" });
  return s;
}

/** sameReferent(P, h, { a, b, by, polarity }) -> someone's saying that two addresses are, or are not, one referent. Nothing earlier is touched. */
export function sameReferent(P, h, { a, b, by, polarity = "affirm", of = [], premises = null }) {
  if (!a || !b || !by || !["affirm", "deny"].includes(polarity)) throw new TypeError("sameReferent: two addresses, who says it, and affirm|deny are needed");
  kinds(P, h);
  return P.weave(h, { cell: ALIAS_KINDS.same_referent, kind: "same_referent", addr: `same:${[a, b].sort().join("~")}:${by}`, of, body: { a, b, by, polarity, ...(premises ? { premises } : {}) } });
}

// TWO KEYS. In the log a clause is FILED under a fingerprint of its spelled key: it only helps a view of one document find clauses worth looking at (a
// nomination). What a reader gets as the clause's KEY is made of its own referents and roles, so no two sayings are one claim by their words: that they are
// one is decided by whoever holds their referents one (penelope referent-beliefs.mjs). A log written before the split keeps its spelled keys.
export const keyDigest = (spelled) => createHash("sha256").update(`spelled\u0000${spelled}`).digest("hex");

/** worded(entries) -> the same entries with every split clause's meaning joined back to its words, its key made of referents and roles (`filed` keeps the
 *  fingerprint, `claim` the bare structure). A clause written whole passes through. A split clause whose words are not in the entries is refused. */
export function worded(entries) {
  const words = new Map(entries.filter((e) => e.kind === "aliases" && e.body.clause).map((e) => [e.body.clause, e.body]));
  return entries.map((e) => {
    if (e.kind !== "clause" || !e.body.split) return e;
    const w = words.get(e.id); if (!w) throw new Error(`clause ${e.addr}: its words are not in these entries (no_aliases_for_clause)`);
    const { split: _s, meaning, key: filed, ...rest } = e.body;
    return { ...e, body: { ...rest, key: `ref:${claimKey(meaning)}`, filed, claim: meaning, meaning: join(meaning, w.aliases) } };
  });
}

/** writeClause(P, h, body, entry, { prior, doc }) -> the clause written as referents and roles, its words in an entry of their own beside it, carrying the
 *  same key and document so that a view of one document finds both. Returns the entry as a reader sees it. A referent link the earlier cutting at this
 *  address said, and this one no longer does, is denied. */
export function writeClause(P, h, { meaning, key, ...body }, entry, { prior = null, doc = null, place = null } = {}) {
  kinds(P, h);
  // WHERE IT WAS SAID is `place`, not the clause's own address: that address holds a log entry's id, and an entry's id holds the time it was written, so the same talk held twice gave its
  // mentions other addresses each time. A clause cut again keeps the place it was first cut at; one cut before places were kept goes on being named by its address.
  const kept = prior ? prior.body.place ?? null : place, at = kept ?? entry.addr;
  const s = split(meaning, at), filed = keyDigest(key);
  const c = P.weave(h, { ...entry, body: { ...body, key: filed, split: 1, ...(kept ? { place: kept } : {}), meaning: s.claim } }), id = c.id ?? c;
  P.weave(h, { cell: ALIAS_KINDS.aliases, kind: "aliases", addr: `aliases:${entry.addr}`, of: [id], body: { clause: id, at: entry.addr, source: body.source, ...(body.observation ? { observation: body.observation } : {}), ...(doc ? { doc } : {}), key: filed, aliases: s.aliases } });
  const links = (list) => new Map(list.filter((a) => a.referent !== undefined).map((a) => [a.address, a.referent]));
  const now = links(s.aliases), was = prior ? links(split(prior.body.meaning, at).aliases) : new Map();
  for (const [a, b] of was) if (now.get(a) !== b) sameReferent(P, h, { a, b, by: "janus", polarity: "deny", of: [id] });
  for (const [a, b] of now) if (was.get(a) !== b) sameReferent(P, h, { a, b, by: "janus", of: [id] });
  return { ...(typeof c === "object" ? c : { id }), kind: entry.kind, addr: entry.addr, body: { ...body, ...(kept ? { place: kept } : {}), key: `ref:${claimKey(s.claim)}`, filed, claim: s.claim, meaning } };
}
