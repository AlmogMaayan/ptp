## Decision

Add one rule to `skills/ptp-verification-before-completion/SKILL.md`'s `## Rules` list — `VBC-9` —
stating that for render-affecting work (per the trigger `ptp-test-driven-development` defines), a
completion claim's evidence MUST include the browser assertion's GREEN output (the command and its
passing result), and that this is a **LOCAL** completion gate, never a CI one — CI does not run the
browser lane and does not gate on it (`0069_01`'s environment-gating contract). This is the same
`{claim, command, result}` shape VBC-2 already requires, narrowed to name the specific evidence a
render-affecting claim must carry.

## Alternatives

- Fold this into VBC-3 ("evidence is proportional to risk") rather than a new numbered rule —
  rejected: VBC-3 is a general proportionality principle; render-affecting work needs a *named,
  specific* evidence requirement (the browser GREEN output), which is what the motivating incident's
  gap actually was — review passed without ever seeing real-browser evidence. A general
  proportionality rule would not have caught it; a specific one does.
- Require the browser GREEN output for every completion claim regardless of whether the work is
  render-affecting — rejected: this repo's own changes are almost entirely prose/skill edits with no
  browser surface at all (verified: no `package.json`/vitest/Playwright in this repo); a universal
  rule would be unsatisfiable busywork for the overwhelming majority of ptp's own changes and for
  most non-render-affecting consumer-project work.

## Assumptions

- "Render-affecting" is defined once, in `0069_01`; this slice only consumes the term. `0069_03`
  depends on `0069_01`.
- "LOCAL completion gate (not a CI one)" means: the rule governs what evidence a human or agent must
  produce before claiming completion during local development/apply; it does not add a CI check, and
  CI's own pass/fail is unaffected by whether the browser lane ran (per `0069_01`'s CI-skip
  contract).
