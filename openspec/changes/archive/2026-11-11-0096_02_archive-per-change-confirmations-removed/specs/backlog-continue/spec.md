## MODIFIED Requirements

### Requirement: The resume write reaches `done` from `in-review` under the same same-invocation proof

The bare flow's steps SHALL be unchanged for an `in-review` target: locate each prefix's change
folders, flip every remaining `- [ ]`, re-verify with `npx -y openspec validate <change-id> --strict`
plus the project's build and test suites, and drive `/ptp:archive <change-id>`. No `/ptp:review-full`
invocation and no `stages/code.json` marker evaluation occurs on this or any other target — code review
is already converged before this command runs.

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

- **WHEN** the bare flow re-verifies and `/ptp:archive` succeeds for the single prefix of an
  `in-review` entry, with no `/ptp:review-full` invoked
- **THEN** the command writes `status: done` in one write group, the `runBaseline` clear dispatched
  first, and the report names `in-review` as the source status

#### Scenario: An unchecked task on an in-review target is named, not refused

- **WHEN** an `in-review` entry's change folder still holds an unchecked `- [ ]` task
- **THEN** the bare flow flips it, names the entry, folder, and task line in the report as
  contradicting the convergence that produced `in-review`, and continues

#### Scenario: A stalled archive leaves an in-review entry in-review

- **WHEN** `/ptp:archive` refuses one of an `in-review` entry's prefixes on its tasks-complete or
  validation gate
- **THEN** that prefix stops, no transition occurs, and the entry remains `in-review` with
  `changeEpics` unchanged

#### Scenario: The issue-text flow leaves an in-review entry untouched

- **WHEN** `/ptp:backlog-continue` is invoked with issue text while its selected target is `in-review`
- **THEN** a fix pass runs against the chosen change, no status is written, the entry remains
  `in-review`, and the report points at a bare re-invocation

## REMOVED Requirements

### Requirement: `/ptp:backlog-continue` never invokes `/ptp:review-full` or evaluates a review marker

**Reason**: Its review-clean confirmation is no longer asked, so the withheld-or-declined stop it required is unreachable.

**Migration**: See *`/ptp:backlog-continue` never invokes `/ptp:review-full`, evaluates a review marker, or asks an archive question*.

## ADDED Requirements

### Requirement: `/ptp:backlog-continue` never invokes `/ptp:review-full`, evaluates a review marker, or asks an archive question

`/ptp:backlog-continue` SHALL NOT invoke `/ptp:review-full` and SHALL NOT read any `stages/code.json` marker, on any flow, prefix or source status.  `/ptp:full`'s apply-convergence gate already converged review before the change could reach `blocked` or `in-review`.

`/ptp:archive`'s review-assumed-clean notice SHALL be printed, never asked, in the outer session.  Its evidence SHALL be that apply-convergence gate plus this invocation's own sign-off, never a review run in this invocation.  The command SHALL ask no archive question and SHALL NOT weaken, reorder, or remove any `/ptp:archive` gate.

#### Scenario: The archive notice carries no review-run evidence

- **WHEN** the bare flow reaches `/ptp:archive` for a prefix
- **THEN** the notice's evidence is `/ptp:full`'s converged review plus this invocation's sign-off,
  never a `/ptp:review-full` run or a marker

#### Scenario: The archive notices are printed, never asked

- **WHEN** the bare flow reaches `/ptp:archive` for any prefix
- **THEN** both notices print before that prefix's archive runs, and no question is asked
