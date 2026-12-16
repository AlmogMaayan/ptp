# Spec delta — 0042_04_github-projects-write-path-and-wiring — `backlog-continue`

**Capability target.** The existing **`backlog-continue`** capability
(`openspec/specs/backlog-continue/spec.md`), which owns target selection, the bare flow, the issue-text
flow, and the never-chain rule.

**Every requirement below is unconditional.** There is one backlog store — a GitHub Project — so no
requirement is backend-scoped and none carries a reading rule. Where the pre-change text named the backlog
file or a single durable write, the carried-forward text names the **store** and a **write group**.

## ADDED Requirements

### Requirement: The capability preflight is an aborting precondition ahead of target selection

`/ptp:backlog-continue` SHALL run its preconditions in exactly this order, all in the outer session:
(1) classify the invocation as bare or issue-text, including the token-only refusal; (2) **resolve the
backlog configuration and evaluate the capability preflight verdict**; (3) read, validate, and select the
target; (4) run the `ptp-branch-guard` preamble.

A verdict that permits only reads SHALL **STOP** the command, whose entire purpose is one write, and a
verdict reporting the store unusable or misconfigured SHALL **STOP** naming the cause and, where
applicable, what is missing — in every case having written nothing.

**The gate SHALL precede target selection**, and the reason SHALL be recorded: a command that provably
cannot write should not select a target and thereby imply that it might act.

**All three aborting preconditions — steps 1, 2, and 3 — SHALL precede the branch guard**, so no refusable
invocation and no unusable store causes a branch to be cut or a file to be edited. Every artifact that
counts the aborting preconditions SHALL count **three**.

#### Scenario: An unusable store aborts before a target is selected

- **WHEN** the capability preflight reports the store unusable, misconfigured, or read-only
- **THEN** the command STOPs naming the cause, selects no target, cuts no branch, and writes nothing

### Requirement: The resume write is one write group whose `changeEpics` retention plans no row

`/ptp:backlog-continue`'s guarded `blocked` → `done` write SHALL be dispatched as **one write group**: the
`runBaseline` clear as a payload write — normally reported `skipped-identical`, the entry having reached
`blocked` through a settle that already cleared it — and `status: done` as the single commit, dispatched
last.

The transition guard **owns** the write shape; this requirement SHALL add only the dispatch mapping and
SHALL restate none of the guard's conditions.

**"Retain `changeEpics` exactly as-is" SHALL mean plan no write for that field.** On a store with per-field
writes, retention is the absence of a row: `changeEpics` SHALL never appear in the resume write's journal,
SHALL never be a failed row, and SHALL carry no pre-write check.

The payoff SHALL be recorded, because it is what makes the retry shape valid without new machinery: the
command's candidate predicate — `status` is `blocked` **and** `changeEpics` is non-empty — therefore
**survives every partial failure** of this write.

The mandated pre-write step — re-read, re-validate, and re-confirm the target is still `blocked` with the
same `changeEpics` — SHALL be discharged by the write contract's two re-reads: the **pre-dispatch
snapshot** is that re-read-and-re-confirm, and the **pre-write field check** covers `status` and
`runBaseline`. `changeEpics` needs no check, no write being planned for it.

#### Scenario: The resume write plans no `changeEpics` row

- **WHEN** the resume write is planned
- **THEN** its journal contains a `runBaseline` row and a `status` row and no `changeEpics` row

#### Scenario: The pre-write re-confirmation is the snapshot

- **WHEN** the command re-confirms the target immediately before writing
- **THEN** that re-confirmation is the operation's pre-dispatch snapshot, and `status` and `runBaseline`
  additionally carry the pre-write field check

### Requirement: A partial resume write leaves the entry blocked and is never reported as finished

A resume write group whose verdict is neither `complete` nor `unresolved-commit` SHALL **commit no
transition**, leaving the entry at the status its snapshot observed — `blocked` — with `changeEpics`
intact, which is exactly what the transition guard already prescribes when any prefix fails to settle.
**That SHALL be stated as what the invocation knows and SHALL NOT be stated as a claim that the entry is
certainly still `blocked`**, the pre-write check being a detector and not a lock, so that this sentence
agrees with the report obligation below rather than contradicting it; where the group halted on a `status`
pre-write-check difference, the **actual** observed value SHALL be printed. `status` being the group's last dispatch, no `done` can
have been committed **partially** — it is either fully committed or not written.

**`unresolved-commit` is the exception and SHALL be reported as one.** There the `done` commit's response
was ambiguous and its verification read could not be completed, so the entry **may** be `done` and **may**
be `blocked`. The report SHALL name both possibilities, SHALL assert neither, SHALL NOT claim the entry
remains `blocked`, and SHALL direct the user to **inspect the entry** before re-invoking. The convergence
guarantee below SHALL NOT be offered for this verdict: it rests on the candidate predicate still holding,
and if the commit in fact landed the predicate no longer holds and a bare re-invocation would select a
different entry or none. The epic SHALL still NOT be reported as finished — an unknown commit is not a
known one — so this verdict reports **neither** finished **nor** unfinished, but unknown.

**The epic SHALL NOT be reported as finished.** The guard permits `done` only as this invocation's own
result, and a write group that did not complete has not produced it. A report SHALL NOT describe such an
invocation as having settled the entry.

For every other non-`complete` verdict, recovery SHALL be the command's own documented retry shape and SHALL add no new flow: because the write is
the **last** act, after every prefix has archived, a later **bare** re-invocation re-selects the same
candidate — the predicate still holding — finds **every** prefix absent from `openspec/changes/` and skips
it as already-archived, and reaches the write again, where the `runBaseline` clear re-dispatches as
`skipped-identical`. Successfully archived prefixes SHALL never be re-processed.

The partial report SHALL carry the verdict, the journal, the entry's status, which prefixes archived, and
the statement that a later bare re-invocation converges. The status SHALL be phrased as **what this
invocation knows** — that it committed no transition, so the entry is at the status the snapshot observed,
normally `blocked` — and SHALL print the **actual** value wherever the write group halted on a `status`
pre-write-check difference, since the pre-write check is a detector and not a lock and a concurrent hand
edit can have moved the card. It SHALL NOT be phrased as a claim that the entry is certainly still
`blocked`.

#### Scenario: A failed resume write leaves a retryable entry

- **WHEN** every prefix archived and the resume write group ends in a verdict that is neither `complete`
  nor `unresolved-commit`
- **THEN** the entry is still `blocked` with `changeEpics` unchanged, the candidate predicate still holds,
  and the report states that a later bare re-invocation converges

#### Scenario: A partial resume is never reported as a finished epic

- **WHEN** the resume write group returns `uncommitted-partial`
- **THEN** the report states the epic is not finished, and does not present the invocation as having
  settled the entry

#### Scenario: An unresolved resume commit reports neither outcome

- **WHEN** the resume write group returns `unresolved-commit`
- **THEN** the report names both possible statuses, asserts neither, does not claim the entry remains
  `blocked`, does not promise that a bare re-invocation converges, does not report the epic as finished,
  and directs the user to inspect the entry first

#### Scenario: A bare retry converges

- **WHEN** a bare `/ptp:backlog-continue` is re-invoked after a failed resume write
- **THEN** every prefix is skipped as already-archived, the `runBaseline` clear reports
  `skipped-identical`, and only the commit is dispatched

## MODIFIED Requirements

### Requirement: `/ptp:backlog-continue` identifies the single halted epic without guessing

`/ptp:backlog-continue` SHALL accept an optional free-text argument (issue notes) and SHALL take no change
id, backlog id, or other selector. It SHALL read the backlog store through the store contract's read path
and compute the candidate set as every entry whose `status` is `blocked` and whose `changeEpics` is
non-empty.

The read SHALL happen **after** the capability preflight verdict has been evaluated, so a command that
provably cannot write never selects a target.

- With **exactly one** candidate, the command SHALL act on it.
- With **zero** candidates, the command SHALL refuse, stating that no halted epic with a recorded change
  was found, and pointing at `/ptp:backlog-edit` for a possibly-reset entry.
- With **more than one** candidate, the command SHALL refuse, naming every candidate's id, title, and
  `changeEpics`, and SHALL NOT select one by recency or any other unstated heuristic.

#### Scenario: No halted epic exists

- **WHEN** `/ptp:backlog-continue` runs against a backlog with no `blocked` + non-empty-`changeEpics` entry
- **THEN** the command refuses, stating that no halted epic was found

#### Scenario: More than one halted epic exists

- **WHEN** two backlog entries are each `blocked` with non-empty `changeEpics`
- **THEN** the command refuses, naming both entries and their recorded `changeEpics`, and performs no
  action on either

#### Scenario: Selection follows the preflight

- **WHEN** the capability preflight STOPs the command
- **THEN** no candidate set is computed and no target is named

### Requirement: A bare invocation finishes the halted epic end-to-end

Given no argument (or only whitespace), `/ptp:backlog-continue` SHALL, for each change-epic prefix in the
candidate entry's `changeEpics`, in array order:

1. Locate the corresponding `openspec/changes/<prefix>_*` folder(s); if none exists (already archived),
   skip this prefix and note it in the report.
2. Change every remaining `- [ ]` line in that change's `tasks.md` to `- [x]`, inventing no new task line
   and removing none.
3. Re-run `npx -y openspec validate <change-id> --strict` and the project's build and test suites for that
   change's touched area. A failure SHALL stop processing for this prefix and SHALL be reported as a
   refusal naming the failing check; the backlog entry's status SHALL NOT change.
4. Invoke `/ptp:review-full <change-id>` and require its convergence gate (`BOTH PHASES DONE` or the
   `ptp-codex-mode` mode-skip terminal state) before continuing; non-convergence stops processing for this
   prefix without changing the backlog entry's status.
5. Invoke `/ptp:archive <change-id>` once review converges.

**Only once every prefix in `changeEpics` has archived successfully** SHALL the command perform the
`blocked → done` transition on the candidate entry, as **one write group**: the `runBaseline` clear
dispatched as a payload write and `status: done` as the single commit, dispatched last. "In one write"
SHALL be read as **one write group**, the store offering no whole-document write, and the command SHALL NOT
describe the transition as a single durable write.

If any prefix does not complete steps 3–5, the entry SHALL remain `blocked`, and the report SHALL state
which prefixes finished and which did not. If the write group itself ends in a verdict that is neither
`complete` nor `unresolved-commit`, the entry SHALL likewise remain `blocked` with `changeEpics` intact and
the epic SHALL NOT be reported as finished. Under `unresolved-commit` the `done` commit may or may not have
landed, so the entry SHALL NOT be asserted to remain `blocked`; that verdict is reported as **unknown**
per the partial-resume requirement, and the epic is still not reported as finished.

The bare flow SHALL NOT check off, verify, review, or archive on behalf of a manual-only task itself — it
re-verifies the automated checks and defers entirely to the user's own invocation as the sign-off for the
manual ones.

#### Scenario: Full success

- **WHEN** a candidate entry's single `changeEpics` prefix has an existing change folder whose `tasks.md`
  has unchecked tasks, and re-verification, review-full, archive, and the write group all succeed
- **THEN** the command checks off the remaining tasks, archives the change, and transitions the backlog
  entry to `done`, the `runBaseline` clear having been dispatched before the commit

#### Scenario: Re-verification catches a stale automated failure

- **WHEN** the bare flow's re-run of the project's build or test suite fails after the checkbox sign-off
- **THEN** the command refuses, naming the failing check, and the backlog entry remains `blocked` with
  `changeEpics` unchanged

#### Scenario: Review does not converge

- **WHEN** `/ptp:review-full` for a prefix ends in an iteration-cap terminal state
- **THEN** the command stops processing that prefix, does not archive it, and the backlog entry remains
  `blocked`
