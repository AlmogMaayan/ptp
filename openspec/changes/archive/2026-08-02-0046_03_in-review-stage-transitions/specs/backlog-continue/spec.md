# backlog-continue — spec delta for `0046_03_in-review-stage-transitions`

## ADDED Requirements

### Requirement: The candidate set spans `blocked` and `in-review` with `blocked` taking precedence

`/ptp:backlog-continue`'s candidate set SHALL be every entry whose `status` is `blocked` **or**
`in-review` and whose `changeEpics` is non-empty, superseding the predicate that named `blocked` alone.
The exclusions applied before the predicate SHALL be unchanged: an entry carrying a `malformed-entry`
on its own `status` or `changeEpics` SHALL never be a candidate, from either source status.

Selection SHALL resolve in two steps:

1. **If any candidate is `blocked`**, selection SHALL proceed over the `blocked` candidates **alone**,
   under the existing rule unchanged — exactly one proceeds, and more than one refuses, naming every
   `blocked` candidate's id, title, and `changeEpics` and acting on none. The command's behavior in
   this case SHALL be identical to its behavior before this change, the `in-review` path being purely
   additive. The report SHALL additionally name every `in-review` candidate it did not select, so none
   is silently ignored.
2. **Otherwise**, selection SHALL take the **head of `ptp-backlog`'s canonical order** among the
   `in-review` candidates, and SHALL NOT refuse for multiplicity. The report SHALL name the entry
   chosen, how many `in-review` candidates remain, and `/ptp:backlog-continue` as the way to take the
   next one.

With **zero** candidates of either status the command SHALL refuse, stating that no `blocked` entry
carries a recorded change and no `in-review` entry carries one either — **both limbs worded over the
recorded change**, so the refusal stays true when an `in-review` entry exists with an empty
`changeEpics` — and pointing at `/ptp:backlog-edit` for an entry the user believes should qualify.

The rule that **no tie-break exists and none may be invented** SHALL be **scoped to `blocked`** rather
than deleted, and the contract SHALL state why it does not reach `in-review`: among `blocked`
candidates the open question is **which halt the user means**, a question of intent that no stored
field can answer, the store persisting no attempt id, no attempt boundary, and no per-attempt grouping
of `changeEpics`; among `in-review` candidates there is no question of intent, every one needing the
identical treatment, so the only open question is **which one first** — a schedule, answered by the
canonical order `ptp-backlog` already owns and which this capability **cites rather than defines**.

Every surviving statement that a **multiple-candidate** invocation refuses — in the command's own hard
rules, its preconditions, and the skill's report contract — SHALL be scoped to multiple **`blocked`**
candidates. Several `in-review` candidates SHALL resolve to a selected target and SHALL produce an
acting report, never a refusal, and no rule SHALL characterize that selection as a guess: the canonical
order is published by `ptp-backlog` and cited here.

`/ptp:backlog-continue` SHALL still act on **at most one** backlog entry per invocation and SHALL still
never chain into `/ptp:backlog-run`.

#### Scenario: Several `in-review` candidates do not cause a refusal

- **WHEN** a five-round `/ptp:backlog-run` leaves five entries `in-review` and no entry `blocked`, and
  `/ptp:backlog-continue` is invoked bare
- **THEN** the command selects the canonical-order head, acts on it alone, and reports how many
  `in-review` candidates remain and how to take the next one

#### Scenario: A blocked candidate suppresses the in-review path entirely

- **WHEN** the backlog holds one `blocked` entry with a recorded change and three `in-review` entries
- **THEN** the command selects the `blocked` entry under its unchanged rule and names the three
  `in-review` entries it did not select

#### Scenario: Two blocked candidates still refuse

- **WHEN** the backlog holds two `blocked` entries with recorded changes and any number of `in-review`
  entries
- **THEN** the command refuses, naming both `blocked` candidates, and acts on none

### Requirement: The resume write reaches `done` from `in-review` under the same same-invocation proof

The bare flow's steps SHALL be unchanged for an `in-review` target: locate each prefix's change
folders, flip every remaining `- [ ]`, re-verify with `npx -y openspec validate <change-id> --strict`
plus the project's build and test suites, drive `/ptp:review-full <change-id>` to its convergence gate,
and drive `/ptp:archive <change-id>`.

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

- **WHEN** the bare flow drives review-full to convergence and `/ptp:archive` successfully for the
  single prefix of an `in-review` entry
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
