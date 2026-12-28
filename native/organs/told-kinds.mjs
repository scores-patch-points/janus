// janus/native/organs/told-kinds.mjs — A KIND THE DICTIONARY PUTS UNDER ANOTHER ("a goat is a ruminant"). Told "Juniper is a goat" and asked "Is Juniper a mammal?", the
// step from goat to mammal is in no saying: it is in the dictionary's definitions, which the reader reads (panini.senses `kinds`) and janus only walks. PURE.
// DECLARED: the fewest steps win, earlier meanings before later; where the asker said "a goat", a meaning the dictionary marks uncountable is not the one said.
// The answer that rests on a step carries it, with the definition, so it is said as resting on the dictionary and never as something the asker told.

/** kindPath(seeds, target, kindsOf) → [{ from, to, gloss, by }] from one of the seeds to the target, or null. seeds: [{ word, one: said with "a"/"an" }]; kindsOf(word) → [{ is, gloss, tags, by }] */
export function kindPath(seeds, target, kindsOf) {
  const seen = new Set(seeds.map((s) => s.word)); let edge = seeds.map((s) => ({ ...s, steps: [] }));
  while (edge.length) {
    const next = [];
    for (const at of edge) for (const k of kindsOf(at.word) ?? []) {
      if (at.one && (k.tags ?? []).includes("uncountable")) continue;
      if (seen.has(k.is)) continue; seen.add(k.is);
      const steps = [...at.steps, { from: at.word, to: k.is, gloss: k.gloss, by: k.by }];
      if (k.is === target) return steps;
      next.push({ word: k.is, one: at.one, steps });
    }
    edge = next;
  }
  return null;
}
