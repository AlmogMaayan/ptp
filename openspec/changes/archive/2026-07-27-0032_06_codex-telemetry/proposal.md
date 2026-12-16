# Proposal — 0032_06_codex-telemetry

## Decision resolution

`0032_05_codex-telemetry-scope-spike`'s decision record — read at its canonical path
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` — selects **outcome 1, the
repository-scoped mechanism**, so **shape R is the live shape** and every clause describing the
unselected coarse shape has been removed from this proposal, `design.md`, `TLDR.md`, `tasks.md`, and the
spec deltas. The Codex CLI version the record pinned (`codex-cli 0.145.0`) matches the installed version.
`brainstorm.md` and `effort.md` are historical and are left untouched.

**✅ BP-1 satisfied — stopped at task 1.6, then resumed at task 2.1.** The record establishes the record-level
origin discriminator `service.name = codex_exec` by paired comparison against a real Claude-originated
record, but records it as **not recoverable from the persisted raw record**: `projectSource` writes only
the 26 projected fields plus `bash_command` and `raw_span_name`, so the discriminator is read and dropped.
The record escalates that as **BP-1, a blocking prerequisite**, and states imperatively that this change
SHALL stop and report before implementing the routing that depends on it, SHALL NOT file it as an
out-of-scope note, SHALL NOT route on the configuration path or the span-name catalogue instead, and SHALL
NOT re-select the coarse outcome to work around it. Persisting the discriminator is a change to the
baseline raw record requiring separate authorization and is not authored here. The first apply run
therefore stopped after task group 1 — reading the record, the version check, the artifact re-fit, the
transcriptions, and the escalation classification — exactly as the record demanded.

The separately authorized baseline change **`0032_07_raw-record-service-name`** has since landed and
**satisfies BP-1**: `projectSource` now persists the OTel **resource** attribute `service.name` as a
third raw-only `extras` field, `service_name`, on every raw record of both signals, read from the
resource scope so a record-level attribute of the same name cannot shadow it
(`openspec/changes/0032_07_raw-record-service-name/bp1-satisfied.md`). The discriminator is therefore
recoverable from the persisted raw record, sections 2–9 resumed at task 2.1, and section 3 routes by it.
This change **adds no field of its own** — it only reads the one `0032_07` persisted — and honors that
change's absent-key reader rule: a raw line predating it carries no `service_name` key, which means
*carrying no discriminator*, never a malformed entry. `tasks.md` carries the full escalation table.

## Why

After `0032_02_otel-sink-and-csv`, every Claude tier's time splits into LLM versus tool time while
`codex exec` — a large share of review time under the default `codex.mode=auto` — remains one opaque
block. This slice closes that at the fidelity `0032_05_codex-telemetry-scope-spike`'s recorded decision
supports, without ever writing the user-global Codex configuration whose per-repository conflict blocked
the predecessor.

## What Changes

- Implement exactly the shape `0032_05_codex-telemetry-scope-spike`'s decision record selected — the
  repository-scoped mechanism — after a first task group that reads that record and re-fits this change's
  artifacts to it.
- Extend `/ptp:telemetry setup` with a second, separately-consented Codex OTel configuration step written
  to the repository-scoped target the decision selected, carrying the store's existing
  `x-ptp-store-token` credential reused and never re-minted or printed, via managed-key replacement that
  preserves every other key including keys inside the block, refusing rather than overwriting an
  unparseable file and creating an absent file only on confirmation. A per-invocation mechanism that merely
  *names* a repository-scoped file ptp writes is implemented the same way, with those rules binding to that
  file. A mechanism with **no** Codex configuration file of its own is still implemented, with `setup`
  recording the consent in a repository-scoped ptp telemetry-consent record under `<telemetry.root>` that
  the `codex exec` construction and `status` both read — a record that governs only whether telemetry
  wiring is appended, never whether Codex runs, so `codex.mode` remains the sole run authority.
- Attribute `cli=codex` spans to their `cli=codex` ledger shell-out run by the mechanism the decision
  selected, routed by the **record-level Codex-origin discriminator** it established against a real
  Claude-originated record — never by the configuration path, the span-name catalogue, or the absence of a
  Claude match — decided at trace-group scope, with `agent_role` always taken from the ledger run; and
  extend the one existing source-to-column mapping table so Codex rows' `span_kind` separates LLM from
  tool time.
- Extend `/ptp:telemetry status` with a read-only Codex preflight that never invokes Codex and never
  prints a credential value.
- No user-global Codex configuration is ever written; `codex.mode` stays the only authority over whether
  Codex runs and no new ptp **run** gate is added — a telemetry-wiring opt-in such as the consent record
  under a no-configuration-file mechanism changes only the row set; telemetry never fails, blocks, or
  alters the terminal outcome of any ptp command; no schema is extended.
- Documentation (`README.md`, `commands/telemetry.md`) and the lockstep
  `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` version bump reflect the shipped shape.
- No breaking changes.

## Context

`0032_01_agent-telemetry-tracking` brackets every `codex exec` shell-out with a run-ledger record
carrying the epic, change id, command, phase, agent role, label, `run_id`, and the exact process window,
and fixes that record's fields. `0032_02_otel-sink-and-csv` adds the loopback receiver, the 26-column
span record, `spans.csv`, `/ptp:telemetry setup` and `status`, and the global `export` — all scoped **per
repository**, with a per-store `x-ptp-store-token` ingestion credential the receiver checks before
writing anything. `0032_04_telemetry-report` renders the result. The `codex exec` call sites live in
`skills/ptp-codex-mode/SKILL.md` (the read-only reviewer path and the canonical flag-append rule) and
`skills/ptp-run-at-model/SKILL.md` (the write-capable `main=codex` implementer path).

`codex exec` is the only ptp agent/model invocation that runs as a separately configured OS process, so
slice 2's session-level configuration never reaches it and slice 2's `session_id` join can never match
it. The deleted change `0032_03_codex-telemetry` proposed to bridge that with an `[otel]` block in
`~/.codex/config.toml` — a **user-global** file. One global file holds one endpoint and one credential,
so `setup` in repository B repoints repository A, and A's spans are then *accepted* by B's receiver on
B's own credential and either sit in B's `_unattributed/` or are attributed to a B run. Its plan review
capped out on that conflict, because its `tasks.md` §0 held the question open while its requirements
asserted the feature unconditionally.

That question is no longer open here. `0032_05_codex-telemetry-scope-spike` answered it empirically and
recorded the repository-scoped outcome, so this slice's implementation rests on a **recorded fact** rather
than an unanswered question.

## Goals

- The implementation matches the shape `0032_05_codex-telemetry-scope-spike`'s decision record selected,
  and the artifacts were re-fit to that shape before any implementation task ran.
- No Codex configuration is written to any user-global location, so no repository's Codex telemetry can be
  redirected into another repository's store.
- `codex.mode` remains the sole authority over whether Codex runs; a search of the configuration surface
  finds no telemetry-specific authority over whether Codex runs — a telemetry-wiring opt-in that only
  changes the row set not being one.
- No ptp command's terminal outcome changes because of telemetry, and no field is added to the baseline
  raw record or the ledger record.
- `/ptp:telemetry status` tells a user the state of Codex telemetry — configured with delivery unverified,
  or mismatched with the specific mismatch named — rather than leaving it silent.
- After the separately-consented setup step, a ptp review that runs Codex produces `spans.csv` rows with
  `cli=codex` whose `span_kind` separates the Codex reviewer's LLM time from its tool time.
- Those rows carry the correct `epic`, `change_id`, `command`, and `agent_role` from the ledger run
  identified by the decision's selected mechanism — `agent_role=codex` for the read-only reviewer and
  `main` for a `main=codex` implementer — and a Codex session that is not the one ptp launched produces no
  rows attributed to any ptp run.
- Declining the Codex consent leaves the target byte-identical while the Claude-side setup still
  completes.

## Non-goals

- **No re-litigating the configuration-scope question.** `0032_05_codex-telemetry-scope-spike` owns it,
  and its recorded outcome is the one binding answer.
- **No user-global Codex configuration**, for any reason.
- **No new Codex gate.** `skills/ptp-codex-mode/SKILL.md`'s three-mode resolution is reused verbatim.
- **No schema extension.** The baseline raw record and the ledger record are fixed; a need for a new
  field is escalated to a separately authorized change.
- **No report.** Aggregation, the `cli` breakdown, the data-quality footer, retention, and pruning are
  `0032_04_telemetry-report`.
- **No Claude-side changes.** `0032_02_otel-sink-and-csv` owns that path.
- **No second sink or second CSV.** Codex rows land in the same store, schema, and file.
- **No `codex mcp-server` support.** ptp does not use it and configures no telemetry for it.
- **No change to the canonical flag-append rule or the three resolver blocks in
  `skills/ptp-codex-mode/SKILL.md`**, beyond the invariant relaxation
  `0032_05_codex-telemetry-scope-spike`'s record explicitly decided and documented.

## Alternatives considered

**Planning-shape alternatives, now settled.** This slice was planned before the spike reported, so its
artifacts had to describe two outcomes; the alternatives of planning only the repository-scoped outcome,
of authoring this slice only after the spike completed, and of shipping the coarse surface regardless of
the decision were all considered and rejected at plan time. The recorded outcome has since resolved that
branch, and the first task group re-fit these artifacts to it. `brainstorm.md` preserves the full
reasoning.

**A separate Codex sink and a separate CSV, merged at report time** (carried over from the predecessor's
brainstorm). *Tradeoffs:* total isolation, so a Codex protocol quirk could not corrupt Claude rows.
Against it: two receiver lifecycles, two schemas to keep in step, and the merge becomes the report
slice's problem — reintroducing the "CSV as a post-processing artifact" posture the epic rejected. Blast
radius of the single-sink approach is low anyway, since a malformed body is rejected per-request by the
baseline receiver and cannot corrupt written rows. *Rejected.*

## Design

**The selector.** `0032_05_codex-telemetry-scope-spike`'s decision record is the single authoritative
input, read from `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` with the archived copy
under `openspec/changes/archive/` as a fallback — active path first, archived second, absent only when
neither exists. Task group 1 read it, recorded the live shape, and re-fit this change's artifacts —
proposal, design, TLDR, tasks, and spec deltas — to that shape before any implementation task ran.

**Escalations keep the record's label.** The record labels each escalation an **advisory consequence**
(note it and proceed) or a **blocking prerequisite** (stop and report before implementing the dependent
part), and states that obligation imperatively. This slice honors the label as given: a non-recoverable
Codex-origin discriminator, or an unresolved residual OTLP-encoding re-check against
`0032_02_otel-sink-and-csv`'s eventual branch, **stops** this change rather than being filed as a note;
missing token/cost fields are noted and the change proceeds. An unlabelled escalation is treated as
blocking, and an unmet prerequisite is never worked around by re-opening the configuration-scope question.

**Setup.** `/ptp:telemetry setup` gains a second, separately-consented step that renders the Codex OTel
configuration for the repository-scoped target the decision selected, as a diff, and writes it only on
explicit confirmation. The exact rendering is pinned once in `skills/ptp-telemetry/SKILL.md` and consumed
by the writer, the `status` parser, and the README example alike — a conceptual key list is not enough,
because the writing side and the reading side are separate contracts. The block carries the store's
existing `x-ptp-store-token` credential from `<telemetry.root>/.ptp-telemetry-credential`, reused rather
than re-minted and redacted in the diff: the baseline receiver rejects a credential-less batch outright,
so a block without it configures an exporter that is discarded on every batch. Writing is **managed-key
replacement** — the change enumerates the keys it owns, replaces exactly those, and preserves every other
key including unmanaged keys inside the same block; whole-block replacement would silently delete a
user's own settings. An unparseable file is refused without overwrite; an absent file (and any missing
parent directory) is created only on confirmation. The Codex step is gated on the **credential file
existing**, not on the Claude-side answer, since the baseline mints the credential once and reuses it.

**Attribution.** Records are routed to the Codex join by the **positive Codex-origin
discriminator** the decision recorded, never by "matches no Claude run" — a Claude session in this store
that never ran a ptp command also matches no run, and the negative predicate would hand its spans to
whichever Codex window overlapped them. Routing is decided at **trace-group scope** before either join,
so a per-record decision cannot split a trace; a group whose records disagree goes to `_unattributed/`
with the disagreement in `notes`. Attribution then follows the decision's selected mechanism: correlation
on the ledger run's existing `run_id` with the process window as a consistency check, or window
containment where the decision proved the configuration is scoped to ptp-launched invocations. Trace
grouping, missing-timestamp handling, the total ordering, and single-candidate resolution are inherited
from the baseline with the candidate set drawn from `cli=codex` windows. `agent_role` comes from the
ledger run and is never inferred from the span. `session_id` records Codex's own session identity as
received, never the shelling-out Claude session's, and is never joined on.

**Mapping and preflight.** The one existing source-to-column mapping table is extended with
the Codex span shapes the decision catalogued, so `span_kind` separates LLM from tool time, preserving
the baseline's unknown-name→`other` rule with the raw name retained. `/ptp:telemetry status` gains a
read-only preflight — is `codex` on `PATH`, is the configuration present, does its endpoint match the
resolved `telemetry.port`, does its credential match the store's — reported as a match verdict with
neither value printed, and scoped honestly as **configured; delivery not verified**, since all of it
reads `PATH` and a file and none of it observes a batch.

**Unconditional.** No user-global Codex configuration is written. No new ptp authority governing
**whether Codex runs** is added — a second such authority can disagree with the first, and the failure is
a report confidently showing zero Codex time when Codex ran fine. A telemetry-wiring consent — the user's
exporter block, or the consent record under a no-configuration-file mechanism — determines only whether
wiring is appended and never whether Codex runs, so it is not that authority. Telemetry never fails,
blocks, or alters the terminal outcome of any ptp command; the interactive `setup` write is the
baseline's existing carve-out and may non-fatally refuse, always leaving files intact. No field is added
to the baseline raw record or the ledger record. The `codex exec` command line changes only by the
invariant relaxation the decision record explicitly decided and documented.

## Risks & edge cases

- **A blocking prerequisite is silently downgraded to a note.** The record's escalation labels are
  imperative, and the cheap failure is a successor that records "not recoverable from the raw record — out
  of scope" and then implements the routing anyway on the negative predicate. Handling: task 1.6 splits
  the two labels explicitly, stops on a blocking prerequisite, treats an unlabelled escalation as
  blocking, and forbids answering an unmet prerequisite by re-opening the configuration-scope question.
- **The residual encoding re-check.** If `0032_02_otel-sink-and-csv`'s OTLP encoding decision was still
  unrecorded when the spike ran, the record would have carried the re-check forward as a blocking
  prerequisite. Handling: task 1.6a resolves it against the branch that slice ultimately recorded and stops
  on a mismatch or a still-unrecorded decision, rather than shipping an ingest path the receiver cannot
  parse.
- **The decision record is stale relative to the installed Codex CLI.** Handling: the record is
  version-pinned, so the re-fit task compares the pinned version against the installed one and reports a
  mismatch rather than proceeding on an answer about a different build. An installed version that cannot
  be obtained at all — `codex` absent, or the version query failing — is neither equality nor mismatch and
  stops the slice the same way, since an unchecked comparison is not a passed one.
- **A pre-existing configuration block.** Handling: diff against what is actually there,
  managed-key replacement only, refusal without overwrite on an unparseable file.
- **The store credential at rest in the repository.** Redacting the value in the diff protects
  the display, not the file — an inlined secret in a repository-scoped target can leave through source
  control or a copied tree. Handling: use the mechanism's credential indirection where it has one;
  otherwise require the target to be both ignored and untracked before an inline write — ignore rules do
  nothing for an already-tracked file — refuse a tracked target with remediation guidance rather than
  committing a secret, disclose the cleartext write in the consent text, and document the residual
  exposure rather than presenting redaction as the protection.
- **Port drift.** A `telemetry.port` change after setup leaves a stale endpoint and Codex spans
  vanish with no error. Handling: the `status` preflight compares the configured endpoint against the
  resolved port and reports the mismatch.
- **Credential rejection.** The receiver rejects a batch missing the store's credential without
  leaving even an unattributed record, so from outside it looks exactly like success. Handling: `setup`
  writes the credential, `status` reports the match verdict without printing either value, and the case
  is named as its own rung of the degradation ladder.
- **A foreign Codex session.** A developer's own Codex, or a concurrent ptp session's, overlaps
  a window. Handling: the decision's selected mechanism — invocation scoping or `run_id` correlation —
  excludes it; a group whose correlation and window disagree goes to `_unattributed/` with both recorded,
  and where correlation is unavailable a group contained by more than one window goes to
  `_unattributed/` with the competing `run_id`s rather than being awarded by an innermost-window
  tiebreak meant for nested windows of one session.
- **What a later `export` can recover.** Attribution tests `start_ts`, not arrival time, so a
  span whose start genuinely lies outside every window is **permanently** unattributed; only records
  missed because the *ledger* was unreadable at join time are re-resolved later. Handling: state both
  precisely rather than promising a recovery that cannot happen.
- **The mapping table cannot supply token or cost fields.** Handling: escalate per the decision
  record as a schema question for a separately authorized change; do not add a silent Codex exception to
  the baseline's LLM-row guarantee.
- **Scope creep into the report.** Handling: this slice populates `cli` and documents
  behavior; `0032_04_telemetry-report` renders.

## Impact

- **`openspec/specs/telemetry/spec.md`** — delta adds the decision-conditioned implementation
  requirement, the unconditional invariants, and the setup/attribution/mapping/preflight requirements.
- **`openspec/specs/codex-mode/spec.md`** — delta states that Codex telemetry adds no gate, reuses the
  three-mode resolution verbatim, and leaves the canonical flag-append rule and the three resolver blocks
  unchanged except for the relaxation the decision record explicitly decided.
- **`openspec/specs/plugin-docs/spec.md`** — delta: the README documents the shipped shape — the Codex
  setup walkthrough and degradation table.
- **Backwards compatibility:** preserved. Nothing changes unless the user consents to the configuration
  write.
- **Docs:** `README.md` and `commands/telemetry.md` updated to the shipped shape; lockstep
  plugin/marketplace version bump with a README version-history entry.
- **Migration:** none. A store containing only Claude rows gains Codex rows alongside them; the schema is
  unchanged.

## Success criteria

- The shipped implementation matches the shape recorded in
  `0032_05_codex-telemetry-scope-spike`'s decision record, and this change's artifacts name that shape.
- No Codex configuration exists at any user-global path as a result of this change.
- No new Codex ptp authority over whether Codex runs exists anywhere — in config, in any skill, or in
  any command, a telemetry-wiring opt-in not being one — and
  `codex.mode` alone governs whether Codex runs.
- No field was added to the baseline raw record or the ledger record, every escalation the decision
  carried remains escalated under the record's own label, and no escalation labelled a **blocking
  prerequisite** was shipped as an out-of-scope note — an unmet one stopped the change instead.
- `/ptp:telemetry status` reports the Codex state without invoking Codex and without printing any
  credential value.
- The Codex consent is separate, shows a diff, and leaves the target byte-identical when declined;
  unrelated keys survive the write including keys inside the managed block; an unparseable file is refused
  without overwrite; an absent file is created only on confirmation.
- A review that runs Codex produces `spans.csv` rows with `cli=codex` whose `span_kind` separates LLM from
  tool time, carrying the epic, change id, and command from the ledger run, with `agent_role=codex` for
  the reviewer and `main` for a `main=codex` implementer.
- A Codex session that is not the one ptp launched produces no rows attributed to any ptp run, and a
  record not carrying the record-level origin discriminator the decision established goes to
  `_unattributed/` even when a Codex window overlaps it in time and even when its span name matches the
  recorded catalogue — the catalogue being a `span_kind` mapping source, never an origin separator.
- With `codex.mode=off`, or `auto` with the CLI absent, no Codex rows exist and the absence is stated
  rather than silent.
- A constructed `codex exec` command line differs with telemetry on and off only by the relaxation the
  decision record explicitly decided, and by nothing else.
- `npx -y openspec validate 0032_06_codex-telemetry --strict` passes.

## Source

- Slice brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0032_06_codex-telemetry\brainstorm.md`
- Authoritative input: `0032_05_codex-telemetry-scope-spike`'s decision record (written by that slice
  into its own change folder).
- Preserved predecessor brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\brainstorms\0032_03_codex-telemetry-brainstorm.md`
- Epic brainstorm:
  `E:\git\AlmogMaayan\ptp\openspec\changes\0032_01_agent-telemetry-tracking\brainstorm.md`
- Contracts extended or relied on: `skills/ptp-telemetry/SKILL.md`, `skills/ptp-codex-mode/SKILL.md`,
  `skills/ptp-run-at-model/SKILL.md`, `commands/telemetry.md`.

Part of re-cutting `0032_03_codex-telemetry` (originally: Codex CLI OTel telemetry wiring for ptp's
epic-0032 agent-telemetry feature) after its plan review surfaced an unresolved config-scope conflict
with slice `0032_02_otel-sink-and-csv`'s per-repo store guarantees. Split into
`0032_05_codex-telemetry-scope-spike` and `0032_06_codex-telemetry`. This slice depends on
`0032_05_codex-telemetry-scope-spike`, as well as on `0032_01_agent-telemetry-tracking` and
`0032_02_otel-sink-and-csv`.
