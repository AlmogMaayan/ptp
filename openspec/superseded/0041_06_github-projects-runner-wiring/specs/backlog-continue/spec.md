# Spec delta — 0041_06_github-projects-runner-wiring → `backlog-continue`

**Capability placement.** This delta extends the existing **`backlog-continue`** capability
(`openspec/specs/backlog-continue/spec.md`), which owns target selection, the bare and issue-text flows,
and the single `blocked` → `done` write this slice routes through the resolved backend. The same
reasoning as the `backlog-run` delta applies: no delta on `backlog` (two siblings already emit into it),
and no new capability (these are modifications to a command contract that already exists here).

**Two MODIFIED requirements**, because each one's existing text names the local backlog file, its IO
protocol, or a single durable **write** directly and must become store-generic: target selection, and the
bare flow's `blocked` → `done` transition "in one write" — which on a per-field store is one write
**group**. Everything else is **ADDED and explicitly backend-scoped**.
Guard 4, its write shape, and the whole recovery machinery are the store contract's and are **cited, never
restated** — the same discipline this capability's skill already imposes.

## MODIFIED Requirements

### Requirement: `/ptp:backlog-continue` identifies the single halted epic without guessing

`/ptp:backlog-continue` SHALL accept an optional free-text argument (issue notes) and SHALL take no
change id, backlog id, or other selector.

Before reading the backlog it SHALL **resolve the backlog system and evaluate the resolved backend's
preflight verdict, once**, and SHALL dispose of the verdict exactly as `/ptp:backlog-run` does — a
`not-applicable` or `ready` verdict proceeds; a `read-only`, `unavailable`, or `misconfigured` verdict
**STOPs**, naming the reported cause and any missing configuration keys, having read nothing and written
nothing. The disposition table SHALL be **cited** to the `backlog-run` capability rather than duplicated.
The gate SHALL precede target selection, and the reason SHALL be recorded: this command exists to perform
exactly one write, so a command that provably cannot write SHALL NOT select a target and thereby imply it
might act. The verdict SHALL be resolved once per invocation.

It SHALL then read the backlog **through the resolved backend's read path**, applying the store
contract's tolerant read and writer-eligibility rule unchanged, and compute the candidate set as every
entry whose `status` is `blocked` and whose `changeEpics` is non-empty.

- With **exactly one** candidate, the command SHALL act on it.
- With **zero** candidates, the command SHALL refuse, stating that no halted epic with a recorded
  change was found, and pointing at `/ptp:backlog-edit` for a possibly-reset entry.
- With **more than one** candidate, the command SHALL refuse, naming every candidate's id, title, and
  `changeEpics`, and SHALL NOT select one by recency or any other unstated heuristic.

The **classification** of the invocation (bare versus issue text, and the token-only refusal) SHALL
remain the first precondition, ahead of the preflight gate, so a refusable argument costs no round trip.
All three aborting preconditions — classification, the preflight gate, and target selection — SHALL
precede the branch guard.

#### Scenario: No halted epic exists

- **WHEN** `/ptp:backlog-continue` runs against a backlog with no `blocked` + non-empty-`changeEpics`
  entry
- **THEN** the command refuses, stating that no halted epic was found

#### Scenario: More than one halted epic exists

- **WHEN** two backlog entries are each `blocked` with non-empty `changeEpics`
- **THEN** the command refuses, naming both entries and their recorded `changeEpics`, and performs no
  action on either

#### Scenario: A read-only backend stops before a target is selected

- **WHEN** the resolved backend's preflight verdict is `read-only`
- **THEN** the command STOPs before reading the backlog, names no candidate, cuts no branch, and writes
  nothing

#### Scenario: A token-only argument is refused before any preflight

- **WHEN** the argument consists solely of token-shaped words
- **THEN** the command refuses at classification, before the preflight is evaluated and before the
  backlog is read

### Requirement: A bare invocation finishes the halted epic end-to-end

**Reading rule.** The pre-change wording below SHALL be read store-generically. Where it says *in one
write*, it SHALL be read as **in one write group** — one group dispatched field by field with `status` last — whenever
the resolved backlog system supplies no atomic whole-document write; the mapping is the ADDED requirement
*The resume write dispatches through the resolved backend's ordered write sequence*'s and SHALL NOT be
restated here. Nothing else changes: the prefix loop, its five steps, the only-once-every-prefix-archived
condition, the remains-`blocked` outcome, and the manual-only-task posture are all unchanged, and on the
local-files system the text reads exactly as it does today.

Given no argument (or only whitespace), `/ptp:backlog-continue` SHALL, for each change-epic prefix in
the candidate entry's `changeEpics`, in array order:

1. Locate the corresponding `openspec/changes/<prefix>_*` folder(s); if none exists (already
   archived), skip this prefix and note it in the report.
2. Change every remaining `- [ ]` line in that change's `tasks.md` to `- [x]`, inventing no new task
   line and removing none.
3. Re-run `npx -y openspec validate <change-id> --strict` and the project's build and test suites for
   that change's touched area. A failure SHALL stop processing for this prefix and SHALL be reported
   as a refusal naming the failing check; the backlog entry's status SHALL NOT change.
4. Invoke `/ptp:review-full <change-id>` and require its convergence gate (`BOTH PHASES DONE` or the
   `ptp-codex-mode` mode-skip terminal state) before continuing; non-convergence stops processing for
   this prefix without changing the backlog entry's status.
5. Invoke `/ptp:archive <change-id>` once review converges.

**Only once every prefix in `changeEpics` has archived successfully** SHALL the command perform the
`blocked → done` transition (per the `backlog` capability's row 8) on the candidate entry, in one
write. If any prefix does not complete steps 3–5, the entry SHALL remain `blocked`, and the report
SHALL state which prefixes finished and which did not.

The bare flow SHALL NOT check off, verify, review, or archive on behalf of a manual-only task itself
— it re-verifies the automated checks and defers entirely to the user's own invocation as the sign-off
for the manual ones.

#### Scenario: Full success

- **WHEN** a candidate entry's single `changeEpics` prefix has an existing change folder whose
  `tasks.md` has unchecked tasks, and re-verification, review-full, and archive all succeed
- **THEN** the command checks off the remaining tasks, archives the change, and transitions the
  backlog entry to `done`

#### Scenario: Re-verification catches a stale automated failure

- **WHEN** the bare flow's re-run of the project's build or test suite fails after the checkbox
  sign-off
- **THEN** the command refuses, naming the failing check, and the backlog entry remains `blocked`
  with `changeEpics` unchanged

#### Scenario: Review does not converge

- **WHEN** `/ptp:review-full` for a prefix ends in an iteration-cap terminal state
- **THEN** the command stops processing that prefix, does not archive it, and the backlog entry
  remains `blocked`

#### Scenario: The single transition is one write group on a per-field store

- **WHEN** every prefix has archived and the resolved backlog system supplies no atomic whole-document
  write
- **THEN** the `blocked` → `done` transition is dispatched as exactly one write group with `status` last,
  and a group that does not complete leaves the entry `blocked` with `changeEpics` intact

## ADDED Requirements

### Requirement: The resume write dispatches through the resolved backend's ordered write sequence

The `blocked` → `done` resume write SHALL be dispatched as **one write group** through the resolved backend's ordered sequence whenever the resolved backlog system has no atomic whole-document write: the
`runBaseline` clear and `updatedAt` as **payload** writes, and `status: done` as the **single commit**
write, dispatched last. The write's **shape** is the store contract's guard 4 and SHALL be cited rather
than restated; this requirement adds only the dispatch mapping.

The write group SHALL touch **exactly one** entry, so the sequence's multi-entry ordering rule is not
exercised and the backend's backstop refusal against a multi-entry `status` write is trivially
satisfied. Dependency detection SHALL NOT run, because the write touches none of the fields whose change
is detection's trigger — and, where the resolved backend declares that it tracks no dependencies, because
the detection contract has no referent there at all.

On an entry reached through the halt path the `runBaseline` clear is normally a no-op and SHALL therefore
be reported as the backend's identical-value outcome rather than as a landed write.

#### Scenario: The resume write commits the status last

- **WHEN** the resume write runs against a backend with no whole-document write
- **THEN** the `runBaseline` clear is dispatched first and `status: done` is dispatched last
- **AND** a pre-existing null baseline is reported as an identical-value outcome, not as a landed write

### Requirement: `changeEpics` is retained by planning no write for it

Guard 4's requirement that the resume write **retain `changeEpics` exactly as-is** SHALL be implemented on
a per-field store as **planning no write for that field**: it SHALL NOT appear in the write journal, SHALL
NOT be a candidate for a failed row, and SHALL NOT require a pre-write field check.

The consequence SHALL be stated, because a later requirement depends on it: the candidate predicate —
`status` is `blocked` **and** `changeEpics` is non-empty — therefore **survives every partial failure** of
this write group.

#### Scenario: A partial resume write leaves the candidate predicate intact

- **WHEN** the resume write's payload lands and its status dispatch fails
- **THEN** `changeEpics` is unchanged and never appeared in the journal, and the entry still satisfies
  the candidate predicate

### Requirement: A partial resume write leaves the entry `blocked` and is recovered by the existing retry shape

When the resume write's terminal verdict is not `complete`, the entry SHALL be left **`blocked` with
`changeEpics` intact**, and the contract SHALL state that this is **exactly what guard 4 already
prescribes** when any prefix fails to settle — no new state and no new rule.

Recovery SHALL be the command's existing retry shape, cited and not rewritten: a later **bare**
re-invocation re-selects the same candidate (the predicate having survived), finds **every** recorded
prefix absent from `openspec/changes/` and skips it as already-archived, and reaches the resume write
again, where the `runBaseline` clear reports the backend's identical-value outcome. The command SHALL NOT
re-dispatch the failed write group within the same invocation.

The report SHALL name the verdict, the journal, the entry's `blocked` status, which prefixes archived,
and that a later bare re-invocation converges.

#### Scenario: A retry after a failed resume write settles the entry

- **WHEN** every prefix archived, the resume write failed partway, and the user re-invokes bare
- **THEN** the same candidate is selected, every prefix is skipped as already-archived, and the resume
  write completes, transitioning the entry to `done`

### Requirement: The mandated pre-write re-read maps onto the backend's two re-reads

On a per-field store, the command's requirement to re-read and re-validate immediately before the write and re-confirm that the target is still `blocked` with the same `changeEpics` SHALL be satisfied by the
resolved backend's **two** re-reads: its pre-dispatch snapshot is the re-read and re-confirmation, and its
pre-write field check covers `status` and `runBaseline`. `changeEpics` SHALL need no pre-write check
because no write is planned for it.

A difference found by either re-read SHALL **refuse rather than write**, exactly as the existing rule
requires, and the report SHALL name the field and both values.

#### Scenario: A concurrent status change refuses the resume write

- **WHEN** the entry's `status` changes between the pre-dispatch snapshot and the commit dispatch
- **THEN** no `status` write is dispatched, the command refuses, and the report names the field with both
  values

### Requirement: Where the resolved backend tracks no dependencies, `blocked` SHALL NOT be attributed to a dependency rejection

The command's contract SHALL state, whenever the resolved backlog system's backend declares that it does **not** track dependencies, that **nothing sets an entry to `blocked` through a dependency-rejection mechanism there, because there are no rejections** — no `dependencyRejected` field, no proposed edge, and no
refusal to record. The row-8 candidate SHALL therefore be understood to have reached `blocked` through the
**backend-agnostic** transitions the store contract defines, of which the runner's own settle write on a
non-converged epic is the one this capability's callers exercise.

No requirement, report, or explanatory sentence SHALL present dependency-based blocking as the usual — or
even an available — route to `blocked` on such a backend. The candidate predicate (`status` is `blocked` and
`changeEpics` is non-empty), guard 4's write shape, and the retry shape SHALL be unchanged by this
requirement, which is provenance only.

#### Scenario: A blocked candidate is not explained by a rejected dependency

- **WHEN** the command selects its single candidate against a backend that tracks no dependencies
- **THEN** the contract attributes the `blocked` status to a backend-agnostic transition, names no
  dependency rejection, and applies the unchanged candidate predicate

### Requirement: A non-complete resume write is never reported as a finished epic

The command SHALL NOT report the epic as finished, done, or settled when the resume write's verdict is
not `complete`. Guard 4 permits `done` **only** as the direct, same-invocation result of this command's
own review-full-then-archive sequence settling every recorded prefix, and an uncommitted-partial write
has not produced it. The report SHALL state that the entry remains `blocked` and that a bare
re-invocation is the next step.

The issue-text flow SHALL be unaffected by this requirement and by every other requirement of this
delta except the preflight gate, because it performs no backlog write at all.

#### Scenario: A partial resume write is reported as unfinished

- **WHEN** the resume write returns a non-complete verdict
- **THEN** the report states that the entry remains `blocked`, does not describe the epic as finished,
  and points at a bare re-invocation
