# TLDR — 0037_01_otel-sink-bash-command-attr

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Populate the Bash command text in the telemetry raw store — which has been empty
for every row ever collected — by reading it from the JSON-encoded `tool_parameters` attribute where
Claude Code actually puts it, and by adding the `OTEL_LOG_TOOL_DETAILS` key without which Claude Code
never sends it at all.

## What changes

- **Two independent defects, both required.** Fixing either alone leaves the field empty.
  - *Extraction:* `ptp-otel-sink.js:615` looked up four flat attributes (`command`, `tool.command`,
    `tool_input.command`, `bash.command`). **None exists.** The command is JSON-stringified inside
    the flat attribute `tool_parameters`, field `full_command` — one level in, unreachable by any
    flat key lookup.
  - *Emission:* Claude Code emits **no** tool-parameter attribute at all unless
    `OTEL_LOG_TOOL_DETAILS` is truthy. ptp's `setup` block never set it, so the text never reached
    the receiver in the first place.
- **Root cause established empirically, not inferred.** The emitter was located by grepping the
  shipped Claude Code 2.1.220 binary; the wire format was then captured live from a headless run
  against a throwaway OTLP dump server. A paired control run — identical but for that one variable —
  confirmed both attributes vanish without it.
- **A trap worth naming:** the payload's own `bash_command` field is the command's **first token**
  (`"git"`), not the command, and it collides by name with ptp's raw record field. Reading it would
  classify `cd . && git status` as `other`, and because the raw store is append-only the discarded
  text would be unrecoverable.
- New `jsonAttrField()` helper beside `firstDefined` — total by contract (try/catch,
  `isPlainObject`, non-empty-string guards), because telemetry writes may never fail a ptp command.
- Line 615 becomes an ordered four-source chain ending in the four legacy flat keys, so nothing that
  reads today can regress.
- `setup` grows an **eighth** key, justified on measured evidence exactly as the two exporter keys
  were, non-gating (the auto-start preamble's gate stays four), with its privacy scope stated
  wherever the block is enumerated.
- **Line 613 (`tool_name`) was checked and is correct** — it is a genuine flat attribute and
  populates today. That asymmetry is what localized the bug.
- Spec deltas **are** required: two normatively-specified behaviors change (the `tool_class` command
  source, and the enumerated `setup` key set). This is not a skippable internal bugfix.

## Surface area

**Files**
- `scripts/ptp-otel-sink.js` — modified — three behavioral sites: new `jsonAttrField` + export; the
  line-615 resolution chain; the eighth key in `setupPlan()`'s `desired`. Plus one stale-count
  comment correction inside `setupPlan` ("the seven managed keys" → eight).
- `skills/ptp-telemetry/SKILL.md` — modified — three sites: §10.4 mapping row; §13.2 retitled to
  eight keys, new table row, "why eight and not seven" and privacy-scope paragraphs; §13.3's merge
  semantics ("only those seven keys" → eight). §22.3's "exactly seven" is the Codex consent record
  and is deliberately left alone.
- `README.md` — modified — the `setup` walkthrough's "seven-key `env` block" and its "Seven, not
  five" parenthetical (it enumerates no keys individually).
- `openspec/changes/0037_01_otel-sink-bash-command-attr/specs/telemetry/spec.md` — added — two
  MODIFIED requirements.

**Classes / components**
- None.

**Methods / functions**
- `jsonAttrField(map, attrKey, fields) -> string | undefined` — added — reads one field out of a
  JSON-encoded OTLP attribute; returns `undefined` on every failure and never throws.
- `projectSource` — modified — one local binding (`command`) changes its source. Everything
  downstream (`retainCommand`, `deriveToolClass`, the `Bash` scoping, the raw projection) is
  untouched.
- `setupPlan` — modified — one entry added to `desired`. No writer change.

**Models / data**
- No schema change. `spans.csv` stays exactly 26 columns; `bash_command` remains raw-only as
  `{ text, truncated }`. New rows carry a populated `text` and a real `tool_class`.

## What it deliberately does not do

Backfill the ~3,900 existing raw records (out of scope by instruction, forbidden by the append-only
rule, and impossible anyway — the source text was never captured, so old rows keep an empty command
and `other` forever). Add a `status` preflight line for the new key (the status requirement
enumerates its reported set exactly once by design; recorded as a follow-up). Add a CSV column,
change the 512-char limit, change the `git` → `build_test` → `search` ordering, touch the Codex path
(advisory A-4 stands), or introduce a test framework to a repo that has none.
