# Enforce TDD in code review under `tdd: mandatory`

## Why

`0064_01` landed the `tdd` key resolve-only. This slice makes **code review** its first
consumer: under `tdd: mandatory` the review surfaces stop treating a test gap as un-actionable
noise and start enforcing the discipline. Under `advisory` every review behaves byte-identically
to today. Both reviewers — the main-agent review loop and the closed-book Codex reviewer — apply
identical logic.

## What Changes

- **`skills/ptp-review-loop/SKILL.md` + `openspec/specs/review-loop/spec.md`** narrow step
  `(c1)`'s tests-required drop. Under `mandatory`, a finding that cites a **specific spec
  requirement** — naming both the requirement's spec file and its requirement name/title (e.g.
  `openspec/specs/foo/spec.md`'s `Requirement: Bar`) — with no test survives `(c1)` and is not
  dropped; a vague `needs more tests` / `should be covered by a test` with no requirement pointer
  is still dropped. Under `advisory` the drop is byte-identical to today. `tdd` is resolved once
  per pass through the forgiving layered read `ptp-workspace` owns, degrading to `advisory`.
- **`commands/codex-review.md`** mirrors the same narrowed `(c1)` rule into its inlined Codex
  prompt block; the caller resolves `tdd` and inlines it as a literal, exactly as it already does
  for `review.minSeverity`, so Codex reads no config and runs no command.
- **`commands/review.md` + `commands/codex-review.md`** gain one rubric line: under `mandatory`, a
  diff touching any `scripts/` or `workflows/` file **while** the change's apply stage-record
  (`stages/apply.json`) or `tasks.md` carries a `prose-exempt` / `RED: not applicable` claim is a
  **High** finding — the first enforcement of the prose-contract loophole documented in
  `skills/ptp-test-driven-development/behavior-tests.md`. The match is **deterministic and needs no
  file-name association**: `ptp-test-driven-development/SKILL.md` already voids the prose-contract
  exemption "when the change also touches executable code," so any prose-exemption claim present in
  the change's `tasks.md` / apply stage-record while the same diff edits a `scripts/`/`workflows/`
  file is itself the violation — the claim need not name the executable path (the exemption format
  names the bound reader, not a file). The check reads those artifacts inside
  the reviewer's existing context-gathering step, adding no new gather pass. Under `advisory` this
  finding class does not apply. `commands/review.md`'s `High` classification of a missing test for
  a stated behavior is unchanged.
- **`skills/ptp-review-loop/behavior-tests.md`** (new) asserts the narrowed `(c1)` prose names the
  spec-requirement carve-out and distinguishes it from the still-dropped vague case; it fails
  against the unmodified `SKILL.md` and passes after the edit.

## Build state

GREEN

## Context

This slice depends only on `0064_01`; it does not read any `0064_02` edit and reads the
prose-exemption claim from `tasks.md`'s existing `RED: not applicable — prose contract` line and
the apply stage-record when present.

Part of splitting `Strengthen ptp's TDD discipline and add a tdd config key that makes it
enforceable` into slices `0064_01_tdd-config-key`, `0064_02_apply-tdd-gate-and-test-entry`,
`0064_03_review-tdd-enforcement`, `0064_04_planner-testability-and-effort`, `0064_05_version-bump`.
This slice depends on `0064_01_tdd-config-key`.
