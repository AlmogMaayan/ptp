## ADDED Requirements

### Requirement: The bare flow's review step is described as a gate with two satisfiers

Every statement of the bare flow's steps SHALL describe its review step as a **gate** rather than as an
unconditional drive of `/ptp:review-full`. The gate SHALL be described as satisfied either by an eligible
`stages/code.json` review-convergence marker, which the invocation re-proves and which causes
`/ptp:review-full` to be skipped for that prefix, or — when the marker is ineligible for any reason,
including its absence — by `/ptp:review-full <change-id>` invoked and driven to its convergence gate.

This supersedes the inherited wording under which the bare flow's steps for an `in-review` target were
stated as "locate the change folders, flip every remaining `- [ ]`, re-verify, **drive
`/ptp:review-full <change-id>` to its convergence gate**, and drive `/ptp:archive <change-id>`" — a
restatement of the review as unconditional work that contradicts this capability's own
marker-evaluation requirement, under which the review is skipped whenever the marker is eligible. That
wording is retired by the MODIFIED requirement below. The other steps of that sequence — the folder
lookup, the checkbox flip, the re-verification, and the `/ptp:archive` drive — SHALL be unchanged for an
`in-review` target, and the requirement's claim that the steps are otherwise the same for both source
statuses SHALL be preserved.

The corrected wording SHALL name the gate at that altitude only. It SHALL NOT restate the marker's
eligibility predicate, its conditions, its fingerprint, or its stage naming, all of which this capability
already cites to their owners; and it SHALL NOT be worded so as to assert that the review is never
re-run.

Every scenario of this capability that describes the bare flow reaching `done` from an `in-review` target
SHALL be worded over the **gate** rather than over a `/ptp:review-full` run, so a satisfied-by-marker
invocation and a satisfied-by-review invocation both match it.

The order of the flow SHALL be unchanged: the checkbox flip precedes the marker evaluation, the marker
evaluation precedes the review or its skip, and the archive follows the gate. No new step, refusal,
report field, or write is introduced, and the `done` write and its guard are untouched.

#### Scenario: The bare flow's step list names a gate

- **WHEN** this capability's statement of the bare flow's steps for an `in-review` target is read
- **THEN** the review step names a gate satisfied by an eligible marker or by a converged
  `/ptp:review-full`, and no sentence mandates `/ptp:review-full` unconditionally

#### Scenario: The step list agrees with the marker-evaluation requirement

- **WHEN** the bare flow's step list is compared with this capability's marker-evaluation requirement
- **THEN** the two agree that `/ptp:review-full` is invoked only when the marker is ineligible, and
  neither contradicts the other

#### Scenario: A marker-satisfied settle still matches the settling scenario

- **WHEN** the bare flow settles an `in-review` entry whose single prefix carries an eligible marker, so
  no `/ptp:review-full` is invoked, and `/ptp:archive` succeeds
- **THEN** the capability's scenario for an `in-review` epic reaching `done` matches, the command writes
  `status: done` in one write group, and the report names the prefix as review-skipped with the marker's
  evidence

#### Scenario: An ineligible marker still requires the full review

- **WHEN** the bare flow reaches the gate for a prefix whose marker is absent or ineligible
- **THEN** `/ptp:review-full <change-id>` is invoked and its convergence gate required, exactly as before
  this change, and no wording of the capability suggests the review was skipped

#### Scenario: The corrected wording restates no eligibility rule

- **WHEN** the corrected review-step wording is inspected
- **THEN** it names the marker and the review as the gate's two satisfiers and restates neither the
  eligibility conditions, the fingerprint, nor the marker's stage naming

## MODIFIED Requirements

### Requirement: The resume write reaches `done` from `in-review` under the same same-invocation proof

The bare flow's steps SHALL be unchanged for an `in-review` target: locate each prefix's change
folders, flip every remaining `- [ ]`, re-verify with `npx -y openspec validate <change-id> --strict`
plus the project's build and test suites, satisfy the **review gate** — an eligible `stages/code.json`
review-convergence marker, which the invocation re-proves and which skips `/ptp:review-full` for that
prefix, or, when the marker is ineligible for any reason including its absence, `/ptp:review-full
<change-id>` driven to its convergence gate — and drive `/ptp:archive <change-id>`.

On an `in-review` target the checkbox step SHALL be documented as **expected to be a no-op**, every
slice having landed in `ptp-full-apply`'s `processed` bucket for the epic to have reached `in-review`.
A residual `- [ ]` SHALL be treated as a **contradiction with that convergence**: the bare invocation
remains the sign-off, the box is still flipped, and the report SHALL name the entry, the change folder,
and the task line prominently. It SHALL NOT be a refusal, refusing there stranding the entry with no
writer able to move it.

Only once **every** prefix in `changeEpics` has been settled — archived in this invocation, or found
absent — SHALL the command perform the `done` write, which SHALL be the `blocked` → `done` or
`in-review` → `done` row according to the target's own source status, under one widened guard and
**one** write shape: the `runBaseline` clear dispatched as a payload write and `status: done` as the
single commit, `changeEpics` retained with **no row planned** for it and therefore no pre-write check.
The pre-write re-read SHALL re-confirm the target is still in **the status it was selected in** with
the same `changeEpics`, and SHALL refuse rather than write if it changed.

Wherever the contract previously said the entry "stays `blocked`" on a stall or a partial write, it
SHALL say the entry stays in its **existing status** — `blocked` or `in-review`. The retry shape SHALL
be unchanged and SHALL still rest on the candidate predicate surviving every partial failure, which it
does from either source status. Under `unresolved-commit` the command SHALL still assert neither
outcome, naming both possible statuses and directing inspection before re-invoking.

The issue-text flow SHALL remain **status-agnostic** and SHALL write no backlog entry at all: the
target keeps whatever status it had, `blocked` or `in-review`, its `changeEpics` is unchanged, and the
report SHALL name the bare `/ptp:backlog-continue` as the next step from either.

The report SHALL name the target's **source status**, so a reader can tell which half of the guard's
proof this invocation supplied — the convergence a `blocked` run never had, or the archive an
`in-review` epic's runner was forbidden to perform.

#### Scenario: An `in-review` epic is archived and settled to `done`

- **WHEN** the bare flow satisfies the review gate — by re-proving an eligible marker or by driving
  `/ptp:review-full` to convergence — and `/ptp:archive` succeeds for the single prefix of an
  `in-review` entry
- **THEN** the command writes `status: done` in one write group, the `runBaseline` clear dispatched
  first, and the report names `in-review` as the source status

#### Scenario: An unchecked task on an in-review target is named, not refused

- **WHEN** an `in-review` entry's change folder still holds an unchecked `- [ ]` task
- **THEN** the bare flow flips it, names the entry, folder, and task line in the report as
  contradicting the convergence that produced `in-review`, and continues

#### Scenario: A stalled archive leaves an in-review entry in-review

- **WHEN** `/ptp:archive`'s review-clean confirmation is declined for one of an `in-review` entry's
  prefixes
- **THEN** that prefix stops, no transition occurs, and the entry remains `in-review` with
  `changeEpics` unchanged

#### Scenario: The issue-text flow leaves an in-review entry untouched

- **WHEN** `/ptp:backlog-continue` is invoked with issue text while its selected target is `in-review`
- **THEN** a fix pass runs against the chosen change, no status is written, the entry remains
  `in-review`, and the report points at a bare re-invocation
