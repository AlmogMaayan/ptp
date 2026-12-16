## Decisions

### VBC-9

Add `VBC-9` to `skills/ptp-verification-before-completion/SKILL.md`'s `## Rules` list, after
`VBC-8`: for render-affecting work (per the trigger `ptp-test-driven-development` defines), a
completion claim's evidence MUST include the browser assertion's GREEN output (the command and its
passing result) — a LOCAL completion gate; CI does not run the browser lane and does not gate on it.

### Spec delta

Add a MODIFIED delta to `code-review-skills`'s "A completion claim requires fresh, risk-proportional
evidence" requirement, extending it with the render-affecting/browser-GREEN sentence and a scenario,
consistent with the requirement's existing SHALL-worded, `#### Scenario:` style.
