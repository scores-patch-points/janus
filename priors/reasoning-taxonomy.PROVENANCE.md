# reasoning-taxonomy.json — provenance (ReasoningTaxonomy@1, 2026-11-28)

What this is: a list of reasoning functions to test the fold against, anchored to an outside giver, with the house's archons stitched on as CANDIDATES.
Standing words are nomos.js's own: `given` needs a named giver that speaks; with a builder and a source but no giver, a prior is a `candidate`.

## Given (a thing that speaks; bytes hashed; headings parsed by `html.parser`, no model)
- 46 Stanford Encyclopedia of Philosophy entries (`givers[].url`, `pubinfo`, `sha256`, full `toc`): the first 12 (Defeasible Reasoning, Inductive Logic, Abduction,
  Analogy, Non-monotonic Logic, Logical Consequence, Formal Representations of Belief, Counterfactuals, Temporal Logic, Causal Models, Modal Logic, Epistemic Logic)
  and 34 more found by filtering the hashed SEP contents index for reasoning-type titles (1,873 entries, 156 reasoning-titled; the candidate list is
  not committed, it is rebuilt by the same filter): non-classical logics, probability and confirmation, decision and practical reason, argumentation,
  explanation, mechanical proof, vagueness, and special argument shapes. Fetched 2026-11-28 with `curl` through the session egress proxy after `plato.stanford.edu` and
  `en.wikipedia.org` were added to the environment "Nexus corpora" (the user approved the change on a card). Only titles, dates and section headings
  are kept here; the pages themselves are not committed.
- The SEP contents page (2,525 entries; sha256 in the file): it lists **no entry** on Wilber, integral theory or AQAL. So SEP is not Wilber's giver.
- Wikipedia, "Integral theory (Ken Wilber)": a SECONDARY giver for Wilber's five elements (Four quadrants, Levels or stages, Lines/streams/intelligences,
  States, Types) and Holons, as that page prints them. A primary Wilber text has NOT been fetched: typed gap.

## Received, not read (named by a search result; no bytes, no hash)
- Weston et al. 2015, bAbI (arXiv 1502.05698), 20 prerequisite toy tasks. Luo et al., LogiGLUE (arXiv 2310.00836), deductive/abductive/inductive.
  Neither list has been read; they are candidates for a second giver.

## Candidate (the stitch: a model's mapping, no giver)
- `rows[]`: 60 reasoning functions (31 first, then 29 from the SEP-index filter). Direction (deductive, defeasible, inductive, abductive, counterfactual) follows SEP's own split (Abduction §1.1,
  Logical Consequence §1). Each `sep` anchor is a verbatim heading, resolved by section number, checked by the test.
- `archons[]`: parsed mechanically from khora's README Handle table (96 handles, each with its verbatim one-liner and file). A row names the
  archons whose one-liner is the function, never the namesake's biography.
- `quadrants` / `lines`: where an archon's organ stands in Wilber's grid, read off its Handle-table line. 94 of 96 are placed; Brillat-Savarin and
  YadaYadaYada are left unplaced rather than forced. The `spiritual` line has no archon.
- `status` is evidence-based, as of janus bee09cb, khora bdc2d92, penelope 0fcec83 (2026-11-28, after running tests): TESTED = a function-level test I ran with a gold and a control (penelope `organs/derive-say.test.mjs`, `organs/function-battery.test.mjs`); OWN-TEST = the organ's own test exists and passed when run; UNTESTED-ORGAN = an organ exists and no test about it was found (an incidental import does not count); PARTIAL; GAP = no organ found. The first draft of this file said ORGAN for 18 rows from reading names; running the tests showed 7 of them have no test about them, and row I1 had the wrong organ (corrected).

## What would overturn it (falsifiers)
- A reasoning task that fits no row, or two rows no fixture can tell apart.
- An archon placed in a quadrant or named by a row whose own Handle-table line says something else.
- An SEP section that names a reasoning function no row covers (read `toc`).

## To promote a row to `given`
Name a giver for it (a person or standard that vouches for that mapping) in `provenance.giver`; nothing here promotes automatically.

## 2026-11-28, second pass ("make it all so")
Five new janus organs, each pure (no imports out, no reader, no model) with a test whose gold reaches the answer a different way: `formal-argumentation.js`, `many-valued.js`,
`bayes.js`, `decision.js`, `public-announcement.js`. They turn rows E1, P1, P2, I1, B2, T1 and E2 to TESTED. 23 further rows are anchored GAPs: the families
with no computable gold here (intuitionistic, relevance, substructural, fuzzy, dialetheism, pluralism, Dutch book, confirmation, practical reason, games, action,
informal logic, fallacies, dialogical, scientific explanation, mechanical proof, vagueness, non-deductive mathematics, legal precedent, phylogenetic inference,
diagrams, generalized quantifiers). They are listed so they are not forgotten, not because anything was built for them.
