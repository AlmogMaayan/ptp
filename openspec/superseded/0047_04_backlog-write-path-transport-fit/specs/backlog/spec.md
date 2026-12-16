# backlog — write-path transport fit (0047_04)

## ADDED Requirements

### Requirement: The write path publishes a write-affordance table that is the single authority on performability

`ptp-backlog-write` SHALL publish a **write-affordance table** stating, for each of the field mapping's
carriers, either the **concrete transport method and argument** that writes it or the **absence of any
affordance**. The table SHALL be stated in exactly one place in the shipped plugin surface and SHALL be
**cited, never copied**, by every writer.

On the consolidated GitHub Projects MCP transport the table SHALL record: the **`Status` custom field** as
writable through `projects_write` `method: update_project_item` with an `updated_field` naming the field
and its value; the item's **title** and the item's **body** as having **no affordance**; and the two board
stamps and the entry `id` as never written, unchanged.

The write path SHALL state that it calls **exactly one** of the transport's write methods, and SHALL name
why each other method is never called — a delete method because the backlog ships no delete operation and
compensating writes are forbidden, and any project-creating, field-creating, or project-status-update
method because the contract creates nothing and a project-level update is not a per-entry carrier.

A capability-preflight verdict that admits writes SHALL be stated to establish that the transport's
carriers are **callable**, and SHALL NOT be stated or relied upon to establish that a backlog write is
**performable**. The affordance table SHALL be the authority on performability, and every writer SHALL
state its own performable surface up front.

A carrier whose write the transport's published tool schema does **not** establish SHALL be treated as
**unwritable** — fail closed. The artifacts SHALL record that admitting such a carrier later is a change to
**one row of the table** and requires no change to the write stages, the journal, the outcomes, or the
terminal verdicts.

#### Scenario: The table is the only place performability is stated

- **WHEN** the shipped write contract is inspected
- **THEN** exactly one write-affordance table exists, it names a concrete method and argument for the
  `Status` carrier and no affordance for the title and body carriers, and no command file carries its own
  copy of that judgment

#### Scenario: A ready verdict does not promise a write

- **WHEN** the capability preflight returns a verdict that admits writes but a planned operation would
  dispatch a carrier the affordance table marks as having none
- **THEN** the write path states that the verdict established callability only, and the operation is
  refused rather than attempted

### Requirement: An operation whose dispatched carriers include one with no affordance is refused before the first dispatch

An operation SHALL be **refused** when, after its write journal is planned and **before the existence
stage**, the set of **carriers it would dispatch** includes any carrier the affordance table marks as
having no affordance. Nothing SHALL be dispatched and the terminal verdict SHALL be `refused`.

The check SHALL be a **state-derived** check evaluated on the **pre-dispatch snapshot**, occupying the slot
the write contract already defines for checks that are computed from the snapshot and may still refuse. It
SHALL add **no new stage, no new journal outcome, and no new terminal verdict**.

The check SHALL be evaluated over **carriers to dispatch**, never over planned fields. A carrier **all** of
whose planned rows are `skipped-identical` is not dispatched at all and SHALL therefore not be examined, so
an operation whose payload is vacuous SHALL proceed.

The artifacts SHALL record that the concurrent-edit case needs **no new rule**: where a checked row's value
matched the snapshot and its pre-write re-read differs, the **existing pre-write-check difference rule**
already halts before that carrier's dispatch with verdict `refused`.

The refusal SHALL name **all six** of: the writer and the operation; the entry by node id and title where
the refusal is entry-scoped; the **carrier**; the **entry fields riding it**; the **missing affordance in
concrete terms**, naming which method was inspected and what it accepts instead; and the **hand-edit
alternative**. It SHALL offer **no workaround ptp performs**, no partial write, and no fallback store.

#### Scenario: A body-carried edit is refused before anything is dispatched

- **WHEN** a writer plans a row on the item body and the affordance table marks the body as having no
  affordance
- **THEN** the operation is refused before the existence stage, nothing is dispatched, the verdict is
  `refused`, and the refusal names the body carrier, the entry fields riding it, and the missing method

#### Scenario: A vacuous payload does not trigger the refusal

- **WHEN** an operation's only body-carried planned row is `skipped-identical`, so the body carrier is not
  dispatched
- **THEN** the affordance check does not examine the body carrier and the operation proceeds to its
  `status` commit

#### Scenario: A concurrent edit is caught by the existing difference rule

- **WHEN** a checked row matched the pre-dispatch snapshot but its pre-write re-read differs, so a carrier
  with no affordance would now be dispatched
- **THEN** the existing pre-write-check difference rule halts before that carrier's dispatch with verdict
  `refused`, and no new rule is added for the case

### Requirement: The write stages are re-derived against the transport without being renumbered

The three write stages SHALL keep their names and their order. The **existence** stage SHALL be recorded as
**unreachable** on a transport whose item-adding method links an existing issue or pull request and accepts
no composed title or body, and where no reachable tool creates the linkable content. The **payload** stage
SHALL be recorded as admitting only rows on carriers the affordance table marks as writable. The **commit**
stage SHALL be **unchanged in every respect**.

The status-option selection rule and its refusal when the resolved row identifies no board option or more
than one SHALL be **unchanged**. The artifacts SHALL additionally record that the transport's by-name
field-update shape — the shape its schema requires for single-select option-name resolution — takes exactly
the **option name** the selection rule already produces.

The write contract SHALL record, as **unreachable by construction** and citing its own existing precedent
for an unreachable verdict: the existence stage; the `unresolved-create` terminal verdict; the journal's
`unidentified` entry value; the ambiguous-create board scan; and the orphan repair. The journal's **six
outcomes and six terminal verdicts SHALL NOT be narrowed** — unreachability SHALL be stated as a property
of the current transport, not as a deletion.

Two rules SHALL be recorded as **vacuous rather than unreachable, and SHALL be retained**: the rule that a
carrier write is composed from a fresh read of that carrier, vacuous because the only writable carrier is
single-field; and the status-commit invariant, trivially satisfied because a surviving operation reaches
the commit with an empty dispatched payload. Both SHALL be stated as required again the moment a
multi-field carrier becomes writable.

Both pre-write-check categories SHALL survive. The merge-written collections' check SHALL persist as the
`skipped-identical` determination and its difference-halt, and SHALL NOT be described as a gate before a
dispatch of theirs, no such dispatch being reachable.

The premise that one operation is O(fields) calls SHALL be scoped: a surviving operation is **one** call.
The retry, ambiguity, and re-read rules SHALL be otherwise unchanged.

#### Scenario: The stages are re-derived, not renumbered

- **WHEN** the shipped write contract is inspected
- **THEN** it still names three stages in their existing order, marks the existence stage unreachable on
  this transport with its reason, and nowhere renumbers or renames a stage around the gap

#### Scenario: The verdict enumeration is not narrowed

- **WHEN** the write journal's terminal verdicts are inspected
- **THEN** all six are still enumerated, `unresolved-create` among them, and it is separately stated to be
  unreachable by construction on this transport

### Requirement: The transport's item handle is a dispatch coordinate and never an entry identity

The handle the transport's item-update method accepts SHALL be named **by role** — the dispatch coordinate
that method accepts — and SHALL be consumed from the read path's handle table, whose contents the read-path
slice settles. It SHALL NOT enter the entry model, SHALL NOT be accepted by `/ptp:backlog-edit`'s argument
grammar, SHALL NOT be rendered as an entry's identity in any report, and SHALL NOT be written anywhere.

The entry `id` SHALL remain the board item's own node id, unchanged.

Where the read publishes **no usable dispatch coordinate for an entry**, that entry SHALL NOT be
writer-eligible: every writer SHALL refuse **that entry**, naming the entry and the missing handle. The
refusal SHALL be **per-entry, never global**, so one entry never strands the whole backlog, and SHALL reuse
the shape of the existing refusal for an entry whose content type offers no path to update a carrier rather
than introducing a second refusal concept.

The item-update method's alternate resolution by repository owner, repository name, and issue number SHALL
NOT be used: it resolves only issue-backed items and would reintroduce a second way to address an entry.

#### Scenario: The numeric handle never appears as identity

- **WHEN** any writer's report, refusal, or argument grammar is inspected
- **THEN** the entry is named by its board node id, and the transport's numeric item handle appears nowhere
  as an entry's identity

#### Scenario: An entry with no dispatch coordinate is refused alone

- **WHEN** the read publishes no usable dispatch coordinate for one entry of a readable board
- **THEN** every writer refuses that entry, naming it and the missing handle, and every other entry remains
  writable

### Requirement: `/ptp:backlog-add` refuses up front because item creation has no affordance

`/ptp:backlog-add` SHALL refuse to create an entry while the affordance table records no item-creation
affordance. The ground SHALL be a **condition within the command's existing single refusal contract**, and
**no second refusal contract** SHALL be added.

The refusal SHALL be evaluated as an **outer-session aborting precondition**, after the backlog
configuration and the capability preflight are resolved and **before the branch guard**, so that **no
branch is cut and no main run is spawned**.

The refusal SHALL name the alternative concretely: **add the entry by hand on the board**, then
`/ptp:backlog` to view it — and SHALL state that a hand-added card is an ordinary entry whose unset
`Status` is repaired through `/ptp:backlog-edit`.

The command's entry-composition rules, its dispatch-count statement, and its settled-creation report
obligations SHALL be **marked unreachable while the affordance is absent** rather than deleted, so the
command is restored by a single table row changing.

#### Scenario: No branch is cut for a refused add

- **WHEN** `/ptp:backlog-add "some epic"` is invoked on the base branch and the affordance table records no
  item-creation affordance
- **THEN** the command refuses in the outer session before the branch guard, no branch is cut, no main run
  is spawned, and nothing is written to the board

#### Scenario: The refusal names the hand alternative

- **WHEN** `/ptp:backlog-add` refuses
- **THEN** the refusal names item creation as the missing affordance, names the method that was inspected
  and what it accepts instead, and directs the user to add the card by hand on the board

### Requirement: `/ptp:backlog-edit` is a status-only writer and refuses every carrier-bearing edit

`/ptp:backlog-edit` SHALL evaluate the affordance check **immediately after the instruction is classified
into a mutation set and before status legality and the recovery gate**, so nothing is composed for an
undispatchable mutation set. The ordering SHALL be normative.

The following SHALL remain performable, each dispatching the `Status` carrier alone: `backlog` → `ready`;
`ready` → `backlog`; `blocked` → `ready` under guard 1, which retains `changeEpics` by planning no row and
performs no `runBaseline` step; `cancelled` → `ready`; any → `cancelled` from `backlog`, `ready`, `done`,
`blocked`, or `in-review`; and the **repair of an unset or out-of-enum `status` on an entry whose
`runBaseline` is null**.

The following SHALL be refused, naming the carrier and the missing affordance: every `title`,
`description`, and `notes` edit; **every settling edit on a stale `in-progress` entry**, including every
recovery disposition and cancellation from a stale `in-progress`; and the unset-or-out-of-enum repair on an
entry whose `runBaseline` is **non-null**.

A settling edit SHALL NEVER be partially performed. Committing `status` without the mandatory `runBaseline`
clear SHALL be forbidden, that being the permanent-phantom outcome the clear rule exists to prevent, so the
whole edit refuses.

The artifacts SHALL state the load-bearing consequence: because the unset-or-out-of-enum repair survives, a
hand-added card with no `Status` — the defect that withholds the ready set for the whole backlog — remains
repairable through ptp.

#### Scenario: A status promotion still works

- **WHEN** `/ptp:backlog-edit <node-id> promote it to ready` targets an entry whose status is `backlog`
- **THEN** the operation dispatches the `Status` carrier alone and completes

#### Scenario: A title edit refuses

- **WHEN** `/ptp:backlog-edit <node-id> rename it to "New title"` is invoked
- **THEN** the command refuses after classifying the mutation set, naming the title carrier and the missing
  affordance, and nothing is dispatched

#### Scenario: A recovery disposition refuses whole

- **WHEN** `/ptp:backlog-edit <node-id> claim the recovered folders` targets a stale `in-progress` entry
- **THEN** the command refuses, naming the body carrier and the reconciliation appends and mandatory
  `runBaseline` clear that ride it, and no `status` is committed without the clear

#### Scenario: A hand-added card is still repairable

- **WHEN** a card added by hand carries no `Status` and its `runBaseline` is null
- **THEN** `/ptp:backlog-edit` performs the unset-or-out-of-enum repair, dispatching the `Status` carrier
  alone

### Requirement: Writer eligibility is a statement about the document and not about performability

`ptp-backlog` SHALL record that **writer eligibility** — a writer refusing past any fatal problem and past
no structural problem — is a statement about the **document**, while whether a particular write can be
**dispatched** is the write path's affordance table's answer. An eligible store MAY still refuse a specific
write, and the artifacts SHALL state that this is not a contradiction.

No part of the entry model, the carrier table, the status option table, the transition table, the recovery
machinery, or the read protocol SHALL change on this ground.

#### Scenario: An eligible store refuses a specific write

- **WHEN** a board carries no fatal problem, so every writer is eligible, and an operation would dispatch a
  carrier with no affordance
- **THEN** the writer proceeds past eligibility and then refuses at the affordance check, and the two
  outcomes are reported as distinct grounds

## MODIFIED Requirements

### Requirement: Backlog writes are dispatched in a deterministic ordered sequence with `status` last

Every backlog write SHALL be dispatched as **one operation** — one pre-dispatch snapshot, one write
journal, one ordered sequence, and **at most one** `status` write — through exactly **three** stages, in
this fixed order:

| Stage | Contents | Applies to | Reachable on the consolidated transport |
|---|---|---|---|
| **W1 — existence** | create the item with its composed title and body; capture and retain the item's board node id | creation only | **no** — the transport's item-adding method links an existing issue or pull request and accepts no composed title or body |
| **W2 — payload** | every **remaining** mapped field — every mapped field except `status` and, **on a creation operation only**, except any field the mapping carries inside the created item's title/body — the subject entry first, in the schema's **canonical field order**, then every other affected entry in canonical order | creation + edit | only for rows on a carrier the affordance table marks writable |
| **W3 — commit** | the **single** `status` write | whichever operation writes `status` | **yes**, unchanged |

The previous sequence's **identity stage**, which wrote the entry's `id`, SHALL NOT exist: the identifier
is the item's node id, has no writable carrier, and is never written. The stages SHALL be **renamed
rather than renumbered around a gap**, and the artifacts SHALL state in place that the payload stage was
previously numbered W3, so a reader does not mistake the new W2 for the deleted identity stage. **The same
discipline SHALL apply to an unreachable stage**: W1 SHALL be marked unreachable in place and SHALL NOT be
deleted, renamed, or renumbered around.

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

**The justification for there being no whole-document write SHALL be derived from the resolved transport**,
not from a CLI the plugin does not call. On the consolidated GitHub Projects MCP transport the derivation
is that the item-update method writes **exactly one project field per call**; the artifacts SHALL state
that the previous `gh project item-create` / `gh project item-edit` facts are **retired as the
justification** rather than merely reworded, and SHALL NOT cite them as the ground for any stage.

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
multi-field carrier. The rule SHALL be **retained** where the only writable carrier is single-field, and
SHALL be recorded as **vacuous** there rather than deleted.

#### Scenario: A creation is refused rather than dispatched

- **WHEN** `/ptp:backlog-add` would create an entry and the affordance table records no item-creation
  affordance
- **THEN** the operation is refused before W1, no identifier is written, no item is created, and the
  verdict is `refused`

#### Scenario: The deleted identity stage is not silently reused

- **WHEN** the shipped write contract is inspected
- **THEN** it names three stages, states that the previous identity stage is deleted rather than
  renumbered, states that W1 is unreachable on this transport rather than deleted, and nowhere describes
  writing an entry's `id`

#### Scenario: The whole-document-write derivation cites the resolved transport

- **WHEN** the write contract's justification for dispatching many writes is inspected
- **THEN** it derives the conclusion from the transport's one-field-per-call item update and states that
  the previous `gh` CLI facts are retired as the justification

## REMOVED Requirements

### Requirement: `/ptp:backlog-add` creates one backlog entry from a free-text request

**Reason**: Its subject is a creation the resolved transport cannot perform. The item-adding method
requires an existing issue or pull request and accepts no composed title or body, and no reachable tool in
the resolved namespace creates the linkable content — so there is no route by which the command composes
and persists an entry. The requirement's title asserts the creation, so it cannot be repaired by editing
its body.

**Migration**: Replaced by *`/ptp:backlog-add` refuses up front because item creation has no affordance*
above, which keeps the command's single-refusal shape, its autonomy, and its no-fallback absolutes, and
converts the creation into a named up-front refusal evaluated before the branch guard. Entries are added by
hand on the board; a hand-added card is an ordinary entry under *Every board item is a backlog entry*, and
its unset `Status` is repaired through `/ptp:backlog-edit`'s surviving unset-or-out-of-enum repair. Nothing
already on a board is invalidated and no data migration is required.

### Requirement: A creation whose commit did not land leaves one repairable orphan shape

**Reason**: The shape is **unreachable by construction** once no operation can create an item. Its
antecedent is a landed existence stage whose commit did not follow, and the existence stage has no
affordance on the resolved transport, so no operation can produce the orphan it describes.

**Migration**: Covered by *The write stages are re-derived against the transport without being renumbered*
above, which records the existence stage, the `unresolved-create` verdict, the journal's `unidentified`
entry value, the ambiguous-create board scan, and the orphan repair as unreachable by construction while
leaving the journal's six outcomes and six terminal verdicts enumerated in full. An orphan already sitting
on a board from an earlier ptp is unaffected: it is an ordinary entry carrying a `malformed-entry` on
`status`, and `/ptp:backlog-edit`'s unset-or-out-of-enum repair — which survives — is still its repair.
