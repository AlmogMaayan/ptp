# Codex per-command-tier config keys

## Why

Under `roles.main=codex` every command dispatches at one flat Codex model/effort pair, so a cheap archive and an expensive plan run identically.  The Claude direction already splits commands into a mechanical (`sonnet.medium`) and a judgment (`opus.high`) tier.  This slice defines the Codex tier keys so a later slice can reach the same parity.

## What Changes

- **Define four resolve-only config keys** in `skills/ptp-codex-mode/SKILL.md`, the owner of all `codex.*` resolution: `codex.mechanical.model` and `codex.mechanical.reasoningEffort` (the `sonnet.medium` command family), and `codex.judgment.model` and `codex.judgment.reasoningEffort` (the `opus.high` command family).  Each is a free-form Codex model string plus a `minimal|low|medium|high` effort, resolved independently over the same layers with the same forgiving-reader posture as the flat pair (missing/typo leaves the prior value, ultimately unset; never STOP).
- **Add one requirement** to the `codex-mode` capability spec (delta), parallel to the existing `codex.model`/`codex.reasoningEffort` resolution requirement, stating the keys are resolve-only and naming `0076_02` as the first consumer.
- **Document** the keys in `README.md`: the JSON schema block, four key-reference rows, and a `0.14.0` changelog row.
- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.13.1` → `0.14.0`.

## Scope

Part of splitting `0075_01_codex-main-dispatch-parity` into slices `0076_01_codex-command-tier-config`, `0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`, `0076_04_codex-model-override-token`, `0076_05_full-apply-codex-parity`. This slice depends on -.

Out of scope, stated as a fence: the workspace-write sandbox rules, the codex-exec shell-out-vs-Agent-nesting mechanics, the "effort is a soft hint" semantics, the read-only reviewer flag-append rule, and `ptp-codex-mode`'s own mode-resolution / `codex --version` PATH-probe / non-silent-skip / mode-skip-terminal logic.  The flat `codex.model`/`codex.reasoningEffort` pair stays defined and unchanged, because the reviewer still consumes it.  No consumer of the tier keys is wired here (`0076_02` does that), and the `/ptp:config` editor registry is not extended.

## Build state

GREEN
