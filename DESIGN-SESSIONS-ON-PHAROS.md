# DESIGN — opencode sessions as folds of a shared, partially-replicable pharos

Makes "every node that logs into the same account can see all the sessions and perform work" true by folding sessions into the one shared log, where *shared* means what the owner said: **a pharos can be shared and duplicated in parts or whole.** Checked 2026-12-11 against the files named.

## 0. The requirement, restated in pharos terms
- **See all sessions** = `fold` the merged pharos and list its session entries.
- **Perform work** = weave a claim, take over a stale one, weave a release — the claim/release machinery already exists in foldcode (`session/store.ts`: `claim`, `release`, `listSuspended`, `releaseChildClaims`); today it is durable *locally* only.
- **Same account** = the pharos `writer` (`h.by`) plus the frame's `writer`/`epoch` — the account is the identity that holds a partial or whole copy.

## 1. What pharos already gives (checked, `lib/pharos.mjs`)
- `weave(h, input)` — append an entry; **content-addressed** (`entryId`), so re-weaving identical content returns the existing entry (idempotent).
- `merge(hA, hB)` — "union of B into A … grow-only, so **idempotent, commutative and associative on the set of entries**." That is *exactly* "duplicated in parts or whole": any two partial logs merge to the same log, in any order, whether either is whole or a fragment.
- `frame(h)` / open `{frame:false}` — a framed log names itself (writer, epoch, assumed entries); an unframed one is "a merge target only until a frame arrives." Partial = merge target; whole = framed.
- `watch(h, opts, fn)` — replay from `'beginning'` or a set of seen ids; fs.watch + poll. The sync primitive for a node that comes online and needs to catch up.
- `fold`, `retract`, `heads`, `current`, `recent`, `status` — the read/projection surface a node lists sessions from.

## 2. The mapping: an opencode session as pharos entries
The local SQLite (`session_v2` …) stays as the **fast local index** — a materialized fold, exactly "every database is a fold of it." The pharos is the durable shared truth; the index is rebuilt from it.

| opencode thing | cell | kind | addr | body |
|---|---|---|---|---|
| the log itself | — | `frame` | — | `{name, writer, epoch, assumed}` |
| a session | SEG·Figure | `session` | `ses:<id>` | `{id, directory, project, title, parent, fork, created}` |
| a turn / message | SEG·Figure | `message` | `ses:<id>#<msgid>` | the message parts (text / tool-call / tool-result) |
| a claim ("node A is running turn T") | REC·Figure (provisional — the owner names the op) | `claim` | `ses:<id>#<turn>` | `{node, epoch, at}` |
| a release / retract | NUL·Figure (forced — BOOT `retract`) | `retract` | `of` the claim id(s) | — |

`of:` links messages to their session (and tool-results to their calls) the way `frame.assumed` links assumed entries, so a partial log can be honest about what it has and what it assumes.

## 3. Replication: partial and whole, over `merge`
- A node holds whatever slice of the pharos it needs (one project's sessions, or all). It is not required to hold the whole.
- **Pull:** `merge(local, remote)` — catch up. **Push:** `merge(remote, local)` — publish what I did.
- Because `merge` is commutative/associative/idempotent, offline work converges: two nodes edit different sessions in parallel, then merge, and neither clobbers the other. A same-address conflict is a *conflict* in the fold's sense (`fold` reports it), never a silent overwrite.
- Transport is **not** specified by pharos (it is a filesystem log). The fold already has the no-record relay (`holodeck-proxy`) and the door; a pharos delta (a set of entry records + blobs) rides one of those, no record on the relay.

## 4. "Perform work": the claim as a weave (proven by the §6 harness)
- To run turn T of session S, a node **weaves** `claim {node, epoch, at}` at `ses:<id>#<turn>` and runs. It is a write-ahead intent, visible to every node after their next merge.
- A takeover **of-links to the claim it supersedes** (`of: [prior claim id]`). The holder is pharos-native `heads(addr, cell)` — the live entry no other live entry descends from — so a chained takeover serializes with no extra machinery. A node that never merged the prior claim (partitioned) weaves a rival instead; `fold` then reports a **conflict**, and epoch is the tiebreak. The conflict is visible, never silent.
- **Release is chain-aware, not destructive.** Retracting the head reverts to the previous claimant (it still stands, never retracted); freeing the turn needs the whole chain retracted. Both proven in the harness: retract head → heads reverts; retract all → heads empty.
- A crashed node leaves its claim; the epoch/lease makes it overtakable, never a deadlock — the same stale-claim takeover `listSuspended` already models, now shared instead of local.
- Falsifiers: **F1** two nodes run the same turn after a merge (the claim did not serialize — either a missed merge or an epoch that did not advance); **F2** a node lists a session it does not hold the entries for and claims it anyway (a partial log read as a whole — must report `assumed`, not pretend).

## 5. What is NOT built yet (typed gaps / open for the owner)
- **The cell/kind vocabulary is a proposal, not a decision.** pharos's 27 cells are data in `cells.json`; sessions must be declared at real cells, and a kind must use the cell it was declared at (pharos enforces this).
- **The account → pharos binding.** "Log in" must resolve to a pharos (a frame's writer/epoch), and there is no such binding today: foldcode's `account` table is oauth tokens only. Name how a login names its pharos.
- **The sync transport.** `merge` needs something to carry it. Whether that is the door, a `holodeck-proxy` route, or git is the next decision; pharos deliberately leaves it out.
- **Local index rebuild.** Which SQLite rows are rebuilt from the fold on startup, and which (the in-flight claim) are written back out — the boundary between "fast index" and "shared truth."

## 6. First slice — BUILT and green (2026-12-11)
`sessions-pharos-slice6.mjs` (beside this doc), `node --test`, against the real pharos lib. 3/3 pass:
1. Weave a session + two messages; `fold` lists it — "see all sessions," one node.
2. Merge a partial second log in, **both orders**, same fold (set-equal entry ids, no conflicts) — "duplicated in parts or whole," proven by commutativity.
3. Claim on A → merge → B's `heads` = A; B of-chains a newer-epoch claim → merge → both `heads` = B (takeover serialized); retract head → heads reverts to A (chain-aware release); retract all → heads empty (turn free).
No transport, no account binding; the fold-side semantics are proven before anything crosses a wire.
