## MODIFIED Requirements

### Requirement: The optional `reviewTally` field on review stage records

A review stage record — `stages/brainstorm.json`, `stages/plan.json`, or `stages/code.json` — SHALL be permitted to carry the **optional** field `reviewTally`.
It SHALL be a JSON object whose keys are
reviewer identities drawn from the closed set `ptp` | `codex`, and whose every value is an object
carrying `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed` and
`capped` — **each a non-negative integer**, `capped` being the count of in-scope accepted findings
still open at a non-converged terminal state (and `0` on convergence), never a boolean flag. The counter set
SHALL be exactly the one the producing run returns, so the record SHALL NOT drop, rename, or derive a
counter. `reviewTally` SHALL apply to all three review kinds; it SHALL NOT
be a `code`-only field, and it SHALL NOT be written to a lifecycle (`apply` / `archive`) record.

**Every writer of a review stage record SHALL write `reviewTally`** — the standalone `ptp-review-loop`
run at every terminal state, each `-full` orchestrator's single combined write, the
`ptp-review` workflow agent, and `/ptp:review-fix` for the kinds for which it stamps a marker at all.
The field SHALL be a member of the same record object written by the **unchanged** atomic
write-temp-then-rename protocol: no writer SHALL gain a second write, a second file, or a second
failure mode on account of it. A writer that cannot produce a tally SHALL **omit `reviewTally`
entirely** rather than write a partial, zero-filled, or fabricated one. A run that writes no record
at all SHALL continue to write none.

`reviewTally`'s key set SHALL equal the record's `reviewers` set. Where a record is written from more
than one phase, the phases' tallies SHALL be combined by **key union** — each phase runs exactly one
reviewer, so no counter is summed, averaged, or resolved last-phase-wins, and a phase that did not
run contributes no key. This differs deliberately from `iterations` and `minSeverity`, which take the
last phase that ran.

`reviewTally` SHALL be **non-deciding**: it SHALL NOT be an input to the six-condition code-review
skip predicate, SHALL NOT be an input to any content fingerprint, and SHALL NOT authorize, block,
shorten, or otherwise steer any ptp step.

#### Scenario: A converged review persists its per-reviewer tally

- **WHEN** a review run that ran both the `ptp` and `codex` phases writes its stage record
- **THEN** the record carries `reviewTally` with exactly the keys `ptp` and `codex`, each holding
  `cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed`, and `capped`
  as non-negative integers, written by the same single atomic write that wrote the rest of the record

#### Scenario: A phase that did not run contributes no key

- **WHEN** a `-full` run's Codex phase is skipped or its Phase 1 hits the iteration cap, so only one
  phase ran
- **THEN** the combined record's `reviewTally` carries exactly the key for the phase that ran, and its
  key set equals the record's `reviewers`

#### Scenario: An unproducible tally is omitted, never fabricated

- **WHEN** a writer reaches its terminal state but cannot produce a tally
- **THEN** it writes the record with `reviewTally` omitted entirely and notes the omission, writing no
  partial or zero-filled tally, and its terminal state is unchanged

#### Scenario: The tally decides nothing

- **WHEN** a `stages/code.json` record carries a `reviewTally`
- **THEN** the six-condition code-review skip predicate, the code fingerprint, review convergence, and
  review eligibility are all evaluated exactly as they would be without the field

#### Scenario: A standalone size halt persists its tally

- **WHEN** a standalone `ptp-review-loop` run halts at `ARTIFACT BUDGET EXCEEDED` with one accepted finding still open
- **THEN** its marker records `terminalState: "cap-reached"` and a `reviewTally` whose `capped` is `1`
