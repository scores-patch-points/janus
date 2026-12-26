// pharos-member.mjs — JANUS ON A SHARED LOG. Whoever runs a tool hands this module to pharos (PHAROS_MEMBERS); pharos calls it when the log is used.
// It answers khora's observation by marking off its clauses (native/organs/clauses.mjs), from the meaning layer of the records khora wrote down.
// PHAROS_LIB comes from whoever runs it, as for any other caller; the reader's three tables are read off the same log (`panini.table`, clauses.mjs tablesOff).
export const does = "cuts each observation into clauses";
export const kinds = ["observation"];
export const accepts = (e) => e.by === "khora";

export async function react(e, { dir, log }) {
  if (!e.body.doc) return { quiet: "the observation holds no sentence to cut" };
  const { openJanus, segment, tablesOff } = await import("./native/organs/clauses.mjs"), h = openJanus(dir, log); tablesOff(await import(process.env.PHAROS_LIB), h);
  const wrote = segment(h, { only: e.body.doc });
  return wrote.length ? { wrote, said: `${wrote.length} clause(s)` } : { quiet: "nothing left to cut: an observation of the same text is cut with it, or it has no clause" };
}
