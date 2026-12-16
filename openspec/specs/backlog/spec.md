# backlog Specification

## Purpose
TBD - created by archiving change 0036_01_backlog-schema-skill-view. Update Purpose after archive.

## Requirements

### Requirement: The view withholds the ready set exactly when a runner would refuse to act

`/ptp:backlog` SHALL display a ready set only when the backlog is free of both fatal and structural
validation problems. When any such problem is present, the ready set SHALL be **withheld** and the
defect named in its place, so that the view can never present a ready set that a backlog runner would
refuse to consume.

One condition of an otherwise valid file SHALL NOT be reported as a defect: **an empty backlog** (no
entries at all) SHALL be reported as a no-op, naming how entries are added.

**Blocked-predecessor starvation SHALL NOT be reported, defined, or named**, and neither SHALL
structural starvation. Both remain unsatisfiable because no dependency graph exists, and retaining
either would leave the view describing a state it can never render.

**An empty ready set SHALL NOT be taken to mean that no un-run work remains.** On a file free of fatal
and structural problems the ready set is exactly the `ready` entries, so an empty ready set means no
`ready` entry remains — while any number of `backlog` entries may be present. That state SHALL be
recognized as a **deliberate triage state**, entered by a human deferring or never promoting an entry and
exited by a human promoting one, and SHALL NOT be classified as a starvation cause, reported as a defect,
or given a problem code. The pre-split implication *empty ready set ⇒ no un-run work* SHALL NOT be
relied on by any artifact.

#### Scenario: A structural problem withholds the ready set

- **WHEN** `/ptp:backlog` runs against a backlog carrying a `malformed-entry` on an entry's `status`
- **THEN** no ready set is displayed, and the defect is named in its place

#### Scenario: An empty ready set means no ready entries remain

- **WHEN** the backlog validates cleanly and no entry has status `ready`
- **THEN** the ready set section reports zero ready entries without classifying any starvation cause,
  because no `ready` entry can be waiting on anything

#### Scenario: An empty ready set alongside backlog entries is not a defect

- **WHEN** the backlog validates cleanly, holds several `backlog` entries, and holds no `ready` entry
- **THEN** the ready set is empty, no problem code is raised, no starvation cause is named, and the state
  is treated as a deliberate triage state rather than as an empty backlog

#### Scenario: An empty backlog is a no-op rather than a defect

- **WHEN** `/ptp:backlog` runs against a valid backlog holding no entries
- **THEN** it reports the empty backlog as a no-op and names how entries are added

### Requirement: A stale in-progress entry is flagged without asserting a crash

`/ptp:backlog` SHALL flag every entry whose `status` is `in-progress` and whose `runBaseline` is
non-null.

The flag SHALL be worded conditionally and SHALL NOT assert that a crash occurred: a live backlog run
sets `in-progress` and `runBaseline` in a single write **group**, `runBaseline` dispatched as a payload
write **before** the `in-progress` commit and before its work begins, so a **store** read cannot
distinguish a running epic from a crashed one, and the command performs no process inspection. The flag
SHALL therefore state that the entry is un-reconciled from a crashed run **only if no backlog run is
currently live**.

**The view SHALL additionally surface the null-baseline shape**, and SHALL surface it **distinctly**
from the flagged baseline-set shape. An entry whose `status` is `in-progress` and whose `runBaseline` is
**null** is the residual the ordered write sequence accepts — a settling write group whose baseline clear
landed and whose status commit did not — **or** a hand edit. Such an entry SHALL NOT be described as
merely stale, since **no diff is available for it**, and it SHALL NOT be left unsurfaced merely because
it fails the non-null-baseline flag predicate: it is outside the ready set, is not reachable by the
runner, and would otherwise appear nowhere in this view. The same conditional register applies — **no
sentence SHALL assert that a crash occurred** — and the recommendation SHALL name `/ptp:backlog-edit`.

The command SHALL NOT offer any affordance that performs, or triggers, reconciliation — doing so
would either make a read-only command write or make it invoke a write command. It SHALL name
`/ptp:backlog-edit` in its recommendation only, in the same way `/ptp:status` recommends a next
command without running it.

#### Scenario: An in-progress entry with a run baseline is flagged conditionally

- **WHEN** an entry has status `in-progress` and a non-null `runBaseline`
- **THEN** the view flags it and states it is un-reconciled from a crashed run only if no backlog run
  is currently live, without asserting that a crash occurred

#### Scenario: A null-baseline in-progress entry is surfaced as its own shape

- **WHEN** an entry has status `in-progress` and a **null** `runBaseline`
- **THEN** the view surfaces it distinctly from the baseline-set shape, states that no diff is available
  for it, names both a hand edit and a settling write group whose clear landed and whose commit did not
  as how it can arise, asserts no crash, and names `/ptp:backlog-edit`

#### Scenario: The view offers no reconciliation action

- **WHEN** the view flags a stale `in-progress` entry
- **THEN** it names `/ptp:backlog-edit` as the next command and performs no reconciliation, no status
  change, and no write of any kind

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

`/ptp:backlog-add` SHALL accept a free-text epic request, create **exactly one** new entry, and persist it
through the ordered write sequence, reporting every entry it touched.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require a **non-empty request** in the text remaining after that
token is stripped, and otherwise STOP in the outer session — before the branch guard and before any main
run — never inventing an epic to fill an empty request; run the `ptp-branch-guard` preamble; then start
exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose prompt
states that the main run's own branch-guard check is a no-op and that it must not launch
`ptp-branch-prep`. The main run SHALL start no further main run.

Inside the main run the command SHALL read and validate through the store contract's writer-eligibility
rule, compose the entry in memory, and then **persist it as one operation of the ordered write sequence**
— item creation carrying the composed title and body, then **`status: backlog`** as the single commit
write, with the pre-dispatch snapshot, the pre-write field check, and the write journal all applying.
**No identifier SHALL be allocated and none SHALL be written**: the created entry's `id` is the node id the
creation returned, so a creation SHALL be **two dispatches**. The entry's `status: backlog` SHALL be the
operation's **commit**, not part of composition's write; composition itself is unchanged. `backlog` — not
`ready` — is the committed status: a freshly added epic SHALL be recorded as **not yet ready to run**,
never as immediately runnable.

The command SHALL NOT claim that persistence is a single durable write, and SHALL NOT claim that no
intermediate state exists. An intermediate state — an item created and carrying its full payload, with its
`status` absent — is **observable**, and the guarantee the command offers is that such a state is **inert
and reported**: no transition was committed, the journal names every row's outcome, and the orphan repair
is directed in the sequence's own order.

*If any step refuses, nothing is written* SHALL be retained **for refusals** and SHALL NOT be extended to
failures: a **failure** mid-sequence is governed by the journal and its verdicts, and the command SHALL NOT
describe such a failure as leaving the store unchanged. The refusal guarantee SHALL remain scoped to the
backlog store, the outer-session `ptp-branch-guard` preamble having possibly already cut a feature branch,
and the command SHALL NOT be described as having left the repository untouched.

On a **settled** creation the report SHALL, in addition to naming the created entry's `id`, `title`, and
`status`, **state that the entry is not yet ready to run** and name **`/ptp:backlog-edit` performing
`backlog` → `ready`** — the transition table's row, cited and never copied — as the promotion that makes
`/ptp:backlog-run` able to take it. That statement is scoped exactly as the identity-naming obligation is:
it presupposes the entry carries `backlog`, so under an unresolved-create or unresolved-commit verdict it
is **withheld with the status**, never printed beside a status the report does not yet know.

The command SHALL be autonomous — it SHALL ask no clarifying questions and SHALL NOT pause for approval —
and SHALL NOT chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and SHALL NOT
commit or archive.

#### Scenario: A new entry is created and committed last, not yet ready to run

- **WHEN** `/ptp:backlog-add` persists a composed entry
- **THEN** the item is created with its title and body, `status: backlog` is written last as the single
  commit, no identifier write is dispatched at any point, and the report states that the entry is not yet
  ready to run and names `/ptp:backlog-edit` performing `backlog` → `ready` as the promotion

#### Scenario: A partial creation is reported, not claimed away

- **WHEN** the item landed and the `status` commit then failed — the reachable partial shape under a
  mapping whose creation call already carries every body-borne payload field
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the orphan by **node id**
  and title, states that its `status` is absent, and directs the repair — which under that mapping is
  **setting `Status` alone**, every payload field having landed with the item — and the command does not
  claim the store is unchanged, nor does it state a readiness the entry does not yet have

#### Scenario: A refusal still writes nothing

- **WHEN** the writer-eligibility rule obliges a STOP
- **THEN** nothing is dispatched and the guarantee is scoped to the backlog store

### Requirement: README documents `/ptp:backlog-add`

The README SHALL document `/ptp:backlog-add` in both its command catalog and its Quick-reference
card, each in the format its own location already uses: the command catalog in the established
bold-command + em-dash prose format, and the Quick-reference card in that card's existing
arrow-and-comment column format. The entry
SHALL state that the command takes a free-text epic request, creates one backlog entry, and is
autonomous. It SHALL NOT state that the command runs dependency detection, writes edges, or modifies
any entry other than the one it creates.

The plugin manifests SHALL remain command-free: `/ptp:backlog-add` SHALL be discovered from
`commands/backlog-add.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added to any
manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-add` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as
  the surrounding entries, and neither mentions dependency detection

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-add.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it

### Requirement: /ptp:backlog-edit edits exactly one backlog entry in exactly one write

`/ptp:backlog-edit` SHALL edit exactly one backlog entry per invocation and SHALL persist every mutation
of that invocation as **exactly one operation** of the ordered write sequence — one pre-dispatch snapshot,
one journal, one sequence, one commit. "One write" in this requirement's name and in every artifact citing
it SHALL be read as **one write group**, the store offering no whole-document write.

`/ptp:backlog-edit` SHALL take the **first whitespace-delimited token** of its argument text — after the
`model:` token is stripped — as its **target**, matched against the read set by **exact board-node-id
equality**, and SHALL **directly target** exactly one entry per invocation. The remainder SHALL be the
free-text edit instruction. A missing first token, an empty instruction, or a first token matching no entry
SHALL be refused; the unmatched-target refusal SHALL **list every entry's node id and title** so the caller
can retarget without a second command.

The positional-count rule SHALL NOT be carried forward: no rule SHALL count target identifiers appearing
inside the free-text instruction, and no artifact SHALL state that an identifier named mid-instruction is a
mutation operand rather than a second target. That rule existed only because the previous identifier had a
recognizable shape that could appear mid-sentence; an opaque node id has none, so the first-token rule
replaces it outright and is strictly simpler.

The accepted cost SHALL be stated rather than hidden: an invocation whose first token is ordinary prose
matches no entry and is refused, printing every valid target. For a write command a refusal that never
guesses and never writes SHALL be preferred to a shaped grammar that might.

The grammar's premise SHALL be recorded rather than assumed: a whitespace-delimited first token resolves a
node id only because node ids **carry no whitespace**, which is a property of the transport's identifiers
and SHALL NOT be restated as a ptp-imposed format on an identifier this change makes opaque. A node id that
violated it would make the first token a strict prefix, which matches no entry under exact equality and
therefore **refuses**; no quoting or escaping form SHALL be introduced for that fail-safe case.

Entry identifiers SHALL NOT be routed through `ptp-change-selector`, whose `epic:` / `story:` grammar
addresses change folders only.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require both a positional node id and a **non-empty edit
instruction** in the text remaining after that token is stripped, and otherwise STOP in the outer session —
before the branch guard and before any main run — reporting what is missing and never inventing a mutation;
run the `ptp-branch-guard` preamble; then start exactly one `ptp-run-at-model` main run at the resolved
target, defaulting to `opus.high`, whose prompt states that the main run's own branch-guard check is a no-op
and that it must not launch `ptp-branch-prep`. The main run SHALL start no further main run.

The command SHALL run its steps in this fixed order: (1) read and validate through the writer-eligibility
rule, STOPping exactly where that rule obliges a writer to STOP — **any fatal problem, and no structural
problem at all** — and proceeding over every structural defect, naming every outstanding structural problem
in the report; (2) resolve the target entry; (3) classify the instruction into a mutation set; (4) check any
requested status change against the transition table **first** — refusing a no-op write, a row absent from
the table, and every runner-only row there, naming the row and its performer, so that an illegal request is
never instead answered with an availability table it cannot satisfy — and then apply the recovery gate
whenever the target's status is `in-progress` and the instruction would change **its status**, reconciling
first when the entry is stale and evaluating the gate on the entry's existing holdings alone when
`runBaseline` is null; an edit touching only fields of an `in-progress` entry is not recovery-gated;
(5) apply the user's own edits; (6) **persist every mutation of the invocation as one operation of the
ordered write sequence**, including every `runBaseline` clear, with the pre-dispatch snapshot, the pre-write
field check, and the write journal all applying; (7) report.

A requested `status` repair SHALL reach a `Status` that is **unset or out of enum**, both being a
`malformed-entry` on `status` with no *from* row in the transition table and both being repairable through
this command.

**Every `runBaseline` clear SHALL be a payload write and SHALL therefore precede the `status` commit.** The
command SHALL NOT describe persistence as one whole-file write or as a single durable write.

An instruction that resolves to no recognizable mutation SHALL be refused. **If any step refuses, nothing
SHALL be written** — that guarantee is retained for **refusals** and SHALL NOT be extended to failures: a
failure mid-sequence is governed by the journal and its verdicts, and the command SHALL NOT describe such a
failure as leaving the store unchanged. The refusal guarantee SHALL remain scoped to the backlog store, the
outer-session `ptp-branch-guard` preamble having possibly already cut a feature branch, and the command
SHALL NOT be described as having left the repository untouched. The command SHALL be autonomous — it SHALL
NOT ask clarifying questions; where an instruction is ambiguous in a way that could defeat a guard it SHALL
refuse and print what is available instead.

#### Scenario: The first token is the target, matched exactly

- **WHEN** `/ptp:backlog-edit <node-id> "set status to blocked"` is invoked and that node id names an entry
- **THEN** the first token resolves the target by exact node-id equality, the remainder is the instruction,
  and no identifier appearing inside the instruction is treated as a second target

#### Scenario: An unmatched first token refuses and prints every target

- **WHEN** the first token matches no entry — including the case where it is ordinary prose such as `fix`
- **THEN** the command refuses, lists every entry's node id and title, writes nothing, and does not guess a
  target

#### Scenario: Every mutation of one invocation lands in one operation

- **WHEN** one invocation changes a field, applies a disposition, and clears `runBaseline`
- **THEN** all of those changes are planned in one journal and dispatched in the sequence's fixed order,
  with the `runBaseline` clear preceding the status commit

#### Scenario: A structural defect no longer stops the repair command

- **WHEN** the read carries a `malformed-entry` on some entry's `status` and no fatal problem
- **THEN** the command proceeds, repairs an unset or out-of-enum `Status` where instructed, and names every
  outstanding structural problem in its report

#### Scenario: A refusal at any step writes nothing

- **WHEN** the transition-table check refuses the requested status change
- **THEN** nothing is dispatched, and the guarantee is stated as scoped to the backlog store

#### Scenario: A failure mid-sequence is not described as a refusal

- **WHEN** a payload write fails after an earlier one landed
- **THEN** the verdict is `uncommitted-partial`, the journal names both rows, and the command does not
  claim that nothing was written

### Requirement: The backlog status transition table is enforced on every edit

`/ptp:backlog-edit` SHALL permit only the user-performed rows of the status transition table:
`in-progress` → `blocked` | `ready` via the recovery gate, `blocked` → `ready`, any → `cancelled`,
`cancelled` → `ready`, `backlog` → `ready`, and `ready` → `backlog`.

`cancelled` → `ready` SHALL be **unconditional**. The revival refusal that previously gated it was keyed
on entries listing the target in `dependsOn`, and both of its bypasses were edge operations; with no
dependency graph no entry can depend on a cancelled one, so there is no ordering inversion to refuse.
This SHALL be stated rather than left to be inferred from the mere absence of a refusal requirement.
Revival SHALL land on `ready` rather than on `backlog`, preserving the pre-split behavior in which a
revived entry re-enters the run queue; deferring it afterwards is one further edit through the
`ready` → `backlog` row.

The `backlog` → `ready` and `ready` → `backlog` rows SHALL be **unconditional and carry no guard**.
Neither endpoint implies a run attempt: **no writer of this contract produces a `backlog` or `ready`
entry holding a non-null `runBaseline`** — the runner writes the baseline only in the same write as
`in-progress`, and every settling edit clears it **before** the settling status commit — so there is
nothing to reconcile and no prior attempt to acknowledge.

That state SHALL NOT be asserted to be impossible. A **hand edit on the board** can produce it, as it can
produce any shape the board's fields admit. This version SHALL add **no** guard, gate, or trigger for it:
the gate's trigger set SHALL remain exactly the two the recovery contract already enumerates —
`in-progress` with a status-changing instruction, or a non-null `runBaseline` under an
unset-or-out-of-enum-status repair — and the `backlog` → `ready` and `ready` → `backlog` rows SHALL
leave such an entry's `runBaseline` untouched. This is the treatment the pre-split rows into the
runnable state already gave the same hand-edited shape, so the split SHALL introduce no new exposure,
and this SHALL be stated rather than left to inference.

It SHALL refuse every runner-only row — `ready` → `in-progress`, `in-progress` → `in-review`,
`in-progress` → `planned`, and `in-progress` → `blocked` other than as a recovery disposition — naming
the row and its performer.

It SHALL refuse every transition absent from the table. **`backlog` → `in-progress` SHALL be named first
among those refusals**, because a backlog runner takes only `ready` entries and that separation is the
whole purpose of the split. The refusal list SHALL also include `backlog` → `done`, `ready` → `done`,
`done` → `ready`, `done` → `backlog`, `done` → `in-progress`, `cancelled` → `done`, `cancelled` →
`blocked`, `cancelled` → `backlog`, and `blocked` → `backlog`.

**`in-review` SHALL be written by exactly two rows and left by exactly two.** `in-progress` →
`in-review` is a runner-only row performed by `/ptp:backlog-run` and `planned` → `in-review` by
`/ptp:backlog-continue` under `phase:apply`; `in-review` → `done` is a guarded row
performed by `/ptp:backlog-continue`; and `in-review` → `cancelled` is the existing unconditional
any → `cancelled` row, ungated from this source. `/ptp:backlog-edit` SHALL perform only the
cancellation, and SHALL refuse every other transition into or out of `in-review`. This supersedes the
inherited clause under which no row wrote `in-review` and no performer was named for it.

The table contains the two guarded rows `blocked` → `done` and `in-review` → `done`, performed only by
`/ptp:backlog-continue` and only as the direct, same-invocation result of that command's own bare-flow
`/ptp:review-full` → `/ptp:archive` sequence converging for every change-epic prefix recorded in the
entry's `changeEpics`. Those rows grant `/ptp:backlog-edit` **no new capability**: `/ptp:backlog-edit`
SHALL continue to refuse `blocked` → `done` and `in-review` → `done` unconditionally in every case,
naming each as a row owned by `/ptp:backlog-continue` rather than as a transition absent from the
table.

The table SHALL hold **fourteen** rows: the single row from `in-progress` straight to `done` is replaced
by `in-progress` → `in-review` and `in-review` → `done`, and the `#` column stays sequential across
that insertion, so every row after it moves by one. No row SHALL be renumbered or reordered by hand,
and the table SHALL NOT be renumbered into pipeline order. Because a row number in prose is unreliable
across that insertion, **every citation of a row SHALL name its from → to pair rather than its
number**, in this capability, in the backlog skills, and in the backlog commands alike.

`done` → `cancelled` SHALL be permitted and unconditional: the table's "any → `cancelled`" row names
`blocked` and stale `in-progress` as its only gated sources.

A requested status write that would leave the status unchanged SHALL be refused as a no-op rather than
reported as success.

#### Scenario: A runner-only transition is refused

- **WHEN** an edit requests `ready` → `in-progress` or `in-progress` → `in-review`
- **THEN** the command refuses, naming the transition table row and stating that `/ptp:backlog-run`
  performs it

#### Scenario: A backlog entry cannot be started

- **WHEN** an edit requests `backlog` → `in-progress`
- **THEN** the command refuses, because no such row exists and a backlog runner takes only `ready`
  entries

#### Scenario: Promoting and deferring are both permitted and unguarded

- **WHEN** an edit requests `backlog` → `ready`, or `ready` → `backlog`, on an entry with a null
  `runBaseline`
- **THEN** the transition is permitted with no acknowledgement, no disposition, and no gate

#### Scenario: A hand-edited baseline on a ready entry does not gate a deferral

- **WHEN** a hand edit leaves a `ready` entry holding a non-null `runBaseline` and an edit requests
  `ready` → `backlog`
- **THEN** the transition is permitted with no gate and no disposition, and `runBaseline` is left exactly
  as it was, this being the same treatment the pre-split rows gave the same hand-edited shape

#### Scenario: Reviving a cancelled entry is never refused and lands on ready

- **WHEN** an edit requests `cancelled` → `ready` on an entry while other entries are `in-progress` or
  `done`
- **THEN** the transition is permitted with no refusal, no bypass, and no acknowledgement, and the entry
  lands in `ready` rather than in `backlog`

#### Scenario: A transition into in-review is refused

- **WHEN** an edit requests `in-progress` → `in-review`
- **THEN** the command refuses as for a runner-only row, naming `/ptp:backlog-run` as its performer

#### Scenario: Rows are cited by their from → to pair

- **WHEN** any artifact cites a row of the transition table after this change
- **THEN** it names the row's from → to pair — `ready` → `in-progress`, the recovery row, or
  `blocked` → `done` — rather than a number the insertion of the two `in-review` rows has moved

#### Scenario: Transition legality is checked before the recovery gate

- **WHEN** an edit asks to mark a **stale** `in-progress` entry `done`
- **THEN** the refusal names the illegal transition and the never-`done` rule, and does **not** instead
  print the availability table, because no disposition could satisfy the request

#### Scenario: A transition absent from the table is refused

- **WHEN** an edit requests `done` → `ready`
- **THEN** the command refuses, because no such row exists

#### Scenario: `/ptp:backlog-edit` still refuses `blocked → done` after the guarded rows land

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `blocked` entry's status to `done`, even
  after `/ptp:backlog-continue` exists
- **THEN** the command refuses, naming the transition as the `blocked` → `done` row, owned exclusively
  by `/ptp:backlog-continue`

### Requirement: Resetting a blocked entry retains the prior attempt and requires acknowledgement

A `blocked` → `ready` reset SHALL retain the entry's `changeEpics` in full — never clearing, pruning, or
relabelling them — and SHALL require the instruction to carry an acknowledgement that the prior attempt's
unconverged slices have been resolved, either by finishing their review via `/ptp:review-full` or by
abandoning the folders. An instruction that does not carry the acknowledgement SHALL be refused, and the
refusal SHALL list the retained `changeEpics` ids.

The acknowledgement SHALL be report-time only. This version SHALL persist no "prior attempt resolved"
field, no attempt id, no attempt boundary, and no per-attempt grouping of `changeEpics`. The report SHALL
name the carried-over ids so a later `done` is never mistaken for a clean slate.

The reset SHALL perform no `runBaseline` step, because a `blocked` entry's baseline was already cleared
by the runner's terminal write.

There SHALL be no `blocked` → `backlog` row. A user who wants a blocked entry off the run queue performs
the acknowledged reset to `ready` and then defers it through the `ready` → `backlog` row, so the
acknowledgement can never be bypassed by choosing a different destination.

#### Scenario: A bare reset of a blocked entry is refused

- **WHEN** a `blocked` entry holding `changeEpics` ids is reset without an acknowledgement
- **THEN** the command refuses and lists the retained ids

#### Scenario: The reset never prunes the prior attempt's ids

- **WHEN** an acknowledged reset succeeds
- **THEN** every `changeEpics` id is still present with its attribution unchanged, and the report names
  them

#### Scenario: A blocked entry cannot be deferred straight to backlog

- **WHEN** an edit requests `blocked` → `backlog`
- **THEN** the command refuses as a transition absent from the table, and the acknowledged reset to
  `ready` followed by a deferral remains the only route

### Requirement: Cancelling a blocked or stale in-progress entry carries the same guard

Cancelling a `backlog` entry, a `ready` entry, or a `done` entry SHALL be unconditional.

Cancelling a `blocked` entry SHALL require the identical acknowledgement that a `blocked` → `ready` reset
requires. The retained `changeEpics` and `attributionWarnings` SHALL survive the cancellation unchanged,
and no `runBaseline` step is performed.

Cancelling a stale `in-progress` entry SHALL require the identical acknowledgement, SHALL additionally
run the full recovery machinery — reconcile against `runBaseline`, require a disposition from the
availability table — and **SHALL clear `runBaseline` in the same write *group*, dispatched as a payload
write before the `cancelled` commit**. The clear is mandatory because `cancelled` is terminal and
`/ptp:backlog-run` never takes a `cancelled` entry, so a baseline left set could never be cleared by any
later writer.

**The clear SHALL NOT be dispatched after the commit.** Committing `cancelled` first and clearing
afterwards would, on a partial failure, leave a terminal entry holding a baseline no writer could ever
clear. Dispatching the clear first instead leaves, on a partial failure, an entry still `in-progress`
with a null baseline, which remains gated and on which the cancellation guard **re-applies in full** — its
acknowledgement included — on the next attempt. The operation SHALL report that residual per the
settling-edit report obligation.

When the post-reconciliation state falls on the availability table's ungated first row — no `changeEpics`
ids and no `attributionWarnings` — **no disposition SHALL be required and none SHALL be offered**. The
cancellation SHALL proceed on the acknowledgement alone and SHALL still clear `runBaseline` before the
commit. An entry SHALL never be uncancellable for want of a disposition the table does not offer it.

In a cancellation edit the disposition SHALL govern the `changeEpics` outcome while the cancellation
governs the status, and **`rerun anyway` SHALL NOT be offered**.

#### Scenario: A backlog entry is cancelled unconditionally

- **WHEN** an edit cancels an entry whose status is `backlog`
- **THEN** the cancellation succeeds with no acknowledgement and no disposition, exactly as for a `ready`
  entry

#### Scenario: Cancelling a stale entry clears the baseline first

- **WHEN** a stale `in-progress` entry is cancelled with a valid disposition and acknowledgement and
  every dispatch lands
- **THEN** the entry ends `cancelled` with `runBaseline` null, the clear having been dispatched before the
  `cancelled` commit

#### Scenario: A partial cancellation never strands a terminal entry with a baseline

- **WHEN** the baseline clear lands and the `cancelled` commit does not
- **THEN** the entry is still `in-progress` with a null baseline, remains gated, and the report states
  that the cancellation guard re-applies in full on the next attempt

#### Scenario: An empty stale entry can still be cancelled

- **WHEN** a stale `in-progress` entry whose reconciliation yields no `changeEpics` ids and no
  `attributionWarnings` is cancelled with the acknowledgement
- **THEN** the cancellation succeeds without a disposition, and `runBaseline` is cleared before the commit

### Requirement: A stale in-progress entry is reconciled before it can be settled

A **stale `in-progress` entry** SHALL be defined as one whose status is `in-progress` and whose
`runBaseline` is non-null. A lingering `runBaseline` SHALL mean an un-reconciled crashed run and nothing
else, once no backlog run is live.

Because a live backlog run sets `in-progress` and `runBaseline` in a single write **group**, with
`runBaseline` landing as a payload write before the `in-progress` commit, this observable state SHALL NOT
be read as proof that a crash occurred, and this version provides no multi-writer locking with which to
establish it. Invoking `/ptp:backlog-edit` against such an entry SHALL therefore be treated as the user's
attestation that no backlog run is live for it, and the command's report and every gate refusal SHALL word
the condition conditionally — un-reconciled from a crashed run only if no backlog run is currently live —
rather than asserting that a crash occurred.

Before any status change to such an entry, `/ptp:backlog-edit` SHALL reconcile it: compute the current
4-digit change-prefix set using the **identical definition the `runBaseline` snapshot used** — a definition
owned by the store contract, not restated here, because a diff between two differently defined sets is
meaningless — and take `recovered = current \ runBaseline`.

For each recovered prefix, in ascending order: a prefix already present in `attributionWarnings` SHALL be
**skipped**, because it was already judged not this epic's on authoritative evidence and sweeping it in
would be the silent union the warnings field exists to prevent; a prefix already present in `changeEpics`
SHALL keep its existing attribution, because reconciliation **never downgrades provenance**; any other
prefix SHALL be appended as `{ id, attribution: "folder-diff-unconfirmed" }`. Reconciliation SHALL remove
nothing and relabel nothing.

An `in-progress` entry with a **null** `runBaseline` SHALL NOT be reconciled, since there is nothing to
diff against; the gate SHALL still apply on the entry's existing `changeEpics` and `attributionWarnings`
holdings, and any refusal SHALL state that no diff was possible.

**That state SHALL NOT be described as reachable only by a hand edit.** It is reachable by a hand edit,
**or** by a settling write group whose `runBaseline` clear landed and whose `status` commit did not — the
residual the ordered write sequence accepts. No rule attached to the state changes: it is still not
reconciled, still gated on existing holdings, and every refusal still states that no diff was possible.
Every consumer of the state SHALL distinguish it from the baseline-set stale shape rather than collapsing
the two, only the latter having a diff available.

#### Scenario: The stale-entry wording never asserts that a crash occurred

- **WHEN** the command reports on, or refuses an edit to, a stale `in-progress` entry
- **THEN** the wording states the entry is un-reconciled from a crashed run only if no backlog run is
  currently live, rather than asserting a crash

#### Scenario: A null-baseline in-progress entry is gated without a diff

- **WHEN** a status-changing instruction targets an `in-progress` entry whose `runBaseline` is null
- **THEN** no reconciliation is attempted, the gate is evaluated on the entry's existing holdings, and any
  refusal states that no diff was possible

#### Scenario: The null-baseline state is not attributed solely to a hand edit

- **WHEN** an artifact describes how an `in-progress` entry can come to hold a null `runBaseline`
- **THEN** it names both a hand edit and a settling write group whose clear landed and whose commit did not

### Requirement: The reconciliation gate offers only the dispositions the availability table allows

An ordinary reset of a stale `in-progress` entry SHALL be refused while the entry holds **any**
`changeEpics` id — whatever its attribution — **or** any undispositioned `attributionWarnings` entry. The
gate SHALL be keyed on "ids exist" rather than "unconfirmed ids exist", because the runner writes
`changeEpics` before the status write and a crash in that window leaves an entry carrying only
`terminal-report` ids.

Calling an id **confirmed** when its attribution is `terminal-report` or `user-confirmed-reconciliation`
and **provisional** when it is `folder-diff-unconfirmed`, the dispositions offered SHALL be determined by
the post-reconciliation state:

| Entry holds | Gate | Dispositions offered |
|---|---|---|
| no `changeEpics` ids and no `attributionWarnings` | none | ordinary reset — nothing to reconcile |
| `attributionWarnings` only | gated | **promote** or **dismiss**, per warned prefix |
| provisional ids only | gated | **claim**, **disown**, **rerun anyway** |
| any confirmed id, alone or alongside provisional ones | gated | **claim**, **rerun anyway** — **`disown` withheld** |

The disposition outcomes SHALL be exactly: **claim** — only `folder-diff-unconfirmed` ids relabelled to
`user-confirmed-reconciliation`, every already-confirmed id keeping its attribution unchanged; status →
`blocked`. **disown** — only `folder-diff-unconfirmed` ids dropped, every confirmed id retained with its
attribution unchanged; status → `ready`. **rerun anyway** — every id retained and none relabelled; status
→ `ready`, with the duplication acknowledged in the report. **promote** (per warned prefix) — the prefix
removed from `attributionWarnings` and appended to `changeEpics` as `user-confirmed-reconciliation`, or,
if already present there, the warning still removed and the existing element left with its attribution
unchanged and never appended a second time. **dismiss** (per warned prefix) — the prefix removed from
`attributionWarnings` and not added to `changeEpics`.

**No disposition SHALL land an entry in `backlog`.** A disposition that returns an entry to the run queue
restores the state the runner took it from, and the runner takes only `ready` entries; landing recovery in
`backlog` would silently demote work a human had already promoted.

`attributionWarnings` SHALL be dispositioned in the same edit in every gated row. When an id disposition
and warning dispositions are combined, the resulting status SHALL be: `blocked` for **claim** with any
warning disposition; `ready` for **rerun anyway** with any warning disposition; `ready` for **disown**
with `dismiss` only; `blocked` for a warnings-only entry when any `promote` is present, `ready` when all
are `dismiss`. **disown** combined with any **promote** SHALL be refused as self-contradictory.

**Every edit that settles a stale `in-progress` entry — any disposition, the ungated reset of the first
table row, and a cancellation — SHALL clear `runBaseline` in the same write *group*, dispatched as a
payload write **before** the settling `status` commit.** The enumeration SHALL remain complete. The clear
SHALL NOT be deferred to a later invocation, and the settling `status` write SHALL NOT be dispatched
before it.

Where the clear lands and the commit does not, the entry is left `in-progress` with a null `runBaseline`
— the residual the ordered write sequence accepts — and the operation SHALL report it per the
settling-edit report obligation: that the baseline was cleared and no transition was committed, the
cleared value verbatim, that a re-issued identical instruction converges while reconciliation will not
re-run, and that the entry remains gated.

An instruction against a gated entry that does not unambiguously name a disposition the table offers for
that entry SHALL be refused, and the refusal SHALL print the offered dispositions.

#### Scenario: Disowning a recovered entry returns it to ready

- **WHEN** the user disowns the recovered folders on a stale entry holding only provisional ids
- **THEN** the provisional ids are dropped and the entry's status becomes `ready`, not `backlog`

#### Scenario: Settling a stale entry clears the baseline before it commits

- **WHEN** any settling edit — an ungated reset, a disposition, or a cancellation — is applied to a stale
  entry and every dispatch lands
- **THEN** `runBaseline` is null and the status is the settled one, the clear having been dispatched
  before the commit

#### Scenario: A partial settle leaves the accepted residual and reports it

- **WHEN** the baseline clear lands and the settling status commit does not
- **THEN** the entry is `in-progress` with a null `runBaseline`, and the report names the cleared value
  verbatim, states that no transition was committed, and states that the entry remains gated

#### Scenario: A terminal-report-only stale entry is still gated

- **WHEN** an ordinary reset is requested for a stale entry whose `changeEpics` ids are all
  `terminal-report`
- **THEN** the reset is refused and the offered dispositions are **claim** and **rerun anyway**

### Requirement: Recovery never yields done

No recovery path, disposition, or combination of dispositions SHALL set an entry's status to `done`.
An instruction requesting it SHALL be refused with the reason, never silently downgraded.

The reason SHALL be stated: `done` means every slice landed in `processed`, which requires
code-review convergence, and `ptp-review-loop` writes review-convergence markers for
`kind ∈ {brainstorm, artifact}` and none for `kind = code` — so no durable artifact can prove
convergence after a crash, and no inspection of the recovered folders can establish it. A
wrongly-`done` epic would record shipped work that was never reviewed, and `/ptp:backlog` and
`/ptp:backlog-continue` would both stop offering the entry as work a human still needs to finish.

A durable code-review-convergence marker SHALL be recorded as the v2 seam that would make an
evidence-based `accept` disposition possible.

#### Scenario: An accept-style recovery is refused

- **WHEN** an edit asks to mark a recovered stale entry `done`
- **THEN** the command refuses, citing the absence of a durable code-review marker

#### Scenario: Claim lands on blocked, not done

- **WHEN** the user claims the recovered folders as this epic's work
- **THEN** the entry's status becomes `blocked` and the user is told to re-run the epic explicitly

### Requirement: /ptp:backlog-edit reports every change and is documented in the README

The terminal report SHALL name: the entry edited and every field changed; the recovered prefixes, the
disposition applied, and the resulting attribution of each id; the retained `changeEpics` ids and the
acknowledgement recorded for the reset and cancellation guards; the duplication acknowledgement for
**rerun anyway**; and every outstanding structural problem. On any refusal it SHALL state the reason
and what is available instead. A refusal SHALL never be relayed as success.

The report SHALL NOT contain a "whether detection ran" line, a modified-other-entries section, or a
refused-candidate-edge list, none of which have a subject after dependency detection is removed.

`README.md` SHALL carry a `/ptp:backlog-edit` entry in the command catalog and a line in the
Quick-reference card, in the established bold-command + em-dash format, per the `plugin-docs`
obligation for any new command. That entry SHALL NOT describe dependency-edge editing or a revival
refusal keyed on dependents. The plugin manifests SHALL remain command-free.

#### Scenario: A refusal is not reported as success

- **WHEN** the edit refuses at the recovery gate
- **THEN** the terminal result is a refusal naming the offered dispositions, not a success report

#### Scenario: The report names only the target entry

- **WHEN** a successful edit completes
- **THEN** the report names the target entry and every field changed on it, and names no other
  modified entry, because the invocation modified none

### Requirement: A single canonical skill owns the backlog board contract

The system SHALL provide a single canonical skill (`ptp-backlog`) that owns the epic backlog's store
identity, entry model, read protocol, **identity rule**, validation vocabulary, and ready-set
definition — the same single-source-of-truth pattern as `ptp-branch-guard` (branch safety),
`ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), and `ptp-parallel-fanout`
(fan-out safety). Commands SHALL reference this skill rather than restating any part of the contract. No
artifact SHALL describe that skill as owning an **id-allocation** rule, none existing.

The backlog SHALL be stored on **one GitHub Projects v2 board per workspace root**, resolved through the
configuration and capability preflight that the GitHub Projects transport contract owns. Because that
configuration resolves at the workspace root, a second workspace in the same repository SHALL be able to
carry its own board **without any repository-level edit**, and a repository whose workspace root **is**
the repository root SHALL resolve the same single board it resolves today. There SHALL be no local backlog file, no second store,
and no fallback store of any kind. No ptp command SHALL read, create, modify, or delete
`openspec/backlog.json`.

A backlog file left on disk by an earlier ptp SHALL be treated as legacy data: it SHALL NOT be read,
parsed, validated, migrated, moved, or deleted, and ptp SHALL NOT add, modify, or remove any ignore or
attribute rule covering it.

No part of the backlog contract SHALL rely on version control, or on any other external mechanism, as a
recovery mechanism for a lost or overwritten backlog write — the board is not assumed to be backed up by
anything.

#### Scenario: A command needs the entry model or the validation rules

- **WHEN** a ptp command needs the backlog's store identity, field set, read protocol, identity rule,
  validation problem codes, or ready-set definition
- **THEN** it references the `ptp-backlog` skill for them, rather than restating any of them

#### Scenario: A second workspace gets its own board with no repository-level edit

- **WHEN** a repository holds two workspace roots and only the second one's workspace config names a
  board
- **THEN** the second workspace resolves that board, the first resolves whatever the outer layers give
  it, and no configuration outside that second workspace had to change

#### Scenario: A legacy backlog file is left untouched

- **WHEN** a repository contains an `openspec/backlog.json` written by an earlier ptp and any backlog
  command runs
- **THEN** the file is neither read nor parsed nor migrated nor deleted, and no backlog operation depends
  on it in any way

### Requirement: The backlog entry model is a versioned document read tolerantly from the store

The backlog document SHALL be, in memory, an object with exactly two recognized top-level keys:
`version` (an integer, `1` in this version) and `epics` (an array of entry objects, possibly empty).

Each entry object SHALL support exactly these ten recognized fields, in this canonical order: `id`,
`title`, `description`, `status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `createdAt`,
`updatedAt`, `notes`.

- `id` SHALL be the **board item's node id**, an opaque string carrying no ptp-defined format.
- `title` SHALL be a non-empty string; `description` and `notes` SHALL be strings.
- `status` SHALL be one of **eight** values, in this canonical order: `backlog`, `ready`,
  `in-progress`, `planned`, `in-review`, `done`, `blocked`, `cancelled`. The first six SHALL be the
  **pipeline** values and the last two SHALL be **auxiliary** values that are not pipeline stages.
  `pending` SHALL NOT be a value of this enum.
- `changeEpics` SHALL be an array of objects `{ id, attribution }`, where `id` is a 4-digit ptp
  change-epic prefix as a string and `attribution` is exactly one of `terminal-report`,
  `folder-diff-unconfirmed`, or `user-confirmed-reconciliation`. Ids SHALL be unique within the array.
- `attributionWarnings` SHALL be an array of 4-digit change-epic prefixes as strings.
- `runBaseline` SHALL be either `null` or an array of 4-digit change-epic prefixes as strings.
- `createdAt` and `updatedAt` SHALL each be either `null` or an ISO-8601 UTC instant string.

**`backlog` SHALL mean accepted but not yet ready to run, and `ready` SHALL mean ready to run.** The two
SHALL be the split of the single value `pending` that preceded them: `ready` SHALL carry every behavior
`pending` carried, and `backlog` SHALL be a state no rule of the previous version could express. The
canonical status order SHALL be the order listed above wherever an artifact enumerates the values.

**`in-review` SHALL mean converged but not yet archived**, and SHALL be written by exactly two rows and
left by exactly two. Those rows SHALL NOT be restated here: they are supplied by the requirements *The
transition table brackets convergence with an `in-review` stage* and *The transition table brackets
planning with a `planned` stage*. `blocked` and `in-review` are the two
statuses `/ptp:backlog-continue` settles, and they are missing different things — **`blocked` is missing
the human verification** and **`in-review` is missing the archive** — a distinction authored by the
`ptp-backlog` skill's `in-review` definition, which this capability cites rather than re-authors. The
value entered the schema, the default option table, and the configuration surface ahead of its behavior,
so neither had to be re-opened when the rows arrived; that ordering is recorded as history and SHALL NOT
be read as a live claim that the value has no performer.

**`planned` SHALL mean plan-converged but not yet applied** — plan and dual review converged, no code
applied — and SHALL be written by exactly one row and left by three, supplied by *The transition table
brackets planning with a `planned` stage* and *`planned` has exactly three outgoing transitions*. It is
the planning twin of `in-review` (missing the apply, where `in-review` misses the archive), and enters
the schema, option table, and transition table ahead of its `phase:plan` / `phase:apply` performers in
`0079_02_backlog-run-phase-token` and `0079_03_backlog-continue-phase-apply`; that ordering is history.

Reading SHALL be tolerant. Exactly three fields — `id`, `title`, and `status` — SHALL be required; every
other recognized field MAY have no value in the store and SHALL be supplied **in memory only** with its
empty value (`""` for strings, `[]` for arrays, `null` for `runBaseline`, `createdAt`, and `updatedAt`).
An absent required field SHALL be reported as a validation problem and SHALL NOT be defaulted. `id`'s
requirement SHALL be satisfied **by construction** — the transport supplies a node id on every item — so
only `title` and `status` SHALL be able to be absent in practice, and this SHALL be stated rather than
left to inference.

A value of the wrong type, an out-of-enum `status`, or a malformed `attribution` or change-epic prefix
SHALL be reported as a validation problem and SHALL NOT be coerced to a valid value. A malformed `id`
SHALL NOT be among these conditions, a node id being unable to be malformed from ptp's perspective.

The fields `dependsOn`, `dependencyEvidence`, and `dependencyRejected` SHALL NOT be recognized fields of
the entry model, in the store or anywhere else. Data carrying one of those names SHALL be handled by the
unrecognized-data rule alone — preserved with its complete value, never reported as a validation problem,
and never read by any rule of this capability.

Data the entry model does not recognize SHALL be preserved with its name and its complete value, at every
recognized object scope, SHALL NOT be dropped, and SHALL NOT be reported as a validation problem.

#### Scenario: An entry supplying only the required fields is read without complaint

- **WHEN** an entry supplies only `title` and `status`, its `id` being the item's node id
- **THEN** the reader supplies the remaining recognized fields' empty values in memory, reports no
  validation problem, and writes nothing to the store

#### Scenario: An entry missing a required field is reported, not defaulted

- **WHEN** an entry has no readable `status`
- **THEN** a validation problem naming the entry and the missing field is reported, and no default status
  is assumed for it

#### Scenario: A stored `pending` status is out of enum

- **WHEN** an entry's `status` reads `pending`
- **THEN** a `malformed-entry` on `status` is raised, the value is not coerced to `ready` or to `backlog`,
  and the entry is repairable through `/ptp:backlog-edit`

#### Scenario: A stored `planned` status is in enum

- **WHEN** an entry's `status` reads `planned` and it is otherwise well-formed
- **THEN** no `malformed-entry` is raised on `status` and the entry renders like any pipeline-status entry

#### Scenario: The entry model states no no-performer clause for `in-review`

- **WHEN** the entry model's `status` prose is read
- **THEN** `in-review` is defined as converged but not yet archived, written by two rows and left by two
  which it cross-references rather than restates, and no sentence of it asserts the value has no performer

### Requirement: The problem vocabulary is fixed, classified, and repairs nothing

Backlog validation SHALL be a pure function that returns an ordered list of problems and SHALL NOT
repair, coerce, or write anything.

The problem codes SHALL be a fixed vocabulary of **four** codes, reused verbatim by every command rather
than renamed or extended per command, and SHALL be reported under exactly these codes with exactly these
classes: `unparseable-file` (fatal), `unsupported-version` (fatal), `malformed-file` (fatal),
`malformed-entry` (structural). No command, skill, or store SHALL add a code to this vocabulary. The
codes `unknown-id`, `self-edge`, `cycle`, and `depends-and-rejected` SHALL NOT exist. The code
`duplicate-id` SHALL NOT exist, two board items being unable to share a node id, and `malformed-entry`
SHALL NOT be raisable on an entry's `id`, a node id being unable to be malformed from ptp's perspective.

The conditions that raise each code SHALL be those the store contract states, and the two file-derived
spellings SHALL be retained as opaque identifiers rather than renamed; report prose MAY name the store in
whatever terms suit it.

A **fatal** problem SHALL mean nothing further can be computed: no entries are rendered and no ready set
is computed. A **structural** problem SHALL leave individual entries renderable while making an
individual entry's own data untrustworthy — so the ready set is withheld. The split SHALL be retained
even though the structural class has a single member, because the two classes still permit different
things.

A writer SHALL refuse to write past any **fatal** problem, and past **no structural problem at all**. The
two structural refusal conditions the previous vocabulary carried — a `malformed-entry` on an entry's
`id`, and `duplicate-id` — SHALL NOT be replaced by any other structural condition, both having become
unreachable and the ordering key being total by construction over any document a read can produce. In
particular a `malformed-entry` on `createdAt` SHALL NOT make a store writer-ineligible, that field being
board-maintained with no setter, so refusing over it would make the store unrepairable through ptp. Every
structural defect SHALL therefore be writer-eligible, and no artifact SHALL refer to *the
writer-eligible structural defect* in the singular.

Problems SHALL be emitted in the code order above and, within one code, by a total key: the entry's
position in the canonical `epics` order, then the offending field name ascending lexicographically, then
the offending value ascending by Unicode code point of its canonical JSON serialization. No separate
final node-id component SHALL be carried, the canonical order already being total over entries.
Board-level problems, which name no entry, SHALL be emitted ahead of every entry-scoped problem of the
same code, ordered between themselves by the offending carrier or field name and then by the offending
value.

#### Scenario: Validation never modifies the store

- **WHEN** validation runs over a backlog containing any combination of problems
- **THEN** nothing in the store is changed and no problem is auto-corrected

#### Scenario: A structural problem still renders the entries

- **WHEN** the backlog carries a `malformed-entry` on one entry's `status`
- **THEN** every entry is still rendered individually, the ready set is withheld, and the problem is named

#### Scenario: A structural problem no longer blocks writers

- **WHEN** the backlog carries a `malformed-entry` on one entry's `status` and `/ptp:backlog-edit` runs
- **THEN** the writer proceeds, repairs the defect, and names the outstanding problem in its report

### Requirement: The ready set and its deterministic order are defined once over the produced document

The `ptp-backlog` skill SHALL define the ready set and its order, and any backlog runner SHALL reference
that definition rather than restating it.

An entry SHALL be **ready** when its `status` is `ready`. The ready set SHALL be the `ready` entries
ordered by the canonical order — **board item position ascending, entries with no position last, node id
ascending as the final tie-break**. There SHALL be no dependency predicate, no satisfaction table over
another entry's status, and **no topological pass**. The definition SHALL NOT be described as a relaxed
dependency filter, and SHALL NOT be described as a dependency conjunct evaluated and vacuously satisfied
over an empty edge set.

**The head of the ready set SHALL be the first `ready` entry in the project's item order** — which, for a
board view that applies no **sort** of its own, is the **top card of the `Ready` column** — and a
runner consuming the set SHALL therefore take ready epics **top first**. The qualifier SHALL be carried
wherever this obligation is stated: the API exposes the project's order and no view's, so an unconditional
claim about what a **view** displays would promise a fidelity ptp cannot deliver. Re-ordering the run SHALL
be an act performed on the board by a human, and SHALL NOT require any ptp write.

**An entry whose status is `backlog` SHALL NOT be ready**, whatever its age, its position in the canonical
order, or the emptiness of the ready set. *(The age clause is carried forward verbatim: it is not an
ordering claim — nothing orders by age any more — but a non-promotion one, and dropping it would silently
retire an obligation this change has no reason to touch.)* The predicate SHALL remain a single equality on `status` and SHALL NOT gain
a second disjunct, a fallback to `backlog` when no `ready` entry exists, or any promotion performed by a
reader.

The order SHALL be unchanged by the `backlog`/`ready` split: the canonical order is computed identically,
and only membership narrows.

No `priority` field SHALL exist, and ordering SHALL read only what one read materialized — the entries'
`status` and the order in which the read's traversal returned them.

Determinism SHALL be claimed over the **produced document** — the document a single read produced — and
SHALL NOT be claimed over the store over time.

#### Scenario: Only ready entries are ready, in column order

- **WHEN** the backlog holds five entries arranged on the board, top to bottom, A, B, C, D, E whose
  statuses are `ready`, `backlog`, `ready`, `done`, and `in-review`
- **THEN** the ready set is exactly A, C, in that order

#### Scenario: An unattended backlog entry is never promoted by a reader

- **WHEN** the backlog holds only `backlog` entries and no `ready` entry
- **THEN** the ready set is empty, and no entry is promoted, selected, or offered as ready on the ground
  that nothing else is

#### Scenario: Ordering is a pure function of the produced document

- **WHEN** the ready set and its order are computed twice over one document produced by a single read
- **THEN** both computations produce the same entries in the same order, and no guarantee is made about
  two separate reads of the store

### Requirement: `/ptp:backlog` renders a read-only view of the backlog store

The system SHALL provide a `/ptp:backlog` command that renders the backlog and computes nothing beyond
what the `ptp-backlog` skill defines.

The command SHALL be strictly read-only: it SHALL NOT create, modify, or delete any file; it SHALL NOT
create, modify, or delete anything in the backlog store; it SHALL run no git command, SHALL run no
`openspec validate`, and SHALL run no branch guard, in the same exemption `/ptp:status` and
`/ptp:version` hold. It SHALL NOT be wrapped in a `ptp-run-at-model` main run.

The command SHALL accept **no argument and no change selector**. An argument SHALL be reported as
unsupported in a single diagnostic line preceding the header; the view rendered below that line SHALL be
identical to the no-argument rendering, and nothing SHALL be written.

When the backlog carries no **fatal** problem, its output SHALL contain these sections: a **header**
identifying the resolved store, the `version`, and the entry count; an **entries** table in canonical
ascending-numeric-id order carrying each entry's id, title, status, its `changeEpics` links counted by
`attribution`, and a flags cell; a **ready set** section; an **attention** section; a **validation**
section listing one row per problem or an explicit statement that no problems were found; and a
**recommendation** line naming the next ptp command.

The entries table SHALL carry **no** `dependsOn` cell and **no** unsatisfied-blockers cell, and SHALL NOT
render an empty or placeholder cell in their place, a column implying a dependency notion the backlog no
longer has being worse than its absence.

**Each rendered entry SHALL surface its ticket `title` and its board item node `id`.** The `id` cell is
the entry's board item node id — the value `/ptp:backlog-edit` takes as a selector — and it SHALL be
labeled as the entry's GitHub board node id. The view SHALL NOT present that node id as
a human GitHub issue or pull-request number: a human issue/PR number or URL is not part of the entry
model and is not produced by the read path, so the view SHALL NOT display or imply one. The **ready set**
section SHALL carry each ready entry's `title` and that same board item node `id`, so a user can copy the
selector from the ready set without cross-referencing the entries table.

When a **fatal** problem is present, the view SHALL instead render the header, the validation section
naming that problem, and the recommendation line **only**. In that header the store's identity SHALL
always be shown, and any value that is uncomputable under the problem SHALL be rendered as `unavailable`
rather than guessed. It SHALL still write nothing.

The store identity SHALL be the only store-dependent part of the header, and this clause SHALL NOT close
the header: another capability MAY specify an additional header line, which is governed by that
capability.

The attention section SHALL surface every entry holding a `folder-diff-unconfirmed` `changeEpics` id and
every entry holding an undispositioned `attributionWarnings` prefix, and SHALL distinguish all three
`attribution` values, so a provisional or human-vouched link is never presented as an authoritative one.

#### Scenario: The view rejects an argument without changing its output

- **WHEN** `/ptp:backlog BK-0003` is invoked
- **THEN** the argument is reported as unsupported, the full backlog view is rendered unchanged, and
  nothing is written

#### Scenario: The entries table has no dependency columns

- **WHEN** the entries table is rendered for a backlog holding several entries
- **THEN** each row carries id, title, status, `changeEpics` counted by attribution, and flags, and no
  cell names a dependency or an unsatisfied blocker

#### Scenario: The view surfaces provisional change-epic links

- **WHEN** an entry holds a `changeEpics` element whose `attribution` is `folder-diff-unconfirmed`
- **THEN** the attention section names that entry and that link as provisional, distinctly from links
  attributed `terminal-report` or `user-confirmed-reconciliation`

#### Scenario: Each entry shows its title and board node id

- **WHEN** the entries table and the ready set are rendered for a backlog holding entries
- **THEN** each entry shows its `title` and its board item node `id`, the ready-set rows carry the same
  `title` and `id`, the `id` is labeled as the GitHub board node id usable as a `/ptp:backlog-edit`
  selector, and no cell presents it as a human GitHub issue/PR number or displays an
  issue/PR number or URL

### Requirement: Backlog writes are dispatched in a deterministic ordered sequence with `status` last

Every backlog write SHALL be dispatched as **one operation** — one pre-dispatch snapshot, one write
journal, one ordered sequence, and **at most one** `status` write — through exactly **three** stages, in
this fixed order:

| Stage | Contents | Applies to |
|---|---|---|
| **W1 — existence** | create the item with its composed title and body; capture and retain the item's board node id | creation only |
| **W2 — payload** | every **remaining** mapped field — every mapped field except `status` and, **on a creation operation only**, except any field the mapping carries inside the created item's title/body — the subject entry first, in the schema's **canonical field order**, then every other affected entry in canonical order | creation + edit |
| **W3 — commit** | the **single** `status` write | whichever operation writes `status` |

The previous sequence's **identity stage**, which wrote the entry's `id`, SHALL NOT exist: the identifier
is the item's node id, has no writable carrier, and is never written. The stages SHALL be **renamed
rather than renumbered around a gap**, and the artifacts SHALL state in place that the payload stage was
previously numbered W3, so a reader does not mistake the new W2 for the deleted identity stage.

The order SHALL be fixed rather than heuristic, and it SHALL be stated in exactly one place in the
shipped plugin surface.

`status` is written last for one reason, which SHALL be the only justification given: **`status` is the
only field that publishes a transition in the backlog state machine** — it is the field the ready set,
every guard's *from* row, and the runner's take all key on to decide what state an entry is in — so it is
written last so that **an entry never advertises a state its supporting fields do not yet back**. The
justification SHALL NOT be overstated: `runBaseline` is decision-bearing too, and that is the **reason**
for the order rather than a counterexample, those fields being **inputs** a decision procedure consults
once it knows the entry's state while `status` **selects** the procedure.

The remaining creation-scoped exclusion SHALL be stated as creation-scoped. On an **edit** no W1 runs, so
a title/body-carried field the edit changes **is** a W2 row, dispatched through the item's title/body
write; reading the exclusion as unconditional would leave such an edit with no planned row at all and
silently drop the user's request.

No mapped field SHALL be planned twice. W1's title/body fields, W2's remainder, and W3's `status` SHALL
be disjoint and SHALL together cover every mapped field **that has a writable carrier** exactly once, per
operation kind. `id`, `createdAt`, and `updatedAt` SHALL be **mapped but never written**, having no
writable carrier, and SHALL never be planned as a journal row.

`status` SHALL be an independently writable board field and SHALL NOT be carried in an item's title or
body; otherwise W3 could not exist as a separate stage.

**A mapped field SHALL be the unit of planning and a carrier SHALL be the unit of dispatch.** Several
mapped fields MAY share one writable carrier — the field mapping places `description`, `changeEpics`,
`attributionWarnings`, `runBaseline`, and `notes` on the item **body** — and where they do, every planned
row sharing a carrier SHALL be dispatched as **one** write of that carrier, at the canonical position of
its **earliest** constituent field, and those rows SHALL share that one write's outcome. Each planned row
SHALL additionally record **which carrier write dispatched it**, so rows sharing an outcome visibly share
a cause.

Three consequences SHALL be stated. Fields sharing a carrier **land together or not at all**, so a
partial failure that lands one and not another of them is **unreachable through that carrier**, and no
report SHALL present such a split as a live outcome while the mapping keeps them together. A pre-write
check SHALL be run **per planned field row**, and the halt it triggers SHALL stop the whole **carrier**
write, a carrier being unwritable in part.

**Outcome-sharing SHALL be scoped to the rows the carrier write exists to change.** A carrier SHALL be
dispatched when **any** of its planned rows needs dispatching, and a carrier **all** of whose planned rows
already match SHALL NOT be dispatched at all. A row whose own value **already matched** SHALL be
`skipped-identical` **whatever becomes of the carrier write** — not as an exception to outcome-sharing but
because a failed carrier write leaves the carrier **unchanged**, so that row's value is still its intended
one and it has still reached its intended value. Every **other** planned row of that carrier SHALL take the
carrier write's outcome verbatim, together. The journal SHALL therefore never carry two different verdicts
about whether one physical write happened.

The `runBaseline`-clear ordering rule SHALL be unaffected by this: the clear and the reconciliation appends
share the body carrier, so the clear lands no earlier than the appends **a fortiori**, and what the rule
governs is that the **body** write precedes the **`status`** write, which are genuinely distinct carriers
and genuinely two dispatches.

**A carrier write SHALL be composed from a fresh read of that carrier, never from the snapshot.** That
read SHALL NOT be counted as a third pre-write **check**: nothing is **compared** against it and it grants
no decision, so **no difference can halt on it** — it is the input half of a carrier write's own
read-modify-write, which a store offering no whole-document write forces on any writer touching a
multi-field carrier.

#### Scenario: A creation is two dispatches

- **WHEN** `/ptp:backlog-add` creates an entry and the create call carries the item's title and body
- **THEN** the operation dispatches the create and then the `status` commit — two dispatches — no
  identifier is written, and the payload stage plans no further carrier write

#### Scenario: The deleted identity stage is not silently reused

- **WHEN** the shipped write contract is inspected
- **THEN** it names three stages, states that the previous identity stage is deleted rather than
  renumbered, and nowhere describes writing an entry's `id`

### Requirement: The status-commit invariant replaces atomicity

No `status` write SHALL be dispatched until every payload row of the operation has **reached its intended
value**, which SHALL mean its outcome is `landed`, `landed (verified by re-read)`, **or
`skipped-identical`**. The invariant SHALL forbid committing over a payload row whose outcome is `failed`,
`not-dispatched`, or `unresolved`.

Requiring every payload row to have *landed* SHALL NOT be adopted: a skipped row's value is already correct
on the board, which is what the commit needs, and the stronger reading would forbid the commit on any
operation that left one field unchanged.

Two consequences follow and SHALL be stated:

1. **A partial failure never advances an entry's status — on every terminal verdict except
   `unresolved-commit`.** The exception SHALL be stated **here**, not only where that verdict is defined,
   because this consequence read alone would otherwise assert an absolute that is false: an **`unresolved`
   commit row** is the one case in which the `status` write MAY in fact have landed, and on it the entry's
   status SHALL be reported as **unknown**, both possibilities named and neither asserted. For every other
   verdict: no `status` write of the operation landed, so
   **this operation committed no transition**, and every pre-existing touched entry is left at the status
   the snapshot observed with some subset of its payload fields updated. This SHALL be phrased as what the
   operation did and SHALL NOT be phrased as a claim that no one else changed the entry, the pre-write
   check being a detector and not a lock. An item created by the operation SHALL be described as having an
   **absent** status rather than a prior one.
2. **A committed-partial state is unreachable by construction**, nothing being dispatched after the
   commit stage, **W3**.

Consequence 2 is a derivation that holds only while there is at most one `status` write per operation, so
it SHALL be pinned: an operation that would write `status` on **more than one** entry SHALL be **refused
before W1**, as an **upstream contract violation**, reported as such rather than as an ordinary refusal.
That backstop SHALL constrain the shape of **one operation** and SHALL NOT be read as limiting the number
of entries an invocation may settle across several sequential operations.

The guarantee SHALL be claimed at its true strength and no higher: an intermediate state — payload fields
updated on an entry whose status is unchanged — is now **observable**, so the guarantee is **inert and
reported**, not invisible.

#### Scenario: A payload failure commits no transition

- **WHEN** a payload write fails partway through an operation that would have written `status`
- **THEN** no `status` write is dispatched, the entry keeps the status the snapshot observed, and the
  report states that this operation committed no transition rather than that the entry is certainly
  unchanged

#### Scenario: An operation writing two entries' statuses is refused

- **WHEN** an operation is assembled that would write `status` on two entries
- **THEN** it is refused before anything is dispatched, and the refusal is reported as an upstream
  contract violation

#### Scenario: A skipped payload row does not block the commit

- **WHEN** one payload field already holds its intended value and is reported `skipped-identical`
- **THEN** the commit is still dispatched, because that row reached its intended value

### Requirement: Every writer takes a pre-dispatch snapshot and binds every decision to it

A writer SHALL re-read through the read path immediately before its first dispatch — after every **static** refusal check and before any write — and SHALL bind every decision of the operation to that snapshot.

*Static* SHALL mean decidable without reading the store: the
argument grammar, the `model:` parse, an empty request, an unrecognizable mutation. Every
**state-derived** check SHALL be evaluated **on** the snapshot and MAY still refuse.

The snapshot SHALL read:

- **every pre-existing item the operation will write to, in full** — a creation's own subject item does not
  exist yet and is represented by its composed intended values until W1 creates it; and
- when the operation **creates** an item, the **pre-existing match set** for its intended creation
  payload — which board items already match the payload W1 will be dispatched with. This census SHALL be
  **complete over the project** and SHALL read each item's payload carriers.

No snapshot SHALL read the store in order to allocate an identifier, no identifier being allocated.

Every decision of the operation SHALL bind to **this snapshot and to no earlier one**: writer eligibility,
the transition-table check, the recovery gate, reconciliation's diff, and the availability table.

**A writer that consumes something the read path withholds under degraded scope SHALL refuse.** Where the
transport can enumerate board items but cannot return archived ones, the read path raises no problem code
and still proceeds, but it withholds exactly one thing — the **ready set** — because an incomplete set of
`ready` entries can put the wrong entry at the **head** of the canonical order. A writer SHALL refuse
**exactly when it consumes it**, naming archived unreachability as the cause: `/ptp:backlog-run`, which
consumes the ready set, SHALL refuse at the top of the iteration. A withheld ready set SHALL **NOT** be
classified as an empty one, which would report the backlog exhausted when it is merely unreadable in part.
`/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` SHALL proceed, consuming it not.

This state SHALL NOT be conflated with the preflight **verdict**, whose vocabulary cannot express it — but
it SHALL NOT be described as unobservable to the preflight, nor as one a writer meets only in its snapshot.
Archive reachability SHALL be established **only** from the capability preflight's **record**, **only**
where that record publishes it as a capability fact, and SHALL **never** be inferred from the result set;
where the record publishes no such fact, the read degrades. No artifact SHALL describe the degraded state
as a rare or conditional contingency while the record publishes no such fact, that being the condition
under which it is the **standing** state.

A snapshot read MAY be retried within a bounded budget, ambiguous or not, a read being idempotent and
unable to half-apply. On exhausting that budget the operation SHALL **halt before any write**: nothing
dispatched, every plannable row `not-dispatched`, verdict `refused`, and the report naming **which read
could not be completed** rather than a difference or a decision it never made.

#### Scenario: A state-derived refusal is computed from the snapshot

- **WHEN** an edit's requested transition is illegal
- **THEN** the refusal is computed from the snapshot the operation just took, not from an earlier read,
  and nothing is dispatched

#### Scenario: Degraded scope refuses only the ready-set consumer

- **WHEN** the transport cannot return archived items
- **THEN** `/ptp:backlog-run` refuses at the top of its iteration naming archived unreachability, while
  `/ptp:backlog-add`, `/ptp:backlog-edit`, and `/ptp:backlog-continue` all proceed

#### Scenario: A withheld ready set is not an exhausted backlog

- **WHEN** `/ptp:backlog-run` recomputes and the read path withholds the ready set under degraded scope
- **THEN** the run refuses at that iteration naming the cause, and does not report the empty-ready-set
  terminal state

#### Scenario: An unreadable target halts before any write

- **WHEN** the target item cannot be read within the snapshot's retry budget
- **THEN** the operation halts before dispatching anything, the verdict is `refused`, and the report names
  the read that could not be completed

### Requirement: Two field categories carry a pre-write check, and no third check is added

Immediately before dispatching a write to a **pre-existing** item, a writer SHALL re-read **that one field
of that one item** and require it to equal the snapshot's value, for exactly two categories and no others:

| Category | Fields | Why |
|---|---|---|
| **merge-written collections** | `changeEpics`, `attributionWarnings`, `runBaseline` | each lives in one serialized field value, so appending is a field-scoped read-modify-write and a blind overwrite would silently drop a concurrent hand edit |
| **the commit field** | `status` | it is the commit point and the only field whose stale read can produce a wrong transition |

`runBaseline`'s membership SHALL additionally be justified on its own ground, recorded so the check is not
later removed: nothing appends to it, so the lost-update argument alone would not place it here; it is
checked because the stale-`in-progress` flag, the recovery gate, and reconciliation's diff all read it, so
a stale read can invert a **disposition** exactly as a stale `status` inverts a **transition**.

On any **difference** the write SHALL NOT be dispatched, the operation SHALL halt at that row, and the
report SHALL name the field, the snapshot's value, and the value found — verdict `refused` when nothing had
been dispatched, otherwise `uncommitted-partial`.

When the check's own re-read **cannot be completed** within its bounded retry budget, the operation SHALL
halt before the target write, that row SHALL be `not-dispatched`, and the report SHALL name the field and
state that its **verification read** could not be completed rather than reporting a difference it did not
observe. Fail-closed SHALL be the direction in both cases.

An item **this operation created** SHALL be outside the check entirely, the decisive reason being that the
snapshot could not read it so there is **no snapshot value to compare against**. It SHALL NOT be claimed
that no other actor can see the newly created card; the true statement is that no other actor has had
reason to touch it, and any that does falls under the attestation rule. This SHALL be recorded as the
*never a blind write* obligation discharged **vacuously** — on an item created moments ago there is no
prior value and therefore no update to lose — and SHALL NOT be recorded as an exemption.

Every recognized entry field SHALL be accounted for in exactly one of four buckets — checked
merge-written collections (`changeEpics`, `attributionWarnings`, `runBaseline` — three); the checked commit
field (`status` — one); **written, excluded from the check, with the reason recorded** (the outright-set
scalars `title`, `description`, `notes`, which no decision procedure reads — three); and **never written**
(`id`, `createdAt`, and `updatedAt`, which have **no writable carrier** — three) — summing to the entry
model's **ten** fields, so that no uncategorized field remains on which to hang a third check.

`id` SHALL be in the **never-written** bucket and SHALL NOT be in the written-but-excluded one. Its former
justification for exclusion — that it had no snapshot value because it was written onto an item the same
operation had just created — SHALL NOT be carried forward: it is now excluded for the stronger reason that
it is **never written at all**, having no writable carrier.

The fourth bucket SHALL NOT be read as an exclusion, an excluded field being one a writer may write blind
while these are fields it may not write at all; the wording SHALL cover all **three** of its members. The
inherited obligation to bump the modification stamp only on entries the operation actually changed SHALL be
recorded as discharged **by the board**, which stamps exactly the item a write touched.

#### Scenario: A concurrent edit to a collection field halts the write

- **WHEN** `changeEpics` changed on the board between the snapshot and the dispatch
- **THEN** the write is not dispatched, the operation halts, and the report names the field, the
  snapshot's value, and the value found

#### Scenario: An outright-set scalar carries no check

- **WHEN** an edit sets `notes`
- **THEN** no verification read is performed for it, and its "current value" for skip purposes is the
  snapshot's

#### Scenario: Every field is in exactly one bucket

- **WHEN** the write contract is reviewed for a missing check
- **THEN** every recognized entry field appears in exactly one of the four buckets, the buckets sum to ten,
  `id` appears in the never-written bucket alongside `createdAt` and `updatedAt`, and that bucket is not
  presented as an exclusion

### Requirement: The pre-write check is a detector, and the board does not enforce the transition table

The pre-write check SHALL NOT be described as a lock, a serialization mechanism, or a means of excluding a
concurrent edit. A **one-round-trip window** SHALL be acknowledged between the check and the write, and the
inherited no-locking stance SHALL be extended by exactly one clause: **invoking a backlog writer is the
user's attestation that no human is concurrently editing the board**, the check being a best-effort
detector layered on that attestation and never a substitute for it.

The store SHALL NOT be described as enforcing the status transition table. A human dragging a card between
status columns performs a transition **no guard saw**, and ptp neither prevents it nor claims to; the
table constrains **ptp's writes**. Two consequences SHALL be stated: each guard's *from* row is evaluated
against the snapshot, and the pre-write check on `status` is what stops ptp committing a transition whose
*from* row the board has since invalidated.

The transition table, its rows, and its guards SHALL be cited and SHALL NOT be reproduced, amended, or
extended by this contract.

#### Scenario: A human moves a card mid-operation

- **WHEN** a human drags the target card to a different status column after the snapshot and before the
  commit
- **THEN** the pre-write check on `status` detects the difference, the commit is not dispatched, and the
  report names the snapshot's value and the value found — the transition the human performed is not
  refused, prevented, or undone

### Requirement: A write journal records one row per planned field with exactly one of six outcomes

Before dispatching anything, an operation SHALL build an in-memory **write journal** of one row per planned
**field**, in dispatch order, carrying its ordinal, the **carrier write** that dispatches it, the entry's
**board node id**, the mapped field (or a creation marker for W1), the intended value (elided past a stated
length), and the outcome.

The `entry` column SHALL carry the board node id and nothing else. It SHALL NOT carry a ptp-minted
identifier and SHALL NOT carry an **intended** identifier marked unbound — no identifier being allocated,
there is no intended value to name. On a creating operation the node id SHALL be the one **captured at W1**,
or the one **recovered from the board scan** where W1's response was ambiguous; where the scan never settles
it, the report SHALL state exactly that rather than printing an identity the operation does not have.

The journal SHALL be one row per planned **field** and SHALL NOT be defined as one row per planned
**write**: several fields may share one carrier and therefore one dispatch, so a per-write definition would
require the rows of one carrier write to claim the same dispatch position. The ordinal SHALL totally order
the rows — by dispatch, and within one dispatch by canonical field order — while the carrier column SHALL
group the rows that go out together, so two rows sharing an outcome are visibly one physical write. The
journal SHALL answer *which fields landed*; the **number of calls dispatched** SHALL be reported separately
and SHALL NOT be inferred from the row count.

Each row's outcome SHALL be exactly one of six, which SHALL be exhaustive and mutually exclusive:

| outcome | meaning |
|---|---|
| `landed` | dispatched and acknowledged |
| `landed (verified by re-read)` | the response was ambiguous and a re-read (or, for W1, the board scan) found the intended value present |
| `skipped-identical` | the intended value already equalled the confirmed current value, so nothing was dispatched |
| `failed` | dispatched and rejected; **or** an unambiguously **pre-application** failure whose bounded retries were exhausted — connection refused, DNS failure, a rate-limit response that performed no mutation — the write provably never having reached the store; or ambiguous with a re-read showing the value absent |
| `not-dispatched` | never sent: the row at which the operation halted on a pre-write-check difference or on a verification read that could not be completed; **every other non-`skipped-identical` row assigned to that same carrier, whatever its ordinal**, a carrier being unwritable in part so its earlier rows are not sent either; plus every non-`skipped-identical` row **of a LATER dispatch** than the one that halted or first returned `failed` or `unresolved` |
| `unresolved` | dispatched, the response was ambiguous, and verification could not settle whether it landed |

A pre-write-check difference or an incompletable verification read SHALL be `not-dispatched` and SHALL
**never** be `failed`, which requires a write to have been attempted. **The halt SHALL propagate BACKWARDS
across the halting row's carrier as well as forwards.** Because a carrier is written whole, a check that
halts before a carrier write means **none** of that carrier's rows was sent — including rows whose ordinal
precedes the halting one and whose own check passed. Every such row SHALL be `not-dispatched`; only rows
already decided `skipped-identical` keep that outcome, their value having been correct on the board without
any write. Without this rule an earlier sibling row of the halting carrier would carry no outcome at all,
and the six-outcome partition would not be exhaustive. An **exhausted pre-application retry
class** SHALL be `failed` and SHALL NOT be `unresolved`: the retryable classes are exactly those known to
have applied nothing, so on exhaustion the write is known **not** to have applied and reporting it unknown
would over-state the doubt. An indeterminate ambiguous dispatch SHALL
be `unresolved` and SHALL **never** be `failed`, which would assert it did not land.

For a **checked** row the check SHALL run before the **decision**, not merely before a dispatch: re-read
differs from the snapshot → **halt**, row `not-dispatched`; re-read equals the snapshot and equals the
intended value → `skipped-identical`; re-read equals the snapshot and differs from intended → **dispatch**.
For an **unchecked** row "current value" SHALL mean the snapshot's value. A row targeting the item this
operation created SHALL have no current value from either source and SHALL therefore be dispatched
unconditionally and SHALL **never** be `skipped-identical`.

`skipped-identical` SHALL be reported as itself and never as `landed`, and SHALL NOT be conflated with the
inherited no-op *operation* refusal, which is unchanged and applies to the operation rather than to a field
dispatch.

#### Scenario: A skip decided off the snapshot alone is forbidden

- **WHEN** a checked field's intended value equals the snapshot's value
- **THEN** the field is re-read before the row is decided, so a concurrent edit after the snapshot halts
  the operation rather than being masked as a skip

#### Scenario: A halted carrier leaves no sibling row undecided

- **WHEN** two changed fields share the item body, the earlier row's check passes, and the later row's check
  finds a difference
- **THEN** the body write is not dispatched, **both** rows are `not-dispatched` — the earlier one included,
  despite its lower ordinal — and no row is left without an outcome

#### Scenario: A halted check row is never reported failed

- **WHEN** the operation halts on a pre-write-check difference
- **THEN** that row's outcome is `not-dispatched`, and the report does not describe it as a failed write

#### Scenario: The journal names an entry by its node id alone

- **WHEN** a creating operation's journal is rendered
- **THEN** every row's entry column carries the board node id captured at W1 or recovered from the scan, no
  row carries an intended identifier marked unbound, and where the scan never settled the id the report says
  so rather than printing one

### Requirement: Writers fail-stop on the first failure and never issue a compensating write

On the **first** row whose outcome is `failed` **or `unresolved`**, the operation SHALL **halt**, SHALL
mark every remaining non-`skipped-identical` row **of a later dispatch** `not-dispatched`, and SHALL
report the journal in full.

**Fail-stop SHALL propagate at DISPATCH granularity, never at row granularity.** The other changed rows of
a **failing carrier write were physically sent with it**, so they SHALL take that write's outcome —
`failed` or `unresolved`, together — and a later-ordinal sibling of that same dispatch SHALL **NOT** be
marked `not-dispatched`, which would assert it was never sent when it was. The forward rule SHALL
therefore reach only rows the operation had not yet dispatched. This SHALL be read together with the
backwards rule for a **halt**, where the carrier write was never sent and **all** its non-skipped rows are
`not-dispatched`: the two cover disjoint cases — nothing sent, versus sent and failed — so every planned
row of every carrier carries exactly one outcome and the two rules never disagree. It SHALL NOT continue in
the hope that the rest will succeed. `unresolved` SHALL halt for a stronger reason than `failed` does:
continuing past a row whose outcome is unknown would build later writes on an unverified premise.

A writer SHALL NOT issue a **compensating write** of any kind — no rollback, no undo, no delete-on-failure,
no best-effort repair. Three grounds SHALL be recorded, each sufficient alone: the last write just failed,
so issuing a destructive write into that same failing channel is not a recovery strategy; a `failed` row
may reflect a lost **response** rather than a lost write, so a rollback can delete work that in fact
succeeded, or someone else's card on a mis-resolved item; and the backlog ships **no delete operation at
all**, so a compensating delete would smuggle one in through the error path, where it is least reviewable.

An operation SHALL end in exactly one of six terminal verdicts:

| verdict | condition |
|---|---|
| `complete` | every planned row is `landed` / `landed (verified by re-read)` / `skipped-identical`, the commit row included **when the operation plans one** |
| `refused` | nothing was dispatched — an inherited refusal, the backstop refusal, a snapshot that could not be completed, or a pre-write-check halt at the first planned row |
| `uncommitted-partial` | dispatch began, at least one planned row did not succeed, and **no orphan remains**; no `status` write can have **landed**, so every touched entry keeps its prior status. The landed set MAY be empty |
| `uncommitted-partial (orphan item)` | the same failure condition **and** W1 landed **and** the item is still on the board, so an item exists whose `Status` is unset, its status **absent** rather than prior |
| `unresolved-create` | W1's response was ambiguous and the board scan could not settle whether an item was created. Reachable **only** at W1 |
| `unresolved-commit` | the commit row is `unresolved`, so the transition **may or may not** have committed. Reachable **only** at **W3**, and only for an operation that plans one. On a **creation** the orphan label SHALL still be withheld — asserting an orphan would assert the commit failed — but the report SHALL additionally state that the item's `status` may be **absent**, that an absent `status` withholds the ready set for the whole backlog, and that the user should inspect the item and apply the orphan repair only if `Status` is unset, asserting neither outcome |

Four consequences SHALL be stated because each is a trap: an operation that plans **no** `status` write
reaches `complete` with no commit row and SHALL NOT be reported `uncommitted-partial` merely because none
was dispatched; a **first-write** failure is `uncommitted-partial` with an empty landed set and SHALL
**never** be `refused`, a refusal asserting the store was never touched; the correct claim is that no
`status` write can have **landed**, not that none can have been **dispatched**, the commit being able to be
the failing row itself; and an **unresolved commit** is the one reachable case in which a `status` write
may in fact have landed, which is why it carries its own verdict.

**A snapshot that completes and fails validation SHALL carry no verdict at all**, terminating outside the
domain the six verdicts partition. A snapshot read that **completes** and produces a document carrying a
**fatal** problem is a **store defect**: no journal is planned, nothing is dispatched, and the writer SHALL
terminate through the inherited problem vocabulary — reporting the defect exactly as the load-and-validate
gate does — rather than through any verdict of this contract. This SHALL be stated as an **exclusion from
the partition's domain**, not as a seventh verdict and not as `refused`. `/ptp:backlog-add` and
`/ptp:backlog-edit` SHALL each report it that way, and `/ptp:backlog-run` SHALL additionally classify it as
its `store-defect halt` loop-terminal state.

**The ground for that exclusion SHALL be where the failure and its repair lie, and SHALL NOT be stated as
whether an operation had been "formed".** A formation-based ground cannot support the split: an
**incompletable** read yields no usable document either, yet it keeps the verdict `refused`. The two SHALL
be separated instead on the criterion that distinguishes them — a completed read yielding a fatal document
is a defect in the **data**, whose repair is a data repair and whose contract is the problem vocabulary,
the journal reporting on **dispatches** and this defect being none; whereas a read that **cannot be
completed** is a **transport** outcome, a failure of the very channel the operation's writes would have
used, which is exactly what the journal exists to name. A snapshot that cannot be completed SHALL
therefore keep the verdict `refused`, with every plannable row `not-dispatched`.

**The claim that no `status` write can have landed SHALL be scoped to the five verdicts it holds for.**
`unresolved-commit` is the deliberate exception, which is why it was separated out. On that verdict the
entry's status SHALL be reported as **unknown**: the report SHALL name both possibilities, SHALL NOT assert
either, SHALL NOT prescribe a resulting residual shape, and SHALL direct the user to inspect the item
before any repair or retry. Every downstream contract that names a resulting status on a failed write
group — a runner's settle, a runner's take, a resume write — SHALL carry that exception explicitly rather
than state its resulting status absolutely, and any convergence or retry guarantee resting on the entry's
status SHALL be claimed only where the commit is **known** not to have landed.

`committed-partial` SHALL be absent, and its absence SHALL be recorded as a **derivation** from the
single-status-write backstop rather than as an omission.

#### Scenario: An unresolved commit asserts no status at all

- **WHEN** the commit write's response is ambiguous and its verification read cannot be completed
- **THEN** the verdict is `unresolved-commit`, the report states that the transition may or may not have
  committed, names both possible statuses, prescribes no residual shape, and directs inspection before any
  retry

A non-`complete` verdict SHALL report: the verdict by name; the **journal in full**, so which items and
which fields landed and which did not is answered exactly and never summarized as "partially applied"; the
**status of every touched entry**, phrased as what the operation knows; for a pre-write-check halt, the
field, the snapshot's value, and the value found; the **number of calls dispatched**; and the **repair
path**. The repair path SHALL honour the re-run asymmetry: a re-run of `/ptp:backlog-edit` **converges**,
the landed values becoming `skipped-identical` on the next pass, whereas a re-run of `/ptp:backlog-add`
does **not**, creating a **second item** carrying its own distinct node id — so a creation's
partial-failure report SHALL NOT direct a re-run of the add. The asymmetry SHALL NOT be attributed to
identifier allocation, none occurring.

#### Scenario: A first-write failure is not a refusal

- **WHEN** the very first dispatched write of an operation fails
- **THEN** the verdict is `uncommitted-partial` with an empty landed set, not `refused`

#### Scenario: A field-only edit that succeeds is complete

- **WHEN** an edit writes only outright-set scalars and every row lands
- **THEN** the verdict is `complete` with no commit row, and it is not reported `uncommitted-partial`
  because no `status` write was dispatched

#### Scenario: No rollback follows a failed write

- **WHEN** a payload write fails after two earlier writes landed
- **THEN** no write is issued to undo the two that landed, and the report names them as landed

### Requirement: An ambiguous outcome is resolved by re-read, never by retry

A writer SHALL retry only what is **unambiguously pre-application** — a rate-limit response that performed
no mutation, a connection refused, a DNS failure — with bounded attempts and backoff. It SHALL **never**
retry an **ambiguous** outcome: a timeout, a 5xx, or a connection closed mid-request. An ambiguous field
write SHALL instead be resolved by **re-reading that single field** and comparing to the intended value —
present → `landed (verified by re-read)`; absent → `failed`, and the operation halts.

**That exactness SHALL be stated at carrier granularity.** Re-reading one field stays exact whatever
carries it, but *a write sets one field of one item* holds only for a **single-field** carrier: a shared
carrier's write sets every field that carrier holds, so an ambiguous carrier write SHALL be resolved by
re-reading **each** of that write's planned fields before any of their rows is settled, rather than by
re-reading one and settling the rest from it. Reads MAY be retried
freely within a bounded budget, being idempotent; when a verification read cannot be completed within it,
the row SHALL be `unresolved` and the operation SHALL halt, the verdict being `uncommitted-partial` for a
payload row and `unresolved-commit` for the commit row.

An ambiguous **creation** SHALL be resolved by a **board scan** — a read, never a write — for an item
matching the creation payload, whose results SHALL be read **against the snapshot's pre-existing match set
and never in isolation**: exactly **one new** match (however many pre-existing matches are also found) →
`landed (verified by re-read)`, the node id recovered from the scan; **no new** match from a scan that
**completed** → `failed` and the operation halts; **more than one new** match, or a scan that **did not
complete** → `unresolved` and verdict `unresolved-create`. A match set that cannot be established SHALL be
a **snapshot failure** with verdict `refused`, never `unresolved-create`, since no create was attempted.

The comparison SHALL NOT be optional: read in isolation, a scan would treat a **pre-existing** lookalike
card as proof the creation landed, and the operation would adopt a card it never created as its own
entry — reporting its node id as the created entry's `id` and dispatching the `status` commit onto it.
Only a scan that **enumerated every item in the project** MAY yield the `failed` row,
because `failed` asserts nothing was created; a scan that cannot be completed for any reason SHALL be
`unresolved-create` and SHALL NOT be `failed`. The match predicate SHALL be the **creation payload
itself** — the composed title and body the creation was dispatched with — nothing narrower being available,
the item's node id coming into existence only with the item and being exactly what the scan is trying to
establish.

Cost SHALL be **reported, not capped**: the report states the number of calls dispatched, and no ceiling
refusal SHALL be added, a cap making a legitimate large operation impossible with no safe alternative.

#### Scenario: A timed-out field write is verified, not retried

- **WHEN** a payload write times out
- **THEN** that one field is re-read and the row is recorded landed or failed accordingly, and the write
  is not re-sent

#### Scenario: A pre-existing lookalike card is not mistaken for the creation

- **WHEN** an ambiguous creation's scan finds one card matching the payload that was already in the
  snapshot's match set, and no other
- **THEN** the row is `failed`, the operation halts, and no `status` commit is dispatched onto that card

#### Scenario: An incomplete scan is never reported as nothing-created

- **WHEN** the board scan cannot enumerate every item
- **THEN** the verdict is `unresolved-create`, and the report does not assert that nothing was created

### Requirement: A settling edit's `runBaseline` clear is a payload write dispatched before the status commit

Every edit that settles a stale `in-progress` entry SHALL dispatch its `runBaseline` clear as a **payload
write**, in the schema's canonical field order — which places it **after `changeEpics` and
`attributionWarnings`**, the two reconciliation appends — and SHALL dispatch the settling
`status` write as the **commit**, last of all. The reverse order SHALL NOT be used.

The clear SHALL NOT be described as **last among the payload writes**: canonical key order places
`notes` after `runBaseline`, so the clear is not last in **row** order. Where the mapping places `notes`
on the **same carrier** as the clear and the reconciliation appends — as it does today, all four riding the
item body — canonical order SHALL be understood as ordering the **rows within one dispatch**, not four
dispatches in time; `notes` **co-lands** with the clear and SHALL NOT be described as dispatching after it.
The only ordering this rule governs is **the body write before the `status` write**, those being genuinely
distinct carriers. What the ordering guarantee asserts, and all it needs to assert, is that the clear lands
**no earlier than every reconciliation append of the same operation**, which co-landing satisfies a
fortiori.

Four grounds SHALL be recorded, the first as a derivation rather than a preference:

1. **The residual is information-lossless.** Payload rows are **planned** in canonical field order and the
   sequence is fail-stop, so the clear can only land **no earlier than** every reconciliation append of the
   same operation: everything the baseline was evidence for is already durable when it is discarded. This
   SHALL be phrased as *no earlier than* and SHALL NOT be phrased as *after*, which would assert a temporal
   separation the landed mapping does not produce — the appends and the clear sharing the body carrier and
   therefore **co-landing**, which satisfies the ground **a fortiori**. The canonical-order argument SHALL
   be retained as what carries the ground if the fields are ever placed on separate carriers. The reverse
   order carries no such guarantee, a failure being able to settle the entry before the recovered prefixes
   are written.
2. **The residual is a state the contract already specifies completely** — not reconciled, still gated (the
   gate's trigger being `in-progress` plus a status-changing instruction, never staleness), evaluated on
   existing holdings, with every refusal stating that no diff was possible.
3. **The reverse order's residual is strictly worse in three ways** — a `cancelled` entry becomes a
   permanent phantom no writer could ever clear, which is the state the cancellation guard's mandatory
   clear exists to prevent; a **`ready`** entry's baseline is silently destroyed by the next take, and a
   `blocked` entry's by `/ptp:backlog-continue`'s resume clear or by a reset-then-take — never by a take
   directly, the runner taking only **`ready`** entries, so the two routes SHALL NOT be stated as one; and,
   decisively, the reverse order leaves a **settled** entry that has left the gate, so the user
   is never asked again, whereas this order leaves an unsettled entry the gate still holds.
4. **The reverse order would be a per-operation exception whose boundary leaks** — `status`-last is derived
   across every status-writing operation, and an exception here would license writing `status` first at the
   runner's take, where the resulting entry holds no `changeEpics` and is genuinely stranded.

The **accepted residual** SHALL be an entry left `in-progress` with a **null** `runBaseline`. Its cost
SHALL be named rather than argued away: a prefix minted by a **later** crash on that same entry can then be
recovered only from the report, no diff being possible.

The residual SHALL be **detected by two layers**. In-operation: an operation whose `runBaseline` row's
outcome is `landed` or `landed (verified by re-read)`, **and whose snapshot value for that field was
non-null**, **while** its commit row's outcome is `failed` **or** `not-dispatched`, **has
produced the residual** and SHALL name it. An `unresolved` commit row SHALL **NOT** satisfy that test: it is
the one case in which the `status` write may have landed, so an operation SHALL NOT assert that the
transition was not committed or that the entry is still `in-progress`. Such an operation SHALL instead
report that the baseline **was** cleared, that the transition **may or may not** have committed, the cleared
value **verbatim** — that obligation surviving, the value being gone either way — and SHALL direct
inspection before any retry. A `skipped-identical` baseline row SHALL **NOT** satisfy that
test: it means the field was already null, so the operation cleared nothing, produced nothing, and has no
cleared value to print. Such an operation SHALL report the state as **pre-existing**, SHALL state that no
diff was possible, and SHALL NOT claim to have cleared a baseline or print a cleared value it does not
have — otherwise a deliberately re-issued instruction, whose clear re-dispatches as `skipped-identical` by
design, would report itself as having destroyed a baseline it never saw.
After the fact: the predicate is `status` is `in-progress` **and** `runBaseline` is null. Every consumer of
that state SHALL **distinguish the baseline-set shape from the null-baseline shape** rather than collapsing
them, only the first having a diff available, and SHALL keep the inherited conditional register — no
sentence SHALL assert that a crash occurred.

An operation that produces the residual SHALL report, for that entry: (1) that the baseline **was cleared**
and the transition was **not committed**, so the entry is still `in-progress` — never "the edit partially
applied"; (2) **the cleared value verbatim**, this report being its only remaining record; (3) that a
re-issued identical instruction **converges** — the reconciliation appends and the clear both re-dispatching
as `skipped-identical`, leaving only the commit — **and** that reconciliation will **not** re-run, there
being nothing to diff, so the disposition must be restated and will be evaluated on existing holdings
alone; and (4) that the entry **remains gated**, plus, where the settling edit was a cancellation, that the
cancellation guard re-applies in full on the next attempt, its acknowledgement included.

#### Scenario: A settling edit clears the baseline before it commits

- **WHEN** a disposition settles a stale `in-progress` entry
- **THEN** `runBaseline` is cleared as a payload write and the settling `status` write is dispatched last

#### Scenario: The residual is named by the operation that produced it

- **WHEN** the baseline clear lands and the commit does not
- **THEN** the report states that the baseline was cleared and no transition was committed, prints the
  cleared value verbatim, states that a re-issued instruction converges and that reconciliation will not
  re-run, and states that the entry remains gated

#### Scenario: A re-issued settling instruction converges

- **WHEN** the identical instruction is re-issued against an entry left in the residual state
- **THEN** the reconciliation appends and the baseline clear both report `skipped-identical`, only the
  commit is dispatched, and no diff is attempted

#### Scenario: A settled ready entry's baseline is destroyed by the next take, not by settling

- **WHEN** a stale `in-progress` entry settles to `ready`
- **THEN** its cleared `runBaseline` stays null until `/ptp:backlog-run` next takes it, and no writer other
  than a take is described as destroying a `ready` entry's baseline

### Requirement: The entry identifier is the board item's own node id

The entry `id` SHALL be the **board item's GraphQL node id**, an **opaque string** carrying no ptp-defined
format. It SHALL be supplied by the transport on every item it returns, so it SHALL be required on read and
SHALL be satisfied **by construction**: a read SHALL NOT be able to produce an entry without one.

**That node id SHALL also be the address the transport's item-scoped writes take.** Identity and address
SHALL be the **same value**: no second identifier SHALL be defined for an entry, no translation step SHALL
stand between an entry's `id` and a callable write, and no handle SHALL carry a second **item** address. An
artifact SHALL NOT describe the entry's identity and its write address as distinct values, and SHALL NOT
reintroduce a numeric or otherwise derived second item handle.

A **content node id** carried alongside an entry — the node id of the object the item's content is — SHALL
NOT be an alternative identity and SHALL NOT be an item address. It SHALL exist only because
content-scoped writes address the content object rather than the board item, it SHALL live in the handle
table rather than in the entry model, and it SHALL address the content object through a content-scoped
route only: it grants no item-scoped write and SHALL NOT be passed anywhere an item id is expected. It
SHALL be published for **every content type the transport exposes** rather than for one of them, and it
SHALL be **`null`** only where the read obtained none — a present cell carrying `null`, not an absent one,
so a consumer distinguishes *no content node id for this item* from *this handle was never populated*.

**A `null` in that cell SHALL NOT be given a second meaning.** It SHALL NOT be read as a content type, as
a refusal, or as a statement that any carrier is unwritable, and no artifact SHALL describe it as the shape
of a content-type refusal. The content type SHALL be taken from the handle's own content-type cell, and
what the write surface offers per content type SHALL be stated by the write-surface contract rather than
inferred from this cell.

**The coordinate's existing status is unchanged and is not weakened by its generalization.** It remains a
**dispatch coordinate and never an identity**, it SHALL NOT enter any command's argument grammar, and no
report SHALL name it as an entry's identifier — every report SHALL continue to name an entry by its **item
node id** and title. A coordinate published by the **read path** SHALL remain consumable only as a
**hint**, the **fresh compose read** immediately before a carrier write remaining authoritative for both
the coordinate and the content type. Those rules are the dispatch-coordinate requirement's and are cited
here, not restated as an independent grant.

No identifier SHALL be allocated, minted, derived, or written by any ptp command. There SHALL be no
`max + 1` rule, no zero-padding, no allocation precondition, and no persisted counter, manifest, or
sentinel item. The identifier SHALL have **no writable carrier**, and no write stage, journal row, or
pre-write check SHALL apply to it.

Two identifiers SHALL NOT be able to collide and an identifier SHALL NOT be able to be malformed from
ptp's perspective, so a `duplicate-id` problem and a `malformed-entry` on `id` SHALL be **unreachable by
construction** rather than merely unlikely.

Backlog identifiers SHALL NOT be added to the `ptp-change-selector` `epic:` / `story:` selector grammar,
`ptp-change-selector` SHALL NOT be modified to read the backlog, and backlog identifiers SHALL reserve no
ptp change-epic numbers.

#### Scenario: An entry is identified without any ptp-minted value

- **WHEN** the read path produces an entry from a board item
- **THEN** the entry's `id` is that item's node id verbatim, no value was allocated, and no field on the
  board was written to establish it

#### Scenario: The identity is the write address

- **WHEN** a writer addresses an entry's field value on the board
- **THEN** it passes the entry's own `id`, no second identifier is looked up, and no handle cell supplies
  an item address

#### Scenario: A content-node handle is not an identity on any content type

- **WHEN** an entry's item content is a draft issue, and another entry's is an issue
- **THEN** each carries its own content node id in the handle table, each entry's `id` remains the board
  item's node id, and neither value is substituted for the other on either content type

#### Scenario: The read-path coordinate is a hint and the compose read is authoritative

- **WHEN** a writer holds a content node id published by the read path and is about to compose a carrier
  write
- **THEN** it takes the coordinate and the content type from the fresh compose read, treats the published
  value as a hint only, and no artifact describes the handle cell as a dispatch source

#### Scenario: No command allocates an identifier

- **WHEN** `/ptp:backlog-add` creates an entry
- **THEN** it allocates nothing, writes no identifier, and the created entry's `id` is the node id the
  creation returned

### Requirement: A creation whose commit did not land leaves one repairable orphan shape

Where a creating operation's existence stage landed and its commit did not, the item SHALL exist on the
board carrying its full composed payload and — **on a board satisfying the write contract's premise that
creating an item does not populate the mapped `status` field** — **no `Status`**. That state SHALL be an
ordinary entry carrying a `malformed-entry` on `status` — structural, so entries still render and the
**ready set is withheld** — and SHALL NOT be described as an unmanaged item, as blocking nothing, or as a
defect of the identifier.

That premise SHALL be stated as **load-bearing** rather than assumed silently, the bound that formerly made
it safe — an item not being an entry until its identifier was written — having evaporated with the identity
stage. Where a board's **own automation stamps `Status` on add**, the premise does not hold and the item
will carry a `Status` this operation did not commit.

That case SHALL be **reported and SHALL NOT be worked around**. The report SHALL be grounded on what the
operation actually knows — the commit row's own outcome, and the `Status` **observed** by the verification
read the journal already performs — and SHALL NOT require distinguishing a board-stamped `Status` from a
committed one, which is not decidable from a value alone. Concretely: where the commit row did not land and
the item nevertheless carries a `Status`, the report SHALL name the observed value, SHALL NOT claim the
commit landed, SHALL NOT assert the value is the intended **`backlog`**, and SHALL direct the user to
inspect the item before any repair. **No new detection step, no automation probe, and no compensating write
SHALL be introduced** — the obligation is on the report's honesty, not on a new branch of behavior.

The terminal report SHALL name the item by **board node id and title**, SHALL state that its `Status` is
unset and what an unset `Status` costs, and SHALL direct exactly one repair: **set the item's `Status` on
the board to the intended `backlog`**, or repair it through `/ptp:backlog-edit` against that node id. The
payload-restore step SHALL be stated as **vacuous** wherever the creation call itself carried every
payload field, rather than directing an edit that would change nothing. `backlog` — never `ready` — is the
intended value: the only creating writer is `/ptp:backlog-add`, and its own commit is `backlog`, so the
orphan is a half-finished **creation**, not a half-finished promotion.

The absent `status` SHALL NOT be softened, no default SHALL be invented, and **no compensating delete
SHALL be offered**.

Where the item enumeration did not complete, the report SHALL name every **observed** candidate by board
node id and title and SHALL state that further candidates may exist; where it did complete, the report
SHALL NOT claim otherwise.

#### Scenario: A board that stamps Status on add is reported, not worked around

- **WHEN** a creation's commit row did not land and the item is nevertheless observed carrying a `Status`
- **THEN** the report names the observed value, does not claim the commit landed, does not assert the value
  is the intended `backlog`, directs the user to inspect the item before any repair, and introduces no
  detection step, no automation probe, and no compensating write

#### Scenario: A failed commit leaves one named, repairable orphan

- **WHEN** a creation's existence stage lands on a board that does not stamp `Status` on add, and its
  `status` commit fails
- **THEN** the verdict is `uncommitted-partial (orphan item)`, the report names the item by node id and
  title, states that its `Status` is unset and that the ready set is therefore withheld, directs setting
  `Status` to `backlog`, and offers no delete

#### Scenario: A hand-added card is an entry, not an unmanaged item

- **WHEN** a human adds a card to the board and sets no `Status`
- **THEN** it is an entry, a `malformed-entry` on `status` is reported naming it by node id, every entry
  still renders, the ready set is withheld, and `/ptp:backlog-edit` against that node id can repair it

### Requirement: The status commit selects a board option from the resolved table and refuses when none exists

When an operation commits a `status` value, it SHALL write the board `Status` option whose **normalized
name** — trimmed and compared case-insensitively, the same normalization the read applies — is the
**first** name in the **resolved status-option table**'s row for that status **that the board's `Status`
field actually offers**. The selection SHALL be deterministic: it SHALL NOT depend on board option order,
option position, option color, or any preference of ptp's own beyond the order of names in the resolved
row, which is the user's own ordering.

Under the default table this SHALL select the option a board set up per the documented board setup
actually carries: the `ready` row being `ready` then `Ready`, a board offering `Ready` and not `ready`
SHALL be written `Ready`. A rule that always wrote a row's first name regardless of what the board offers
SHALL NOT be adopted — it would select `ready`, which a board created per the documented setup does not
offer, and fail on the most common board there is. The **`backlog`** row SHALL behave identically, and it
is the row `/ptp:backlog-add`'s commit resolves against, which makes it the most common commit on a fresh
board.

**Where the resolved row does not identify exactly one board `Status` option — because the field offers
NONE of the row's names, or because it offers MORE THAN ONE option whose normalized name matches the
selected name — the operation SHALL be REFUSED on the pre-dispatch snapshot, BEFORE the existence
stage.** Nothing SHALL be dispatched and the operation's verdict SHALL be `refused`. The refusal SHALL
name: the entry, the target status, the resolved row's accepted names, the board's actual `Status`
option names, and both repairs — configuring `backlog.statusOptions`, or fixing the options on the board.
It SHALL restate that ptp creates no `Status` option.

The ambiguous branch SHALL NOT be resolved by picking one of the matching options, whether by board
option order, position, color, or declaration order — that is the very board-order dependence the
selection rule above forbids, and it mirrors the `never resolved by picking one` doctrine already applied
to a normalized-name collision on a required carrier. The ambiguity SHALL be a **write** concern only:
an item carries exactly one option and every matching option normalizes into the same row, so the read's
`status` SHALL remain unambiguous and SHALL NOT raise a problem on this ground.

The refusal SHALL be a **state-derived** check evaluated on the snapshot, which the writer contract
already permits to refuse; it SHALL NOT introduce a new stage, a new verdict, or a new ordering concept.

**The pre-existence placement SHALL be justified rather than left as a detail.** On a creating operation
a refusal taken at the commit stage would leave an item already created with no `Status`, which is an
entry carrying a `malformed-entry` on `status` that withholds the ready set for the whole backlog — and
the orphan repair for it is *set the item's `Status` to `backlog`*, which is the very write that has no
option to select. A commit-time refusal would therefore manufacture an **unrepairable** orphan out of a
configuration typo. Refusing first SHALL leave **no item** on the board.

This rule SHALL NOT be reported as the existing **no-op** refusal, which covers the different case of a
`status` write that changes nothing on a board that does carry the option. It SHALL NOT alter the
status-commit invariant, which governs what must have landed before a commit is dispatched rather than
whether a commit is dispatchable at all.

#### Scenario: The default table resolves to the documented board's spelling

- **WHEN** an operation commits `status = ready` against a board created per the documented setup (which
  offers `Ready` and not `ready`)
- **THEN** the write selects `Ready`, deterministically and without regard to board option order,
  position, or color

#### Scenario: A fresh board's most common commit resolves against the backlog row

- **WHEN** `/ptp:backlog-add` commits `status = backlog` against a board created per the documented setup
- **THEN** the write selects `Backlog` by the same rule the `ready` row uses

#### Scenario: The row's ordering is the user's

- **WHEN** the resolved `in-progress` row is `Doing`, `WIP` and the board offers both options
- **THEN** the commit writes `Doing`, the first name in the row

#### Scenario: A creation whose status has no board option creates nothing

- **WHEN** `/ptp:backlog-add` would commit `backlog`, and the board's `Status` field offers no option
  matching any name in the resolved `backlog` row
- **THEN** the operation is refused on the snapshot before the existence stage, no item is created, no
  write is dispatched, the verdict is `refused`, and the refusal names the target status, the row's
  accepted names, the board's actual options, and both repairs

#### Scenario: No matching option refuses before anything is dispatched

- **WHEN** the board's `Status` field offers none of the resolved row's names for the status an operation
  must commit
- **THEN** the operation is refused on the pre-dispatch snapshot before the existence stage, no item is
  created, nothing is dispatched, the verdict is `refused`, and the refusal names the entry, the target
  status, the resolved row's accepted names, the board's actual option names, and both repairs

#### Scenario: An edit whose status has no board option refuses without writing payload

- **WHEN** an edit would commit `cancelled`, and the board offers no option matching any name in the
  resolved `cancelled` row
- **THEN** the operation is refused before any dispatch, no payload row is written, and the entry is
  left exactly as the snapshot found it

#### Scenario: More than one matching option refuses rather than picking one

- **WHEN** the board's `Status` field offers more than one option whose normalized name matches the
  resolved row's selected name
- **THEN** the operation is refused on the same grounds as the no-match case, and no option is chosen by
  board order, position, or color — while a read of an item carrying either option still yields an
  unambiguous `status` with no problem raised

#### Scenario: The refusal is not reported as a no-op

- **WHEN** the refusal fires because the board carries no matching option
- **THEN** it is reported as a refusal naming the missing option, and not as the no-op refusal reserved
  for a status write that would change nothing

### Requirement: Repairing an unset or out-of-enum status names the values a repair may set

A `status` that is **unset** on the board or **out of enum** SHALL have no *from* row in the transition
table, and an instruction that replaces it with a valid enum value SHALL be a **repair, not a
transition**. The repair SHALL be permitted, the refusal list SHALL NOT reach it, and the report SHALL
name it as a repair, quoting the invalid value found or naming the `Status` as unset.

**The repair MAY set exactly `backlog`, `ready`, `blocked`, or `cancelled`.** It SHALL NOT set
`in-progress`, `planned`, or `in-review`, all three being runner-owned outcomes of the transition table,
and SHALL NOT set `done`, which `/ptp:backlog-edit` never writes at any time; requesting any of the four
SHALL be refused naming this rule, so a corrupted `status` is never a back door into a status the table
denies. `planned` is excluded like `in-review`: `in-progress` → `planned` is a runner-only row, so
repairing to `planned` would forge a `/ptp:full-plan` convergence.

Every other bound on the repair SHALL be unchanged and SHALL apply identically to an unset `Status`:
with a **null** `runBaseline` the repair is the whole edit; with a **non-null** `runBaseline` the repair
is a settlement and the full recovery machinery applies, including guard 2 in full when the destination
is `cancelled`. Where the destination is `ready` or `blocked` it MUST equal the status the settled
disposition prescribes, and a destination that disagrees SHALL be refused naming both; `cancelled` SHALL
be the single exception, the disposition governing the ids while the cancellation governs the status.
Where the entry falls on the availability table's ungated first row, no disposition prescribes anything
and any permitted destination MAY be repaired to. The settlement SHALL clear `runBaseline` in the same
write and the report SHALL name the value it cleared.

#### Scenario: A repair may not reach a runner-owned or writer-denied status

- **WHEN** a repair of an out-of-enum `status` requests `in-progress`, requests `planned`, requests
  `in-review`, or requests `done`
- **THEN** the command refuses naming this rule, and no status is written

#### Scenario: A repair to a permitted status succeeds and is reported as a repair

- **WHEN** an entry whose `Status` is unset and whose `runBaseline` is null is repaired to `backlog`
- **THEN** the write succeeds, and the report names it as a repair rather than as a transition, stating
  that the `Status` was unset

#### Scenario: A repair over a live baseline is a settlement

- **WHEN** an entry whose `status` is out of enum holds a non-null `runBaseline` and is repaired to
  `ready`
- **THEN** reconciliation runs, a disposition from the availability table is required, the destination
  must equal the one the settled disposition prescribes, and `runBaseline` is cleared in the same write

### Requirement: The transition table brackets convergence with an `in-review` stage

The status transition table SHALL carry two rows covering the `in-review` stage that
`0046_01_status-enum-and-default-columns` introduced without a performer:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `in-review` | the epic's `/ptp:full` converged — every slice in `ptp-full-apply`'s `processed` bucket — written **before** any archive or deploy, of which the runner performs neither | `/ptp:backlog-run` |
| `in-review` → `done` | every change-epic prefix recorded in `changeEpics` settled by this same `/ptp:backlog-continue` invocation's own review-full → archive sequence | `/ptp:backlog-continue` |

These two rows SHALL **replace** the table's single `in-progress` → `done` row. That row SHALL NOT
survive in the table, and no writer SHALL perform it. Consequently `/ptp:backlog-run` SHALL write
`done` **nowhere**, and the runner-only rows the table assigns to it SHALL be exactly
`ready` → `in-progress`, `in-progress` → `in-review`, `in-progress` → `planned`, and
`in-progress` → `blocked`.

The table SHALL state, once, why the split exists: `in-review` is the resting state of a **converged
but not yet archived** epic, `/ptp:backlog-run` performing no archive and no deploy, so the epic's
change folders are still under `openspec/changes/` and its code still uncommitted when the runner
finishes with it. The split SHALL be justified as preserving the invariant that **`/ptp:backlog-run`
never writes `done` for work it did not archive**, and as collapsing `done` to the single meaning
**archived**.

Rows SHALL be cited by their **from → to pair**, never by number, this change being applied over a
table whose numbering `0046_01` has already changed.

No surviving sentence of the owning contract SHALL define `done` as the runner's convergence outcome or
name `done` as a value the runner writes or clears on. Where the contract previously defined `done` as
*every slice landed in `processed`*, that definition SHALL attach to **`in-review`**, `done` requiring
in addition the archive that only `/ptp:backlog-continue` performs. The rule that **recovery never
yields `done`** SHALL be unchanged in force and SHALL extend to `in-review`: a recovered entry can prove
neither the convergence nor the archive, so it has a path to neither value.

The guard governing `blocked` → `done` SHALL be **widened** to govern `in-review` → `done` as well
rather than duplicated. Its predicate SHALL become: the entry's `status` is `blocked` **or**
`in-review` and its `changeEpics` is non-empty, **and** the write happens in the same
`/ptp:backlog-continue` invocation whose bare flow has just settled every prefix in `changeEpics` —
each run through `/ptp:review-full` to its convergence gate and then `/ptp:archive` successfully, or
found already absent from `openspec/changes/`. **One** write shape SHALL serve both sources, unchanged:
set `status: done`, clear `runBaseline` as a payload write, retain `changeEpics` exactly as-is, send no
`updatedAt`, in one write group whose commit is `done`. The guard SHALL state what distinguishes the
two sources — from `blocked` the proof supplies the convergence the run never had; from `in-review` it
supplies the archive the runner is forbidden to perform — and SHALL keep its rule that the row is
**never available as a standalone disposition**, `/ptp:backlog-edit` having no review-full/archive
machinery and therefore being unable to satisfy it from **either** source.

If any prefix fails to settle, **no** transition SHALL occur and the entry SHALL remain in its
**existing** status — `blocked` or `in-review` — with `changeEpics` unchanged.

#### Scenario: A converged epic lands on `in-review`, not `done`

- **WHEN** `/ptp:backlog-run`'s `/ptp:full` converges for an epic it took
- **THEN** the runner commits `status: in-review`, and no writer has written `done` for that epic

#### Scenario: The settling command reaches `done` from `in-review`

- **WHEN** `/ptp:backlog-continue`'s bare flow drives `/ptp:review-full` to convergence and
  `/ptp:archive` successfully for every prefix in an `in-review` entry's `changeEpics`
- **THEN** the same invocation writes `status: done` in one write group, clearing `runBaseline` as a
  payload write and retaining `changeEpics`

#### Scenario: A prefix that fails to settle leaves the source status intact

- **WHEN** one of an `in-review` entry's prefixes fails its re-verification
- **THEN** no transition occurs, the entry remains `in-review`, and its `changeEpics` is unchanged

### Requirement: `in-review` has exactly two outgoing transitions and no `blocked` edge

`in-review` SHALL have exactly **two** outgoing edges in the transition table: `in-review` → `done`
under the widened guard, and `in-review` → `cancelled` through the existing unconditional
any → `cancelled` row. The cancellation SHALL be **ungated** — that row's gated sources are named
exhaustively as `blocked` and a **stale** `in-progress`, and an `in-review` entry is neither, its
`runBaseline` being null — and `changeEpics` SHALL survive it.

`in-review` → `blocked` SHALL be **absent from the table and refused**. The contract SHALL state the
reason rather than leave it to be inferred: `blocked` means specifically that a `/ptp:full` did **not**
converge and the run halted, it is the input the recovery machinery keys on, and an `in-review` entry
has a converged `/ptp:full` and a **null** `runBaseline` — no run to reconcile and no halt to record.
Admitting the edge would give `blocked` a second meaning, which is the defect this change removes from
`done`.

`in-review` → `ready`, `in-review` → `backlog`, and `in-review` → `in-progress` SHALL likewise be
absent from the table and refused.

Every such refusal SHALL name the two available remedies, so it is never a lockout: for a problem found
in the converged work, `/ptp:backlog-continue` with issue text — the fix-pass flow, which writes **no**
status and leaves the entry `in-review`; and for a deliberate re-run, `in-review` → `cancelled`
followed by the existing unconditional `cancelled` → `ready` revival, two explicit user acts over rows
that already exist, the cancellation itself serving as the acknowledgement.

#### Scenario: Cancelling an `in-review` entry is ungated

- **WHEN** a user instructs `/ptp:backlog-edit` to cancel an `in-review` entry
- **THEN** the transition is permitted with no acknowledgement and no reconciliation, and the entry's
  `changeEpics` is retained

#### Scenario: Pushing an `in-review` entry back to `blocked` is refused with remedies named

- **WHEN** a user instructs `/ptp:backlog-edit` to set an `in-review` entry's status to `blocked`
- **THEN** the command refuses as a transition absent from the table, and names both the issue-text
  `/ptp:backlog-continue` flow and the cancel-then-revive path

### Requirement: `/ptp:backlog-edit` refuses every `in-review` row except cancellation and never repairs to `in-review`

`/ptp:backlog-edit` SHALL perform exactly **one** `in-review` transition — `in-review` → `cancelled`,
the existing unconditional any → `cancelled` row, ungated as stated above — and SHALL refuse every
other `in-review` transition it is asked for, as follows.

`/ptp:backlog-edit` SHALL refuse `in-review` → `done`, naming it as a row owned exclusively by
`/ptp:backlog-continue` — worded exactly as its existing refusal of `blocked` → `done` is, and for the
identical reason: it has no review-full/archive machinery of its own and can never satisfy the guard's
same-invocation condition. It SHALL refuse `in-progress` → `in-review` as a runner-only row, naming
`/ptp:backlog-run` as its performer. It SHALL refuse `in-review` → `blocked`, `in-review` → `ready`,
`in-review` → `backlog`, and `in-review` → `in-progress` as transitions absent from the table.

The rule repairing a `status` that is **unset or out of enum** SHALL exclude `in-review` from its
permitted destinations, alongside `in-progress` and `done`: `in-review` is a runner-owned outcome, so a
corrupted `status` SHALL NOT become a back door into it. A repair requesting `in-review` SHALL be
refused naming that rule.

`/ptp:backlog-edit` SHALL continue to restate **no** part of the transition table, the availability
table, or the disposition outcomes; every rule above is cited from the owning skill.

#### Scenario: The edit command refuses `in-review → done`

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set an `in-review` entry's status to `done`
- **THEN** the command refuses, naming the row and `/ptp:backlog-continue` as its only performer

#### Scenario: A corrupt status cannot be repaired to `in-review`

- **WHEN** an entry whose `Status` is unset is instructed to be repaired to `in-review`
- **THEN** the command refuses, naming the rule that limits repair destinations and excludes
  runner-owned outcomes

### Requirement: `/ptp:backlog` renders `in-review` as a healthy stage and recommends the settling command

`/ptp:backlog` SHALL render an `in-review` entry's status in the entries table like any other status,
through the resolved status-option table, and SHALL raise **no** Attention flag for it. The view SHALL
state that decision explicitly rather than leave it implicit: `in-review` is a **healthy** resting
state, not a defect and not un-reconciled residue, and the Attention section carries defects and
residue only.

The view's Recommendation SHALL point at `/ptp:backlog-continue` when any entry is `blocked` with a
non-empty `changeEpics` **or** any entry is `in-review` with a non-empty `changeEpics`, naming the
`blocked` case **first** so the recommendation mirrors `/ptp:backlog-continue`'s own selection
precedence. The `changeEpics` qualifier SHALL apply to **both** limbs, so the view never recommends a
command that would refuse: an `in-review` entry with an empty `changeEpics` is not a candidate, and the
view SHALL NOT recommend the settling command for it.

`in-review` SHALL NOT enter the ready set, and the view's ready-set rule SHALL be unchanged by this
requirement.

#### Scenario: An `in-review` entry raises no attention flag

- **WHEN** the view renders a backlog containing one `in-review` entry with a recorded change and no
  defects
- **THEN** the entry appears in the entries table with its status rendered, the Attention section names
  it not at all, and the Recommendation points at `/ptp:backlog-continue`

#### Scenario: A blocked entry outranks an in-review entry in the recommendation

- **WHEN** the view renders a backlog holding one `blocked` entry with a recorded change and three
  `in-review` entries, each with a recorded change
- **THEN** the Recommendation names `/ptp:backlog-continue` with the `blocked` entry named first

### Requirement: Every backlog command takes the configuration gate as its own first action

The backlog store contract's configuration-completeness refusal SHALL be discharged by **each consuming
command's own numbered step or precondition**, and SHALL NOT rely on the store skill's read protocol
alone to make it reachable.

Every `/ptp:backlog*` command SHALL take that gate **before** it consults the backlog store skill,
**before** any capability preflight, **before** any transport call that reaches the board, and — for
every command that runs a branch guard — **before** that guard evaluates or cuts a branch.

**"First action" SHALL be qualified rather than left to a reader, because taken literally it is
unsatisfiable.** The gate SHALL be the **first action that reaches the backlog store, the transport, or
the worktree** — equivalently, the last thing before any of them. A command's own **local** checks that
touch none of those three SHALL be permitted to precede it and SHALL NOT be reordered behind it: its
argument parsing and argument-validity checks in every case, and additionally any mode or posture
resolution it already performs there, such as a `codex.mode` resolution, a count-token parse, or an
invocation classification. Preserving that order is deliberate — a malformed argument SHALL still be
reported as a malformed argument rather than masked by a configuration refusal. Requiring the gate
ahead of argument parsing, or ahead of every skill a command consults, SHALL NOT be read into this
requirement; what SHALL be read into it is that the gate precedes consultation of the **backlog store
skill** specifically.

**This constrains what may precede the gate, not what may follow it.** Nothing that reaches the board,
resolves the transport, evaluates a preflight, cuts or moves a branch, or starts a spawned run SHALL be
placed before the gate. Checks that legitimately come **after** it — the capability preflight, and any
remaining posture or mode resolution a command already performs before its branch guard — SHALL be
unaffected, and this requirement SHALL NOT be read as collapsing them into the gate or as forbidding
them their existing position.

Placing the gate
only "before the preflight" SHALL NOT satisfy this requirement, because the preflight is itself a step
of the store skill's read protocol, so a gate scoped that way is reachable only from inside the very
protocol it is meant to precede.

The gate's **grounds SHALL be exactly the store contract's existing two** — an incomplete `backlog.*`
configuration naming the missing required keys, and a colliding resolved status-option table — and a
command SHALL **name** each ground while citing the owning contract for its content. No command SHALL
restate a ground's rule, and this requirement SHALL add no ground.

**The ground count SHALL be two rather than three because the third ground's subject was retired, not
because a live ground was dropped.** The former invalid-transport-server ground was decidable only from a
configuration key that no longer exists; retiring the key retires the ground, and no configuration state
that previously reached it is now reachable by any other path. Its removal SHALL NOT be read as licence
to weaken either surviving ground. Because board identity is the only required configuration, a reported
set of missing keys SHALL contain only `backlog.projectOwner` and/or `backlog.projectNumber`, and SHALL
name no transport-server configuration key.

The store skill SHALL record that its step-0 gate is discharged by the consuming command's own numbered
step or precondition — taken, per the ordering rule above, before that command reaches the store, the
transport, or the worktree, and before it consults this store skill — so that the obligation is stated
where the gate is defined as well as where it is taken. That record SHALL NOT renumber the read
protocol's steps, every command citing step 0 by number.

#### Scenario: An empty configuration cannot reach the board

- **WHEN** `/ptp:backlog` is invoked in a repository where no configuration layer sets any `backlog.*`
  key
- **THEN** the command's first action refuses non-silently, naming `backlog.projectOwner` and
  `backlog.projectNumber` as the missing keys and naming no other configuration key, and no capability
  preflight runs and no transport call that reaches the board is made

#### Scenario: A writer refuses before it cuts a branch

- **WHEN** `/ptp:backlog-add` or `/ptp:backlog-edit` is invoked with a valid argument while
  `backlog.projectNumber` is unset in every configuration layer
- **THEN** the command aborts in the outer session on the configuration ground, before the branch guard
  evaluates, so no stash, no checkout, no pull, and no branch creation occurs, and no main run is started

#### Scenario: The gate is stated in the command's own procedural surface

- **WHEN** a `/ptp:backlog*` command file is read
- **THEN** its numbered steps or preconditions carry the configuration gate explicitly, ahead of
  consulting the backlog store skill and ahead of any branch guard, naming the two grounds and citing
  the owning contract for each rather than restating it

#### Scenario: No command names a retired transport-server ground

- **WHEN** any `/ptp:backlog*` command file is read after the transport-server configuration key is
  retired
- **THEN** its gate enumerates exactly two grounds, names no transport-server configuration key among
  them, and neither surviving ground is weakened, restated, or moved behind another check

### Requirement: Each write stage names one concrete transport invocation

Every stage of the ordered write sequence SHALL name **one concrete transport invocation** with its
required arguments, so that no stage is described only in the abstract and no implementer has a gap to
improvise into.

The bindings SHALL be: the **existence** stage creates a draft item carrying its composed **title and
body** in **one** call, addressed by project number and owner and returning the created item's node id in
a machine-readable form; the **payload** stage's title and body carriers are written by **one** call
selected **per content type**; and the **commit** stage writes the `Status` field by an item-edit call
taking the **item node id**, the **project node id**, the **`Status` field id** and the **selected
option's id**.

The payload stage's per-content-type routes SHALL be:

| Content type | Payload route for the title and body carriers |
|---|---|
| **draft** | the item-edit call taking the item's **draft-issue content id** together with the title and the body, requiring no project id |
| **issue** | the transport contract's admitted **content mutation** for an issue, addressed by the item's **content node id** |
| **pull request** | the transport contract's admitted **content mutation** for a pull request, addressed by the item's **content node id** |

The route SHALL be selected from the **content type the compose read observed immediately before
dispatch**, never from the pre-dispatch snapshot. The **commit** stage SHALL be unaffected: the
field-value route SHALL write `Status` on **all three** content types, exactly as before.

Every payload route SHALL address the **content** node id and SHALL NOT address the **project item** node
id. The entry's identity SHALL remain the **project item** node id.

**Two fail-closed leaves SHALL be stated**, each refusing **before** anything is dispatched on that
carrier: an item whose observed content type is **not one of the three** has no route; and an item whose
content type has a route but for which the compose read returned **no content node id** has no address,
which SHALL be reported as a **transport defect** and never as a configuration one. The verdict SHALL be
`refused` where nothing had been dispatched and `uncommitted-partial` otherwise; **no new outcome, verdict
or stage SHALL be added.**

The stage set SHALL be unchanged — three stages, `status` last, the identity stage still deleted, the
same disjointness claim, and the same coverage of every mapped field with a writable carrier exactly once
per operation kind. **Only the dispatch mechanics are bound.**

The **existence** stage SHALL remain draft-only, the transport's create call producing a draft item, so
the created-item node-id capture boundary, the ambiguous-create scan, its completeness test, the
`unresolved-create` verdict and the orphan repair SHALL be **unchanged** and SHALL gain no content-type
branch.

The payload stage SHALL have **no carrier other than the item's title and body** in this version, the
field mapping placing every non-`status` field on one of the two, and the artifacts SHALL say so rather
than leaving an apparently open slot. No board custom field SHALL be added to make one.

The transport's own requirement that a created item carry a **non-empty title** SHALL be recorded as
agreeing with the schema's non-empty `title`, and SHALL therefore add **no** new refusal.

The transport's invocation mechanics — argument construction, exit-code classification, output parsing
and the stderr surface — SHALL be cited from the transport contract and SHALL NOT be restated here. The
content mutation's own argument construction and body-emission rules SHALL likewise be cited from the
transport contract and SHALL NOT be restated.

The existing rule that an **empty value is written as a field-value clear, never as an empty string**
SHALL be **scoped by carrier** rather than left to contradict the mapping. On a **board-field** carrier it
SHALL survive unchanged, and SHALL presently be **vacuous**, the one such carrier being `Status`, which is
never written empty — so **no field-value clear SHALL be dispatched in this version**. On the **body**
carrier a clear SHALL be the metadata key **emitted with its empty value inside the composed body**,
dispatched through the joint title/body write like any other body row, its representation being the field
mapping's and cited rather than restated. The distinction SHALL be justified from the transport on **both**
routes: on the draft route the clear flag is evaluated **before** the title/body route, so a clear
invocation never reaches the draft-content mutation at all; on the content-mutation route there is **no
clear flag at all**.

#### Scenario: A creation is two dispatches with the payload carried by the first

- **WHEN** the creating writer creates an entry
- **THEN** the create call carries the composed title and body together, the commit call writes `Status`,
  the operation is two dispatches, no identifier is written, and the payload stage plans no further
  carrier write

#### Scenario: Each stage is inspectable as a concrete invocation

- **WHEN** the shipped write contract is read
- **THEN** each of the three stages names one concrete invocation with its required arguments, the payload
  stage names one route per content type, and the payload stage states that it has no carrier beyond the
  item's title and body in this version

#### Scenario: An issue-backed body row is dispatched through the content mutation

- **WHEN** an edit plans a `notes` change against an issue-backed entry
- **THEN** the payload stage dispatches the content mutation for an issue, addressed by the item's content
  node id, the entry is still identified by its project item node id, and the `Status` commit that may
  follow still uses the field-value route

#### Scenario: A content type with no published content node id refuses as a transport defect

- **WHEN** the compose read returns a routable content type but no content node id for it
- **THEN** the operation refuses before dispatching on that carrier, names the content type and the
  missing id, and reports a transport defect rather than a configuration problem

#### Scenario: The mandatory runBaseline clear is a body row, not a field-value clear

- **WHEN** a settling edit or the resume write clears `runBaseline` on an entry of any content type
- **THEN** the clear is emitted as the metadata key's empty value inside the composed body and dispatched
  through that content type's title/body route, no field-value-clear invocation is issued, and the
  `Status` commit that follows is unaffected

### Requirement: The title and body carriers are dispatched together

The item's **title** carrier and its **body** carrier SHALL be **dispatched together** on every content
type — in the existence stage and in the payload stage alike — because every route this contract names
carries both in a single mutation.

The carrier table SHALL be **unchanged**: title and body remain **two carriers**. Only their dispatch is
joint, generalizing to the payload stage the rule the contract already states of the existence stage —
that the create call is one carrier write of two carriers.

**Whether both values are always SENT SHALL be derived per content type, and SHALL NOT be carried across
unexamined**, the two halves of this rule having different grounds:

- on the **draft** route both values SHALL **always** be sent, even where only one carrier has a planned
  row, because the transport **fetches and re-sends** an omitted value from its own read — which would
  write a body the operation never composed over a body a concurrent edit may have changed;
- on the **content mutation** route only the carriers with a **planned row** SHALL be sent, an omitted
  input field being left **unchanged** by the mutation. Sending an unplanned carrier there would perform
  an **additional edit of a live repository object** that no instruction asked for, and SHALL NOT be done
  for uniformity.

Where a value **is** sent for a carrier with no planned row, it SHALL be the one composed from the **fresh
read of that carrier**, which this requirement therefore makes **load-bearing rather than prudent**.

The **skip rule** SHALL take the joint dispatch as its unit: the dispatch SHALL be omitted only where
**every** planned row on **both** carriers is `skipped-identical`. A row whose own value already matched
SHALL still be `skipped-identical` even where the joint dispatch went out for a sibling row on the other
carrier.

**Halt propagation** SHALL cover every carrier the dispatch carries. A pre-write-check halt on any planned
row of the dispatch SHALL mark every other non-`skipped-identical` row of the dispatch `not-dispatched`,
nothing having been sent; a dispatched-then-failed or dispatched-then-ambiguous write SHALL be shared by
every planned row of the dispatch, they having been sent. The two rules SHALL remain **disjoint**, so
every planned row still carries exactly one outcome.

The **mixed-verification** rule SHALL be unchanged and SHALL apply on every content type: where the
verification read finds some of a dispatch's planned fields at their intended values and others not,
**every** planned row of the dispatch is settled `unresolved` together, the operation halts, and the report
names the mixed observation field by field. Settling matching rows `landed` and the rest `failed` SHALL
remain forbidden. The verification re-read SHALL be available on **all three** content types, the compose
read now returning a title and a body for each.

#### Scenario: A title-only edit still writes the composed body on a draft

- **WHEN** an edit plans a row on the title carrier and none on the body carrier, against a draft-backed
  entry
- **THEN** one dispatch sends both the new title and the body composed from the fresh read of the body
  carrier, the body's carried-through constituents are preserved verbatim, and the journal carries one
  planned row for `title` on that dispatch

#### Scenario: A title-only edit does not rewrite a repository body

- **WHEN** an edit plans a row on the title carrier and none on the body carrier, against an issue-backed
  entry
- **THEN** the content mutation sends the title alone, the repository object's body is left untouched by
  the mutation, and the journal carries one planned row for `title` on that dispatch

#### Scenario: The joint dispatch is skipped only when both carriers already match

- **WHEN** every planned row on the title carrier and on the body carrier is `skipped-identical`
- **THEN** no title/body dispatch occurs at all, and each such row is reported as `skipped-identical` and
  never as `landed`

### Requirement: A composed multi-line body reaches the transport as one intact argument

A composed item body SHALL reach the transport as **exactly one argument**, byte-identical to the composed
value except for **trailing** newlines, which the store does not carry.

The body carries free prose, a blank line, two literal HTML-comment sentinels, a fenced JSON block and any
preserved post-sentinel text, so backtick, `$`, backslash and newline characters SHALL be treated as
**ordinary content**, never as syntax.

Line endings SHALL be **LF only**. A carriage return does not break the sentinel match, whose line's
leading and trailing whitespace the read ignores, but it **does** persist into `description` prose and
into the fenced block's contents and accumulates on every rewrite.

**No shell expansion SHALL be applied to any byte of the body** — no command substitution, no parameter
expansion, no backslash processing, and no globbing.

Where the body is carried by a delimited construct, the delimiter SHALL be a **nonce**, its **absence from
the body SHALL be verified before dispatch**, and a collision SHALL **refuse before dispatching** rather
than truncate or re-encode the body.

**Immediately before the dispatch that carries it, a composed value SHALL be verified to be the value that
was composed.** The verification SHALL establish that the value is **present** — rather than absent,
unbound, or unreadable — and that it is **byte-identical to what was composed**; **where a non-empty value
was composed** it SHALL therefore also be **non-empty**. The byte-identity limb SHALL be
**unconditional** and SHALL NOT be conditioned on a non-empty value having been composed, a composed-empty
value clobbered to non-empty text between composition and dispatch otherwise passing on presence alone. A
value that cannot be so verified SHALL cause a **refusal before dispatch**, and an unverified value SHALL
NOT be dispatched. **A value that is empty because it could not be read SHALL NEVER be treated as an
intentionally empty one.**

**Emptiness SHALL be admissible only when it was composed.** The operation SHALL hold, from the
composition step, the fact that the value it composed was empty; given that fact an empty value at
dispatch SHALL be byte-identical to what was composed and SHALL be dispatched normally, a **non-empty**
value at dispatch SHALL fail the byte-identity limb and SHALL refuse, and absent that fact an empty value
at dispatch SHALL be treated as unverifiable and SHALL refuse. **An empty value SHALL NOT be self-certifying**, and this requirement SHALL NOT be stated as
a prohibition on empty bodies, an entry whose description is empty and whose block-carried fields are all
empty — for which the inherited body grammar writes **no sentinel block at all**, so the composed body is
genuinely empty — being a state the store must be able to hold. A **cleared field carried as an empty value inside a non-empty
body** SHALL be unaffected, the verification's subject being the **carrier value** and never a constituent
of it.

**The verification SHALL bind the title carrier as well as the body carrier, on every route**, one
dispatch carrying both carriers on every content type; a verification covering only the body would leave
the other carrier of the same dispatch unguarded. Because the schema requires a **non-empty title**, a
composed title SHALL always be subject to the non-empty and byte-identical limbs, so an **empty composed
title SHALL always refuse** — including on an edit, which a create-only non-empty-title requirement of the
transport cannot reach.

**The verification's subject SHALL be the operation's own composed value**, never the store's state. It
SHALL read no store state, SHALL add no round trip, and SHALL make no decision about the store. It SHALL
therefore add **no checked field** and SHALL leave the pre-write field check's categories, the enumeration
of fields never checked, the pre-dispatch snapshot rule and every decision's binding to that snapshot
**unchanged**. It SHALL be evaluated **after** the compose read, the composed value not existing before
it, and it SHALL be **disjoint by trigger** from the compose read's own failure path: an incompletable
compose read halts on that path and SHALL be reported once, while a compose read that succeeded and a
value that nevertheless did not arrive intact SHALL be reported by this verification alone.

**The verification SHALL be independent of how the value was constructed.** It SHALL name no construction
form and SHALL bind whichever forms the transport contract admits, so that admitting or retiring a form
changes nothing about it.

**A refusal on this verification SHALL be an ordinary pre-dispatch halt and SHALL add no machinery.**
Nothing having been sent, every non-`skipped-identical` planned row of that dispatch — on **both**
carriers — SHALL be `not-dispatched`, and the verdict SHALL be `refused` where nothing had been dispatched
and `uncommitted-partial` otherwise. The report SHALL name the **carrier** whose composed value could not
be verified and **which limb failed** — absent, empty where a non-empty value was composed, or differing
from the composed value — and SHALL report it as a **composition defect**, never as a store problem, never
as a configuration problem, and **never as a difference**, no store value having been observed to differ.
**No new outcome, verdict, stage, carrier or journal column SHALL be added.**

These obligations SHALL bind the **existence** stage's body and the **payload** stage's body
**identically**. The concrete quoting realization SHALL be the transport contract's, cited and not
restated; where that contract offers a dispatch that does not pass through a shell, it supersedes the
realization while these obligations still bind — the verification obligation binding **unchanged** there,
its subject being the value rather than the shell.

**No composed body SHALL be written to a file as an intermediate step**, which would create an on-disk
artifact indistinguishable in kind from the second store the backlog contract forbids absolutely.

#### Scenario: A body containing a fenced JSON block survives unaltered

- **WHEN** an entry's composed body contains a fenced JSON block, backticks and `$` characters
- **THEN** the dispatched body is byte-identical to the composed value except for trailing newlines, no
  expansion has been applied to any byte, and the next read parses the sentinel block successfully

#### Scenario: A delimiter collision refuses rather than truncating

- **WHEN** the composed body contains a line equal to the chosen delimiter
- **THEN** the operation refuses before dispatching, names the collision, and writes nothing

#### Scenario: A composed body that arrives empty refuses before dispatch

- **WHEN** an operation composed a non-empty body and, at the moment of dispatch, the value carrying it is
  empty or cannot be read — whatever construction form produced it
- **THEN** the operation refuses **before** the dispatch, nothing is sent, every non-`skipped-identical`
  planned row of that dispatch on both the title and the body carrier is `not-dispatched`, the verdict is
  `refused` where nothing had been dispatched and `uncommitted-partial` otherwise, and the report names
  the carrier and the failed limb as a composition defect rather than as a difference, a store problem or
  a configuration problem

#### Scenario: A legitimately empty body is dispatched

- **WHEN** an operation composes an empty body for an entry whose description and every block-carried
  field are empty — the inherited grammar writing no sentinel block for such an entry — and holds from the
  composition step the fact that the composed value is empty
- **THEN** the verification passes on the strength of that fact, the dispatch proceeds normally, and the
  empty body is written — the emptiness never being inferred from the value alone

#### Scenario: An edit composing an empty title refuses

- **WHEN** an edit's composed title is empty at the moment of dispatch
- **THEN** the operation refuses before dispatch, the schema's non-empty title making the non-empty and
  byte-identical limbs unconditional for that carrier, and both carriers' planned rows of that dispatch
  are `not-dispatched`

### Requirement: The status commit resolves the selected option name to the option's id

The commit SHALL select a board `Status` option by **name** exactly as the existing selection rule
prescribes, and SHALL then resolve that name to the **option's id** the transport requires.

The resolution SHALL be: the option **id** is the id of the published `Status` option whose **name
normalizes** to the selected name, under the same trimmed, case-insensitive normalization the read and the
selection already apply. The option's ids and names SHALL be consumed from the read path's published
`Status` options and SHALL NOT be re-fetched.

The existing **zero-match and ambiguous-match refusal SHALL be untouched**: it is evaluated over **names**,
on the **pre-dispatch snapshot**, **before the existence stage**. This requirement SHALL add no stage, no
verdict and no ordering concept.

One **fail-closed leaf SHALL be added**: where a name matches an option for which the read published **no
id**, the operation SHALL refuse **before the existence stage**, naming the option and the missing id.
That refusal SHALL NOT be reported as the ambiguity refusal and SHALL NOT be reported as the no-op refusal.

Board option **order, position and colour SHALL remain unread**. The option id SHALL be a **consequence**
of the selected name and SHALL NEVER be an alternative selection key, so the selection rule's determinism
does not become a property of the published array's order.

#### Scenario: A README-shaped board resolves the name and then its id

- **WHEN** an operation commits `status = backlog` on a board offering an option named `Backlog`
- **THEN** the selection rule selects `Backlog` by name, the commit is dispatched with that option's
  published id, and no board option's order, position or colour is read

#### Scenario: A matched name with no published id refuses before anything is created

- **WHEN** the selected option name matches a published option carrying no id
- **THEN** the operation refuses before the existence stage, names the option and the missing id, is not
  reported as the ambiguity refusal or as a no-op, and nothing is dispatched

### Requirement: The created item's node id is captured under a three-way fail-closed boundary

A creating operation SHALL capture the created item's **node id** from the create call's machine-readable
output, and SHALL classify that call's outcome under exactly **three** dispositions.

Where the call **succeeded**, its output **parsed**, and a **non-empty node id** is present, the id SHALL
be **captured**, every journal row carrying the literal `unidentified` SHALL be **rebound** to it, and the
report SHALL state that they were rebound.

Where the call failed in a way the transport contract classifies as **unambiguously pre-application**, the
contract's **existing bounded retry with backoff SHALL apply first** — a failure that provably performed no
mutation cannot yield a second item, so the never-retry-an-ambiguous-outcome rule does not reach it — and
**on its exhaustion** the existing `failed` row SHALL apply with **no board scan performed**. This
requirement SHALL introduce no new retry rule and SHALL change no existing bound.

**Every other outcome** — a failure the transport contract does not classify as unambiguously
pre-application, a timeout, a terminated process, unparseable output, or parseable output carrying no node
id — SHALL be an **ambiguous creation** and SHALL be routed to the **board scan**.

The breadth of the third disposition SHALL be justified in place: a create that landed and whose response
was lost is **indistinguishable** from one that never landed, and a transport exiting non-zero after its
mutation succeeded is an ordinary way to reach that state.

**Retrying an ambiguous creation SHALL remain forbidden**, a retry of a create that in fact landed
yielding a second item. This SHALL be stated as the existing never-retry-an-ambiguous-outcome rule reaching
its one non-field-write case.

#### Scenario: A lost response is ambiguous, not failed

- **WHEN** the create call is terminated after dispatch and no output is available
- **THEN** the outcome is an ambiguous creation, the board scan runs, no retry is issued, and the journal
  rows stay `unidentified` until the scan settles them

#### Scenario: A successful create rebinds every unidentified row

- **WHEN** the create call succeeds and publishes a non-empty node id
- **THEN** the id is captured, every `unidentified` journal row of the operation — the later commit row
  included — is rebound to it, and the report states that they were rebound

### Requirement: The ambiguous-create scan proves completeness before it may report failure

The board scan SHALL enumerate the project's items through the read path and SHALL compare the results
**against the pre-dispatch snapshot's pre-existing match set, never in isolation**, with its existing
three-row resolution unchanged.

A scan MAY yield the **`failed`** row **only** where it **enumerated every item**, and completeness SHALL
be **established from the enumeration's own published total**, by comparing the number of items returned
against that total. A scan that cannot establish completeness SHALL yield **`unresolved-create`**, never
`failed`.

The concrete way to produce an incomplete enumeration SHALL be named: an enumeration run at the
transport's **default result limit** on a project holding more items than that limit is **partial**, and
an explicit limit sufficient for the board SHALL be set.

The reason SHALL be stated: a false `failed` asserts that nothing is on the board, which invites the
re-run this contract forbids and the second item that re-run would create.

The **match predicate SHALL be unchanged** — the composed title and body the create was dispatched with,
compared for equality through the read path — and the enumeration SHALL publish both, so the comparison
requires no additional call.

#### Scenario: A scan at the default limit cannot report failure

- **WHEN** an ambiguous creation's scan is run without an explicit limit on a project holding more items
  than the transport's default
- **THEN** the returned count does not equal the published total, the verdict is `unresolved-create`, the
  report states that further candidates may exist, and no `failed` row is recorded

#### Scenario: A complete scan finding no new match records failure

- **WHEN** an ambiguous creation's scan returns a number of items equal to the published total and finds
  no match beyond the snapshot's pre-existing set
- **THEN** every existence-stage row is `failed`, the operation halts, and the report does not claim that
  further candidates may exist

### Requirement: The creation constructs are reachable and the journal is unchanged

Five creation constructs SHALL each be stated as **reachable** on this transport, and the artifacts SHALL
name **how each is reached**: the existence stage, the journal's `unidentified` entry value, the
ambiguous-create board scan, the `unresolved-create` verdict, and the orphan repair.

The artifacts SHALL record that a previous, superseded plan derived these same constructs as
**unreachable by construction** under a transport lacking a creation affordance, and that this derivation
is **reversed** — so a reader of the superseded plan is not misled.

`committed-partial` SHALL **remain** unreachable, by the untouched backstop refusal, and SHALL be the sole
construct keeping a derived-unreachable status.

The write journal SHALL still enumerate exactly **six** outcomes and exactly **six** terminal verdicts,
unchanged in number, name and meaning. No outcome and no verdict SHALL be added, removed or renamed.

The orphan repair SHALL be unchanged in shape and in remedy: an item whose existence stage landed and
whose commit did not is an ordinary entry carrying a structural `malformed-entry` on `status`, the ready
set is withheld, the repair is to set the item's `Status` to the intended `backlog` or to repair it through
the editing command against the item's node id, and the payload-restore step SHALL remain **vacuous**
because the create call carried the full composed payload.

#### Scenario: The reachability reversal is stated rather than implied

- **WHEN** the shipped write contract is read
- **THEN** it names the existence stage, `unidentified`, the board scan, `unresolved-create` and the
  orphan repair as reachable with the means of reaching each, states that the superseded
  unreachable-by-construction derivation is reversed, and keeps `committed-partial` as the sole
  derived-unreachable construct

#### Scenario: The journal's cardinality survives the transport change

- **WHEN** the write journal's outcomes and terminal verdicts are counted
- **THEN** there are exactly six of each, with the same names and meanings as before the transport change

### Requirement: The content node id is a dispatch coordinate and never an identity

An item's **content node id** SHALL be treated as a **dispatch coordinate** and SHALL NEVER be treated as
an entry's identity. It is the identifier the payload routes address, and it is distinct from the
**project item** node id for every content type.

It SHALL NOT enter the entry model, SHALL NOT enter any command's argument grammar, and SHALL NOT appear
in any report as an entry's identifier. Every report SHALL continue to name an entry by its **item node
id** and title, and the entry `id` SHALL remain the item node id.

The coordinate SHALL be obtained from the **fresh read of the carrier** the contract already requires
immediately before composing a carrier write, so that no additional read and no additional handle is
introduced. That read SHALL return the item's **content type** for **every** content type, and SHALL
return the item's **current title, current body and content node id** for **each of the three content
types** — draft issue, issue, and pull request alike. The previous draft-only asymmetry SHALL NOT survive,
its justification having been a refusal this change retires.

The coordinate SHALL NOT be taken from the pre-dispatch snapshot, a snapshot-era coordinate being stale
exactly where staleness is destructive. Where the read path publishes such a coordinate it MAY be consumed
as a **hint**, and the fresh read SHALL remain authoritative.

That same read's **content type** SHALL be established **immediately before dispatch** and SHALL be the
input that **selects the payload route**, so that an item converted between the snapshot and the dispatch
is written through the route its **observed** content type requires. A content type outside the three
SHALL be refused before dispatch, naming the observed type.

The read SHALL remain **not a third check**: nothing is compared against it and it grants no decision, so
no difference can halt on it. Its existing failure path SHALL be inherited unchanged — a compose read that
cannot be completed halts before that carrier's dispatch, every non-`skipped-identical` row of the
dispatch is `not-dispatched`, the report names the carrier rather than a difference, and the verdict is
`refused` where nothing had been dispatched and `uncommitted-partial` otherwise.

#### Scenario: A card converted to an issue mid-operation is written through the issue route

- **WHEN** the pre-dispatch snapshot saw a draft-backed entry, the compose read reports an issue content
  type, and the operation plans a body row
- **THEN** the operation dispatches the issue content mutation addressed by the content node id the same
  read returned, and no stale draft coordinate is dispatched

#### Scenario: An unrecognized content type refuses before dispatch

- **WHEN** the compose read reports a content type outside draft issue, issue and pull request
- **THEN** the operation refuses before dispatching on that carrier and names the observed content type

#### Scenario: No report names the dispatch coordinate as an identity

- **WHEN** any write report, refusal, or command argument grammar is inspected
- **THEN** entries are identified by item node id and title only, and no content node id appears anywhere
  as an identifier

### Requirement: A write that edits a repository object says so in its report

The write contract SHALL record, in terms, that a payload dispatch against an **issue-backed** or a
**pull-request-backed** entry edits a **live repository object**, rather than leaving that consequence to
inference.

The contract SHALL state that such a write changes the repository object's title and/or body for every
viewer, that the edit is recorded in that object's history, that its subscribers are notified, and that
the backlog's sentinel-fenced metadata block is written **into that object's body**, where it is visible
to everyone who can see the repository.

The previously recorded absolute — that **no backlog write reaches a repository issue or pull request** —
SHALL be **retired as an honest reversal rather than deleted**. The artifacts SHALL name which ground
dissolved (the route needs **no repository coordinates**, addressing the object by its content node id)
and which ground was **accepted rather than answered** (the blast radius). The transport's
repository-scoped issue-edit and pull-request-edit commands SHALL remain **rejected as mechanisms**, they
requiring repository coordinates the board read does not publish.

An operation that dispatched a content mutation SHALL name, per entry it wrote, the **content type** and
the fact that a **repository object was edited**. The obligation SHALL be a statement of **what happened**
and SHALL NOT be rendered as a pre-write warning or confirmation prompt, this contract being
non-interactive.

The existing attestation SHALL be extended by exactly one clause: on a non-draft entry the surface a
concurrent editor may touch includes the **repository object** itself. The compose-from-a-fresh-read rule
SHALL be identified as what preserves such an editor's text, and SHALL NOT be restated as a new rule.

#### Scenario: A body write on an issue-backed entry is reported as a repository edit

- **WHEN** an operation dispatches the content mutation against an issue-backed entry and it lands
- **THEN** the report names the entry by its item node id and title, names the content type, and states
  that a repository object was edited

#### Scenario: The retired absolute is recorded as a reversal

- **WHEN** the shipped write contract is read
- **THEN** it states that a body write on a non-draft entry edits a live repository object and notifies its
  watchers, names the dissolved ground and the accepted ground, and nowhere claims that no backlog write
  reaches a repository issue or pull request

### Requirement: Entries are ordered by the board's item position with a total tie-break

The canonical `epics` order, the ready-set order, and the problem sort key's entry component SHALL all use
one key: the entry's **board item position, ascending**.

An entry the board returned **no position for** SHALL order **after** every entry that has one. The entry's
**node id**, ascending by Unicode code point of its canonical JSON serialization, SHALL be the **final
tie-break in every case**, which is what makes the key **total**: two entries MAY both be positionless, and
SHALL NOT share a node id.

**The order SHALL be the board's own item order and SHALL NOT be a creation stamp, an update stamp, or any
other time-derived value, at any tie-break depth.** It SHALL NOT be node-id lexicographic order, node ids
being opaque and not established as monotonic, which would make the head of the ready set an accident of
identifier encoding.

**A position SHALL be an ordinal derived from arrival order, never a field read off an item.** The board's
API exposes no per-item position field, so an entry's position SHALL be the index at which the read's one
explicitly ordered traversal returned it. That rank SHALL be held **outside** the entry objects, SHALL
materialize as the order of the produced `epics` array and nowhere else, and SHALL add **no** entry field
and touch **no** carrier.

**The order SHALL be the project's item order, and no board view's own sort SHALL be claimed.**
Where a view applies no sort of its own, the project's order is that column's visible top-to-bottom order,
and that SHALL be stated rather than left to inference; where a view applies one, ptp SHALL NOT be
described as detecting or honoring it.

**Grouping SHALL be distinguished from sorting, and the qualifier SHALL be written on sorting alone.** A
board view **groups** by the `Status` field — that grouping is what makes a `Ready` column exist at all —
and grouping partitions the items without reordering those within a partition. A qualifier written as *no
sort **or grouping*** would therefore exclude every board view that has a `Ready` column, and would empty
the obligation it appears to state. Grouping is compatible with the position order; only a view's own sort
displaces it.

**ptp SHALL write no position.** No path SHALL reorder an item, a field, or an option; the arrangement is
read and never authored.

Determinism SHALL be claimed over the **produced document** and SHALL NOT be claimed over the store over
time.

#### Scenario: Ready epics are taken in column order rather than creation order

- **WHEN** the `Ready` column holds three entries whose cards are arranged, top to bottom, C, A, B, and
  whose creation stamps are A the oldest, then B, then C the newest
- **THEN** the ready set is C, A, B — the column read top-first — and **not** A, B, C, no creation stamp
  taking part in the order

#### Scenario: Dragging a card to the top changes what runs next

- **WHEN** a human drags an entry from the bottom of the `Ready` column to its top and `/ptp:backlog-run`
  then recomputes the ready set
- **THEN** that entry is the head of the recomputed ready set, and the runner takes it next

#### Scenario: An entry with no position orders last

- **WHEN** one entry was produced without a position and two others carry one
- **THEN** the two positioned entries order first between themselves by position, and the positionless
  entry orders after both

#### Scenario: Two positionless entries are separated by node id

- **WHEN** two entries were both produced without a position
- **THEN** they are ordered between themselves by node id ascending, and the order is total

#### Scenario: A malformed creation stamp no longer moves an entry in the order

- **WHEN** an entry raises a `malformed-entry` on `createdAt`
- **THEN** its place in the canonical order is unchanged — determined by its position alone — while the
  problem is still reported, is still structural, and still leaves the store writer-eligible

### Requirement: `in-review` is defined as converged-but-not-archived and the no-performer clause is retired

No live sentence of this capability SHALL assert that `in-review` has no performer, is awaiting a
performer, or is defined ahead of behavior that has not shipped. The clause inherited from
`0046_01_status-enum-and-default-columns` — **"`in-review` SHALL be part of the enum and SHALL have no
performer in this version"** — is retired by the MODIFIED entry-model requirement below, which states in
its place that `in-review` is written by exactly two rows and left by exactly two, cross-referenced to
the requirements that supply those rows rather than restating them.

The capability SHALL define `in-review` as **converged but not yet archived**, and SHALL state the
`blocked` / `in-review` distinction in exactly these terms: **`blocked` is missing the human
verification** — its `/ptp:full` did not converge — **and `in-review` is missing the archive**, its
`/ptp:full` having converged while `/ptp:backlog-run` performs neither archive nor commit.

The capability SHALL further state, once, the consequence that distinction has for the automated code
review: an `in-review` epic's code review has **already converged**, every slice having landed in
`ptp-full-apply`'s `processed` bucket for the epic to reach that status, so what `/ptp:backlog-continue`
performs for it is the **archive**, and the review gate is satisfied by **re-proving** the recorded
convergence rather than by re-running the review as a matter of course. It SHALL NOT state that the
review is never re-run: an ineligible marker SHALL leave the unconditional `/ptp:review-full` behavior
exactly as it was.

That distinction SHALL be **authored** in **one** location — the `ptp-backlog` skill's `in-review`
definition, the owner of the status enum and the transition table. Every other artifact of this
repository MAY repeat it, and where it does it SHALL do so **in the owner's terms and with the owner
named**, so that the repetition is an attributed summary rather than a second definition. No other
artifact SHALL introduce a variant framing of the distinction, qualify it, or add an obligation, bound,
or exception the owner does not state. Repeating the sentence with attribution is therefore permitted
and is what the corrected surfaces do; what is forbidden is a **second author**.

Statements that narrate the **history** of the value — that `0046_01` added it to the schema, the default
option table, and the configuration surface with no performer on any row, and that `0046_03` supplied its
two transitions — SHALL be preserved as history and SHALL NOT be read as live claims. This requirement
binds forward-looking prose only.

No transition-table row, guard, refusal, write shape, status value, default option name, or
configuration key SHALL be added, removed, or altered by this requirement. It is a correction of prose.

#### Scenario: The retired clause is absent from the capability

- **WHEN** the `backlog` capability's prose is searched for a clause asserting that `in-review` has no
  performer
- **THEN** no such clause is found in any forward-looking statement, and the entry model instead names
  `in-review` as written by two rows and left by two, cross-referenced to the requirements supplying them

#### Scenario: A reader learns what distinguishes blocked from in-review

- **WHEN** a reader meets the `in-review` value at its definition
- **THEN** they are told it means converged but not yet archived, that `blocked` is missing the human
  verification while `in-review` is missing the archive, and that the epic's automated code review has
  already converged

#### Scenario: The distinction has exactly one author

- **WHEN** every artifact stating the `blocked` / `in-review` distinction is enumerated
- **THEN** exactly one of them authors it — the `ptp-backlog` skill's `in-review` definition — and every
  other states it in the owner's terms with that skill named as authoritative, none of them offering a
  variant framing or an obligation the owner does not state

#### Scenario: The correction claims no behavior change

- **WHEN** the transition table, its guards, the status enum, the default option table, and the
  `backlog.statusOptions` surface are compared before and after this change
- **THEN** they are identical, and no board, entry, or command behaves differently

#### Scenario: Historical narrative is not treated as a live claim

- **WHEN** a sentence recording that `0046_01` introduced `in-review` with no performer on any row is
  read after this change
- **THEN** it is preserved as provenance, is immediately qualified by the change that supplied the
  performers, and is not counted as a violation of this requirement

### Requirement: The change-prefix set, the `runBaseline` snapshot, and the reconciliation diff share one resolved workspace root

The 4-digit change-prefix set SHALL keep its single definition, and that definition SHALL be computed
under the **resolved workspace root** of the invocation performing the computation, so that the
`runBaseline` snapshot and the reconciliation diff are taken over the identical set **at the identical
root**. A diff whose two sides were scanned at different workspace roots SHALL NOT be described as
meaningful.

`runBaseline` SHALL NOT gain a workspace field, no entry field SHALL be added, and the store's version
marker SHALL remain `1`. The cross-invocation case — a baseline snapshotted under one workspace root and
reconciled under another — SHALL therefore be met by **disclosure rather than prevention**: every
reconciliation and every settling edit SHALL name the workspace root it scanned the current set at, so a
diff taken against a baseline from elsewhere is visible in the report rather than silent. No artifact
SHALL assert that such a mismatch occurred, the store carrying nothing with which to establish it.

#### Scenario: Reconciliation names the root it scanned

- **WHEN** a stale `in-progress` entry is reconciled before a settling edit
- **THEN** the report names the workspace root the current prefix set was computed at, alongside the
  recovered prefixes

#### Scenario: No schema field is added for the workspace

- **WHEN** the entry model and the version marker are inspected after this change
- **THEN** no workspace field exists on any entry, the recognized field set is unchanged, and the
  supported version is still `1`

### Requirement: `/ptp:backlog-add-multiple` creates several backlog entries from one free-text request

`/ptp:backlog-add-multiple` SHALL accept one free-text request describing several epics, segment it
into **N deliverable-epic descriptions**, and create one backlog entry per description, each persisted
as its **own operation** of the ordered write sequence and reported in its own right.

In the outer session the command SHALL, in this order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; require a **non-empty request** in the text remaining after that
token is stripped, and otherwise STOP in the outer session — before the branch guard and before any
main run — never inventing an epic to fill an empty request; run the `ptp-branch-guard` preamble; then
start exactly one `ptp-run-at-model` main run at the resolved target, defaulting to `opus.high`, whose
prompt states that the main run's own branch-guard check is a no-op and that it must not launch
`ptp-branch-prep`. The main run SHALL start no further main run.

Inside the main run the command SHALL segment the request into N self-contained deliverable-epic
descriptions autonomously — asking no clarifying question and imposing no delimiter grammar on the
prose — and, for each description in order, compose the entry in memory and persist it exactly as
`/ptp:backlog-add` persists one entry: an item creation carrying the composed title and body, then
**`status: backlog`** as the single commit write, with the pre-dispatch snapshot, the pre-write field
check, and the write journal all applying per operation. A request that segments to **exactly one**
description SHALL be created as one operation, behaving as `/ptp:backlog-add`.

Each epic SHALL be **one operation** of the ordered write sequence, never one operation carrying more
than one commit: an operation writing `status` on more than one entry is refused before its first
dispatch, so N epics are N operations. No identifier SHALL be allocated and none SHALL be written; each
created entry's `id` is the node id its creation returned.

The command SHALL settle the operations sequentially and **fail-stop across operations**: on the first
operation that does not settle it SHALL halt, report that operation's verdict, name the entries already
created by `id`, `title`, and `status: backlog`, and report the remaining descriptions as
not-attempted. It SHALL issue no compensating write, so an earlier settled create is never rolled back,
and it SHALL NOT claim that a mid-run failure left the store unchanged.

On the settled entries the report SHALL, in addition to each created entry's `id`, `title`, and
`status`, **state that the entries are not yet ready to run** and name **`/ptp:backlog-edit` performing
`backlog` → `ready`** — the transition table's row, cited and never copied — as the promotion that
makes `/ptp:backlog-run` able to take them. That statement is withheld with the status for any operation
whose verdict does not settle a `backlog` status.

The command SHALL be autonomous — it SHALL ask no clarifying questions and SHALL NOT pause for approval
— and SHALL NOT chain `/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and
SHALL NOT commit or archive.

#### Scenario: A multi-epic request creates one entry per description

- **WHEN** `/ptp:backlog-add-multiple` is given a request that segments into three deliverable-epic
  descriptions
- **THEN** three entries are created, each as its own operation whose single commit is `status:
  backlog` written last, no identifier write is dispatched, and the report names each entry and states
  it is not yet ready to run, naming `/ptp:backlog-edit` performing `backlog` → `ready`

#### Scenario: A single-epic request behaves as `/ptp:backlog-add`

- **WHEN** the request segments into exactly one description
- **THEN** one entry is created as one operation, `status: backlog` written last as the single commit

#### Scenario: An empty request STOPs before any write

- **WHEN** the text remaining after the `model:` token is stripped is empty
- **THEN** the command STOPs in the outer session before the branch guard and before any main run, and
  invents no epic

#### Scenario: A failure mid-run halts and reports what landed

- **WHEN** an earlier operation settled and a later operation's commit fails
- **THEN** the command halts, names the already-created entries by node id and title, reports the
  failing operation's verdict and the remaining descriptions as not-attempted, issues no compensating
  write, and does not claim the store is unchanged

#### Scenario: No operation carries more than one commit

- **WHEN** the command creates N entries from one request
- **THEN** it dispatches N operations, each with at most one `status` commit, and never one operation
  writing `status` on more than one entry

### Requirement: README documents `/ptp:backlog-add-multiple`

The README SHALL document `/ptp:backlog-add-multiple` in both its command catalog and its
Quick-reference card, each in the format its own location already uses: the command catalog in the
established table-row format, and the Quick-reference card in that card's existing arrow-and-comment
column format. The entry SHALL state that the command takes one free-text request, creates several
backlog entries parked in `Backlog`, and is autonomous.

The plugin manifests SHALL remain command-free: `/ptp:backlog-add-multiple` SHALL be discovered from
`commands/backlog-add-multiple.md` by the plugin's auto-discovery mechanism, and SHALL NOT be added to
any manifest command list.

#### Scenario: The command appears in both README locations

- **WHEN** a reader looks for `/ptp:backlog-add-multiple` in the README
- **THEN** it appears in the command catalog and in the Quick-reference card, in the same format as the
  surrounding entries

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-add-multiple.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it

### Requirement: `/ptp:backlog-draft-to-ready` promotes every backlog entry to ready

`/ptp:backlog-draft-to-ready` SHALL read the board, enumerate every entry whose `status` is
`backlog`, and perform one `backlog` → `ready` transition per such entry, touching no entry in any
other status.  The selection predicate SHALL be a single equality on `status`.  "Draft" in the
command name SHALL denote the `backlog` status, there being no `draft` value in the enum.

The command SHALL be a **second performer** of the transition table's `backlog` → `ready` row,
alongside `/ptp:backlog-edit`.  That row SHALL remain **unconditional and guard-free** for both
performers.  Adding this performer SHALL NOT alter, remove, or add any other row, and
`/ptp:backlog-edit` SHALL continue to perform the row unchanged.  Every artifact enumerating the
commands that perform rows SHALL count this command.

Each promotion SHALL be persisted as **its own operation** of the ordered write sequence — the item
already existing, no payload row changing, `status: ready` written as the single commit — with the
pre-dispatch snapshot, the `status` pre-write field check, and the write journal applying.  N entries
SHALL be settled as N sequential operations; the command SHALL NOT assemble one operation carrying
more than one `status` write, that shape being refused before its first dispatch.  No guard of the
command's own SHALL be added: an entry a concurrent edit has moved out of `backlog` SHALL fail the
`status` pre-write field check and halt its own operation.

In the outer session the command SHALL, in order: parse and strip an optional
`model:<model>.<effort>` override per `ptp-run-at-model`, an invalid or duplicated candidate STOPping
before the guard and before any spawn; run the `ptp-branch-guard` preamble; then start exactly one
`ptp-run-at-model` main run at the resolved target, defaulting to `sonnet.medium`, whose main run's own
branch-guard check is a no-op that must not launch `ptp-branch-prep`.  The command SHALL take **no
positional argument** and SHALL NOT STOP for a missing one.  The main run SHALL start no further main
run, and inside it the command SHALL read and validate through the store's writer-eligibility rule,
refusing past any fatal problem, proceeding over every structural defect, and naming every
outstanding structural problem in its report.

The command SHALL be **autonomous** — asking nothing and pausing for no approval — SHALL NOT chain
`/ptp:backlog-run`, `/ptp:plan`, `/ptp:full`, or any implementation step, and SHALL NOT commit or
archive.  A board with **no** `backlog` entry SHALL be a reported **no-op**, not a defect.

The command SHALL run the per-entry operations in enumeration order and, on the **first** operation
whose verdict is not a success, SHALL **halt** with no compensating write.  Entries already promoted
SHALL remain `ready`.  The report SHALL name each entry's outcome and the halting entry with its
reason, SHALL NOT describe a mid-run failure as leaving the store unchanged, and SHALL scope its
refusal-writes-nothing guarantee to the backlog store, the outer-session branch guard having possibly
already cut a feature branch.

The command SHALL be owned by the `ptp-backlog` skill via an `Owns command:` line there.  The plugin
manifests SHALL remain command-free: the command SHALL be discovered from
`commands/backlog-draft-to-ready.md` by auto-discovery and SHALL NOT be added to any manifest command
list.

#### Scenario: Every backlog entry is promoted, one operation each

- **WHEN** the command runs against a board holding three `backlog` entries and entries in other
  statuses
- **THEN** each `backlog` entry is promoted to `ready` through its own operation whose single commit
  is `status: ready`, no other-status entry is touched, and no operation carries more than one
  `status` write

#### Scenario: The transition stays unconditional for the bulk performer

- **WHEN** the command promotes a `backlog` entry
- **THEN** the transition is performed with no acknowledgement, disposition, or gate, exactly as
  `/ptp:backlog-edit` performs the same row

#### Scenario: A board with no backlog entry is a no-op

- **WHEN** the command runs against a valid board holding no `backlog` entry
- **THEN** it reports a no-op and raises no problem

#### Scenario: A concurrent move out of backlog halts that one operation

- **WHEN** an entry the enumeration selected has been moved out of `backlog` before its commit
- **THEN** its `status` pre-write field check differs and its operation halts, needing no guard of the
  command's own

#### Scenario: A partial run leaves earlier promotions intact and is re-runnable

- **WHEN** one entry's operation fails after earlier entries were promoted
- **THEN** the run halts with no compensating write, the promoted entries remain `ready`, the report
  names each outcome and the halting entry, and a re-invocation re-enumerates the still-`backlog`
  entries

#### Scenario: The manifests gain no command entry

- **WHEN** `commands/backlog-draft-to-ready.md` is added
- **THEN** `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` gain no command list
  entry for it

#### Scenario: The main run defaults to sonnet.medium

- **WHEN** the command is invoked with no `model:` token, and separately with `model:opus.high`
- **THEN** the first main run executes at `sonnet.medium` and the second at `opus.high`

### Requirement: The transition table brackets planning with a `planned` stage

The status transition table SHALL carry three appended rows covering the `planned` stage, replacing no
existing row and renumbering none:

| From → To | Trigger | Performer |
|---|---|---|
| `in-progress` → `planned` | `/ptp:backlog-run` under `phase:plan` reached `/ptp:full-plan`'s plan-and-dual-review convergence, written **in place of** `in-progress` → `in-review` for that invocation | `/ptp:backlog-run` |
| `planned` → `in-review` | every prefix in `changeEpics` reached apply-convergence under this `/ptp:backlog-continue phase:apply` invocation's `/ptp:full-apply` | `/ptp:backlog-continue` |
| `planned` → `blocked` | that `phase:apply` sequence did not converge and halted, leaving applied-but-unreviewed code | `/ptp:backlog-continue` |

`in-progress` → `in-review` SHALL remain for the default (`phase:full`) run; `in-progress` → `planned`
is the row a `phase:plan` run writes instead. Rows SHALL be cited by their **from → to pair**, never by
number.

`planned` SHALL be the resting state of a **plan-converged but not yet applied** epic. Its `phase:`
performers are unimplemented: the `in-progress` → `planned` entering performer (`phase:plan`) lands in
`0079_02_backlog-run-phase-token` and the `in-review`/`blocked` settling (`phase:apply`) in
`0079_03_backlog-continue-phase-apply`, so no shipped pipeline path enters or settles `planned` until
then, though `planned` → `cancelled` ships in this slice. This SHALL be the change's RED build state, not
a live no-performer claim.

The rule that **recovery never yields `done`** SHALL be unchanged: a `planned` → `blocked` entry reaches
`done` only via the guarded `blocked` → `done` row, never directly.

#### Scenario: A phase:plan run lands an epic on `planned`, not `in-review`

- **WHEN** `/ptp:backlog-run phase:plan` drives an epic's `/ptp:full-plan` to plan-convergence
- **THEN** the runner commits `status: planned` via `in-progress` → `planned` in place of
  `in-progress` → `in-review`, and no code has been applied

#### Scenario: A phase:apply run settles `planned` to `in-review` or `blocked`

- **WHEN** `/ptp:backlog-continue phase:apply` drives `/ptp:full-apply` over a `planned` entry's prefixes
- **THEN** it writes `planned` → `in-review` on apply-convergence for every prefix, or `planned` →
  `blocked` when the apply sequence halts

### Requirement: `planned` has exactly three outgoing transitions and `/ptp:backlog-edit` refuses all but cancellation

`planned` SHALL have exactly **three** outgoing edges: `planned` → `in-review` and `planned` → `blocked`,
both performed by `/ptp:backlog-continue phase:apply`, and `planned` → `cancelled` through the existing
unconditional any → `cancelled` row. The cancellation SHALL be **ungated** (that row's gated sources are
exhaustively `blocked` and a **stale** `in-progress`; a `planned` entry is neither, its `runBaseline`
null) and `changeEpics` SHALL survive it. `planned` SHALL have exactly **one** incoming edge,
`in-progress` → `planned`, the runner-only row.

**Unlike `in-review`, `planned` SHALL have a `planned` → `blocked` edge**, because its exit
`/ptp:full-apply` can halt mid-apply and leave applied-but-unreviewed code — the residue `blocked`
already records, so the edge gives `blocked` no second meaning (`in-review` forbids it: its `/ptp:full`
already converged, nothing can halt). `planned` → `done`, `planned` → `ready`, `planned` → `backlog`,
and `planned` → `in-progress` SHALL be **absent from the table and refused**; `planned` reaches `done`
only indirectly, never by a direct edge.

`/ptp:backlog-edit` SHALL perform exactly **one** `planned` transition, `planned` → `cancelled`, and
refuse every other: `planned` → `in-review` and `planned` → `blocked` naming `/ptp:backlog-continue`
(no `/ptp:full-apply` machinery); `in-progress` → `planned` as a runner-only row naming
`/ptp:backlog-run`; and the four absent rows above. It restates no table part, citing the owning skill.

#### Scenario: Cancelling a `planned` entry is ungated

- **WHEN** a user instructs `/ptp:backlog-edit` to cancel a `planned` entry
- **THEN** the transition is permitted with no acknowledgement and no reconciliation, and the entry's
  `changeEpics` is retained

#### Scenario: `planned` retains a `blocked` edge that `in-review` lacks

- **WHEN** the outgoing edges of `planned` and of `in-review` are compared
- **THEN** `planned` has `planned` → `blocked` while `in-review` has none, because `phase:apply` can halt
  with applied-but-unreviewed code while a converged `in-review` epic cannot

#### Scenario: The edit command refuses a `planned` settling row

- **WHEN** a user instructs `/ptp:backlog-edit <id>` to set a `planned` entry's status to `in-review`
- **THEN** the command refuses, naming the row and `/ptp:backlog-continue` as its only performer
