# janus — the logos · the reasoner · the mark

*Janus (formerly part of eoreader7, extracted 2026-10-04). Two faces at one
door: the **reason** — what follows from the record — and the **mark** — what
stands first in that order. One repo, the threshold god.*

janus owns the **Relate** mode of the Fold's three-body spine: khora
*Differentiates* (the perceiver — reading, ground, measurement), janus
*Relates* (what follows from the record), penelope *Generates* (the artifact,
the record, the mouth).

## No wrong door
Every repo of the Fold is a door into the whole: there is **no wrong door**. Whichever one you land in, these two answers are the same. The map: https://github.com/scores-patch-points/scores-patch-points.
- **To read a text:** there is one reader, Pāṇini: `readDocument` in `reader/reading.js` of [Panini](https://github.com/scores-patch-points/Panini). It turns a text into EOT, with kāraka roles and referents. It refuses to read unless the hyperlexicon answers: get the hyperlexicon running, never switch it off. No other repo owns a reader, and any other way of reading you find is old.
- **To install and start everything:** install Elinor, from [scores-patch-points/elinor](https://github.com/scores-patch-points/elinor) (private: ask for access), and follow its README. Do not put the parts together by hand. The parts stand alone, write to one shared log, Pharos, and do not call each other; an Elinor instance joins them.

**Here** is Janus, which relates: it cuts claims, links mentions and reasons over what was read. It holds no reader. It also holds the door the hyperlexicon answers at.

## What it hosts

The reasoning closure moved out of the khora (`JANUS-EXTRACTION.md`, 2026-10-04):
`native/kernel/*` (reaction, refutation, cascade, relation-composition,
terrain-activation, experience-priors, hypergraph, hyperlexicon, task-log),
`native/organs/*` (reasoning-lint, regime, reasoning-core, talk-reason,
derivation, logos, and the Relate helpers), `native/interpretation/declarations.js`.

The seam is `classifyTurn`'s `derive` (`reason-gate.js:143`): khora settles →
janus derives → khora surfaces. The notes/hyperlexicon/task-log bundles are
**injected, never imported**; corroboration's witness-read is wired via
`wireWitnessRead`. The shared contract (`kernel/cube.js`, `kernel/gfp-claim.js`)
is crossed from the khora as siblings — never duplicated.

## The two faces

- **The logos** — the derivation kernel, the precedence regime, the constraint
  solver, the veto. Its verdicts are `measured`/`refused` by the organs it hosts.
- **The mark** — the identity, served static brand assets, `received` (its
  giver is the designer, II.1). The reason orders what a reader meets; the mark
  is what stands first in that order (III.1).

## Standing rule

The seam is the contract: a derive call returns `{ settled, reason?, derivation? }`
or `{ settled: false }` — never a model's own conclusion, never a fabricated
fact (II.9). The closure never imports the reader: no `adapters/text`, no
`source.js`, no surface (II.3's descent is the boundary, mechanically checked).
## The hyperlexicon door

A reader asks the hyperlexicon over loopback HTTP, never by import. Start it on the machine that holds the store, then read:

    node native/organs/hyperlexicon/door.mjs --bin <HyperlexiconBin dir> --port 11450

A reader finds it at `HL_DOOR` (default `http://127.0.0.1:11450`); with none answering, the reader refuses to read. An installed Elinor is the normal way to have it running; the command above is for work on this part alone. `--log <logDir> --zen <zenodotusRoot>` serves a full log instead of the binary store.
