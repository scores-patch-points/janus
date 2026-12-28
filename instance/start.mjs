#!/usr/bin/env node
// what janus must have done with the start's one sentence, read off the log
const told = (o) => { console.log(JSON.stringify(o)); process.exit(0); }, must = (ok, why) => { if (!ok) throw new Error(why); };
const P = await import(process.env.PHAROS_LIB), dir = process.env.STARTED_CHAIN, saying = process.env.STARTED_SAYING, source = process.env.STARTED_SOURCE, stopped = process.env.STARTED_STOPPED || null;
const h = P.open("khora", { dir, writer: "start", members: false }), entries = P.entries(h); must(saying, "no sentence was said");
must(entries.some((e) => e.kind === "clause" && e.body.source === source && e.body.asserted !== false), stopped ?? "no claim was marked off");
told({ said: "one claim marked off" });
