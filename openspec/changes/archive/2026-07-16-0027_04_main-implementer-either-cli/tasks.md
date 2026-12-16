# Tasks — 0027_04_main-implementer-either-cli

## 1. Add the main-agent branch to ptp-run-at-model
- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md`, add a step that resolves the main agent via
      `ptp-agent-roles` after target resolution.
- [x] 1.2 Keep the `main=claude` path exactly as today: ONE foreground Claude Agent-tool subagent
      at the resolved model, effort as the prompt directive (unchanged effort-directive table),
      unchanged contract and result relay.
- [x] 1.3 Add the `main=codex` path: shell out to a WRITE-capable `codex exec`
      (`-s workspace-write` / `--sandbox workspace-write`) `[-m <model>]
      [-c model_reasoning_effort=<effort>] -` with the work description piped as the prompt;
      `model` from `codex.model`, `effort` from `codex.reasoningEffort` (both resolved by
      `ptp-codex-mode`), plus an optional soft effort prompt hint.
- [x] 1.4 State the ownership boundary: the write-capable invocation is a NEW call site owned by
      `ptp-run-at-model`, NOT a relaxation of `ptp-codex-mode`'s read-only reviewer rule; never use
      `--dangerously-bypass-approvals-and-sandbox`.

## 2. Document the four honest constraints
- [x] 2.1 (Harness) The Claude Code session is always the outer harness; `main=codex` shells out to
      `codex exec` then returns control to the session.
- [x] 2.2 (Sandbox) The main implementer uses a write-capable sandbox (`workspace-write`),
      materially different from the read-only reviewer; state the safety implications.
- [x] 2.3 (Nesting) A `codex exec` main run is a shell-out (Bash), not an Agent-tool nesting level;
      it sidesteps the Agent nesting limit but the shelled-out Codex cannot launch a Claude
      Workflow.
- [x] 2.4 (Effort) Effort is a soft hint in both directions.

## 3. Preserve the outer-session preconditions for both directions
- [x] 3.1 Confirm the branch guard and abort-preconditions still run in the outer session before
      any main work, for both `main=claude` and `main=codex` (a write-capable Codex run must not
      start on the base branch).
- [x] 3.2 Implement missing-`codex`-CLI handling in the `main=codex` path: detect when the `codex`
      CLI is unavailable to run the main work and route it through the result relay as `refused` /
      `needs-human-action` (with the remediation: install `codex` or set `roles.main=claude`), never
      a silent success — and confirm the relay's three terminal states (completed / refused /
      needs-human-action) still apply in both directions.

## 4. Generalize /ptp:apply
- [x] 4.1 In `commands/apply.md` (and `skills/openspec-apply-change/SKILL.md` where it hardcodes
      Claude-as-implementer), note the implementation runs via `ptp-run-at-model`'s main-agent
      branch — performed by Codex when `roles.main=codex` — keeping the TDD discipline prompt
      content and the default (`main=claude`) text unchanged.

## 5. Generalize /ptp:effort
- [x] 5.1 In `commands/effort.md`, have the recommendation acknowledge the active main agent: for
      `main=claude`, keep today's haiku/sonnet/opus `{model}.{effort}` output and format unchanged;
      for `main=codex`, note the model comes from `codex.model` and effort maps to the Codex
      reasoning-effort scale (the `effort.md` effort word still informs the hint). Do not invent a
      second machine format.

## 6. Guard the default-preservation invariant
- [x] 6.1 Verify (grep/read) the `main=claude` branch of `ptp-run-at-model`, `/ptp:apply`, and
      `/ptp:effort` are byte-identical in behavior to today; confirm no new config key is added and
      the reviewer read-only rule in `ptp-codex-mode` is untouched.

## 7. Validate
- [x] 7.1 Run `npx -y openspec validate 0027_04_main-implementer-either-cli --strict` and fix any
      errors without changing direction.

## 8. Verification (maps to Success criteria)
- [x] 8.1 Confirm main work runs via the Claude Agent subagent when `main=claude` (byte-identical)
      and via a write-capable `codex exec` shell-out when `main=codex`; the four constraints are
      documented; apply/effort acknowledge a possibly-Codex main agent with unchanged default
      output; no new config keys. (Maps to proposal.md `## Success criteria`.)
