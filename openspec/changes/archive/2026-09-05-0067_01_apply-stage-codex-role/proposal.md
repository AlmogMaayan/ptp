# Make the workflow apply agent role-aware so roles.main=codex reaches full/full-apply/backlog-run

## Why

`ptp-run-at-model` wired the `/ptp:apply` *command* for `roles.main=codex`, but the WORKFLOW apply
path — `workflows/ptp-full-apply.js` spawning `agents/ptp-apply.md` — still always implements as
Claude, so `/ptp:full`, `/ptp:full-apply`, and `/ptp:backlog-run` silently ignore `roles.main=codex`
on the apply stage. This slice closes that gap.

## What Changes

Modified capability: **`agent-roles`** — the spec delta (`specs/agent-roles/spec.md`) adds the
workflow-apply-agent role-awareness requirements and the tested `roles.main` resolution embodiment.

- **`agents/ptp-apply.md`** resolves the role pair `{ main, reviewer }` via `ptp-agent-roles` and
  branches. At `main=claude` it implements in-session exactly as today (byte-identical). At
  `main=codex` it delivers the same apply protocol — TDD, one-task sequencing, `tasks.md` checkoff,
  start-of-run re-validation, `stages/apply.json`, never archive/commit — to a write-capable
  `codex exec -s workspace-write` shell-out whose model comes from `codex.model` and reasoning effort
  from `codex.reasoningEffort` (resolved by `ptp-codex-mode`), and does not implement the change
  itself. The `$WORK_PROMPT` is self-contained per `ptp-skill-contract` (it spells out the protocol
  or directs Codex to read the specific repository files that carry it — no bare Skill-tool naming),
  carries the resolved change id / workspace root / artifact paths and the HEAD-already-on-branch note
  (do not launch `ptp-branch-prep`). A missing `codex` CLI returns `stageReached: "blocked"` with
  remediation in `notes`, never a silent Claude fallback. The returned JSON
  `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }` stays byte-identical in both
  directions.
- **`workflows/ptp-full-apply.js`** is unchanged: it keeps spawning `agentType: ptp:ptp-apply`, reads
  no `roles.main`/`codex.*` config, and its `APPLY_SCHEMA` + return contract stay byte-identical — so
  `/ptp:full`, `/ptp:full-apply`, and `/ptp:backlog-run` inherit the branch with no further edit.
- **`scripts/ptp-resolve-roles.js`** (new) is a derived executable embodiment of the `ptp-agent-roles`
  resolution — layered `roles.main` precedence, the `PTP_MAIN_AGENT` opt-in fallback used only when
  config leaves it unset, the `claude` default, and the derived reviewer — mirroring
  `scripts/ptp-resolve-workspace.js` for `ptp-workspace` and reusing its `configLayers` /
  `resolveConfigKey`. It prints `{ main, reviewer }` JSON and carries a `--self-test`.
- **Coverage.** `tests/cli/roles-resolver.json` pins the project-layer override case;
  `scripts/ptp-resolve-roles.js --self-test` covers layered precedence, `PTP_MAIN_AGENT`, and
  out-of-enum → `claude`; `scripts/ptp-apply-role-tests.js` (new) asserts the `agents/ptp-apply.md`
  codex/claude branch and the config-free `workflows/ptp-full-apply.js` invariant. All three are wired
  into `scripts/ptp-test.js`.

## Build state

GREEN

## Context

Part of splitting 'Make roles.main=codex work end to end' into slices `0067_01_apply-stage-codex-role`,
`0067_02_review-loop-phase-naming`, `0067_03_review-fix-dispatch-codex`,
`0067_04_codex-work-prompt-delivery`, `0067_05_single-pass-role-resolution`,
`0067_06_stale-text-and-version-bump`. This slice has no dependencies.
