# archive-and-deploy — spec delta for 0040_04_standalone-review-verdict-threshold

## ADDED Requirements

### Requirement: Phase A's review-clean confirmation consults the resolved review.minSeverity

Phase A's review-clean confirmation SHALL consult the resolved `review.minSeverity` threshold.
`skills/ptp-archive-and-deploy/SKILL.md` Phase A step 1 performs the `/ptp:archive` step-4
review-clean confirmation in the outer session for each resolved change. That confirmation SHALL
gate on unresolved **actionable** Critical or High findings — Critical or High findings whose
severity is at or above the resolved `review.minSeverity` — rather than on a hardcoded Critical/High
cutoff, mirroring `/ptp:archive` exactly — Phase A **is** the `/ptp:archive` flow and SHALL NOT
diverge from it. As at `/ptp:archive`, the gate SHALL NOT be expressed as blocking on any finding at
or above the threshold: at the default `low` that would admit every severity and make an unresolved
**Low** finding block the archive.

The resolved threshold SHALL be displayed in the confirmation prompt, and when it is not the default
`low` the prompt SHALL name which severities it is no longer blocking on. At the default the
confirmation is unchanged, blocking on Critical and High exactly as today.

Consulting a configured severity cutoff SHALL NOT be treated as weakening the archive gates: the
skill's "Archive gates reused unweakened" hard rule SHALL be clarified to say that the review-clean
gate's cutoff is now configured rather than hardcoded, while the **tasks-complete** and
**validation-passes** gates remain absolute, unconditional, and entirely unaffected by
`review.minSeverity`.

The archive-convergence gate (deploy runs only if every resolved change archived — no partial
deploy), the outer abort-preconditions, and the never-self-approve rule SHALL be unchanged by this
requirement.

#### Scenario: A demoted High does not block Phase A

- **GIVEN** `review.minSeverity` is `critical`
- **AND** a resolved change with completed tasks, passing validation, and one unresolved **High**
  review finding
- **WHEN** `/ptp:archive-and-deploy` runs Phase A's review-clean confirmation for that change
- **THEN** the confirmation does not refuse over that High
- **AND** the prompt names the resolved threshold and the severities it is no longer blocking on

#### Scenario: The non-severity gates and the convergence gate are unaffected

- **GIVEN** any resolved `review.minSeverity` value
- **WHEN** a resolved change has unchecked tasks or fails `npx -y openspec validate <c> --strict`
- **THEN** Phase A stops the whole command in the outer session before any subagent is spawned,
  naming the blocking change and the gate it failed
- **AND** no deploy runs

#### Scenario: The archive-convergence gate still blocks a partial deploy

- **GIVEN** any resolved `review.minSeverity` value
- **AND** a multi-change selector in which one resolved change fails to archive while the others
  archive successfully
- **WHEN** Phase A finishes
- **THEN** the archive-convergence gate refuses to proceed to the deploy phase, exactly as it does
  today
- **AND** no deploy runs for any change, regardless of the resolved threshold
