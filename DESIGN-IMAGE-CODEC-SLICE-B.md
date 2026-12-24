# DESIGN — image codec, Slice B made concrete (a proposal for the owner and khora; nothing built here)

Answers DESIGN-MULTIMODAL-CODECS.md §5 for Slice B by grounding it in the perceivers we already hold: slate `cv/vision.swift` (Apple Vision) and Alhazen (document optics). Checked 2026-12-11 against the files named.

## 1. What exists (checked)
- **CORRECTION (2026-12-11, the real working branch `slate-gui-scene`, not GitHub main):** the geometry is already kept. The real perceiver is `cv/faces.swift` (a persistent Apple Vision server) + `lib/prepare.mjs` (`slate prepare`), which emit per-face **boxes and landmarks** (`{bbox:[x,y,w,h], landmarks:{leftEye,rightEye,nose,outerLips,faceContour}}`, pixel origin top-left), an accurate person **matte**, importance tiers per macroblock, and **face tracks as referents-by-continuity** (`{id, status:"witnessed", tracklets:[{boxes:[[frame,x,y,w,h]…]}]}`). `cv/vision.swift` is the OLD per-frame pass (faces as a count, OCR text joined) and no longer the thing to build on.
- The gap is therefore NOT "emit boxes" (done) but **"turn the boxes into the envelope"** — which this slice now provides as `slate/lib/region-eot.mjs` (see §5).
- slate `cv/mouth.swift`, `cv/sound.swift` — per-frame face landmarks and 303-class sound labels over time (the video/audio perceivers; not Slice B, same discipline).
- slate `lib/eot.mjs` — the envelope's text half already exists: `read` (Zenodotus → `toEot` → `meaning` of `{nodes, markers, arcs}`), `facts` (canonical tree; node ids and word order not in it), `compareEot` (default is OTHER; returns what changed link by link). Hardwired to language (`SLATE_EOT_READER`); knows nothing of surfaces.
- Alhazen `alhazen.js` — the document structure finder: `binarize` (grayscale+Otsu, light-bg gated), `valueFormat` (value reduced to format, content discarded), `readGridFromElements/Text` (rows by y, columns by header x), `inventTuples` (`{label,canonical,format,type}` + nesting), `structuralProposer` (proposes key/type/structure rules + kind). Already "reading is a hypothesis; propose, a person confirms" — a document-image codec in all but name and envelope.

## 2. The one decision, answered (§5 Q2)
**Generalize the envelope; do not fork.** `{nodes, markers, arcs}` is the envelope. An image node has `upos: "region"`, its `lemma` the canonical name, its `surface` an address (normalized pixel box) — never content. Arcs gain `giver`, `standing`, `null` fields (the text half adopts them empty; no break). One relation query runs over text and image records with the same code; a guard fails any organ that names a modality.

## 3. The relation vocabulary and its givers (§5 Q1)
| rel | giver | standing | control |
|---|---|---|---|
| `rendered-as` (textEOT ↔ region) | `apple:vision:ocr` (declares text at box) | given | swapped-box control F3 |
| `contains` | geometry (box enclosure) | candidate | shuffled boxes F1 |
| `adjacent-to` | geometry (gap) | candidate | shuffled boxes F1 |
| `aligned-with` | geometry (x/y centers; Alhazen rows/cols already do this) | candidate | shuffled boxes F1 |
| `precedes` (reading order) | writing-system direction (declared per codec) | given | — |
| `is-a` (classifier label) | `apple:vision:classifier` | **nomination only** (rule 12) | never a verdict; closed by EOT or a witness |

Geometry caveat: Vision's `boundingBox` origin is lower-left, normalized — the geometry giver must fix the axis convention before `aligned-with`/`precedes`, or "reading order" is silently inverted.

## 4. The standing discipline
A discovered relation beats a shuffled null before it is a `candidate`; a declared convention is `given` with its giver named; "a discovered structure never becomes given by being found." The classifier's `is-a` is the weak case — an external model's score, not a measured null — so it is a nomination that points, never a verdict.

## 5. Built: the region half of the envelope (`slate/lib/region-eot.mjs`, with `test/region-eot.test.mjs`)
The perceiver change was already done (faces.swift emits boxes+landmarks). The missing piece was the decode, and it is now a first slice:

- `frameToEot({width,height,faces})` → one meaning. Frame node + face nodes + landmark nodes (`upos:"region"`, `surface:{box}` — an address, never content); `contains` arcs are `given` (detector-declared); face↔face `adjacent-to` arcs are `candidate` with a measured `gap` and `null:"shuffled-boxes"`.
- `shuffledGaps(faces)` → the null itself: permute the boxes and re-measure, so adjacency is stated against a control, never a hand-set threshold.
- `tracksToEot(referents)` → one meaning over time: a track is a referent node (`lemma:"person"`, `status` feat); each sighting is an `instance-of` (given, continuity); successive sightings are `same-as` (candidate, `null:"geometry-jump"`).

The records are the text half's shape (`{nodes, markers, arcs}` with `key/lemma/upos/feats` and `from/to/rel`), so `lib/eot.mjs`'s `compareEot` runs over them as-is. `compareEot` compares the meaning layer, not surface boxes — a moved box with the same structure compares the same, exactly as the text half ignores word order.

**Typed gap, declared:** `lib/eot.mjs` (the text envelope) is on `main`; this branch (`slate-gui-scene`) holds the CV/prepare work. The full cross-graph `compareEot` interop test (text record vs region record in one graph) lands when the branches merge.

## 6. A record, concrete
```json
{
  "surface": { "file": "shot-004.png", "sha256": "…", "pixelBox": [0,0,1,1], "frameRange": null },
  "nodes": [
    { "key":"r1", "lemma":"face",        "upos":"region", "surface":{"box":[0.10,0.55,0.30,0.60]} },
    { "key":"r2", "lemma":"text-block",  "upos":"region", "surface":{"box":[0.45,0.10,0.50,0.18]} },
    { "key":"r3", "lemma":"cat",         "upos":"nomination", "feats":[{"name":"giver","value":"apple:vision:classifier"}] }
  ],
  "arcs": [
    { "from":"r1", "to":"r2", "rel":"adjacent-to", "giver":"geometry", "standing":"candidate", "null":"shuffled-boxes" },
    { "from":"textEot:…", "to":"r2", "rel":"rendered-as", "giver":"apple:vision:ocr", "standing":"given" },
    { "from":"r3", "to":"root", "rel":"is-a", "giver":"apple:vision:classifier", "standing":"nomination" }
  ]
}
```

## 7. Falsifiers (to pre-register, not run)
- **F1** geometry relations (`contains`/`adjacent-to`/`aligned-with`) on shuffled boxes score like the true layout → the relations are noise.
- **F2** OCR text through `codecFor` → EOT differs from a manual read of the same text → the text half is broken.
- **F3** `rendered-as` binding: swap two regions' OCR strings and the record is indistinguishable → the text-region binding is decoration.
- **F4** the mixed-graph query (text EOT + region EOT joined by `rendered-as`) on shuffled relations scores like the true one → interop is decoration.
- **F5** the classifier `is-a` label is consumed as a given/verdict anywhere above the codec → the standing discipline failed.
- **F6** the hand-set lines in `vision.swift` (`conf>0.25`, `prefix(6)`) decide a conclusion unmeasured → rule 13 violated; measure a cutoff against a null or declare them typed gaps.

## 8. Still open for the owner
- The region decode now lives in `slate/lib/region-eot.mjs` (beside the perceivers). If khora is the canonical codec home (`adapters/image/screen-read.js`), this slice is the thing to lift there — confirm the boundary before it accumulates.
- The OCR text half (`rendered-as`: text EOT ↔ region node) is not wired yet: `slate prepare` stores words/labels only when supplied, on-screen text is a typed gap of `prepare/1`. Route OCR text through `codecFor` as the next slice.
- Which giver names "reading order" for a mixed-direction document (Bidi vs per-codec direction).
- `frameToEot` and `tracksToEot` are separate meanings (one per frame, one over time); whether a single video meaning joins them (a `same-as` from a frame's face to a track's sighting) is the next step, and it reopens the identity question that `prepare/1` deliberately left closed.
