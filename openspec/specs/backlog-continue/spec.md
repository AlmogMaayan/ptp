# backlog-continue Specification

## Purpose
TBD - created by archiving change 0038_01_backlog-continue-command. Update Purpose after archive.

## Requirements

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
4. Invoke `/ptp:archive <change-id>`. `/ptp:backlog-continue` SHALL NOT invoke `/ptp:review-full` and
   SHALL NOT evaluate any `stages/code.json` review-convergence marker on either flow: code review is
   `/ptp:full`'s responsibility, already driven to convergence for this change before it could reach
   `blocked` or `in-review` in the first place, and the `blocked`/`in-review` split this command settles
   concerns manual verification only.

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
  has unchecked tasks, and re-verification, archive, and the write group all succeed
- **THEN** the command checks off the remaining tasks, archives the change, and transitions the backlog
  entry to `done`, the `runBaseline` clear having been dispatched before the commit

#### Scenario: Re-verification catches a stale automated failure

- **WHEN** the bare flow's re-run of the project's build or test suite fails after the checkbox sign-off
- **THEN** the command refuses, naming the failing check, and the backlog entry remains `blocked` with
  `changeEpics` unchanged

#### Scenario: `/ptp:review-full` is never invoked from this command

- **WHEN** the bare flow processes any prefix, on either source status
- **THEN** the command invokes no `/ptp:review-full` and evaluates no `stages/code.json` marker; it
  proceeds directly from re-verification to `/ptp:archive`

### Requirement: An issue-text invocation drives a fix pass without transitioning status

Given a non-empty free-text argument, `/ptp:backlog-continue` SHALL treat it as a report of problems
found during manual verification and SHALL NOT perform any backlog status transition. It SHALL:

1. Select the first `changeEpics` prefix whose change folder still exists; if more than one prefix
   remains, it SHALL report that the entry halted with multiple prefixes and ask the user to specify
   which one the issue text concerns, rather than guessing.
2. Spawn a fix-pass agent, following `agents/ptp-apply.md`'s TDD discipline and its rule against
   inventing tasks not present in `tasks.md`, with a prompt carrying the change id, the current
   `tasks.md` state, and the user's issue text verbatim as the brief.
3. Require the fix-pass agent to re-run the relevant build/test/lint for touched files and re-validate
   `npx -y openspec validate <change-id> --strict` before reporting success.
4. Leave the candidate entry's `status` as `blocked` and `changeEpics` unchanged, and report what was
   fixed plus a reminder that a bare `/ptp:backlog-continue` is the next step once the user has
   manually re-verified.

It SHALL NOT re-check any manual-only task box, and SHALL NOT invoke `/ptp:review-full` or
`/ptp:archive`.

#### Scenario: A fix pass runs and the epic stays blocked

- **WHEN** `/ptp:backlog-continue` is invoked with issue text describing a problem in the halted
  change's UI behavior
- **THEN** a fix-pass agent patches the code/tests against the existing task list and the issue text,
  re-verifies, and the backlog entry remains `blocked` with `changeEpics` unchanged

#### Scenario: The fix pass needs a task not in the plan

- **WHEN** the fix-pass agent determines a genuinely new task is required to address the issue text
- **THEN** it stops and reports that rather than fabricating a new `tasks.md` entry, and the backlog
  entry remains `blocked`

### Requirement: `/ptp:backlog-continue` never chains into further backlog epics

`/ptp:backlog-continue` SHALL act on at most one backlog entry per invocation and SHALL NOT invoke or
resume `/ptp:backlog-run` after finishing (or failing to finish) that entry. Its report SHALL point at
`/ptp:backlog-run` as the separate, explicit next step for running the entries that carry the `ready`
status.

That pointer SHALL be worded as *the rest of the ready set as the store already holds it*, and SHALL NOT
be worded as though finishing this entry made other entries ready. Readiness is the `ready` status alone,
under the ready-set definition `ptp-backlog` owns; no entry's transition to `done` confers it on another,
and this capability SHALL NOT imply otherwise.

#### Scenario: Finishing one epic does not start the next

- **WHEN** `/ptp:backlog-continue`'s bare flow transitions its candidate entry to `done`, and other
  backlog entries already carry the `ready` status
- **THEN** the command's report states that those entries are ready and points at `/ptp:backlog-run`,
  without itself invoking it

#### Scenario: The report does not claim to have made other entries ready

- **WHEN** the bare flow finishes its candidate entry
- **THEN** the report SHALL NOT state or imply that any other entry became ready as a result, and SHALL
  attribute readiness to the `ready` status those entries already carried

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

### Requirement: The resume write names its transport dispatches

`/ptp:backlog-continue`'s resume write SHALL be stated in terms of the transport dispatches it produces:
the `runBaseline` clear is a **body** dispatch — the **joint title/body dispatch** the write contract
defines — and the `done` transition is the **field-value commit** that follows it.

Whether the title is sent alongside the `runBaseline` clear is the write contract's own rule, derived
**per content type**, and is neither restated nor overridden here: on a **draft-backed** target the
transport re-sends the title from the fresh read alongside the clear, since that route always sends both
carriers; on an **issue- or pull-request-backed** target the content mutation sends only the carrier with
a planned row, so the clear goes out **alone**, leaving the title untouched, since sending it there would
edit the repository object's title for no instruction that asked for it.

The write group SHALL remain **one** group with the clear as a payload row and `done` as the commit,
touching no other entry, and its existing `changeEpics` retention SHALL still be discharged by **planning
no row at all**. No second write shape SHALL enter the contract.

The resume write SHALL produce the **same write-group shape** on each of the three content types a board
item can carry — draft-backed, issue-backed and pull-request-backed: one group, the clear as its payload
row(s) and `done` as its commit, touching no other entry. The **payload row** SHALL be dispatched through
the route the write contract names for that content type, carrying the carrier it planned a row on and
leaving untouched the carrier it did not; the **commit** SHALL be dispatched through the field-value
route, which carries **no content-type check** and is therefore identical across all three. Being
**issue- or pull-request-backed** SHALL NOT be a ground for refusing the resume write, SHALL NOT be
raised as a precondition, and SHALL NOT appear as a condition inside the command's single refusal
contract. Where the target's card is backed by a real issue or pull request, the body dispatch edits
**that issue's or pull request's own body**; that is a consequence of the write path and is neither a
defect nor a reason to withhold the resume.

The write contract's **two fail-closed leaves** — a content type **outside those three**, and a content
type whose **content node id was not returned** by the read the write composes from — are **unaffected by
this requirement**. They are the write path's own, they refuse before anything is dispatched, and the
second is reported as a **transport defect**. Neither is a per-content-type body-carrier limitation of the
kind retired here, and nothing above licenses removing either.

The command's three ordered preconditions, its target-selection rules, its bare/issue-text split and its
branch-safety posture SHALL all be **unchanged** by this requirement.

The **issue-text flow SHALL be untouched**: it performs no board write at all, so no write-path
disposition of any kind can reach it.

#### Scenario: The resume write is one body dispatch and one commit

- **WHEN** the bare flow has settled every prefix in `changeEpics` on a draft-backed entry
- **THEN** the resume write dispatches the joint title/body write carrying the `runBaseline` clear and then
  the field-value commit writing `done`, as one write group touching no other entry

#### Scenario: An issue-backed target resumes like any other

- **WHEN** the resume target is an issue-backed entry and the bare flow has settled every prefix
- **THEN** the resume write is dispatched as the same single write group reaching `done`: the
  `runBaseline` clear goes out alone through the content mutation, leaving the carrier it planned no row
  on untouched, the `done` commit follows through the same field-value route a draft-backed entry uses,
  no content-type refusal fires, no second write shape is used, and the command's refusal contract gains
  no content-type ground

#### Scenario: The issue-text flow is unaffected

- **WHEN** `/ptp:backlog-continue` is invoked with issue text against an issue-backed entry
- **THEN** the fix pass runs normally, no board write is attempted, and no status transition occurs

### Requirement: The bare flow's step list names no review step

Every statement of the bare flow's steps SHALL describe it as: locate the change folder, check off
remaining tasks, re-verify, then drive `/ptp:archive <change-id>` — with **no** review step, gate, or
marker evaluation of any kind, on either source status (`blocked` or `in-review`).

This supersedes all prior wording that described the review as a gate satisfied by either an eligible
`stages/code.json` marker or a converged `/ptp:review-full` run. That gate is retired: `/ptp:archive` is
driven immediately once re-verification passes.

#### Scenario: The bare flow's step list matches for both source statuses

- **WHEN** this capability's statement of the bare flow's steps is read for a `blocked` target and for
  an `in-review` target
- **THEN** both name the same four steps, and neither mentions `/ptp:review-full` or a review marker

### Requirement: The change-folder lookup is anchored at the resolved workspace root and a wholly-absent prefix set is disclosed

`/ptp:backlog-continue` SHALL resolve the workspace root **once**, before target selection, hold it
fixed for the invocation, and perform the bare flow's `openspec/changes/<prefix>_*` lookup under **that
one bound root** rather than under a root re-resolved at lookup time. That an `openspec/…` literal is
workspace-relative at all is the `workspace` capability's own anchoring rule — owned by
`skills/ptp-workspace/SKILL.md` and established by an earlier slice of this epic — cited here and not
restated; this requirement adds only **which** root the lookup uses.

The binding SHALL happen **inside** the existing precondition that resolves the backlog configuration
and evaluates the capability preflight verdict — which cannot be resolved without it — and which already
precedes target selection. It SHALL add **no** precondition step and **no** new aborting precondition:
the ordered precondition list keeps its steps in the same order, and **no artifact's stated count of
aborting preconditions changes**. As with the runner, this slice SHALL NOT reconcile the divergence that
already exists between the count `openspec/specs/backlog-continue/spec.md` requires and the sub-step
enumeration `skills/ptp-backlog-continue/SKILL.md` states; that divergence predates this slice, is left
exactly as found, and SHALL NOT be treated as licensed or settled by it. Its existing behavior for a prefix naming no
folder — skip it, note it in the report as
already-archived or absent, and continue — SHALL be unchanged, that shape being the expected one for a
retry after a partial run.

Where **every** prefix in the candidate entry's `changeEpics` names no folder under the resolved
workspace root, the report SHALL name that root prominently beside the absent prefixes and SHALL state
that the settle archived nothing. That statement SHALL be a **disclosure**: it SHALL NOT refuse the
settle, SHALL NOT change the entry's status on its own, and SHALL NOT assert that a workspace mismatch
occurred, the store carrying nothing with which to establish one. Refusing on this ground SHALL NOT be
introduced, a refusal stranding a legitimate retry with no writer able to move the entry.

#### Scenario: The precondition list is unchanged

- **WHEN** the command's preconditions are inspected after this change
- **THEN** the workspace binding sits inside the configuration-and-preflight precondition, no step and
  no aborting precondition was added, the ordered list still runs classify → configuration-and-preflight
  → target selection → branch guard, and no artifact's stated count changed

#### Scenario: The lookup follows the resolved workspace

- **WHEN** the invocation's resolved workspace root is not the repository root and a prefix's change
  folder exists under that workspace
- **THEN** the folder is located, its tasks are checked off, and no lookup is attempted at the
  repository root

#### Scenario: An all-absent prefix set is disclosed rather than refused

- **WHEN** every prefix in the candidate's `changeEpics` names no folder under the resolved workspace
  root
- **THEN** the report names the resolved workspace root and the absent prefixes and states that the
  settle archived nothing, without refusing and without asserting that a mismatch occurred

### Requirement: The `phase:apply` mode selector and its accompanying issue text

`/ptp:backlog-continue` SHALL accept an optional `phase:apply` mode selector whose grammar,
detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule,
recognized-but-invalid refusal, and outer-session strip-before-use ordering are defined **by reference**
to `ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated. The body SHALL be an enum,
exactly `apply`; a body that is not `apply` (`phase:plan`, `phase:PLAN`, `phase:`) SHALL be
recognized-but-invalid and refuse exactly as `count:0` does. The token
SHALL persist nothing and SHALL be **recognized** rather than caught by the token-only refusal.

This **widens the precondition step-1 classification** (*The capability preflight is an aborting
precondition ahead of target selection*) to **bare, issue-text, or apply-mode**, detecting and
stripping a valid `phase:apply` candidate **first**; the precondition order, its count of **three**,
and branch-guard placement are unchanged. Apply-mode SHALL be a mode token, not a target selector: the
target stays store-resolved and the command still takes no change id, `epic:`/`story:` selector, or
backlog identifier.

A valid `phase:apply` candidate SHALL be **stripped before the residue is classified** by the existing
bare/issue-text rule: empty or whitespace-only residue carries **no brief**; residue containing issue
prose is the **verbatim brief**; residue that is **solely** other token-shaped words is a **refusal**
naming them, exactly as the standing token-only refusal specifies, and no apply flow runs.

**An accompanying brief SHALL be pass-through**: carried **verbatim** into every applied slice's apply
work as supplementary context, scoping, filtering, or reordering no slice.

#### Scenario: A valid apply body is recognized and bare apply carries no brief

- **WHEN** `/ptp:backlog-continue phase:apply` is invoked with no other text
- **THEN** the invocation is apply-mode with no brief, not caught by the token-only refusal

#### Scenario: An out-of-enum phase body refuses rather than falling back

- **WHEN** `phase:plan`, `phase:PLAN`, or `phase:` is supplied
- **THEN** the command refuses as recognized-but-invalid, exactly as `count:0` does, and no invalid body
  falls through to bare or issue-text

#### Scenario: Apply mode with only token-shaped residue refuses

- **WHEN** `/ptp:backlog-continue phase:apply model:opus.high` is invoked
- **THEN** the token is stripped, the residue `model:opus.high` is solely token-shaped, and the command
  refuses naming it as an unaccepted argument, running no apply flow

### Requirement: Apply-mode selects a `planned` candidate and drives `/ptp:full-apply` per prefix

Under `phase:apply`, the candidate class SHALL be every entry whose `status` is `planned` and whose
`changeEpics` is non-empty, superseding the bare/issue-text `blocked`/`in-review` set (*The candidate
set spans `blocked` and `in-review` with `blocked` taking precedence*) **for this mode only**; the
bare and issue-text flows SHALL NOT select a `planned` entry. The `malformed-entry` exclusion is
unchanged. Selection SHALL take the **head of `ptp-backlog`'s canonical order** and SHALL NOT refuse
for multiplicity, every `planned` candidate needing identical treatment. The report SHALL name the
entry chosen, how many `planned` candidates remain, and
`/ptp:backlog-continue phase:apply` for the next. With **zero** `planned` candidates the command SHALL
refuse, worded over the recorded change, pointing at `/ptp:backlog-edit` and
`/ptp:backlog-run phase:plan`.

For the selected candidate, for each prefix in `changeEpics` in **array order**, and for each of that
prefix's change folders in **ascending story order** under the **bound resolved workspace root**, the
command SHALL drive **`/ptp:full-apply`** — one drive per prefix, `/ptp:full-apply` owning per-slice
apply and review-full iteration. The lookup SHALL be anchored at that one bound root as the bare
flow's is; a prefix naming no folder SHALL be skipped and noted, and a wholly-absent prefix set SHALL
be disclosed rather than refused.

`/ptp:full-apply` SHALL own per-slice apply, `/ptp:review-full`, and `codex.mode` resolution;
`/ptp:backlog-continue` SHALL invoke `/ptp:review-full` **nowhere directly** and SHALL resolve
`codex.mode` **nowhere**, in apply-mode as on every other flow. Apply-mode SHALL run **unwrapped in the
outer session**, so the inline `/ptp:full-apply` Workflow is **level 1**, and apply-mode SHALL NOT be
wrapped in a `ptp-run-at-model` main run. A present brief SHALL be passed **verbatim** to each drive.

#### Scenario: Apply mode selects a `planned` candidate and applies every prefix

- **WHEN** `/ptp:backlog-continue phase:apply` runs against a `planned` entry whose `changeEpics` holds
  two prefixes
- **THEN** the command drives `/ptp:full-apply` for each prefix in array order, over each prefix's
  folders in ascending story order under the bound workspace root

#### Scenario: Zero `planned` candidates refuse

- **WHEN** `/ptp:backlog-continue phase:apply` runs against a board with no `planned` candidate
- **THEN** apply-mode refuses worded over the recorded change, pointing at `/ptp:backlog-edit` and
  `/ptp:backlog-run phase:plan`

#### Scenario: The bare flow never selects `planned`

- **WHEN** a bare `/ptp:backlog-continue` runs against a board whose only recorded-change entries are
  `planned`
- **THEN** the bare flow selects no `planned` entry

### Requirement: Apply-mode settles `planned` to `in-review` or `blocked` and reports the outcome

Apply-mode's convergence decision SHALL be **mechanical and all-or-nothing**: **converged** when every
slice of every prefix in `changeEpics` landed in `ptp-full-apply`'s `processed` bucket, **not
converged** on anything else — a slice left `applied (review pending)` or `never-started`, or an empty,
absent, or mixed report. A non-converged drive SHALL halt the settle.

On convergence the command SHALL commit **`planned → in-review`** (the row `0079_01` added) as **one
write group** — the `runBaseline` clear as a payload write, normally `skipped-identical`, and
`status: in-review` as the single commit dispatched last — with **`changeEpics` retained, no row planned
for it**, and **no `notes` line**. On a halt it SHALL commit **`planned → blocked`** as one write group,
appending a terminal-state `notes` line, clearing `runBaseline`, and retaining `changeEpics`. In both
branches the pre-write step — re-read and re-confirm the target is still `planned` with the same
`changeEpics` — SHALL be discharged by the write contract's two re-reads, and the command SHALL
**refuse rather than write** if the target changed.

A partial or failed settle write SHALL reuse the existing partial-resume contract with `planned` as the
source status, and the epic SHALL NOT be reported as settled on any non-`complete` write.

The command SHALL act on **at most one** backlog entry per invocation and SHALL never chain into
`/ptp:backlog-run`. A later **bare** `/ptp:backlog-continue` SHALL take a resulting `in-review` entry to
`done` under the unchanged `in-review → done` row; apply-mode SHALL write `done` nowhere. The apply-mode
report SHALL name the selected candidate, each prefix's results, the convergence outcome, the resulting
status, any brief, every unselected `planned` candidate with its next-invocation pointer, and the next
command.

#### Scenario: Apply-mode convergence settles `planned` to `in-review`

- **WHEN** apply-mode drives `/ptp:full-apply` and every slice of every prefix lands in the `processed`
  bucket
- **THEN** the command commits `planned → in-review` in one write group, the `runBaseline` clear
  dispatched first, `changeEpics` retained with no row planned, and no `notes` line appended

#### Scenario: A non-converged apply halts and settles `planned` to `blocked`

- **WHEN** apply-mode drives `/ptp:full-apply` and one slice is left `applied (review pending)`
- **THEN** the settle halts, the command commits `planned → blocked`, appending a terminal-state
  `notes` line and clearing `runBaseline`, with `changeEpics` retained

#### Scenario: An in-review result is taken to done by a later bare invocation

- **WHEN** apply-mode has settled an entry to `in-review` and `/ptp:backlog-continue` is later invoked
  bare
- **THEN** the bare flow takes it to `done` under the unchanged `in-review → done` row, apply-mode
  having written `done` nowhere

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

### Requirement: `/ptp:backlog-continue-and-deploy` runs the backlog-continue flow unchanged, then ships

`/ptp:backlog-continue-and-deploy` SHALL be a thin front door over the `ptp-backlog-continue-and-deploy` skill.  It SHALL accept the same argument forms as `/ptp:backlog-continue`.

Before any write or spawn, the skill SHALL STOP when HEAD is `master` or `main`, and SHALL STOP when `gh auth status` fails.

Phase A SHALL run the `ptp-backlog-continue` flow exactly as `/ptp:backlog-continue` runs it.  The `ptp-backlog-continue` skill SHALL NOT be edited, and its rule that it never commits, pushes, merges, or deploys SHALL stay.

The skill SHALL run in the outer session and SHALL NOT be wrapped in a `ptp-run-at-model` main run of its own.

#### Scenario: Invoked on the base branch

- **WHEN** `/ptp:backlog-continue-and-deploy` runs while HEAD is `master`
- **THEN** it STOPs before reading the backlog, cuts no branch, writes nothing, and spawns nothing

#### Scenario: The continue phase is unchanged

- **WHEN** `/ptp:backlog-continue-and-deploy` runs on a feature branch with a `blocked` candidate
- **THEN** target selection, sign-off, re-verification, the archive drive, and the `done` write happen exactly as `/ptp:backlog-continue` performs them

### Requirement: Deploy runs only after the bare flow settled every prefix

Phase B SHALL run only when the bare flow settled every prefix in the candidate's `changeEpics`, each archived in this invocation or found absent.

Phase B SHALL NOT run after the issue-text flow, after a `phase:apply` invocation, after any refusal that fires before every prefix settled, or when any prefix stalled at re-verification or archive.  In each of those cases the report SHALL say the deploy was not reached.

The outcome of the board `done` write SHALL NOT gate Phase B.  A write that is partial, refused over drift, or `unresolved-commit` SHALL be reported as the backlog-continue flow reports it, and the deploy SHALL still run.

When every prefix was already absent, Phase B SHALL still run, and the report SHALL say nothing was archived in this invocation.

#### Scenario: A prefix stalls

- **WHEN** one prefix fails its `openspec validate --strict` re-verification
- **THEN** no deploy runs, and the report names the stalled prefix and says the deploy was not reached

#### Scenario: Issue text is given

- **WHEN** `/ptp:backlog-continue-and-deploy "the button is misaligned"` runs
- **THEN** the issue-text fix pass runs as it does today, no deploy runs, and the report says the deploy was not reached

#### Scenario: The done write does not complete

- **WHEN** every prefix archived but the `done` write ends partial
- **THEN** the report carries that write's verdict, and the deploy still runs

### Requirement: The deploy runs once and its terminal state is relayed

Phase B SHALL run `ptp-deploy` exactly once, on the current feature branch, through one `ptp-run-at-model` run at `sonnet.medium` with start phase `commit` and mode `deploy`.

The skill SHALL relay the deploy's terminal state.  `completed` SHALL produce a ship summary.  `refused` SHALL be reported as a failure, never as success.  `needs-human-action` SHALL report the reason, the PR URL, and the follow-up `/ptp:deploy-pr-approved`.

The skill SHALL NOT approve its own PR and SHALL NOT use `--admin`.  A deploy that fails SHALL NOT revert `done`; after a `complete` `done` write the report SHALL say the epic was archived and marked done but not shipped.

#### Scenario: Approval required

- **WHEN** after a `complete` `done` write the deploy returns `needs-human-action` because branch protection requires a review
- **THEN** the report gives the PR URL and `/ptp:deploy-pr-approved`, and the entry stays `done`

#### Scenario: Deploy refused

- **WHEN** after a `complete` `done` write the deploy returns `refused` because its fix-loop budget ran out
- **THEN** the report states the refusal reason, says the work was archived and marked done but not shipped, and names `/ptp:deploy` as the next step
