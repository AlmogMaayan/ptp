# 0057_04_compact-readers-and-review-rubrics

## Context

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers.

The analysis names review as the reason compaction cannot hold on its own ("Reviews reward prose
completeness"): the artifact rubric requires nine `proposal.md` sections, pressures authors toward at
least two alternatives, demands `effort.md` justification and `TLDR.md` consistency, and asks for
happy/unhappy-path prose the spec scenarios already carry. Compact artifacts written by 0057_03 would
be graded as thin and the fixing loops would grow them back.

## Goals

- Rewrite the artifact-review rubric around semantic sufficiency: an exhaustive list of eight
  conditions that may block, and an explicit list of six pressures that may no longer be required.
- Apply that one rubric in every artifact-review reader: `commands/review-plan.md`,
  `commands/review-plan-loop.md`, `commands/review-plan-full.md`, `commands/codex-review-plan.md`,
  `commands/codex-review-plan-loop.md`, and the `artifact` dispatch bullets in
  `skills/ptp-review-loop/SKILL.md`.
- Retarget `skills/ptp-review-brainstorm/SKILL.md` — which reviews a brainstorm, not a change's
  planning artifacts — onto its own semantic-sufficiency rubric *aligned with* the artifact rubric
  (same principle, brainstorm-specific conditions), not onto the eight artifact blocking conditions.
- Run the deterministic compactness lint before the model review pass and return every finding of an
  iteration in one structured pass.
- Keep readers tolerant of legacy changes carrying `TLDR.md`, a multi-line `effort.md`, and a
  mandatory `design.md`.

## Non-goals

- The writer side (`commands/plan.md`, `brainstorm*.md`, `effort.md`) — that is 0057_03.
- `commands/status.md`, the archive commands, README, and the vendored OpenSpec skill copies — 0057_05.
- Defining the compact artifact contract or the compactness linter itself — 0057_02.
- Compacting the closed-book Codex payload structure — 0057_06.
- Any change to `review.maxIterations`, `review.minSeverity`, phase gates, terminal states,
  `stages/<kind>.json`, fingerprints, rejection carry-over, or confirmation-before-fix.

## Alternatives considered

- **Soften the wording, keep the checklists.** Rejected: the enumerated section list is the pressure;
  softened adjectives around it do not remove it, and the analysis predicts the prose returns.
- **Move the whole rubric into a deterministic script.** Rejected for this slice: semantic
  sufficiency (a missing invariant, two artifacts disagreeing) is not mechanically decidable. The
  deterministic half is exactly the compactness lint, which this slice sequences ahead of the model
  pass; full extraction belongs to the later C epics.

## Design

See `design.md`. In short: one closed block-list plus one closed must-not-require list, authored once
in `commands/review-plan.md` and referenced (never restated) by the other readers; the compactness
lint runs first and its output is folded into the same single structured findings pass; severity
labels, verdict thresholds, and every `ptp-review-loop` semantic are unchanged.

## Risks & edge cases

- **Silently relaxing the gate.** Mitigation: the block-list is exhaustive and still contains
  validation failure, missing scenario, uncovered requirement, and non-agent-executable task, so the
  `manual-task-rubric` and `tasks-authoring` capabilities keep their teeth; the severity labels that
  `review-severity` keys on are unchanged.
- **`manual-task-rubric` anchors to "rubric item 5"** of the numbered rubric being replaced.
  Mitigation: an explicit MODIFIED delta retargets that anchor to the named blocking condition.
- **A legacy change fails the new rubric.** Mitigation: an explicit legacy-tolerance requirement —
  `TLDR.md` present, `effort.md` multi-line, `design.md` present on mechanical work are never
  findings.
- **The compactness lint is unavailable.** Mitigation: lint failure is recorded as a non-blocking
  note and never STOPs a review or changes a terminal state.
- **Ordering with siblings.** 0057_02 and 0057_03 land first; if the linter's invocation name differs
  from what this slice assumes, only the referencing sentence changes.

## Impact

- **Capabilities:** modified `review-loop` (artifact-rubric contract, lint-before-model ordering,
  legacy tolerance), modified `review-brainstorm` (brainstorm rubric), modified `review-severity`
  (rubric-neutral wording), modified `manual-task-rubric` (anchor retarget).
- **Files:** `commands/review-plan.md`, `commands/review-plan-loop.md`,
  `commands/review-plan-full.md`, `commands/codex-review-plan.md`,
  `commands/codex-review-plan-loop.md`, `skills/ptp-review-brainstorm/SKILL.md`,
  `skills/ptp-review-loop/SKILL.md`.
- **Compatibility:** no config key, marker schema, terminal state, or machine `terminalState` enum
  value changes. Archived changes remain reviewable.

## Success criteria

- Every artifact-review reader names the same eight blocking conditions and the same six
  must-not-require items, authored once in `commands/review-plan.md` and referenced elsewhere; the
  brainstorm reader carries the aligned brainstorm rubric and requires no fixed option count.
- No reader requires `TLDR.md`, a fixed alternative count, `effort.md` justification, "None"-filled
  sections, rationale in both proposal and design, or restated happy/unhappy-path prose.
- The compactness lint runs before the model review pass in every artifact-review reader, and each
  iteration returns one structured findings pass.
- `review.maxIterations`, `review.minSeverity`, the main/reviewer phase gate, the codex-mode skip
  terminal states, `stages/<kind>.json` (including `gateState`, `reviewers`, `minSeverity`, code
  fingerprints), rejection carry-over, confirmation-before-fix, and the code-review exclusion of
  `TLDR.md` / `brainstorm.md` / `effort.md` are unchanged.
- A change carrying `TLDR.md`, a multi-line `effort.md`, and a `design.md` produces no finding on
  account of any of those.
- `npx -y openspec validate 0057_04_compact-readers-and-review-rubrics --strict` passes.

## Source

`openspec/changes/0057_04_compact-readers-and-review-rubrics/brainstorm.md`, derived from
`openspec/analysis/ptp-token-reduction.md` (§ "Review redesign", § "Why the current contract grows"
item 4, § "Compactness linter").
