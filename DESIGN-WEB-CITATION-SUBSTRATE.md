# DESIGN — a web citation substrate for browse (a proposal; nothing here is built)

Gives opencode's browse a citation discipline instead of raw snapshots, by wiring the two things that already exist and are already plate-agnostic: **holodeck-proxy** (the no-record fetch/search relay) and **slate's holo** (byte-address extract / reopen / verify over an immutable plate). Checked 2026-12-11 against the files named.

## 0. The one fact this rests on
slate's `holo extract` (lib/holo.mjs) is **modality-agnostic**: it runs surf+fold over per-segment relevance on *any* segmented text plate (`plate.utf8`, immutable bytes), and returns prose whose every sentence is a lossless diff over those bytes (lib/paraphrase.mjs: copy/drop/ins pieces with byte offsets and named rules), carrying a `ref` (a plate address `#b0-b1`), re-openable (`holo reopen`) and re-derivable (`holo verify`). It does not care that the plate came from a transcript. So web surfing becomes: **produce a web plate, and holo already does the citation.**

## 1. The chain
```
/search (lead)  ->  /raw (fetch)  ->  sidecar  ->  plate  ->  read (khora, no model)  ->  holo extract -> cite/verify
```
- **`/search`** returns `{url, title, snippet}` — a *lead*, not a record (a snippet is a summary with no byte address).
- **`/raw`** returns the page bytes. It already forwards `content-type / content-length / etag / last-modified / cache-control`, and stores nothing.
- **sidecar** (local, slate-style lib/provenance.mjs): url, final url, redirect chain, fetched-at, etag, last-modified, sha256, content-type — each field with a `basis`, so inference is never passed off as record.
- **plate** (local): the page's extracted main text, segmented, sha256'd — the byte-addressed record. The raw HTML stays as the *source* (the media file's analog); the plate is the readable text (the transcript's analog).
- **read**: the plate through the text codec (khora) → EOT, exactly as a transcript is read. No frontier model.
- **holo extract** (local, no model): `slate holo extract "<question>"` over the web plate → prose with `ref`, `pieces`, `groundedOn`; `holo reopen` expands an address; `holo verify` proves the extract is intact.

## 2. The contract change to `/raw` (still no-record)
`/raw` must return, beside the body, three fields it already has and currently drops:
- `finalUrl` — the URL after redirects (the record's address, not the asked one);
- `redirects` — the chain (`[]` when none);
- `fetchedAt` — the timestamp;
- `sha256` — of the body as returned.
All are computed in-flight and never stored, so the "stores nothing, writes no logs" property is unchanged. The sidecar ingests these locally; the proxy keeps no record.

## 3. The web plate and the cut-guard
- A **web plate** is the page's main text, one segment per block, in the plate format slate already loads (offsets + lengths), sha256'd. The **source** (HTML, or the `/raw` body) is kept full and referenced by the plate's provenance — the same rule as slate: keep the full source and record the range, never a trimmed copy.
- The browser plugin's `snapshot` is a *trimmed copy by construction* (re-rendered DOM text). It is replaced by: `/raw` → plate → `holo extract` → addressed spans. The model receives `ref`s, not re-rendered text.
- `screenshot` maps to the region-EOT codec (`slate/lib/region-eot.mjs`): regions + OCR-through-`codecFor`, addressed into the pixel box — never pixels to a frontier vision model.
- `evaluate` / `click` / `fill` are **actions**, not reads: they stay raw browser and are not part of the citation substrate.

## 4. Standing
| what | standing | basis |
|---|---|---|
| `/search` snippet | nomination (a lead) | "search-engine snippet" |
| `/raw` body | the source (full bytes) | "fetched, sha256" |
| plate segment | the record | "extracted from source at range R" |
| holo prose + `ref` | grounded, byte-addressed | "plate #b0-b1" |

A search snippet never becomes a record by being quoted; it only points at a URL to fetch and plate.

## 5. Falsifiers (to pre-register, not run)
- **F1** a `holo verify` on web prose passes after the plate is re-fetched and *changed* (the plate sha256 pin failed to catch it).
- **F2** `reopen(ref)` returns bytes that do not match what the model wrote from (the citation is decoration).
- **F3** the model quotes a search snippet as a world fact (standing discipline failed — a lead read as a record).
- **F4** the extracted plate text does not reproduce the `/raw` body at its source range (the extraction is lossy and un-reversed — "main text" is a claim, not a byte copy).
- **F5** `snapshot` is still offered to the model anywhere a plate+`ref` could have been (the trimmed-copy path still leaks).

## 6. Typed gaps / open for the owner
- **The main-text extractor.** holodeck-proxy's `textOf(html)` (parse.js) is regex, built for search snippets, not for faithful main-text extraction with source ranges. A proper extractor (readability-class, with byte ranges back into the HTML) is the one genuinely new component; it must reverse F4. Who owns it: holodeck-proxy, khora, or a new satellite?
- **Where the plate lives.** slate's holo reads plates under `.slate/contents/`; web plates must live where foldbase can address them (the "opencode native to foldbase" home), not inside a media library. Confirm the store before wiring.
- **Re-fetch semantics.** A plate is immutable once fetched; a later `holo verify` re-opens the *stored* plate, not a live re-fetch (F1 depends on this). Name the pin (url + fetched-at + sha256) as the identity.
- **Segmentation.** Paragraphs vs sentences as plate segments changes what `holo extract` can re-join; slate joins contiguous transcript segments into one passage. Choose the segment unit before the first extract.

## 7. What already exists and is reused unchanged
- `slate/lib/holo.mjs` (extract / reopen / verify), `lib/paraphrase.mjs` (lossless pieces), `lib/provenance.mjs` (basis-carrying fields) — the citation substrate, plate-agnostic.
- `holodeck-proxy` `/raw` + `/search` — the no-record fetch/search layer, needing only the four provenance fields (no storage change).
- `slate/lib/region-eot.mjs` — the screenshot path (built in the previous slice).
- khora's text codec — the read path, unchanged.

## 8. The action/read split (the privacy boundary, written down)
Browse is two different things, and only one of them can be made no-record.

- **READ** (fetch, snapshot, screenshot, network capture) — observable only by whom we choose. Route it through the no-record relay → plate → `holo` refs. The frontier model reads byte-addressed spans, never raw browsing. Static content never touches a live browser at all.
- **ACT** (click, fill, submit, login, evaluate) — a live session is *witnessed by the target site by definition*: the action runs on their server, and nothing we do makes that unobservable. The only thing we control is **who the witness is**. Route through the tunnel / no-record relay so the site sees a relay address, not the operator.

The rule:
1. A read never runs in the live browser if the no-record `/raw` path can serve it.
2. A capture (snapshot/screenshot) is plated and cited, never handed raw to the model.
3. An action is tunneled; the site sees a relay, and the activity's only record is the local plate we chose to keep.
4. No logs, no record, on any hop — "stores nothing" extends from the proxy to the browser session.

Falsifiers (continue §5): **F6** the live browser is used for a read that `/raw` could have served (the read path leaks); **F7** a capture reaches the model as raw bytes instead of a plate ref.

## 9. Done so far (2026-12-11)
- `holodeck-proxy /raw` now returns `x-final-url`, `x-fetched-at`, `x-redirected` (+ `access-control-expose-headers`), computed in-flight, storage unchanged; tests green (33 pass). Needs a `wrangler deploy` to take effect — not run here. The redirect *chain* (not just the final URL and the flag) and `sha256` remain gaps: the chain needs manual redirect-following, and `sha256` is computed by the sidecar ingester from the bytes it already buffers to plate.
