# TLDR — `0049_02_review-fix-dispatch-target`

**What.** Give the review loop's fix pass a target of its own — freshly evaluated per pass from the frozen
finding set via `0049_01`'s fix-scoped `/ptp:effort` mode — instead of silently inheriting the `opus.high`
the review is running at.

**Why it isn't a one-line change.** Every `-loop` / `-full` review command — Superpowers-reviewer and
Codex-reviewer alike — already runs its whole
orchestration inside one `ptp-run-at-model` main run, and Agent nesting is one level. A fix pass inside that
wrap cannot spawn a re-targeted run — the naive implementation throws.

**The resolution (this slice owns it).** Split the two questions. **Evaluation** happens where the frozen
finding set lives; **dispatch** happens only where an Agent-nesting level is unspent — and those need not be
the same party. A caller-supplied `fixDispatch ∈ {dispatched, inline}` picks the mode, defaulting to
`inline`, the direction that cannot throw.

- `dispatched` — outer-session callers invoke `ptp-run-at-model` at the evaluated target. Full fidelity at
  the default `roles.main=claude`; **advisory** under `roles.main=codex`, where the shell-out's model and
  effort come from `codex.model`/`codex.reasoningEffort` — reported, never claimed as honored.
  `/ptp:review-fix` is the proving ground: it already dispatches a standalone confirm-and-fix run over a
  frozen finding set, so this slice changes only its target argument.
- `inline` — the nine wrapped loop callers (the six `review-*` ones plus `/ptp:codex-review-loop`,
  `/ptp:codex-review-plan-loop`, `/ptp:codex-review-prd-loop`) fix in place, applying the target's **effort
  directive** verbatim, and **report** the model divergence they cannot honor. Never silent.

**Also.** The five read-only reviewers (`/ptp:review`, `/ptp:review-plan`, `/ptp:codex-review`,
`/ptp:codex-review-plan`, `/ptp:codex-review-uncommitted`) never fix — recorded as an explicit no-op. The
review pass's own target is untouched everywhere. A failed evaluation falls back to `opus.high`, noted, which
is exactly today's behavior.

**Surface.** `skills/ptp-review-loop/SKILL.md` (the substance), `skills/ptp-run-at-model/SKILL.md` (Nesting
caveat), fifteen review command files — the nine `commands/review*.md` plus the six `commands/codex-review*.md`
— one referencing sentence each. Prose only — no `.js`, no config key, no on-disk format, no change to any
terminal state, marker schema, or machine gate value.

**Spec deltas.** `review-loop`: 6 ADDED. `run-at-model`: 1 MODIFIED (carve the fix work out of the
`opus.high` literal), 1 ADDED (the Nesting caveat's worked instance).

**Recommended apply settings:** `opus.high` — the model dial is set by the one-level nesting invariant, not
by volume; the round-down trigger does not fire because the residual risk is executional against a hard
invariant rather than a design gap.

**Depends on:** `0049_01_fix-effort-evaluation` (task 0 is the gate).
