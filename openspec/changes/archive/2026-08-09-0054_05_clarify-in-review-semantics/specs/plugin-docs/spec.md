## ADDED Requirements

### Requirement: README glosses the `In Review` column and describes the settle command's review as a gate

`README.md`'s **one-time board setup** material SHALL gloss the `In Review` option where it lists the
ordered workflow options. The gloss SHALL state that `In Review` means **converged but not yet archived**
and SHALL NOT describe it as a column awaiting a code review. It SHALL be attached to the option list
itself, so a reader building a board from the README alone cannot learn the column's name without also
learning its meaning. Adding the gloss SHALL change neither the option names, their order, nor the
existing obligations governing `Blocked` and `Cancelled`.

The gloss SHALL be a **citation** of the `ptp-backlog` skill's definition, per this capability's existing
rule that material describing a rule owned by a skill names the owning skill as authoritative and
introduces no obligation, bound, or exception the owner does not state. It SHALL NOT author a new
definition, and it SHALL NOT restate the transition table, the guards, or the marker's eligibility
predicate.

`README.md`'s backlog **command catalog** SHALL describe `/ptp:backlog-continue`'s review step as a
**gate** rather than as an automated review the epic still owes: the gate satisfied either by an eligible
review-convergence marker, which skips the review, or by `/ptp:review-full` driven to convergence when it
is not. No sentence of the catalog or of the quick-reference material SHALL present a converged
`in-review` epic as awaiting an automated code review. The catalog SHALL continue to name
`/ptp:backlog-continue` as the only command that reaches `done`, and its description of the archive as
the remaining work SHALL be preserved.

Where the README distinguishes the two settle-able statuses, it SHALL do so in the owner's terms —
`blocked` is missing the human verification, `in-review` is missing the archive — and SHALL NOT invent a
third framing.

The **quick-reference material** SHALL not contradict either fact. It is a one-line-per-command card, so
it is bound to not being wrong rather than to being complete; the catalog and the board-setup material
are where completeness is required.

Historical version-history entries SHALL be exempt from these obligations, which bind forward-looking
prose only.

#### Scenario: A board builder learns what the column means

- **WHEN** a reader who has never used ptp follows `README.md`'s one-time board setup
- **THEN** the ordered option list still reads `Backlog`, `Ready`, `In Progress`, `In Review`, `Done`, and
  `In Review` carries a gloss stating it means converged but not yet archived

#### Scenario: The gloss cites rather than authors

- **WHEN** the `In Review` gloss is compared with the `ptp-backlog` skill's definition of the status
- **THEN** the gloss agrees with it, names that skill as authoritative, and introduces no obligation,
  bound, or exception the skill does not state

#### Scenario: The catalog does not present the review as outstanding work

- **WHEN** the README's `/ptp:backlog-continue` catalog row is read
- **THEN** it describes the review as a gate satisfied by an eligible marker or by a converged
  `/ptp:review-full`, names the archive as the work an `in-review` epic still owes, and still names the
  command as the only one that reaches `done`

#### Scenario: The two settle-able statuses are distinguished in the owner's terms

- **WHEN** the README distinguishes `blocked` from `in-review`
- **THEN** it says `blocked` is missing the human verification and `in-review` is missing the archive, and
  offers no third framing

#### Scenario: The quick reference does not contradict the catalog

- **WHEN** the quick-reference material is compared with the catalog and the board-setup material
- **THEN** no line of it presents `in-review` as awaiting an automated code review, and none contradicts
  the gloss
