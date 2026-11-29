// janus/native/organs/dialogue-game.js — DIALOGICAL REASONING over an abstract argumentation framework: acceptance decided as a game between a proponent
// (P) and an opponent (O), by search of the game tree for a winning strategy of P. No model, no reader. Imports only the framework check of formal-argumentation.js.
//
// Giver (priors/reasoning-taxonomy.json, row E5; a hashed SEP page, the heading verbatim):
//   sep:logic-dialogical «1. A Brief Overview of Dialogical Logic»   meaning and validity as the existence of a winning strategy for the proponent
// The argument games themselves (abstract frameworks, not Lorenzen's particle rules) are RECEIVED, not read off the page: the grounded game as Modgil and
// Caminada state it ("Proof Theories and Algorithms for Abstract Argumentation Frameworks", 2009) and the credulous game for preferred semantics of
// Vreeswijk and Prakken (2000). SEP's entry treats dialogues for formulas; this organ carries its idea (acceptance = a winning strategy) to Dung frameworks.
//
// The frameworks are formal-argumentation.js's { args, attacks }. Every game opens with P claiming an argument; O then moves an attacker of P's last
// argument; P must answer with an attacker of O's last argument. A player who cannot move loses the line.
//   groundedGame(af, a)    the SKEPTICAL game: P may not repeat an argument within a line (O may). P hasStrategy iff every O move along every line is answered
//                          by a legal P move; the returned strategy is a tree { arg, replies: [{ attack, answer: subtree }] }. The theorem the test checks:
//                          P has a winning strategy iff a is in the grounded extension.
//   credulousGame(af, a)   the CREDULOUS game: P may repeat its own arguments, O may not repeat its own within a line, P may not move an argument O has
//                          moved, and the arguments P moves across the WHOLE strategy must be conflict-free (P commits to one position). Searched as a
//                          dispute: P's commitments grow until every attack on them is answered from them. Theorem checked: P hasStrategy iff a is in some
//                          preferred extension.
//   lineGame(af, a)        the credulous game with the line rules ONLY (no conflict-freeness across lines). Kept on purpose: the test shows where it parts
//                          from preferred semantics (the global rule is needed), a negative result recorded with its witness.
//
// WHAT THIS IS NOT. Not Lorenzen-Lorenz dialogues for formulas (no particle or structural rules, SEP §2), not a dialogue between people, not a reading
// of an argument's text: the attack graph is the CALLER's, declared. The game search is exponential; frameworks past formal-argumentation's MAX_ARGS throw.
import { MAX_ARGS } from "./formal-argumentation.js";

function check(af, a) {
  if (!af || !Array.isArray(af.args) || !Array.isArray(af.attacks)) throw new TypeError("dialogue-game: an argumentation framework is { args, attacks }");
  if (af.args.length > MAX_ARGS) throw new RangeError(`dialogue-game: at most ${MAX_ARGS} arguments`);
  const ids = new Set(af.args);
  for (const [x, y] of af.attacks) if (!ids.has(x) || !ids.has(y)) throw new TypeError(`dialogue-game: an attack names an argument that is not in the framework: ${x} -> ${y}`);
  if (!ids.has(a)) throw new TypeError(`dialogue-game: the claimed argument is not in the framework: ${a}`);
}
const attackersOf = (af, x) => af.args.filter((y) => af.attacks.some(([u, v]) => u === y && v === x));
const attackPair = (af, x, y) => af.attacks.some(([u, v]) => u === x && v === y);

/** The skeptical (grounded) game. Returns { status, strategy, nodes }: status SYN·Figure when a winning strategy tree is composed for the proponent, NUL·Figure when none is (eo.js) where nodes counts the positions searched. */
import { STATUS } from "./eo.js";
export function groundedGame(af, a) {
  check(af, a);
  let nodes = 0;
  const pHasStrategy = (c, usedP) => {   // P has just moved c; every O attack on c must be answered
    nodes += 1;
    const replies = [];
    for (const d of attackersOf(af, c)) {
      let answer = null;
      for (const e of attackersOf(af, d)) { if (usedP.has(e)) continue; const sub = pHasStrategy(e, new Set([...usedP, e])); if (sub) { answer = sub; break; } }
      if (!answer) return null;
      replies.push({ attack: d, answer });
    }
    return { arg: c, replies };
  };
  const strategy = pHasStrategy(a, new Set([a]));
  return { status: strategy ? STATUS.composed : STATUS.untaken, strategy, nodes };
}

/** The credulous (preferred) game, searched as a dispute over P's pooled commitments. Returns { status, position, strategy, nodes }. */
export function credulousGame(af, a) {
  check(af, a);
  let nodes = 0;
  const conflictFree = (S) => !af.attacks.some(([x, y]) => S.has(x) && S.has(y));
  const extend = (S, oMoved) => {
    nodes += 1;
    // an O move still unanswered: an attacker of a commitment that no commitment attacks
    let open = null;
    for (const c of [...S].sort()) { for (const b of attackersOf(af, c)) if (![...S].some((s) => attackPair(af, s, b))) { open = b; break; } if (open !== null) break; }
    if (open === null) return S;
    const moved = new Set([...oMoved, open]);
    for (const e of attackersOf(af, open)) {
      if (moved.has(e) || S.has(e)) continue;   // P may not move what O has moved; e in S would already answer `open`
      const T = new Set([...S, e]);
      if (!conflictFree(T)) continue;
      const out = extend(T, moved); if (out) return out;
    }
    return null;
  };
  const position = conflictFree(new Set([a])) ? extend(new Set([a]), new Set()) : null;
  if (!position) return { status: STATUS.untaken, position: null, strategy: null, nodes };
  // the strategy read off the committed position: each O attack on a P argument is answered by a committed argument that attacks it (P may repeat)
  const tree = (c, oLine) => ({ arg: c, replies: attackersOf(af, c).filter((d) => !oLine.has(d)).map((d) => ({ attack: d, answer: tree([...position].sort().find((s) => attackPair(af, s, d)), new Set([...oLine, d])) })) });
  return { status: STATUS.composed, position: [...position].sort(), strategy: tree(a, new Set()), nodes };
}

/** The credulous game with the line rules only: P may repeat its own, O may not repeat its own in a line, P may not move what O has moved in the line. */
export function lineGame(af, a) {
  check(af, a);
  let nodes = 0;
  const pHasStrategy = (c, oLine) => {   // P has just moved c
    nodes += 1;
    for (const d of attackersOf(af, c)) {
      if (oLine.has(d)) continue;   // O may not repeat
      const o2 = new Set([...oLine, d]);
      if (!attackersOf(af, d).some((e) => !o2.has(e) && pHasStrategy(e, o2))) return false;
    }
    return true;
  };
  return { status: pHasStrategy(a, new Set()) ? STATUS.composed : STATUS.untaken, nodes };
}
