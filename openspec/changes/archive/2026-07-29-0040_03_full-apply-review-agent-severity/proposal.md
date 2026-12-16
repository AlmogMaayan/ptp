# Proposal — 0040_03_full-apply-review-agent-severity

## Why

`agents/ptp-review.md` — the reviewer subagent `/ptp:full-apply`'s workflow spawns per story —
restates the two-phase review loop **inline** instead of delegating to the shared `ptp-review-loop`
skill, so it did not inherit 0040_02's severity threshold. Without this slice the same change reviewed
through `/ptp:review-full` and through `/ptp:full` would converge on different finding sets, and a repo
configured with `review.minSeverity = critical` would still have every Low finding auto-fixed by the
workflow path.

## What Changes

- `agents/ptp-review.md` resolves `MIN_SEVERITY` from layered `review.minSeverity` config
  (`low` | `medium` | `high` | `critical`, default `low`) per the `ptp-review-loop` skill's
  *Resolution* section — once at the start of the run, held fixed, shared by both phases, exactly like
  the `MAX_ITERATIONS` bullet it sits beside.
- The agent's single "Filter" bullet becomes a two-part filter in 0040_02's mandatory order: the
  existing manual-check / tests-required drop first, then the severity partition. Confirm, fix, and the
  convergence check operate on in-scope findings only; below-threshold findings are reported but never
  confirmed, never edited, never added to the rejection carry-over, and never counted toward
  convergence.
- Severity ranks `Low < Medium < High < Critical`; a finding with an absent or unrecognized severity is
  treated as **in scope** (fail-safe), identical to 0040_02.
- Both phases apply the partition. A Codex reviewer is still asked to report at every severity — the
  partition is applied by the agent to what the reviewer returns, so below-threshold findings can be
  reported rather than never surfaced.
- The agent's returned JSON gains `minSeverity` (the effective resolved threshold, lowercase canonical)
  alongside `terminalState` / `superpowersFixes` / `codexFixes` / `openFindings` / `notes`, and its
  `notes` field carries a `Below threshold — not blocking convergence (minSeverity = …)` listing —
  rendering the literal word `None` when empty — so the workflow path keeps 0040_02's
  never-silently-drop guarantee.
- `workflows/ptp-full-apply.js` declares `minSeverity` in `REVIEW_SCHEMA` (optional, not in `required`)
  so the field survives the structured-output boundary, and `skills/ptp-full-apply/SKILL.md`'s
  per-story outcome table surfaces it beside `terminalState`, with the below-threshold `notes` line
  surfaced by the same never-silent rule the Codex mode-skip already uses.
- **Non-breaking.** The default `low` admits every severity, so an unconfigured repo's workflow reviews
  scope, confirm, fix, and converge exactly as today. The `terminalState` enum, the `BOTH_PHASES_DONE`
  convergence gate, and the halt semantics are unchanged. The two *additive* reporting surfaces — the
  always-emitted `minSeverity` field and the `None`-rendering below-threshold `notes` line — are new
  output on every run by design; they add information and change no decision.

## Context

Part of splitting "add a lowest-severity-to-fix config setting for plan and code reviews" into slices
0040_01_review-min-severity-config, 0040_02_review-loop-severity-threshold,
0040_03_full-apply-review-agent-severity, 0040_04_standalone-review-verdict-threshold. This slice
depends on 0040_01_review-min-severity-config and 0040_02_review-loop-severity-threshold.

Current state: `agents/ptp-review.md` names `MAX_ITERATIONS` as "resolved per the `ptp-review-loop`
skill's *Resolution* section" but restates every other loop mechanic in its own words — the Phase 1
Review / Filter / Carry-over / Confirm / Fix / Verify / Terminate bullet list and a near-duplicate
Phase 2 list. That inline restatement is why 0040_02's edit to `skills/ptp-review-loop/SKILL.md` did
not reach the workflow path. `workflows/ptp-full-apply.js` constrains the agent's return through
`REVIEW_SCHEMA` (lines 73-91) and gates the run on `review.terminalState !== 'BOTH_PHASES_DONE'`
(line 185); the human-readable three-bucket report and per-story outcome table are rendered by
`skills/ptp-full-apply/SKILL.md` (`## Terminal report`) from the `{ results, halted, total }` the
script returns.

## Goals

- A change reviewed through `/ptp:full-apply` and the same change reviewed through `/ptp:review-full`
  converge on the identical finding set for the same config — no path-dependent behavior.
- With `review.minSeverity = high`, the workflow reviewer confirms and fixes only High/Critical
  findings and reports the Medium/Low ones without editing them.
- With `review.minSeverity` unset, the workflow reviewer's *reviewing* behavior is indistinguishable from
  today — the same findings are confirmed, fixed, and counted, the same `terminalState` is returned, and
  the run gate and halt semantics are unchanged. Its *reporting* is deliberately not identical: the
  `minSeverity` field is emitted on every run (reading `low`) and the below-threshold `notes` listing
  renders `None`, which is the never-silently-drop guarantee, not a behavior change.
- A reader of a `/ptp:full-apply` terminal report can tell which threshold each story converged at.

## Non-goals

- Refactoring `agents/ptp-review.md` to delegate to `ptp-review-loop` rather than restate it (see
  *Alternatives considered*; a follow-up candidate, not this slice).
- Any edit to `skills/ptp-review-loop/SKILL.md`, the four `-loop` commands, or
  `codex-review-prd-loop.md` — 0040_02's completed territory.
- Any edit to `commands/config.md` or `skills/ptp-config/` — 0040_01's completed territory.
- Any edit to the standalone one-shot reviewers (`commands/review.md`, `commands/review-plan.md`,
  `skills/ptp-review-brainstorm/`, `skills/ptp-review-prd/`, the `codex-review*` commands) or the
  archive gates — 0040_04's territory.
- Any marker work. `kind = code` writes no review-convergence marker, unchanged.
- Any change to the `terminalState` enum, the convergence gate, the halt/resume contract, or the
  telemetry protocol.

## Alternatives considered

1. **Delegate to `ptp-review-loop` instead of restating it** (Option A in `brainstorm.md`). Removes the
   duplication permanently, but the inline restatement carries workflow-specific contracts the shared
   skill does not express — `kind = code`, the three workflow terminal states, the schema-constrained
   JSON return, no marker write, the telemetry run-id fallback. Delegation needs a translation layer
   that is new surface area of its own, on the one agent the entire `/ptp:full` pipeline gates on.
   Higher risk and far larger blast radius than a one-key threshold slice warrants.
   **Rejected — recorded as a follow-up.**
2. **Resolve the threshold in `workflows/ptp-full-apply.js` and inject it into the agent prompt**
   (Option C). Structurally impossible: the workflow sandbox exposes only `agent()`, `log()`, and
   `args` with no filesystem access — the documented reason the telemetry gate lives outside the script
   (`workflows/ptp-full-apply.js:30-39`). Routing it through the launching skill as an arg would create
   a second resolution path that could disagree with the agent's own, which is exactly the divergence
   this slice removes. **Rejected.**
3. **Add a `belowThreshold` integer to the returned schema** instead of putting the listing in `notes`.
   A bare count without finding text is the least useful half of 0040_02's contract, and the slice
   brief specifies adding `minSeverity` alongside the existing fields. **Rejected** — the count is
   subsumed by the `notes` listing, which carries severity labels and text.

## Design

**Resolution.** A new Preconditions bullet immediately after the `MAX_ITERATIONS` bullet, pointing at
the same normative source: read `review.minSeverity` from `~/.claude/ptp/config.json` then
`<repo>/.claude/ptp/config.json` (project overrides global key-by-key), accept only the four strings
`low` / `medium` / `high` / `critical` matched case-insensitively and canonicalized to lowercase, ignore
any layer that is missing, unparseable, key-less, or out-of-domain (leaving the prior valid value, and
ultimately `low`), never throw, never STOP. Resolved once, held fixed, one value shared by both phases —
so the two phases can never disagree about the threshold within a run.

**Partition.** The existing Phase 1 "Filter" bullet is retitled and split:

```
Filter (two parts, in this order)
  1. manual-check / tests-required drop   [existing wording, unchanged]
  2. severity partition                   [new]
```

The order is load-bearing and inherited from 0040_02: a pure "add a regression test" suggestion is
dropped by part 1 and so never reaches part 2, otherwise a Low test suggestion would be reported twice.
The Confirm, Fix, and Terminate bullets are qualified to in-scope findings; Terminate becomes "zero
confirmed **in-scope** findings → Phase 1 DONE". Phase 2 gets the same qualification, with its own fresh
below-threshold bucket (Phase 1's rejections already do not carry over; the below-threshold bucket is
likewise re-derived from each iteration's fresh review and never persisted).

**Bucket semantics** (verbatim from 0040_02 §5): below-threshold findings are never confirmed, never
fixed, never appended to the rejection carry-over (they are deprioritized, not judged not-a-defect),
never counted toward the convergence check, and re-derived per iteration.

**Return value.** `{ terminalState, superpowersFixes, codexFixes, openFindings, minSeverity, notes }`.
`minSeverity` is the lowercase canonical effective threshold. `openFindings` keeps its current meaning —
open **in-scope** findings — so the gate's arithmetic is unchanged; the below-threshold listing lives in
`notes`, the agent's established non-silent channel (the same one the Codex mode-skip uses today).

**Workflow surfaces.** `REVIEW_SCHEMA` gains `minSeverity: { type: 'string' }` as an optional property
(absent reads as `low`); `required` stays `['terminalState']` and the `terminalState` enum is untouched.
`skills/ptp-full-apply/SKILL.md`'s per-story outcome table gains the story's `minSeverity`, and its
never-silent `notes` rule is extended to cover the below-threshold line so a story that converged with
unfixed below-threshold findings never reads as "the reviewer found nothing".

## Risks & edge cases

- **A raised threshold silently weakens the run gate.** With `minSeverity = critical`, a story converges
  to `BOTH_PHASES_DONE` with unfixed High findings and `/ptp:full-apply` proceeds to the next story.
  Handled by making the threshold and the below-threshold listing mandatory output on every run
  (including at the default `low`, which renders `None`), surfaced per-story in the terminal report.
  The gate itself is deliberately unchanged — the user configured the floor.
- **Divergence between the two implementations of the loop.** The whole reason this slice exists.
  Mitigated by mirroring 0040_02 clause-for-clause and by having every added clause name
  `ptp-review-loop` as the normative source, so a future edit to one has a pointer to the other.
  Task 6's cross-read is the explicit check.
- **Structured-output field dropping.** A returned field absent from `REVIEW_SCHEMA` may not survive the
  boundary. Handled by declaring `minSeverity` in the schema in the same task that adds it to the
  agent's contract.
- **An older agent (or a resumed run) returns no `minSeverity`.** The field is optional and absence reads
  as `low`, matching 0040_02's marker convention; the report renders `low` rather than blank or crashing.
- **Unlabeled / unrecognized severity.** Fail-safe in scope, so a mislabeled Critical can never vanish.
- **Config edited mid-run.** Resolved once at run start and held; both phases use that value.
- **`codex.mode` skip interacts with the threshold.** Orthogonal — a mode-skipped review still returns
  `BOTH_PHASES_DONE` and now also reports the Phase 1 threshold and its below-threshold bucket.

## Impact

- Affected spec capability: `review-severity` (also targeted by 0040_04, with a disjoint requirement).
  The `review-loop` capability (0040_02) and `config` capability (0040_01) are **not** touched.
- Files: `agents/ptp-review.md` (modified), `workflows/ptp-full-apply.js` (modified),
  `skills/ptp-full-apply/SKILL.md` (modified).
- Backwards compatibility: fully backwards compatible. Default `low` reproduces today's behavior; the
  new JSON field is optional and absent-means-`low`.
- Telemetry: unaffected — no change to the run-id protocol, the ledger record, or the timing windows.
- Docs/migration: none beyond the three files above. No marker, no schema version bump.

## Success criteria

- `agents/ptp-review.md` resolves `MIN_SEVERITY` in Preconditions and applies the partition in both
  phases, with the manual-check drop stated before the severity partition.
- Its Return value section documents `minSeverity` and the `notes` below-threshold listing.
- `workflows/ptp-full-apply.js` `REVIEW_SCHEMA` contains `minSeverity`, `required` is still
  `['terminalState']`, and the `terminalState` enum is byte-identical to before.
- `skills/ptp-full-apply/SKILL.md`'s per-story outcome table lists `minSeverity`.
- A clause-by-clause read of `agents/ptp-review.md` against 0040_02's `design.md` §§2-3, 5 finds no
  behavioral difference in resolution, ordering, fail-safe direction, or bucket semantics.
- `git diff` touches exactly those three files — no `skills/ptp-review-loop/`, no `commands/*loop*.md`,
  no `commands/config.md`, no standalone reviewer or archive gate.
- `npx -y openspec validate 0040_03_full-apply-review-agent-severity --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0040_03_full-apply-review-agent-severity\brainstorm.md`
- `E:\git\AlmogMaayan\ptp\openspec\changes\0040_01_review-min-severity-config\` (config key contract)
- `E:\git\AlmogMaayan\ptp\openspec\changes\0040_02_review-loop-severity-threshold\design.md` (the
  partition, ordering, bucket semantics, and reporting contract mirrored here)
