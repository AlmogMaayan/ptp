# Design — 0071_01_prompt-commands-run-at-model

## Decisions

**Dispatch lives in the owning skills, not the command files.** All three commands are *ordinary*
per `prompt-compaction` — an owning skill exists — so each `commands/*.md` is bound to
`## Arguments` / `## Owner` / `## Report` and restates no dispatch policy. The `model:` parse and the
`ptp-run-at-model` invocation are added as a `## Run at model` section of the owning skill, whose body
executes in the command's outer session, exactly as `skills/ptp-analyze/SKILL.md` carries
`/ptp:analyze`'s dispatch (archived `0065_01`). The command files only *advertise* the token (a
frontmatter `argument-hint` plus one `## Arguments` pointer).

**The interactive confirm-ask moves to the outer session.** This is the one non-obvious invariant.
`/ptp:prompt` and `/ptp:prompt-fix` today permit `AskUserQuestion` inside their work, but a
`ptp-run-at-model` main run is non-interactive in both directions — it can only return a terminal
state. So `AskUserQuestion` is removed from the restatement work: the main run lists its assumptions
and open questions inside the restatement it returns, and the **outer session**, after relaying that
restatement, performs the "confirm this understanding, or correct it via `/ptp:prompt-fix`" ask —
which is what `ptp-prompt-draft` step 3 already describes. The accumulated understanding continues to
live only in the outer session's conversation context; the outer session passes the prior
understanding into the main run's prompt, and the main run holds no cross-turn state.

**`/ptp:prompt-write` allocates and guards outer, then the main run writes.** `ptp-branch-guard`
names the branch from the resolved or freshly allocated change id, and neither a subagent nor a
shelled-out Codex can cut a branch — so, mirroring `/ptp:brainstorm`'s outer/inner split, the
outer session runs, in order: the `model:` parse-and-strip; the no-understanding STOP and the
ambiguous-selector STOP (abort-guaranteeing preconditions run outer per `ptp-run-at-model`); the
`ptp-change-selector` resolution-or-fresh-allocation; and the branch guard. Only then does the
`ptp-run-at-model` main run execute the `prompt.md` write. `/ptp:prompt` and `/ptp:prompt-fix` are
read-only, so their branch-guard step is a no-op and the `model:` parse is simply their first
outer-session step.

**Default target is `opus.high` for all three.** The same tier as `brainstorm`, `prd`, and `analyze`,
so the `prompt*` family behaves uniformly; the `model:` token allows a per-invocation downgrade for
`/ptp:prompt-write`'s mostly-transcription work rather than baking a second default in.

## Invariants

Grammar, validation, and the refusal contract stay single-sourced in
`skills/ptp-run-at-model/SKILL.md` "## Optional caller-side `model:` override token"; the owning
skills and command files **reference** it and restate nothing. `main=codex` is unaffected: the token
selects only among the four Claude Agent-tool models and is inert under `main=codex`, and the
`fast:` switch, telemetry bracket, and `main=codex` direction come along automatically as part of the
`ptp-run-at-model` contract. No config key is added; nothing persists past the invocation.
