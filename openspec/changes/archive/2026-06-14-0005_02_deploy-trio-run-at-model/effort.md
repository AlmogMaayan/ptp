opus.high

The implementation is markdown-only (three command files, one skill file, a deletion, a spec delta,
two manifest bumps) with no executable tests, which pulls toward a lower model. But the change is
load-bearing and easy to get subtly wrong: the `ptp-deploy` step 4/8 edit must thread a real
behavioral distinction (inline fix inside a run-at-model subagent vs. optional delegation in an
unwrapped session) without breaking the unchanged git/branch-cut invariants, and the step-5
`needs-human-action` payload must carry the correct *mode-dependent* follow-up command so the relay
does not strand a deploy at an unmerged PR. Getting the approval relay or the no-nested-spawn rule
slightly wrong produces a silent ship failure rather than a loud one, so the cross-cutting blast
radius and the precision required of the contract prose warrant `opus`. Effort is `high` rather than
`xhigh` because there is no concurrency/data-integrity surface — the risk is prose precision and
consistency across four files plus the spec delta, which careful step-by-step reasoning per file
handles, not the deepest deliberation tier.
