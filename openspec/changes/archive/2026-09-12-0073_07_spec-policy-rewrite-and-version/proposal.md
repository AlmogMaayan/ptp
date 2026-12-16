# Spec/policy rewrite and version bump (epic 0073 close)

## Why

Epic 0073 turned ptp's Superpowers relationship into a `tdd-plugin`-keyed switch across six mechanism
slices. Each left the `superpowers-migration` capability's *policy* deliberately untouched or only
minimally narrowed, tagging the full rewrite "policy in 0073_07". The live migration policy still
declares a single supported environment (Superpowers absent or disabled) and an unconditional
zero-Superpowers-token gate — both now false once the restored, directive-gated call sites exist. This
closing slice reconciles the policy into a two-environment statement, ships the executable conditional
gate the policy names, widens the documented dependency surface, and bumps the version.

## What Changes

- **Rewrite `openspec/specs/superpowers-migration/spec.md`** (delta) and the **durable published copy**
  at `skills/ptp-skill-contract/SKILL.md` "Supported environment and coexistence" (the text that ships,
  since `openspec/` is gitignored): R1 → two-environment policy keyed by `tdd-plugin`; R2 carried
  forward verbatim; R3 → directive-governed best-effort coexistence, precedence tests still deferred;
  R4 → the final consolidated conditional invocation gate superseding 0073_04's minimal narrowing; R6 →
  dependency surface widened to admit the `tdd-plugin` config row, a Superpowers prerequisites row, the
  rewritten migration note, and command/agent prose; R7 → scoped to `tdd-plugin=ptp`. Each references
  the six prior slices' mechanism requirements by name; none is restated.
- **Add `scripts/ptp-superpowers-invocation-gate.js`** (zero-dependency Node) implementing the
  token-level, exit-status-safe conditional gate + citation-count assertion, plus a sibling test.
- **README** (`README.md`): rewrite the migration note to the two-environment framing, add the
  Superpowers-optional prerequisites row, add a `0.13.0` changelog row, and un-stage 0073_01's
  `tdd-plugin` row from "not yet consumed" to its now-live selection.
- **Version**: `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.12.0` → `0.13.0`.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice depends on all six prior slices and closes the
epic — it consolidates their minimal mechanism-side spec deltas into the final policy rewrite plus
versioning.

## Build state

GREEN

## Success criteria

- The migration policy (spec + durable `ptp-skill-contract` copy) states both `tdd-plugin` environments,
  references every prior-slice mechanism requirement by name, restates none, and R2 is byte-identical.
- `openspec validate 0073_07_spec-policy-rewrite-and-version --strict` exits 0.
- `scripts/ptp-superpowers-invocation-gate.js` exits 0 against a repo whose only `superpowers:` tokens
  are the one citation plus lines carrying `tdd-plugin=superpowers`, and non-zero otherwise; its test passes.
- `plugin.json` and `marketplace.json` both read `0.13.0`; README carries the note rewrite, the
  prerequisites row, the `0.13.0` changelog row, and a `tdd-plugin` row no longer marked "not yet consumed".
