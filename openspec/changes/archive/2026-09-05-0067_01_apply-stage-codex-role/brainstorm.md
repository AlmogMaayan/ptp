# Brainstorm — 0067_01_apply-stage-codex-role

## Decision

Make the WORKFLOW apply path honor `roles.main`. Today `workflows/ptp-full-apply.js` spawns
`agentType: ptp:ptp-apply` (`agents/ptp-apply.md`), which always implements in-session as Claude —
so `/ptp:full`, `/ptp:full-apply`, and `/ptp:backlog-run` ignore `roles.main=codex` on the apply
stage even though `ptp-run-at-model` already wired the `/ptp:apply` *command* for it
(`openspec/specs/run-at-model/spec.md` "apply and effort acknowledge the main agent may be Codex").
Fix: `agents/ptp-apply.md` resolves `{ main, reviewer }` via `ptp-agent-roles`
(`skills/ptp-agent-roles/SKILL.md`) and branches — at `main=claude` it implements exactly as today
(byte-identical), at `main=codex` it delivers the same apply protocol to a write-capable
`codex exec -s workspace-write` shell-out per `ptp-run-at-model`'s "The `main=codex` direction"
(`skills/ptp-run-at-model/SKILL.md:553`), sourcing model/effort from `codex.model` /
`codex.reasoningEffort` (`skills/ptp-codex-mode/SKILL.md`). A missing `codex` CLI returns
`stageReached: "blocked"`, never a silent Claude fallback. The `$WORK_PROMPT` is self-contained per
`skills/ptp-skill-contract/SKILL.md` (Agent neutrality) — no bare Skill-tool naming.
`workflows/ptp-full-apply.js` is unchanged: it keeps spawning `ptp:ptp-apply`, reads no config, and
its `APPLY_SCHEMA` + return contract stay byte-identical, so the three callers inherit the branch.
Coverage: a derived executable resolver `scripts/ptp-resolve-roles.js` (mirroring
`scripts/ptp-resolve-workspace.js` for `ptp-workspace`) with a `--self-test`, a `tests/cli` fixture,
and an apply-agent content check, all wired into `scripts/ptp-test.js`.

## Alternatives

- **Make `workflows/ptp-full-apply.js` resolve `roles.main` and pass it into the prompt** — rejected:
  the scope pins the workflow as config-free with a byte-identical `APPLY_SCHEMA`/return contract, and
  resolving in the sandboxed workflow (no file access — see the file's own comments) is impossible; the
  spawned agent has `Skill`+`Bash` and is the right resolver site.
- **Inline the full apply protocol verbatim into `$WORK_PROMPT`** — rejected in favor of directing
  Codex to *read* the specific protocol files (`agents/ptp-apply.md`, `skills/openspec-apply-change/SKILL.md`);
  `ptp-skill-contract` admits both delivery modes, and the read-a-path mode keeps `agents/ptp-apply.md`
  under its 1,500-word prompt budget (`openspec/specs/prompt-compaction/spec.md`).
- **Test the resolution only through a `tests/cli` fixture** — rejected: the fixture harness inherits
  the parent env and cannot set `PTP_MAIN_AGENT` or `PTP_HOME_DIR`
  (`scripts/ptp-skill-behavior-tests.js:1171`), so env-precedence and out-of-enum cases need the
  resolver's own env-managed `--self-test`, exactly as `ptp-resolve-workspace.js` does.

## Assumptions

- Version/README bump is out of scope — the cross-reference line assigns it to slice
  `0067_06_stale-text-and-version-bump`; this slice stays `GREEN` and bumps nothing (matches the
  `0064` epic, whose bump was its own `_05` slice).
- The apply agent's role resolution follows the `ptp-agent-roles` skill (prose) at runtime in any
  workspace; `scripts/ptp-resolve-roles.js` is the ptp repo's derived, dogfooded embodiment of that
  same contract, not a runtime dependency of consuming projects — mirroring `ptp-resolve-workspace.js`.
- The Codex shell-out from inside the already-spawned `ptp-apply` subagent is a Bash shell-out, not a
  second Agent nesting level (`skills/ptp-run-at-model/SKILL.md` constraint 3), so it is allowed.
