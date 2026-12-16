opus.high

This change authors two new ptp orchestration markdown files (`commands/archive-and-deploy.md` plus
`skills/ptp-archive-and-deploy/SKILL.md`) and a one-line §5 registration edit — prose, not code, and
no executable test suite. But the design subtlety is high and cross-cutting: the skill encodes a
multi-phase state machine (resolve selector → per-change archive in story order → archive-convergence
gate → a single deploy) whose correctness depends on several interacting invariants that must all be
consistent with existing commands. Specifically: the archive-convergence gate must be all-or-nothing
(any refusal STOPs before deploy and names the blocker, never a partial deploy); the interactive
review-clean/confirm-action confirmations must stay in the OUTER session before each spawn because the
subagent is non-interactive; the deploy must run exactly once and inline at one nesting level because
`ptp-deploy` may itself spawn a fix subagent (nesting is one level only); and the branch-guard
deploy-exemption posture (refuses on master/main, does NOT cut a branch, even though the archive phase
writes) must match `/ptp:deploy` rather than the branch-cutting commands. Getting any of these subtly
wrong would produce an orchestration that reads plausibly but ships an inconsistent spec state or
deadlocks a non-interactive subagent. The blast radius spans five referenced skills
(`ptp-archive`, `ptp-deploy`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-change-selector`) plus the
`/ptp:full` shape precedent, and the apply agent must reason about these interactions before each edit
to keep them coherent. That straddles "standard feature with fiddly bits" and "easy-to-get-subtly-wrong
cross-cutting orchestration"; rounding up, the correctness-sensitive multi-phase contract warrants
Opus at high effort.
