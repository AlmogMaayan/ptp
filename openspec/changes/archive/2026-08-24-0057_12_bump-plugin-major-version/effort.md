sonnet.low

MODEL — sonnet. The whole change is three targeted text edits whose exact target files, exact old and
new values, and exact new README row text are all written out verbatim in `tasks.md`; the planning
work (finding every occurrence, deciding that the historical README row is append-only, confirming
`version-command` hardcodes nothing) is already done and recorded in `proposal.md`. Nothing in the
apply step requires judgment about behavior, contracts, or cross-slice interaction. Opus would be
paying for reasoning that has no decision left to make. It is not *zero* judgment — the implementer
must not collapse the edits into a repo-wide replace, which would destroy the `0.2.38` history row —
but that hazard is called out in the task preamble and caught by an explicit verification task, which
is exactly the kind of guardrail sonnet follows reliably.

EFFORT — low. Every task carries its own mechanical verification command (`node -e` field reads, a
lockstep equality check, `git diff --numstat` line counts, a negative `grep`, and
`npx -y openspec validate --strict`), so correctness is observable rather than inferred. There is no
test to design, no failure mode to reason about, and no ambiguity to resolve at apply time.
