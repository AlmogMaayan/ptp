## ADDED Requirements

### Requirement: The resume write names its transport dispatches and refuses an unwritable body per entry

`/ptp:backlog-continue`'s resume write SHALL be stated in terms of the transport dispatches it produces:
the `runBaseline` clear is a **body** dispatch — the **joint title/body dispatch** the write contract
defines, sending the title composed from the fresh read alongside the body even though the resume write
plans no title row — and the `done` transition is the **field-value commit** that follows it.

The write group SHALL remain **one** group with the clear as a payload row and `done` as the commit,
touching no other entry, and its existing `changeEpics` retention SHALL still be discharged by **planning
no row at all**. No second write shape SHALL enter the contract.

Where the resume target's content type offers **no in-board path to update the body**, the resume write
SHALL be **refused before anything is dispatched**, by the write contract's existing pre-dispatch refusal:
verdict `refused`, nothing dispatched, and the entry left in its existing status with its `changeEpics`
unchanged — the same outcome the contract already prescribes when any prefix fails to settle.

That refusal SHALL be a **condition inside this command's single existing refusal contract** and SHALL
name the **content type**, the **body carrier**, the entry fields riding it, and the **missing in-board
mutation**, offering **no workaround ptp performs**.

The refusal SHALL fire at the **same point every other body-write refusal fires** — the operation's own
pre-dispatch evaluation — and SHALL NOT be raised as a new precondition, so the command's three ordered
preconditions, its target-selection rules, its bare/issue-text split and its branch-safety posture are all
**unchanged**.

The **issue-text flow SHALL be untouched**: it performs no board write, so no content-type ground can
reach it.

#### Scenario: The resume write is one body dispatch and one commit

- **WHEN** the bare flow has settled every prefix in `changeEpics` on a draft-backed entry
- **THEN** the resume write dispatches the joint title/body write carrying the `runBaseline` clear and then
  the field-value commit writing `done`, as one write group touching no other entry

#### Scenario: An issue-backed target refuses the resume write without transitioning

- **WHEN** the resume target is an issue-backed entry
- **THEN** the resume write is refused before anything is dispatched, the entry stays in its existing
  status with its `changeEpics` unchanged, the refusal names the content type, the body carrier, its
  fields and the missing in-board mutation inside the command's single existing refusal contract, and no
  second refusal contract is added

#### Scenario: The issue-text flow is unaffected

- **WHEN** `/ptp:backlog-continue` is invoked with issue text against an issue-backed entry
- **THEN** the fix pass runs normally, no board write is attempted, no status transition occurs, and no
  content-type refusal fires
