# 0076_05_full-apply-codex-parity

## Context

Part of splitting `0075_01_codex-main-dispatch-parity` into slices `0076_01_codex-command-tier-config`, `0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`, `0076_04_codex-model-override-token`, `0076_05_full-apply-codex-parity`. This slice depends on `0076_01_codex-command-tier-config`, `0076_02_run-at-model-codex-tier-consume`, `0076_03_codex-effort-rubric`.

## Why

Under `roles.main=codex`, `workflows/ptp-full-apply.js`'s per-story apply and review agents pick their Codex model/effort from **flat** `codex.model`/`codex.reasoningEffort` (resolved inside `agents/ptp-apply.md` and `agents/ptp-review.md`). The `/ptp:apply` path, once `0076_01`–`0076_03` land, instead resolves Codex model/effort through per-command-tier classification and the change's own Codex `effort.md` line. The two Codex resolution paths would then **diverge**: the same change would apply at one Codex target under `/ptp:apply` and a different one under `/ptp:full` / `/ptp:full-apply`. This slice closes that gap by making the full-apply per-story dispatch consume the *same* resolution, mirroring the launcher-resolves-then-passes mechanism the Claude arm already uses — without reinventing the resolution logic.

## What Changes

- **Launchers** (`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md` Phase B) resolve `roles.main` once; under `main=codex` they resolve, per story, a Codex **apply** target (the story's own Codex `effort.md` line preferred, else `ptp-run-at-model`'s `main==codex` `/ptp:apply` fallback) and a Codex **review** target (the **judgment** tier default, else flat `codex.*`), and pass them as new optional `args.stories` fields. The resolution contract is **consumed by reference** (0076_01/02/03), never restated. Under `main=claude` no Codex fields are added.
- **Workflow** reads the optional fields with the existing strict/forgiving convention and injects the resolved Codex target into the apply prompt and `reviewPromptLines()` (covering the first review spawn and the one escalated re-spawn). Absent the fields, every prompt is byte-identical to today; `APPLY_SCHEMA`, `REVIEW_SCHEMA`, `{ results, halted, total }`, the halt/escalation logic, and telemetry are unchanged.
- **Agents** (`agents/ptp-apply.md`, `agents/ptp-review.md`) gain one optional input: a prompt-supplied Codex dispatch target, preferred over re-resolving flat `codex.*` under `main=codex`; absent one they fall back to today's resolution.
- **Spec deltas.** ADDED to `full-apply-review-target`: the launcher per-story Codex resolution, the workflow prompt injection, and the agent prompt-preference requirements, each with scenarios (incl. byte-identical `main=claude`).
- **Versioning:** bump `plugin.json` + `marketplace.json` and add a `README.md` changelog row.

Out of scope: sandbox rules, shell-out/Agent-nesting mechanics, "effort is a soft hint" semantics, `ptp-codex-mode`'s mode/probe/skip logic and the mode-skip terminal-state gate-success contract, and the review-loop convergence/escalation logic. This slice does **not** depend on `0076_04`: the full family does not pass through `ptp-run-at-model`'s per-invocation override-token parsing, so it inherits no `codex-model:` token — the same separate-slice treatment the existing `fast:` token gets (documented as `0031_02`'s scope in `ptp-run-at-model` § Scope).

## Build state

GREEN
