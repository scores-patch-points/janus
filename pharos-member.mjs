// pharos-member.mjs — JANUS ON A SHARED LOG. Whoever runs a tool hands this module to pharos (PHAROS_MEMBERS); pharos calls it when the log is used.
// It answers khora's observation by marking off its clauses (native/organs/clauses.mjs), from the meaning layer of the records khora wrote down.
// What clauses.mjs is handed (PHAROS_LIB, FOLD_SUPPORT_AUX and the two mood tables) comes from whoever runs it, as for any other caller.
export const does = "cuts each observation into clauses";
export const kinds = ["observation"];
export const accepts = (e) => e.by === "khora";

export async function react(e, { dir, log }) {
  if (!e.body.doc) return { quiet: "the observation holds no sentence to cut" };
  const { openJanus, segment } = await import("./native/organs/clauses.mjs");
  const wrote = segment(openJanus(dir, log), { only: e.body.doc });
  return wrote.length ? { wrote, said: `${wrote.length} clause(s)` } : { quiet: "nothing left to cut: an observation of the same text is cut with it, or it has no clause" };
}
