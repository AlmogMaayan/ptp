# backlog-continue — skip evidence names the change's diff footprint

## MODIFIED Requirements

### Requirement: A skipped review-full is reported as skipped and supplies the archive's evidence

A prefix whose `/ptp:review-full` was skipped SHALL be reported as skipped, never as a review that ran.

When the bare flow skips `/ptp:review-full` for a prefix on the strength of an eligible
`stages/code.json` marker, the report SHALL name that prefix as **review-skipped** and SHALL carry the
marker's `timestamp`, `reviewers`, `gateState`, and `minSeverity`, together with the statement that the
marker's fingerprint was verified against **this change's recorded diff footprint** and its review
contract as they stand at that moment. The report SHALL NOT claim that the working tree as a whole was
verified, the fingerprint being scoped to the reviewed change's own footprint per `ptp-review-loop`. The
report SHALL NOT present the skip as a `/ptp:review-full` that ran in this invocation, SHALL NOT flatten
a `PHASE1_DONE_CODEX_SKIPPED` marker into a both-phases run, and SHALL distinguish skipped prefixes from
prefixes whose review actually ran.

When a marker was present but ineligible, the report SHALL name the reason (absent fingerprint, an
unrecognized version — `version: 1` included — a fingerprint mismatch and the component that changed,
which SHALL include the footprint digest (`footprintDigest`) among the components it can name, a
`cap-reached` terminal
state, a recorded severity floor weaker than the resolved one, or a `reviewers` set insufficient for the
reviewer set a review run at check time would produce) alongside the review that consequently ran.

`/ptp:archive`'s review-clean confirmation SHALL remain **performed, never self-answered**, in the outer
session. For a skipped prefix its evidence SHALL be the marker — its `timestamp`, `reviewers`,
`gateState`, `minSeverity`, and the verified fingerprint — presented as proof that the content this
change's review evaluated is byte-identical to the content now being archived, and never as a review
performed in this invocation. A withheld or declined confirmation SHALL stop that prefix exactly as it
does today. The command SHALL NOT weaken, reorder, or remove any `/ptp:archive` gate, and SHALL NOT
write, repair, or delete a marker.

#### Scenario: A skipped prefix is never reported as a review that ran

- **WHEN** the report renders a prefix whose review was skipped on marker evidence
- **THEN** it names the prefix as review-skipped with the marker's timestamp, reviewers, gate state, and
  severity floor, and no line claims a `/ptp:review-full` ran for it in this invocation

#### Scenario: The skip evidence names the change's footprint, not the whole tree

- **WHEN** the report states what the verified fingerprint covers
- **THEN** it names this change's recorded diff footprint and its review contract, and makes no claim
  about files outside that footprint

#### Scenario: A footprint-digest mismatch is named as such

- **WHEN** a marker is ineligible because its recomputed footprint digest differs from the recorded one
- **THEN** the report names `footprintDigest` as the component that changed, alongside the
  `/ptp:review-full` that consequently ran

#### Scenario: A mode-skip marker keeps its distinct gate state in the report

- **WHEN** the eligible marker's `gateState` is `PHASE1_DONE_CODEX_SKIPPED`
- **THEN** the report names that state rather than reporting `BOTH PHASES DONE`

#### Scenario: The archive confirmation is still put to the user

- **WHEN** a prefix's review was skipped and the flow reaches `/ptp:archive`
- **THEN** the review-clean confirmation is still asked in the outer session, carrying the marker as its
  evidence, and a withheld or declined confirmation stops that prefix with the entry's status unchanged

#### Scenario: An ineligible marker's reason is reported alongside the review that ran

- **WHEN** a marker exists but fails one of the eligibility conditions
- **THEN** the report names the failing reason and the `/ptp:review-full` terminal state that resulted
