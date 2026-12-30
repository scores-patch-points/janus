# janus — the logos · the reasoner · the mark

*Janus (formerly part of eoreader7, extracted 2026-10-04). Two faces at one
door: the **reason** — what follows from the record — and the **mark** — what
stands first in that order. One repo, the threshold god.*

janus owns the **Relate** mode of the Fold's three-body spine: khora
*Differentiates* (the perceiver — ground, measurement; the reader is Panini), janus
*Relates* (what follows from the record), penelope *Generates* (the artifact,
the record, the mouth).

## No wrong door
This repo is one part of Elinor. No repo holds her, and no part runs alone as her.
- **To get, start or talk with her:** the hub, `scores-patch-points/elinor` (private). Follow its README. Do not put the parts together by hand.
- **To read a text:** the one reader, `readDocument` in `reader/reading.js` of [Panini](https://github.com/scores-patch-points/Panini). No dictionary, no read.
- **To add work:** [the map](https://github.com/scores-patch-points/scores-patch-points) says which repo. Parts never call each other: they write to the instance's one log, Pharos.

## Talking with Elinor
There is one way: `node chat.mjs` in an installed Elinor ([scores-patch-points/elinor](https://github.com/scores-patch-points/elinor)). No repo holds Elinor: she is the instance that joins the parts, and she is the hub of every capacity. Every saying goes through Khōra, Janus and Penelope by that instance's one Pharos log. A chat page found anywhere else (the-fold, foldchat, holodeck, Tekne's story page run by itself) is not her.

Here, Janus answers what was asked from what was said: `native/organs/follows.mjs` (a claim, by `proof-search.js`) and `native/organs/reckon.mjs` (a sum, by the engine handed in: math.js in `native/vendor/mathjs`). Both read the log and write `inference` entries to it for Penelope to weigh.

## What it hosts

The reasoning closure moved out of the khora (`JANUS-EXTRACTION.md`, 2026-10-04; that file is not on main):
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

A reader asks the hyperlexicon over loopback HTTP, never by import. The door is `native/organs/hyperlexicon/door.mjs`. In an Elinor instance the hub's `node start.mjs` starts it (`door` in `instance.config.json`, http://127.0.0.1:11460) and hands it to the reader as `HL_DOOR`. Do not start it by hand: that is a second dictionary.

What the hub runs:

    node native/organs/hyperlexicon/door.mjs --bin <store> --layer <today's words> --port <port>

A reader finds it at `HL_DOOR`; `http://127.0.0.1:11450` is only the reader's fallback when `HL_DOOR` is unset. With none answering, a read names the gap `hyperlexicon_unanswered`: start the instance, do not switch the hyperlexicon off. `--log <logDir> --zen <zenodotusRoot>` serves a full log instead of the binary store.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE): free for personal use, research, teaching, charities and public bodies; not for commercial use.

## Checking what she found in a string

`PHAROS_LIB=file:///…/pharos/lib/pharos.mjs node native/organs/signal-audit.mjs <log folder> [--json]` redoes every finding on the log (`janus.signal`) from its entry alone: the string, the order, the key, the rule. It calls none of the search. It says whether the key gives the reading, not whether the reading is true: for that the entry has the bits, the other guesses and, for short texts, the shuffled control.
