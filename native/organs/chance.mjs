// janus/native/organs/chance.mjs: is it more than chance gives, drawn as many times as makes a difference.
/**
 * HOW MANY DRAWS OF CHANCE sets itself (the owner, 2026-12-31: "It should self set the draws based on dmd", the difference that makes a difference). It starts from one draw for each thing observed (n) and doubles,
 * until a doubling that moves the figure as far as the last one did would make no difference to what is said. `draws` is only for a caller that must say how many.
 * Measured on invented numbers, two groups alike or 1 standard deviation apart (EXPLORATORY; 1500 each; fooled / sees it):
 *   against a line of 5%      7 and 7  3.9 / 44% (400 draws: 5.3 / 53)    15 and 15  5.9 / 84% (4.3 / 86)    30 and 30  4.9 / 98% (5.3 / 98)
 *   past every draw           5 and 5  3.5 / 28% (499 draws: 0.0 / 2)     10 and 10  1.9 / 46% (0.1 / 16)    30 and 30  0.5 / 85% (0.1 / 74)
 * TYPED GAP: where it stops depends on what it drew, so a line of 5% is kept only about that well, never as a guarantee.
 */
const firstOf = (n) => Math.max(1, Math.floor(n) || 1);
/** is `seen` past everything chance gives? A draw that reaches it ends it: no. -> { beats, max, draws, xs } */
export function pastChance(n, draw, seen, { draws = null } = {}) {
  const xs = []; let max = -Infinity; const end = (beats) => ({ beats, max, draws: xs.length, xs });
  const to = (m) => { while (xs.length < m) { const x = draw(xs.length); xs.push(x); if (x > max) max = x; if (!draws && x >= seen) return false; } return true; };
  if (Number.isNaN(seen)) return end(false);
  if (draws) { to(draws); return end(seen > max); }
  if (!to(firstOf(n))) return end(false);
  for (;;) { const was = max; if (!to(2 * xs.length)) return end(false); if (max === -Infinity || seen - max > max - was) return end(seen > max); }
}
/** how often does chance reach `seen`, against a declared line? p = (reached + 1) / (draws + 1). -> { p, under, reached, draws, xs } */
export function chanceOf(n, draw, seen, line, { draws = null } = {}) {
  const xs = []; let reached = 0; const to = (m) => { while (xs.length < m) { const x = draw(xs.length); xs.push(x); if (x >= seen) reached++; } return (reached + 1) / (xs.length + 1); };
  const end = (p) => ({ p, under: p <= line, reached, draws: xs.length, xs });
  if (Number.isNaN(seen)) return end(1);
  if (draws) return end(to(draws));
  for (let was = to(firstOf(n)); ;) { const p = to(2 * xs.length); if ((p <= line) === (p + (p - was) <= line)) return end(p); was = p; }
}
