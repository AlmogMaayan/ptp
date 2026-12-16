# Design — 0067_01_apply-stage-codex-role

## Decisions

**Role resolution lives in the spawned agent, not the workflow.** `workflows/ptp-full-apply.js` runs
in a sandbox with no file access (its own comments: "no file-system access … no way to launch an
external command"), so it cannot read config. The spawned `ptp-apply` agent has `Skill` + `Bash`, so
it resolves `{ main, reviewer }` via `ptp-agent-roles` itself. This keeps the workflow config-free and
its `APPLY_SCHEMA`/return contract byte-identical, which is exactly what lets `/ptp:full`,
`/ptp:full-apply`, and `/ptp:backlog-run` inherit the branch with no edit of their own.

**Codex prompt delivery reads the protocol files rather than inlining them.** `ptp-skill-contract`
admits two delivery modes for a Codex role; directing Codex to *read* `agents/ptp-apply.md` and
`skills/openspec-apply-change/SKILL.md` (mode 2) keeps `agents/ptp-apply.md` within its 1,500-word
prompt budget (`prompt-compaction`) while staying self-contained. The prompt never merely names a
Claude Skill to "invoke" — Codex has no Skill tool.

**The shell-out is a Bash shell-out, not Agent nesting.** The `ptp-apply` agent is already one Agent
level; running `codex exec` from its Bash is a subprocess, not a second Agent level
(`ptp-run-at-model` constraint 3), so no nesting budget is exceeded.

**A derived executable resolver mirrors `ptp-resolve-workspace.js`.** `scripts/ptp-resolve-roles.js`
implements `ptp-agent-roles`' resolution by reusing `configLayers`/`resolveConfigKey`, introduces no
rule the skill does not state, and defers to the skill on disagreement. It is the tested embodiment of
the contract, not a runtime dependency of consuming projects.

## Invariants

- **Byte-identical `claude` path.** At `main=claude` the agent runs the unchanged steps 1–7; the role
  preamble resolves to `claude` and changes nothing observable, so every existing flow is preserved.
- **No silent fallback.** At `main=codex` with `codex` absent from PATH, the agent returns
  `stageReached: "blocked"` (remediation in `notes`) — it never implements the change as Claude.
- **Byte-identical return contract.** Both directions return
  `{ stageReached, tasksChecked, tasksTotal, validationPassed, notes }`; in the codex direction the
  agent assembles it after `codex exec` returns, from the same final checks (all tasks `[x]`, touched
  suites pass, `openspec validate --strict` passes).
- **Read-only reviewer rule untouched.** The write-capable `workspace-write` invocation is the
  main-implementer call site `ptp-run-at-model` owns; it never loosens `ptp-codex-mode`'s read-only
  reviewer rule and never uses `--dangerously-bypass-approvals-and-sandbox`.

## Test strategy

The `tests/cli` harness inherits the parent env and cannot set `PTP_MAIN_AGENT`/`PTP_HOME_DIR`, so it
pins only the project-layer override case (project config always wins, so it is env-independent). The
resolver's env-managed `--self-test` covers layered precedence, the `PTP_MAIN_AGENT` fill, and
out-of-enum → `claude`. Prose branches in `agents/ptp-apply.md` and the config-free
`workflows/ptp-full-apply.js` invariant are asserted by `scripts/ptp-apply-role-tests.js` reading the
real repo files. All three run inside `scripts/ptp-test.js`.

## Migration

Additive and forgiving: with `roles.main` unset and no `PTP_MAIN_AGENT` opt-in, resolution defaults
to `claude`, reproducing today's apply exactly (per `ptp-agent-roles`, an unset `roles.main` falls
back to `PTP_MAIN_AGENT` first, then to `claude`).
No version/README bump here — that is slice `0067_06`. Rollback = revert `agents/ptp-apply.md` and
delete the two new scripts and the fixture.
