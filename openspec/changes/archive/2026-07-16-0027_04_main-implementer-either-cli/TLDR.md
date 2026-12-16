# TLDR — 0027_04_main-implementer-either-cli

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Generalize ptp's main planning/implementation runner so that when
`roles.main=codex` the heavy work is delegated to a write-capable `codex exec` shell-out (instead
of a Claude Agent-tool subagent), reusing existing Codex model/effort config and keeping the Claude
default byte-identical.

## What changes
- `ptp-run-at-model` resolves the main agent and branches: Claude Agent subagent (today) vs
  write-capable `codex exec` shell-out (`main=codex`).
- Codex main model/effort come from `codex.model`/`codex.reasoningEffort` (no new config keys).
- `/ptp:apply` implements via Codex when it is the main agent; `/ptp:effort` notes the active main
  agent; Claude default output unchanged.
- Documents four honest constraints (harness-is-Claude, write-capable sandbox posture,
  shell-out-not-nesting, effort-is-soft); reviewer read-only rule untouched.

## Surface area
- **Files:**
  - `skills/ptp-run-at-model/SKILL.md` — modified — main-agent branch + constraints.
  - `commands/apply.md` — modified — implementation may be performed by Codex.
  - `skills/openspec-apply-change/SKILL.md` — modified (if it hardcodes Claude-as-implementer) —
    generalize implementer references.
  - `commands/effort.md` — modified — recommendation acknowledges the main agent may be Codex.
- **Classes / components:** None
- **Methods / functions:** New write-capable `codex exec` main call site owned by
  `ptp-run-at-model`.
- **Models / data:** No new config keys; reuses `codex.model` / `codex.reasoningEffort`.
