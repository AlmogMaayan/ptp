# Add a codex-model per-invocation override token

## Why

Under `main=codex` a user cannot override the Codex model or effort for a single invocation.  The
existing `model:` token only selects Claude models and is inert under `main=codex`.  This adds the
symmetric `codex-model:` token so the Codex direction reaches per-invocation override parity.

## What Changes

- Add an "Optional caller-side `codex-model:` override token" section to
  `skills/ptp-run-at-model/SKILL.md`, parallel to the `model:` section.  Grammar
  `codex-model:<model>--<effort>`: double-dash delimiter, split on the last `--`, effort in
  `{minimal, low, medium, high}`, model a non-empty free-form string.
- Reuse the `model:`/`fast:` two-stage detect-then-validate and refusal contract by citation, not by
  reinvention: lowercase-prefix-only candidate rule, recognized-but-invalid refuses, at-most-one
  candidate, strip-before-use ordering.
- Add the symmetric main-gating note.  `model:` takes effect only under `main=claude`; `codex-model:`
  only under `main=codex`.  Update the existing "`model:` has no effect when `main=codex`" note with
  its sibling "`codex-model:` has no effect when `main=claude`".
- Add a spec delta requirement under `specs/run-at-model/spec.md` for the token.

## Capabilities

- `run-at-model` — one ADDED requirement for the `codex-model:` override token.

## Impact

- Documentation and contract only.  No config keys are added.  No tier resolution, sandbox, shell-out,
  nesting, or `ptp-codex-mode` logic changes.

## Scope fence (OUT)

This slice's substantive edit is the `ptp-run-at-model` token-parsing section, plus the routine
release-hygiene updates every change carries — the `README.md` per-invocation-switch and changelog
entries and the `plugin.json` / `marketplace.json` version bump.  It does NOT touch sandbox rules,
shell-out or nesting mechanics, the "effort is a soft hint" semantics, or `ptp-codex-mode`
mode/probe/skip logic.  It adds no new config keys and changes no tier resolution.  Wiring the token
into individual command files is out of scope: the skill is the single source of truth the callers
reference.

## Independence

This slice is independent despite touching the same file as `0076_02`.  It edits the token-parsing
section, not the `main==codex` sourcing branch that `0076_02` / `0076_03` restructure.  It defines a new
override input that, when present, short-circuits whatever base resolution is in force.  So it depends
on nothing.

## Context

Part of splitting `0075_01_codex-main-dispatch-parity` into slices `0076_01_codex-command-tier-config`,
`0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`,
`0076_04_codex-model-override-token`, `0076_05_full-apply-codex-parity`.  This slice depends on -.

## Build state

GREEN
