## Decision

`/ptp:learn` is a thin ordinary command (`commands/learn.md`) whose owner is the `ptp-learn` skill, on the same pattern as `/ptp:prompt-write` (commands/prompt-write.md:6-21, skills/ptp-prompt-write/SKILL.md:6).

The outer session strips the `model:` token, resolves the mode, and stops with an opt-in message under `off` before any run starts.

Otherwise one `prompt`-family main run splits the paste and returns both insights, and the outer session writes the lesson through the append operation that 0101_02 ships, with source `learn`.

## Alternatives

- **An owner command that carries its own contract** — rejected: it needs an exemption entry (scripts/check-prompt-budgets.js:89-108), and `ptp-learn` already owns the paths, mode and lesson format.
- **Host `/ptp:learn` in `ptp-prompt-draft`** — rejected: that skill is the no-file conversation loop (skills/ptp-prompt-draft/SKILL.md:3), while every learning rule lives in `ptp-learn`.
- **The main run writes the files** — rejected: a `main=codex` run is sandboxed to the workspace (skills/ptp-run-at-model/SKILL.md:565,577), so it cannot reach `~/.claude/ptp/`.
- **Start the main run under `off` too** — rejected: it costs a run whose result is thrown away, since `off` writes nothing.

## Assumptions

- The mode is checked before the main run, so `off` never spends a run. — `off` records nothing (openspec/changes/0101_00_ptp-learn-user-answer-insights/prompt.md:127).
- The outer session checks that the returned Reference and Response each appear word for word in the paste, and writes nothing when either does not. — Both copies must carry them verbatim (prompt.md:25).
- `/ptp:learn` takes no `--workspace` token, so a pasted `--workspace` stays in the paste. — Only a command that accepts the token strips it (skills/ptp-workspace/SKILL.md:144-148).
- A missing workspace root does not stop `/ptp:learn`; the script's named fallback is used. — The fallback belongs to 0101_01's path rules.
- `/ptp:learn` reads nothing back in any mode. — Read-back reaches only prompt, prompt-fix and the brainstorm family (prompt.md:77).
- The `model:` lists to extend are the token section (skills/ptp-run-at-model/SKILL.md:276-282), the `codex-model:` echo (:360-361, references/codex-model-token.md:12-13), the audit row (:128), the family summary (references/family-default-target.md:15) and the README switch rows (README.md:145-146).
- The family table change needs a `MODIFIED` config delta, because the spec names the `prompt` family's members exactly (openspec/specs/config/spec.md:1374).
