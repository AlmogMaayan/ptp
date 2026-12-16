# TLDR — 0027_02_symmetric-reviewer-gate

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Generalize the `ptp-codex-mode` reviewer gate from "Codex is always the
reviewer" into a symmetric "main phase always runs; only the reviewer phase is gated" contract —
keeping the Codex-reviewer path byte-identical to today and specifying a Claude reviewer that
always runs when Codex is the main agent.

## What changes
- Add the symmetric invariant and consume `ptp-agent-roles` to know who the reviewer is.
- Restate today's `codex.mode` table verbatim as the reviewer=codex special case.
- Specify reviewer=claude: always runs; no `codex.mode`/PATH probe/`codex exec`.
- Add the composition rule: `codex.mode` gates the reviewer only when the reviewer is Codex.
- Keep all Codex-invocation mechanics owned by `ptp-codex-mode`. No orchestrator edits.

## Surface area
- **Files:**
  - `skills/ptp-codex-mode/SKILL.md` — modified — symmetric reviewer-gate contract.
- **Classes / components:** None
- **Methods / functions:** None
- **Models / data:** No new config keys; reads `ptp-agent-roles`' resolved reviewer and (for
  reviewer=codex) the existing `codex.mode`/`codex.model`/`codex.reasoningEffort`.
