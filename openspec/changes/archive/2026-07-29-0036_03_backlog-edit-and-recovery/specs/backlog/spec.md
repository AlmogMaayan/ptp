## ADDED Requirements

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL accept a required first positional backlog id followed by a free-text edit
instruction, and SHALL **directly target** exactly one entry per invocation. A missing positional id,
a positional id absent from the backlog file, or more than one positional id SHALL be refused. The
refusal SHALL count **positional target ids only**: ids named inside the free-text instruction are
mutation operands — an edge edit necessarily names one — and SHALL NOT be counted as additional
targets. The only other entries an
invocation may modify are the reverse-edge write-targets of the inherited detection contract, which
land in the same single write and SHALL each be named in the report. Backlog ids SHALL NOT be routed through
`ptp-change-selector`, whose `epic:` / `story:` grammar addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model` (an invalid or duplicated candidate STOPs
before the guard and before any spawn); require both a positional backlog id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer
session — before the branch guard and before any main run — reporting what is missing, mirroring
`/ptp:backlog-add`'s empty-request STOP, since an invocation such as `/ptp:backlog-edit BK-0001
model:opus.high` leaves nothing to interpret into a mutation; run the `ptp-branch-guard` preamble;
then start exactly one
`ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt states
that the main run's own branch-guard check is a no-op and that it must not launch `ptp-branch-prep`.
The main run SHALL start no further main run.

The command SHALL run the following steps in this fixed order: (1) read and validate the whole file
through the `ptp-backlog` validator and STOP exactly where that validator obliges a writer to STOP —
on any **fatal** problem, on `duplicate-id`, and on a `malformed-entry` on an entry's `id` — while
**proceeding** over the five **writer-eligible structural defects** (`unknown-id`, `self-edge`,
`cycle`, `depends-and-rejected`, and a `malformed-entry` on a non-`id` field), which the validator
explicitly declines to refuse over so that a defective backlog stays repairable through ptp.
`/ptp:backlog-edit` is the command that performs those repairs, so a STOP there would make them
unreachable. That set SHALL be named as `0036_02` names it rather than described as "graph-level",
since a `malformed-entry` on a non-`id` field is not a graph defect. Every
outstanding structural problem SHALL be named in the report; (2) resolve the target entry; (3) classify the instruction into a mutation set;
(4) check any requested status change against the transition table **first** — refusing a no-op
write, a row absent from the table, and every runner-only row there, naming the row and its
performer, so that an illegal request is never instead answered with an availability table it cannot
satisfy — and then apply the recovery gate whenever the target's status is `in-progress` and the
instruction would change **its status** — reconciling first when the entry is stale, and evaluating the gate on the
entry's existing holdings alone when `runBaseline` is null; an edit touching only fields or edges of
an `in-progress` entry is not recovery-gated; (5) apply the user's own
field, edge, and status edits; (6) re-run detection when applicable; (7) perform **one** whole-file
read-modify-write carrying every mutation of the invocation, including every `runBaseline` clear;
(8) report.

An instruction that resolves to no recognizable mutation SHALL be refused. If any step refuses,
nothing SHALL be written to the backlog file. That guarantee SHALL be scoped to
`openspec/backlog.json`: the outer-session `ptp-branch-guard` preamble runs before the main run and
MAY already have cut a feature branch, and the command SHALL NOT be described as having left the
repository untouched. The command SHALL be autonomous — it SHALL NOT ask clarifying questions;
where an instruction is ambiguous in a way that could defeat a guard it SHALL refuse and print what
is available instead.

#### Scenario: An empty edit instruction refuses before the branch guard

- **WHEN** `/ptp:backlog-edit` is invoked with a backlog id but no edit instruction, or with an
  instruction that is empty once a valid `model:` token is stripped
- **THEN** the command STOPs in the outer session before the branch guard and before any main run,
  reporting that an edit instruction is required, and no mutation is invented

#### Scenario: An unknown backlog id is refused

- **WHEN** `/ptp:backlog-edit` is invoked with an id that no entry in the backlog file carries
- **THEN** it refuses, lists the valid ids, and writes nothing

#### Scenario: Every mutation of one invocation lands in a single write

- **WHEN** one invocation changes a field, settles `dependencyRejected`, applies a disposition, and
  clears `runBaseline`
- **THEN** all of those changes are persisted by exactly one whole-file write, and a refusal at any
  step leaves the file byte-unchanged

#### Scenario: A writer-fatal defect stops the edit

- **WHEN** the backlog file is unparseable, carries an unsupported `version`, holds a duplicate id,
  or holds a `malformed-entry` on an entry's `id`
- **THEN** the command STOPs naming the defect and writes nothing

#### Scenario: A writer-eligible structural defect does not stop the edit that would repair it

- **WHEN** the backlog file contains a cycle, a dangling edge, a self-edge, an id in both
  `dependsOn` and `dependencyRejected`, or a `malformed-entry` on a non-`id` field
- **THEN** the command proceeds, because the validator declines to refuse a writer over those
  problems so the file stays repairable, the user's edit is applied in the single write, no detected
  edge is written in that operation, and the report names every outstanding structural problem

### Requirement: Edit-time re-detection runs after the user's own edits and only when warranted

`/ptp:backlog-edit` SHALL re-run the dependency-detection contract owned by `ptp-backlog` **after**
the user's own field and edge edits have been applied within the invocation, so that an edge the user
removed in this invocation is already present in `dependencyRejected` when detection runs and cannot
be resurrected by it.

Re-detection SHALL run when, and only when, the invocation changed `title`, `description`,
`dependsOn`, or `dependencyRejected` on the target entry. An invocation that changes only `status`,
only `notes`, or only recovery state SHALL NOT re-run detection.

Re-detection SHALL additionally be **suppressed** — whatever that trigger says — when the file as
loaded carried any of the five writer-eligible structural defects, because the detection contract
makes suppression a property of the contract itself rather than of any one writer. In that case the
user's own edit SHALL still be applied in the invocation's single write, **no** detected edge SHALL
be written in that operation, and the defect SHALL be reported. Suppression SHALL be keyed on the
file **as loaded**, so the invocation that repairs the last defect is itself detection-free and a
later invocation loading a sound file runs detection normally. Suppression SHALL govern detection's
candidates only and SHALL NOT relax the unknown-id, self-edge, or cycle checks applied to the user's
own edge edits.

The report SHALL state whether detection ran, and when it did not, SHALL state whether the trigger
was unmet or a writer-eligible structural defect suppressed it, naming that defect.

When detection runs, it SHALL do so under the contract's existing rules without modification —
mandatory bidirectional analysis, additive-only writes, the rejection check applied to the entry
being written to, the restriction of automatic writes to targets that are `pending`, `blocked`, or
`cancelled`, the whole-candidate-set cycle check with atomic refusal, and the obligation to name
every entry modified and every candidate edge refused.

The user's own `title`, `description`, and `notes` edits SHALL be this command's **primary write**,
governed by this contract, and SHALL NOT be performed by detection — which the detection contract
forbids from modifying those three fields on any entry, the invocation's own subject included.

Because `/ptp:backlog-edit` is the only command that re-runs detection over entries that already
carry edges, it SHALL implement the contract's already-present-edge precedence explicitly: a
candidate edge already present in the write-target's `dependsOn` SHALL be settled **first**, as an
ordinary no-op, ahead of every refusal check **including the target-status check**. Such an edge on a
`done` or `in-progress` write-target SHALL be a silent no-op, its existing `dependencyEvidence` SHALL
be left untouched, and it SHALL NOT be reported as a `target-status` refusal, because detection is
attempting no write for it at all.

The `unknown-id` and `self-edge` grounds, which the detection contract retains as backstops solely
because this command supplies user-originated candidate edges, SHALL be ordinary outcomes when they
fire against a user-supplied edge. Either ground firing against a **detection-proposed** candidate
SHALL be reported as an upstream contract violation rather than as a routine refusal.

#### Scenario: A just-removed edge is not resurrected in the same invocation

- **WHEN** an invocation removes `BK-0005` from the target's `dependsOn` and then re-runs detection
- **THEN** detection sees `BK-0005` in `dependencyRejected` and does not re-add it

#### Scenario: A pure status edit does not re-run detection

- **WHEN** the invocation's only mutation is a status transition or a recovery disposition
- **THEN** detection does not run, no other entry is modified, and the report says detection did not
  run because its trigger was unmet

#### Scenario: A writer-eligible structural defect suppresses re-detection

- **WHEN** an edit changes the target's `dependsOn` in a file that as loaded carried a cycle, a
  dangling edge, a self-edge, a `depends-and-rejected` id, or a `malformed-entry` on a non-`id` field
- **THEN** the user's edge edit is still applied in the single write, no detected edge is written in
  that operation, and the report names the defect as the reason detection did not run

#### Scenario: An already-present edge on an in-progress target is a no-op, not a refusal

- **WHEN** re-detection proposes a candidate that already exists in a `done` or `in-progress`
  write-target's `dependsOn`
- **THEN** it is settled as a no-op ahead of the target-status check, its `dependencyEvidence` is left
  untouched, and it is not reported as a `target-status` refusal

### Requirement: Removing and re-adding a dependency edge settles the rejection and evidence fields

Removing an id from an entry's `dependsOn` SHALL add that id to the same entry's
`dependencyRejected` and SHALL delete that edge's `dependencyEvidence` entry in the same write.

Adding an id that is present in the entry's `dependencyRejected` SHALL succeed and SHALL remove that
id from `dependencyRejected` in the same write. **No `dependencyEvidence` entry SHALL be written for
the re-added edge**, because the edge is user-entered now whatever its history. Where an earlier
removal deleted that entry it simply stays absent; where a hand edit left a **residual**
`dependencyEvidence` entry for that edge, it SHALL be left exactly as found rather than cleared —
the same treatment the detection contract gives a residual entry, repairing it being a separate
explicit user edit. Evidence SHALL be written for the edge again only if a later detection pass
independently re-adds it with fresh rationale.

An id SHALL never appear in both `dependsOn` and `dependencyRejected` on the same entry. This
invariant SHALL be enforced on the composed post-edit entry before the write.

User edge edits SHALL be subject to the same refusals detection is — unknown id, self-edge, and a
cycle check evaluated over the complete post-edit graph at once, with the whole mutation refused
atomically rather than partially applied.

The cycle check SHALL refuse a mutation that **introduces a cycle not present before the edit**. A
cycle that already existed in the file and that the mutation does not extend SHALL NOT block the
edit, and an edge **removal** SHALL never be refused on cycle grounds — otherwise the one command
that can break a pre-existing cycle would be refused by that very cycle, which is the deadlock the
validator's writer rule exists to prevent.

This introduces-only qualifier SHALL govern the **user's own edge mutation** only and SHALL NOT amend
the detection contract's own cycle check, which remains a single atomic evaluation over the existing
edges together with the whole surviving candidate set. That check needs no such qualifier, because a
pre-existing `cycle` is a writer-eligible structural defect and therefore suppresses detection before
any candidate is assembled.

#### Scenario: A pre-existing cycle does not block the edit that breaks it

- **WHEN** the user removes an edge from an entry that participates in a cycle already present in the
  file
- **THEN** the removal is not refused on cycle grounds, and the repair proceeds

#### Scenario: Re-adding a rejected edge clears the rejection

- **WHEN** the user re-adds an id that sits in the entry's `dependencyRejected`
- **THEN** the edit succeeds, the id is removed from `dependencyRejected` in the same write, and no
  `dependencyEvidence` entry is created for it

#### Scenario: Removing an edge deletes its evidence

- **WHEN** the user removes a detected edge from `dependsOn`
- **THEN** the id lands in `dependencyRejected` and that edge's `dependencyEvidence` entry is deleted
  in the same write

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `pending` via the recovery gate, `blocked` → `pending`, any →
`cancelled`, and `cancelled` → `pending`.

It SHALL refuse every runner-only row — `pending` → `in-progress`, `in-progress` → `done`, and
`in-progress` → `blocked` other than as a recovery disposition — naming the row and its performer.
It SHALL refuse every transition absent from the table, including `done` → `pending`, `done` →
`in-progress`, `blocked` → `done`, `cancelled` → `done`, `cancelled` → `blocked`, and `pending` →
`done`.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather
than reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `pending` → `in-progress` or `in-progress` → `done`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not**
  instead print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `pending`
- **THEN** the command refuses, because no such row exists

### Requirement: Resetting a blocked entry retains the prior attempt and requires acknowledgement

A `blocked` → `pending` reset SHALL retain the entry's `changeEpics` in full — never clearing,
pruning, or relabelling them — and SHALL require the instruction to carry an acknowledgement that the
prior attempt's unconverged slices have been resolved, either by finishing their review via
`/ptp:review-full` or by abandoning the folders. An instruction that does not carry the
acknowledgement SHALL be refused, and the refusal SHALL list the retained `changeEpics` ids.

The acknowledgement SHALL be report-time only. This version SHALL persist no "prior attempt resolved"
field, no attempt id, no attempt boundary, and no per-attempt grouping of `changeEpics`. The report
SHALL name the carried-over ids so a later `done` is never mistaken for a clean slate.

The reset SHALL perform no `runBaseline` step, because a `blocked` entry's baseline was already
cleared by the runner's terminal write.

#### Scenario: A bare reset of a blocked entry is refused

- **WHEN** a `blocked` entry holding `changeEpics` ids is reset without an acknowledgement
- **THEN** the command refuses and lists the retained ids

#### Scenario: The reset never prunes the prior attempt's ids

- **WHEN** an acknowledged reset succeeds
- **THEN** every `changeEpics` id is still present with its attribution unchanged, and the report
  names them

### Requirement: Cancelling a blocked or stale in-progress entry carries the same guard

Cancelling a `pending` entry, or a `done` entry, SHALL be unconditional.

Cancelling a `blocked` entry SHALL require the identical acknowledgement that a `blocked` → `pending`
reset requires, because `cancelled` satisfies dependents' edges while `blocked` does not — so
cancelling a failed epic would otherwise unblock every dependent in one step. The retained
`changeEpics` and `attributionWarnings` SHALL survive the cancellation unchanged, and no
`runBaseline` step is performed.

Cancelling a stale `in-progress` entry SHALL require the identical acknowledgement that a `blocked` →
`pending` reset requires, and SHALL additionally run the full recovery machinery — reconcile
against `runBaseline`, require a disposition from the availability table, and **clear `runBaseline`
in the same write**. The clear is mandatory because `cancelled` is terminal and `/ptp:backlog-run`
never takes a `cancelled` entry, so a baseline left set could never be cleared by any later writer.

When the post-reconciliation state falls on the availability table's ungated first row — no
`changeEpics` ids and no `attributionWarnings` — **no disposition SHALL be required and none SHALL be
offered**, because there is nothing to claim, disown, re-run, promote, or dismiss. The cancellation
SHALL proceed on the acknowledgement alone and SHALL still clear `runBaseline` in the same write. An
entry SHALL never be uncancellable for want of a disposition the table does not offer it.

In a cancellation edit the disposition SHALL govern the `changeEpics` outcome while the cancellation
governs the status, and **`rerun anyway` SHALL NOT be offered**, because it asserts an intent to redo
the work that the cancellation abandons.

#### Scenario: Cancelling a blocked entry without acknowledgement is refused

- **WHEN** a `blocked` entry is cancelled without the acknowledgement
- **THEN** the command refuses, on the same ground as an unacknowledged reset

#### Scenario: Cancelling a stale entry without the acknowledgement is refused

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition but no acknowledgement
- **THEN** the command refuses, on the same ground as an unacknowledged reset, and writes nothing

#### Scenario: An empty stale entry can still be cancelled

- **WHEN** a stale `in-progress` entry whose reconciliation yields no `changeEpics` ids and no
  `attributionWarnings` is cancelled with the acknowledgement
- **THEN** the cancellation succeeds without a disposition, and `runBaseline` is null in the same
  write

#### Scenario: Cancelling a stale entry clears the baseline

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition and acknowledgement
- **THEN** the entry ends `cancelled` with `runBaseline` null in the same write

### Requirement: Reviving a cancelled entry is refused while a dependent has already run

`cancelled` → `pending` SHALL be refused while any entry listing this id in `dependsOn` has status
`in-progress` or `done`, and the refusal SHALL name those dependents and their statuses. Revival
SHALL be unconditional only when every such dependent is `pending`, `blocked`, or `cancelled`.

There SHALL be exactly two ways past the refusal, and no third — no flag, no force switch, no silent
path:

1. The user removes this id from the dependent's `dependsOn` in a separate `/ptp:backlog-edit`
   against that dependent, which lands the id in that dependent's `dependencyRejected` and deletes
   its `dependencyEvidence` entry; the refusal then no longer applies because the dependency no
   longer exists.
2. A single `/ptp:backlog-edit` revives the entry and carries the acknowledgement in the same write,
   recording in the revived entry's `notes` which already-`in-progress` / `done` dependents were
   built before their prerequisite. The written acknowledgement **is** the bypass and SHALL be
   durable.

Explicit user edits SHALL be permitted against an entry in any status, including `done` and
`in-progress`. The restriction of automatic writes to `pending`, `blocked`, and `cancelled` targets
binds detection only; without this, bypass 1 would be unreachable.

#### Scenario: Revival with a done dependent is refused

- **WHEN** a `cancelled` entry is revived while an entry listing it in `dependsOn` is `done`
- **THEN** the command refuses and names that dependent

#### Scenario: The inversion acknowledgement is durable

- **WHEN** the user revives the entry and accepts the inversion in one edit
- **THEN** the revived entry's `notes` records the already-`in-progress` / `done` dependents that
  were built before their prerequisite

### Requirement: A stale in-progress entry is reconciled before it can be settled

A **stale `in-progress` entry** SHALL be defined as one whose status is `in-progress` and whose
`runBaseline` is non-null. A lingering `runBaseline` SHALL mean an un-reconciled crashed run and
nothing else, once no backlog run is live.

Because a live backlog run sets `in-progress` and `runBaseline` in a single write **before** its work
begins, this on-disk state SHALL NOT be read as proof that a crash occurred, and this version
provides no multi-writer locking with which to establish it. Invoking `/ptp:backlog-edit` against
such an entry SHALL therefore be treated as the user's attestation that no backlog run is live for
it, and the command's report and every gate refusal SHALL word the condition as `/ptp:backlog` does —
un-reconciled from a crashed run only if no backlog run is currently live — rather than asserting
that a crash occurred.

Before any status change to such an entry, `/ptp:backlog-edit` SHALL reconcile it: compute the
current 4-digit change-prefix set using the **identical definition the `runBaseline` snapshot used**
— a definition owned by `ptp-backlog`, not restated here, because a diff between two differently
defined sets is meaningless — and take `recovered = current \ runBaseline`.

For each recovered prefix, in ascending order: a prefix already present in `attributionWarnings`
SHALL be **skipped**, because it was already judged not this epic's on authoritative evidence and
sweeping it in would be the silent union the warnings field exists to prevent; a prefix already
present in `changeEpics` SHALL keep its existing attribution, because reconciliation **never
downgrades provenance**; any other prefix SHALL be appended as
`{ id, attribution: "folder-diff-unconfirmed" }`.

Reconciliation SHALL remove nothing and relabel nothing.

An `in-progress` entry with a null `runBaseline` — reachable only by hand-edit — SHALL NOT be
reconciled, since there is nothing to diff against; the gate SHALL still apply on the entry's
existing `changeEpics` and `attributionWarnings` holdings, and any refusal SHALL state that no diff
was possible.

#### Scenario: The stale-entry wording never asserts that a crash occurred

- **WHEN** the command reports on, or refuses an edit to, a stale `in-progress` entry
- **THEN** the wording states the entry is un-reconciled from a crashed run only if no backlog run is
  currently live, matching `/ptp:backlog`'s conditional flag, rather than asserting a crash

#### Scenario: A warned prefix is not swept into changeEpics by reconciliation

- **WHEN** the folder diff recovers a prefix that already sits in `attributionWarnings`
- **THEN** reconciliation skips it and `changeEpics` does not gain it

#### Scenario: Reconciliation never downgrades an authoritative id

- **WHEN** the folder diff recovers a prefix already recorded as `terminal-report`
- **THEN** its attribution stays `terminal-report`

### Requirement: The reconciliation gate offers only the dispositions the availability table allows

An ordinary reset of a stale `in-progress` entry SHALL be refused while the entry holds **any**
`changeEpics` id — whatever its attribution — **or** any undispositioned `attributionWarnings` entry.
The gate SHALL be keyed on "ids exist" rather than "unconfirmed ids exist", because the runner writes
`changeEpics` before the status write and a crash in that window leaves an entry carrying only
`terminal-report` ids.

Calling an id **confirmed** when its attribution is `terminal-report` or
`user-confirmed-reconciliation` and **provisional** when it is `folder-diff-unconfirmed`, the
dispositions offered SHALL be determined by the post-reconciliation state:

| Entry holds | Gate | Dispositions offered |
|---|---|---|
| no `changeEpics` ids and no `attributionWarnings` | none | ordinary reset — nothing to reconcile |
| `attributionWarnings` only | gated | **promote** or **dismiss**, per warned prefix |
| provisional ids only | gated | **claim**, **disown**, **rerun anyway** |
| any confirmed id, alone or alongside provisional ones | gated | **claim**, **rerun anyway** — **`disown` withheld** |

The disposition outcomes SHALL be exactly:

- **claim** — only `folder-diff-unconfirmed` ids are relabelled, to `user-confirmed-reconciliation`.
  Every already-confirmed id — `terminal-report` and any pre-existing
  `user-confirmed-reconciliation` — SHALL keep its existing attribution unchanged; status →
  `blocked`.
- **disown** — only `folder-diff-unconfirmed` ids are dropped; every confirmed id (`terminal-report`
  or `user-confirmed-reconciliation`) is retained with its attribution unchanged, because disowning
  an inferred link cannot un-say a report, or a human, that named the id; status → `pending`.
- **rerun anyway** — every id retained and none relabelled; status → `pending`, with the duplication
  acknowledged in the report.
- **promote** (per warned prefix) — the prefix is removed from `attributionWarnings` and appended to
  `changeEpics` as `user-confirmed-reconciliation`. If that prefix is **already** present in
  `changeEpics` — a state reconciliation cannot create but a runner write or a hand-edit can — the
  warning SHALL still be removed and the existing element SHALL be left with its attribution
  unchanged, never appended a second time, because `changeEpics` ids are unique within the array and
  provenance is never downgraded.
- **dismiss** (per warned prefix) — the prefix is removed from `attributionWarnings` and is **not**
  added to `changeEpics`.

`attributionWarnings` SHALL be dispositioned in the same edit in every gated row. When an id
disposition and warning dispositions are combined, the resulting status SHALL be: `blocked` for
**claim** with any warning disposition; `pending` for **rerun anyway** with any warning disposition;
`pending` for **disown** with `dismiss` only; `blocked` for a warnings-only entry when any `promote`
is present, `pending` when all are `dismiss`. **disown** combined with any **promote** SHALL be
refused as self-contradictory.

Every edit that settles a stale `in-progress` entry — any disposition, the ungated reset of the first
table row, and a cancellation — SHALL clear `runBaseline` in the same write, so a lingering baseline
continues to mean an un-reconciled crashed run and nothing else.

An instruction against a gated entry that does not unambiguously name a disposition the table offers
for that entry SHALL be refused, and the refusal SHALL print the offered dispositions.

#### Scenario: A terminal-report-only stale entry is still gated

- **WHEN** an ordinary reset is requested for a stale entry whose `changeEpics` ids are all
  `terminal-report`
- **THEN** the reset is refused and the offered dispositions are **claim** and **rerun anyway**

#### Scenario: disown is withheld when a confirmed id exists

- **WHEN** a stale entry holds one `terminal-report` id and two `folder-diff-unconfirmed` ids
- **THEN** **disown** is not offered, and requesting it is refused

#### Scenario: A warnings-only stale entry cannot be reset ungated

- **WHEN** a stale entry holds no `changeEpics` ids but one undispositioned `attributionWarnings`
  prefix
- **THEN** an ordinary reset is refused and **promote** / **dismiss** are offered

#### Scenario: Settling a stale entry always clears the baseline

- **WHEN** any settling edit — an ungated reset, a disposition, or a cancellation — is applied to a
  stale entry
- **THEN** `runBaseline` is null in the same write

#### Scenario: disown combined with promote is refused

- **WHEN** one edit requests **disown** for the ids and **promote** for a warned prefix
- **THEN** the edit is refused as self-contradictory

### Requirement: Recovery never yields done

No recovery path, disposition, or combination of dispositions SHALL set an entry's status to `done`.
An instruction requesting it SHALL be refused with the reason, never silently downgraded.

The reason SHALL be stated: `done` means every slice landed in `processed`, which requires
code-review convergence, and `ptp-review-loop` writes review-convergence markers for
`kind ∈ {brainstorm, artifact, prd}` and none for `kind = code` — so no durable artifact can prove
convergence after a crash, and no inspection of the recovered folders can establish it. A
wrongly-`done` epic would satisfy its dependents' edges and let the next epic build on unreviewed
code.

A durable code-review-convergence marker SHALL be recorded as the v2 seam that would make an
evidence-based `accept` disposition possible.

#### Scenario: An accept-style recovery is refused

- **WHEN** an edit asks to mark a recovered stale entry `done`
- **THEN** the command refuses, citing the absence of a durable code-review marker

#### Scenario: Claim lands on blocked, not done

- **WHEN** the user claims the recovered folders as this epic's work
- **THEN** the entry's status becomes `blocked` and the user is told to re-run the epic explicitly

### Requirement: /ptp:backlog-edit reports every change and is documented in the README

The terminal report SHALL name: the entry edited and every field changed; whether re-detection ran —
and when it did not, whether its trigger was unmet or a writer-eligible structural defect suppressed
it, naming that defect — and, if it ran, every other entry it modified and every candidate edge it
refused with the target, its status, and the ground, an already-present edge being a no-op that SHALL
NOT appear in the refusal list; the recovered prefixes, the disposition applied, and the resulting
attribution of each id; the retained `changeEpics` ids and the acknowledgement recorded for the
reset and cancellation guards; the duplication acknowledgement for **rerun anyway**; and the
dependents named in `notes` for the inversion bypass. On any refusal it SHALL state the reason and
what is available instead. A refusal SHALL never be relayed as success.

`README.md` SHALL carry a `/ptp:backlog-edit` entry in the command catalog and a line in the
Quick-reference card, in the established bold-command + em-dash format, per the `plugin-docs`
obligation for any new command. The plugin manifests SHALL remain command-free.

#### Scenario: A refusal is not reported as success

- **WHEN** the edit refuses at the recovery gate
- **THEN** the terminal result is a refusal naming the offered dispositions, not a success report

#### Scenario: Reverse-edge writes are named

- **WHEN** re-detection writes an edge onto another entry
- **THEN** the report names that entry and the edge written
