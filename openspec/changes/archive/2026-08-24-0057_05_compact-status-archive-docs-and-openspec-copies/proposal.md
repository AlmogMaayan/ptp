# Roll the compact artifact contract into status, archive, docs, and the vendored OpenSpec copies

## Why

Slices 0057_02–04 define the compact artifact contract, rewrite the writers, and rewrite the readers
and review rubrics. The remaining consumers still encode the old contract: `/ptp:status` marks a
change's plan step **incomplete** when `design.md` is absent, `README.md` and `skills/ptp/SKILL.md`
still advertise `TLDR.md` as a `/ptp:plan` output, `/ptp:apply` and the two agents load the whole
artifact set regardless of phase, and the OpenSpec skill layer both triplicates its files by hand and
instructs its agents toward verbose output. Left alone, those surfaces would contradict the new
contract the moment 02–04 land.

## What Changes

- `/ptp:status` derives the plan row from `proposal.md` + `tasks.md` (+ `specs/` when required) and a
  passing strict validate; `design.md` becomes a disclosed-but-non-gating signal.
- The archive flow states explicitly that it gates only on tasks-complete, strict validation, and the
  review-clean confirmation — never on artifact presence — and that it rewrites no archived artifact.
- `/ptp:apply` and `agents/ptp-apply.md` load only what their phase needs: `tasks.md` and `specs/**`
  first, `design.md` only when present, `proposal.md` only when a task's intent is unclear.
  `agents/ptp-review.md` and `commands/plan-multiple.md` keep their existing artifact sets and only
  qualify `design.md` as read when present.
- `README.md` and `skills/ptp/SKILL.md` both stop listing `TLDR.md` and mark `design.md` conditional.
  `README.md` alone additionally names `skills/openspec-*/` as the single source of the vendored
  OpenSpec skills and the two sync commands — the umbrella skill carries no such section.
- New `scripts/sync-openspec-skills.js` regenerates `.claude/skills/openspec-*` and
  `.codex/skills/openspec-*` from `skills/openspec-*`, with a `--check` mode that fails on drift. The
  existing real drift in `openspec-apply-change` is resolved by regeneration.
- `openspec-propose` drops its verbose final summary and defers artifact content to the schema;
  `openspec-explore` becomes concise-by-default with diagrams only where they materially clarify;
  `openspec-apply-change` reads `contextFiles` selectively.

## Capabilities

- modified: `status` — the plan row's derivation no longer requires `design.md`.
- modified: `archive-and-deploy` — explicit artifact-shape tolerance and no-rewrite guarantee.
- modified: `plugin-docs` — README/umbrella-skill documentation of the compact plan output set and of
  the single-sourced OpenSpec skill copies.
- modified: `workflow-packaging` — the vendored OpenSpec skill copies are generated, not hand-edited.
- new: `openspec-skills` — the compact-output and selective-read contract for the three OpenSpec skills.

## Context

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into
slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema,
0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics,
0057_05_compact-status-archive-docs-and-openspec-copies,
0057_06_prompt-and-codex-payload-compaction,
0057_07_superpowers-migration-and-ptp-skill-contract,
0057_08_ptp-brainstorming-and-writing-plans-skills,
0057_09_ptp-tdd-and-systematic-debugging-skills,
0057_10_ptp-code-review-and-verification-skills,
0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice
depends on 0057_02_compact-artifact-contract-and-schema,
0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics.

## Goals

- No surface this slice owns expects, requires, or reports `TLDR.md`.
- A change with no `design.md` reads as plan-complete in `/ptp:status` and applies, reviews, and
  archives without a warning about a missing artifact.
- Exactly one editable copy of each OpenSpec skill exists, and a single command proves the
  distributed copies match it.
- `openspec-propose`, `openspec-explore`, and `openspec-apply-change` instruct toward compact output
  and selective reads.

## Non-goals

- Rewriting `commands/plan.md`, `commands/brainstorm*.md`, `commands/effort.md`,
  `commands/review-plan*.md`, `commands/codex-review-plan*.md`, or
  `skills/ptp-review-loop/SKILL.md` — those are 0057_03's and 0057_04's.
- Retiring the `TLDR.md` clause in `openspec/specs/run-at-model/spec.md`; that clause states
  `/ptp:plan`'s **writer** contract and belongs to 0057_03. Two active changes must not `MODIFIED`
  the same requirement.
- Rewriting `openspec/changes/archive/**`, `openspec/superseded/**`, or the historical TLDR mention in
  `openspec/specs/telemetry/spec.md`.
- Changing the OpenSpec artifact graph, the spec-delta grammar, the checkbox syntax, or any review
  loop's iteration/severity/terminal-state semantics.
- Forking `spec-driven` into a project-local schema — that is 0057_02's deliverable; this slice only
  stops the skills from fighting it.

## Alternatives considered

The two material choices — the vendored-copy mechanism (generator vs. symlinks vs. deletion vs.
banner) and where `design.md`'s conditionality lands in the status table (drop it from the derivation
vs. add a tenth row) — are recorded with their rejections in `brainstorm.md` and the chosen shape in
`design.md`.

## Design

See `design.md` for the generator's contract, the status plan-row derivation, and the cross-slice
ownership boundary that keeps this slice's edits disjoint from 0057_02–04's.

## Risks & edge cases

- **Duplicate spec deltas with a sibling slice.** Mitigated by the explicit non-goal above and by the
  TLDR sweep's allow-list, which names the out-of-scope surfaces instead of editing them.
- **Line-ending false positives.** `skills/openspec-*/SKILL.md` is CRLF in the working tree while the
  vendored copies are LF. The generator writes LF and compares CRLF-insensitively so a Windows
  checkout cannot report phantom drift.
- **A hand-edit of a vendored copy stays silent until `--check` runs.** Accepted; recorded in
  `design.md`.
- **Old changes carrying `TLDR.md` and a multi-line `effort.md`.** Readers stay tolerant: nothing in
  this slice adds a rejection of an artifact that merely exists.

## Impact

- `commands/status.md`, `commands/archive.md`, `commands/apply.md`, `commands/plan-multiple.md`
- `agents/ptp-apply.md`, `agents/ptp-review.md`
- `skills/ptp-archive-and-deploy/SKILL.md`
- `README.md`, `skills/ptp/SKILL.md`
- `skills/openspec-propose/SKILL.md`, `skills/openspec-explore/SKILL.md`,
  `skills/openspec-apply-change/SKILL.md`, and their regenerated `.claude/skills/` and
  `.codex/skills/` copies
- new `scripts/sync-openspec-skills.js`
- spec deltas: `status`, `archive-and-deploy`, `plugin-docs`, `workflow-packaging`, `openspec-skills`
- Compatibility: no change to the OpenSpec CLI invocation, the archive gates, the stage-record
  vocabulary, or any review loop's configuration.

## Success criteria

- `node scripts/sync-openspec-skills.js --check` exits 0 on a working tree whose vendored copies have
  been generated. (`/.claude/` and `/.codex/` are gitignored and untracked, so a fresh clone has no
  copies at all and the check reports them `missing` until the generator has been run once.)
- Hand-editing a vendored copy makes `--check` exit non-zero; re-running the generator restores 0. The
  same holds for a stray file, and for a whole target skill directory with no source.
- No `TLDR` occurrence remains under `README.md`, `skills/ptp/`, `commands/`, `agents/`,
  `.claude/skills/`, or `.codex/skills/` except the allow-listed 0057_03/0057_04 surfaces and the two
  archive **compatibility** statements this slice adds on purpose (`commands/archive.md` and
  `skills/ptp-archive-and-deploy/SKILL.md` must name `TLDR.md` to promise that an absent one never
  refuses an archive and a legacy one is never rewritten).
- `commands/status.md` and the `status` spec derive the plan row without `design.md`.
- `npx -y openspec validate 0057_05_compact-status-archive-docs-and-openspec-copies --strict` passes.

## Source

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into
slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema,
0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics,
0057_05_compact-status-archive-docs-and-openspec-copies,
0057_06_prompt-and-codex-payload-compaction,
0057_07_superpowers-migration-and-ptp-skill-contract,
0057_08_ptp-brainstorming-and-writing-plans-skills,
0057_09_ptp-tdd-and-systematic-debugging-skills,
0057_10_ptp-code-review-and-verification-skills,
0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice
depends on 0057_02_compact-artifact-contract-and-schema,
0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics.

Primary analysis sections: *Prompt and skill changes* > primary command surfaces
(`commands/status.md`, `archive*.md`, README); *OpenSpec integration* (vendored copies,
`openspec-propose`, `openspec-explore`, `openspec-apply-change`); *Migration and compatibility*
(reader tolerance, archive compatibility, no archive rewrite).
