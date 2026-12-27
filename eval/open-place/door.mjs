// mind.mjs: arm E, answered on this Mac with no frontier model. The note, then each question as it stands, said at the one door (the hub's ask.mjs): Khôra perceives, Janus cuts and answers, Penelope weighs and says, all by one throwaway log a note.
// usage: INSTANCE_ROOT=<a started throwaway instance> node mind.mjs <asks.json> <outdir> <logdir>     asks.json: [{ id, lang, text, questions: [{ id, q }] }]
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
delete process.env.PHAROS_MEMBERS; const { openElinor } = await import(pathToFileURL(path.join(process.env.INSTANCE_ROOT, 'ask.mjs')).href);
const [file, out, logs] = process.argv.slice(2), STEM = { en: 'eng', es: 'spa', fr: 'fra', ru: 'rus', tr: 'tur', de: 'deu', it: 'ita', pt: 'por' }; fs.mkdirSync(out, { recursive: true });
for (const t of JSON.parse(fs.readFileSync(file, 'utf8'))) {
  const to = path.join(out, `${t.id}.json`); if (fs.existsSync(to)) continue;
  const hub = path.join(logs, t.id), r = { id: t.id, answers: {} }, t0 = Date.now(); fs.rmSync(hub, { recursive: true, force: true }); fs.mkdirSync(hub, { recursive: true }); let e = null;
  try { e = await openElinor({ language: STEM[t.lang], hub }); r.told = (await e.hear(t.text, 'me')).said.map((s) => ({ text: s.text, act: s.act, asserted: s.asserted, holds: s.holds })); } catch (x) { r.failed = String(x?.message ?? x).slice(0, 400); }
  if (!r.failed) for (const q of t.questions) try { r.answers[q.id] = (await e.hear(q.q, 'me')).said; } catch (x) { r.answers[q.id] = { error: String(x?.message ?? x).slice(0, 400) }; }
  await e?.close?.(); r.ms = Date.now() - t0; fs.writeFileSync(to, JSON.stringify(r)); console.log(t.id, r.failed ?? 'told', Object.keys(r.answers).length, 'asked', r.ms, 'ms');
}
process.exit(0);
