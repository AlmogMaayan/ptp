# 0057_03_compact-plan-brainstorm-effort-writers

## Why

The recurring planning artifacts ptp writes total ~1.42M words because `commands/plan.md` mandates a
superset of OpenSpec's proposal, an always-present `design.md`, an always-present human-only `TLDR.md`,
and a multi-line `effort.md` whose consumers read only line 1. This slice changes the **writers** so new
artifacts are emitted in the compact contract, which is where the measured 75–85% artifact saving comes from.

## What Changes

- **BREAKING** `/ptp:plan` no longer writes `TLDR.md`, and no longer reads one as an input.
- **BREAKING** `design.md` becomes conditional — written only for non-obvious decisions, invariants,
  interfaces, or failure/migration behavior; a stale one is removed when the condition no longer holds.
- **BREAKING** `openspec/changes/<id>/effort.md` becomes exactly one line, `{model}.{effort}`. No blank
  line, no persisted justification, no `roles.main=codex` note.
- `/ptp:plan` emits `proposal.md`/`tasks.md` per the compact shapes owned by
  `0057_02_compact-artifact-contract-and-schema`, restating no shape of its own, and drops its ~40-line
  mirror of the effort rubric (`commands/effort.md` becomes the sole owner).
- `tasks.md` checkboxes become concise agent-executable actions that each carry their own automated
  verification; the no-manual-QA ban from `tasks-authoring` is preserved unweakened.
- `proposal.md > Success criteria` becomes a **conditional** section, written when the manual-verification
  relocation branch needs it, so no relocated intent is lost under the compact proposal shape.
- `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:brainstorm-full` (and `skills/ptp-brainstorm-full`)
  persist a **decision capsule** — decision, material alternatives, assumptions — instead of a full design
  document, with alternatives required only when a material design choice exists.
- Writers apply the contract's current-state-only in-place-replacement rule and run a compaction pass over
  artifacts they touch during a fix pass.
- `/ptp:plan` runs `0057_02`'s compactness linter after `openspec validate --strict` and after the last
  artifact (`effort.md`) is written, as a **reporting** check that never blocks, truncates, or aborts.

## Context

`commands/plan.md` step 3 mandates eleven `proposal.md` sections, an always-required `design.md`, an
always-required `TLDR.md` with a fixed four-entry `## Surface area` block, and step 5 writes a two-part
`effort.md`; the file additionally carries a full mirror of the apply rubric under *Model + effort rubric
for `/ptp:apply`*. `commands/brainstorm.md`, `commands/brainstorm-only.md` and
`skills/ptp-brainstorm-full/SKILL.md` all mandate "present 2–3 options with tradeoffs", which manufactures
alternatives when only one viable direction exists. `commands/effort.md` opens with an *Acknowledge the
active main agent* section that requires a durable `roles.main=codex` note inside `effort.md`, and its
steps 5–6 define the two-part block.

The gap is that every consumer already needs less than what is written: `ptp-run-at-model` and
`full-apply-review-target` parse only line 1 of `effort.md`; `skills/ptp-review-loop/SKILL.md` already
excludes `TLDR.md`, `brainstorm.md` and `effort.md` from the code-review contract set; and OpenSpec itself
already treats `design.md` as conditional. The writers are the only surface that still forces the surplus
into existence.

## Goals

- A newly planned change contains no `TLDR.md`, an `effort.md` of exactly one valid line, and a `design.md`
  only when it carries information no other artifact owns.
- Every requirement still maps to at least one task, and every task is agent-executable and automatically
  verifiable — the `tasks-authoring` guarantees survive the compaction unweakened.
- A brainstorm with one viable direction records that fact and its reason instead of two manufactured
  alternatives.
- `npx -y openspec validate <id> --strict` passes for artifacts written under the new contract.

## Non-goals

- Readers and review rubrics (`commands/apply.md`, `commands/review-plan*.md`,
  `commands/codex-review-plan*.md`, `skills/ptp-review-loop/`, `skills/ptp-review-brainstorm*/`) — `0057_04`.
- `/ptp:status`, archive, README, `skills/ptp/SKILL.md`, and the vendored OpenSpec skill copies — `0057_05`.
- General command/skill body compaction into thin front doors and Codex payload compaction — `0057_06`.
- Defining the compact shapes, the schema, or the linter itself — `0057_02`. This slice consumes them.
- PRD writers (`commands/prd.md`, `prd-authoring`) and `/ptp:analyze`.
- The `roles.main=codex` runtime invariant, which stays with `ptp-agent-roles`, `ptp-codex-mode` and
  `ptp-run-at-model`; none of those three skill files is edited here.
- **Proactively migrating** archived or existing changes. Nothing sweeps the repo rewriting old artifacts,
  and no archived change is touched at all. This is not a promise that an existing change folder is frozen:
  when a user deliberately re-runs `/ptp:plan` over one, the artifacts that run writes adopt the new
  contract — `proposal.md`/`tasks.md` in the compact shapes, `effort.md` overwritten to one line, and
  `design.md` rewritten or deleted per D3 — while `TLDR.md` is left untouched and unread.

## Alternatives considered

1. **Word limits on the existing contract.** Add "be concise" plus word caps and change nothing structural.
   Lower effort and fully reversible, but the mandated section lists and the review rubrics regenerate the
   prose; the analysis rates the saving at an unstable 20–40%. Rejected.
2. **One change covering writers and readers.** Fewer sequencing risks, but it breaks the epic's
   independently-shippable slicing and produces a single oversized review surface. Readers must tolerate
   both formats regardless, which is what makes a writer-only slice safe. Rejected.
3. **Restructure the writer commands into 100–300-word thin front doors now.** Larger saving, but it is
   `0057_06`'s scope and would collide with it. Rejected.
4. **Delete a stale `TLDR.md` when re-planning an existing change.** Rejected for `TLDR.md` (not an input to
   anything, and deletion strays into migration scope) but **accepted** for `design.md`, which is an
   implementation input and would otherwise leave obsolete truth beside current truth.

## Design

`commands/plan.md` step 3 loses the `TLDR.md` bullet and the eleven-section proposal list, replacing both
with a pointer to `0057_02`'s contract plus the writer-specific rules this slice owns: the conditional
`design.md` test, the conditional `## Success criteria` section, and the compact-checkbox rule for
`tasks.md`. Step 4 stays validation-only, step 5 writes the one-line `effort.md` and *then* runs the linter
over the now-complete artifact set, step 6's report drops the file inventory and the justification
paragraph, and the whole *Model + effort rubric for `/ptp:apply`* section is deleted so
`commands/effort.md` is the single owner.

`commands/brainstorm.md` steps 5–6, `commands/brainstorm-only.md` steps 4–5, and
`skills/ptp-brainstorm-full/SKILL.md` Phase A steps 3–4 collapse into one capsule instruction shared by all
three surfaces. `commands/brainstorm-full.md` carries no shape of its own and changes only where it
describes what Phase A persists.

`commands/effort.md` loses the *Acknowledge the active main agent* section (replaced by one sentence that
points at the three owning skills), and steps 5–6 become the one-line write. Fix mode keeps its two-part
ephemeral block — it persists no file, and its justification is the caller's only record of why a target was
chosen — but that block is now stated self-containedly instead of by reference to apply mode, which would
otherwise dangle.

`design.md` carries the full decision list, the interface note handed to `0057_02`/`0057_04`, and the
sequencing risks.

## Risks & edge cases

- **Sequencing window 03→04.** Until `0057_04` lands, `commands/review-plan.md` still grades compact
  artifacts against the old contract, in three places of unequal weight. Two are advisory: step 7's
  `effort.md` check (non-empty justification on lines 3+) explicitly caps at Medium and SHALL NOT block
  `/ptp:apply`, and the brainstorm rubrics merely push for two alternatives. The third is **not** advisory:
  step 2's `proposal.md` completeness check requires `Context`, `Goals`, `Non-goals`,
  `Alternatives considered`, `Design` and a resolving `Source`, and the rubric classifies a missing required
  section or a non-resolving `Source` as **High** — so every change planned in the window draws High
  artifact findings, and step 5's "ends with a verification task that maps to `Success criteria`" misreads a
  proposal whose `Success criteria` is conditionally absent. Those findings are false positives against the
  new contract, not defects in the planned change. `0057_04` already owns the fix (its `review-loop` delta
  makes a non-resolving `Source` non-blocking and drops the nine-section requirement), so the mitigation is
  **sequencing**: land `0057_04` before relying on `/ptp:review-plan` for changes planned under the compact
  contract. This is the one part of the window that degrades to failure rather than noise.
- **Identifier drift from `0057_02`.** The contract document path and linter invocation are resolved from
  `0057_02`'s delivered artifacts during apply rather than hardcoded from a guess.
- **Losing a relocated manual-verification intent.** Mitigated by the conditional `## Success criteria`
  section; the `tasks-authoring` delta states that the section is created when the relocation branch fires.
- **Reading the dropped `roles.main=codex` note as weakening the runtime invariant.** Mitigated by keeping a
  one-sentence pointer in `commands/effort.md` and editing none of the three owning skills.
- **A change with genuinely no non-obvious design.** `design.md` is absent; `/ptp:apply` and the reviewers
  must tolerate absence — which `0057_04` aligns and OpenSpec already permits.
- **Re-planning a change folder that already holds `TLDR.md`/`design.md`.** `TLDR.md` is left untouched and
  unread; `design.md` is rewritten to current truth, or deleted when the conditional test fails.
- **Linter unavailable or failing.** Reported and skipped; planning never aborts on it.
- **`skills/ptp/SKILL.md`'s output table stays stale** until `0057_05`. Accepted to avoid two slices editing
  the same documentation surface.

## Impact

- Specs: adds capability `compact-writers` (6 requirements); `tasks-authoring` gains 1 requirement and has
  2 modified; `effort-rubric` has 3 modified; `run-at-model` has 2 modified.
- Surfaces: `commands/plan.md`, `commands/brainstorm.md`, `commands/brainstorm-only.md`,
  `commands/brainstorm-full.md`, `commands/effort.md`, `skills/ptp-brainstorm-full/SKILL.md`.
- Backwards compatibility: writer-side only. No existing or archived change is migrated (a deliberate
  re-plan is the one way an old folder changes — see Non-goals); every consumer of `effort.md` already
  parses line 1; the code-review contract set already excludes `TLDR.md`, `brainstorm.md` and `effort.md`.
  Readers keep *running* unmodified, but `/ptp:review-plan` does not yet *grade* the compact shapes
  correctly — see the 03→04 sequencing risk below.
- Depends on `0057_01` (attribution/baseline) and `0057_02` (contract, schema, linter). `0057_04` closes the
  reader-side window opened here.

## Success criteria

- `commands/plan.md` contains no instruction to create `TLDR.md` and no copy of the effort decision table.
- A `/ptp:plan` run over a mechanical change produces no `TLDR.md`, no `design.md`, and an `effort.md` whose
  entire content is one `{model}.{effort}` line plus a trailing newline.
- `commands/effort.md` step 6 writes exactly that one-line file and the command persists no justification.
- Each brainstorm surface instructs the capsule shape and requires alternatives only for a material choice.
- `npx -y openspec validate 0057_03_compact-plan-brainstorm-effort-writers --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_03_compact-plan-brainstorm-effort-writers\brainstorm.md`
- Analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md`

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema.
