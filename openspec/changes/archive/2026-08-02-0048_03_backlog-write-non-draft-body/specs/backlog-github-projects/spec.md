## REMOVED Requirements

### Requirement: The board's write surface is stated per content type and the refusal is per carrier

**Reason**: Every operative clause is falsified by this change. It requires that an issue-backed or
pull-request-backed item have **no in-board title/body path at all**, that such an entry be described as
**`Status`-writable and body-unwritable**, that a content-type refusal fire **iff the operation plans a
title or body row**, that **four consequences** of that refusal be recorded — the editing command's
`title` / `description` / `notes` edits refusing, every settling edit refusing, and the runner never
taking such an entry — and that **no backlog write reach a repository issue or pull request**. With the
transport contract admitting a content mutation addressed by the content node id, every content type has
a title/body path, the refusal has no reachable input, its four consequences describe behaviour that no
longer occurs, and the closing absolute is untrue. Replaced by *The board's write surface is stated per
content type and every content type is title/body-writable*, which keeps the per-content-type table, the
`Status`-path claim for all three types, and the honest treatment of the repository blast radius — now as
an accepted cost rather than as a rejected option.

## ADDED Requirements

### Requirement: The board's write surface is stated per content type and every content type is title/body-writable

The board write surface SHALL be stated as a table over the three content types a board item may carry,
naming for each the path that updates the item's **title and body** and the path that updates the `Status`
field. **No row SHALL record an absent title/body path.**

A **draft-backed** item SHALL have an in-board title/body path — one item-edit call taking the item's
draft-issue content id together with both the title and the body, requiring no project id. An
**issue-backed** and a **pull-request-backed** item SHALL each have a title/body path through the
transport contract's admitted **content mutation**, addressed by the item's **content node id**. **All
three** content types SHALL retain a working `Status` path through the field-value route, which carries no
content-type check.

The consequence SHALL be stated plainly: **every content type is both `Status`-writable and
title/body-writable**, and no artifact SHALL describe an issue- or pull-request-backed entry as
body-unwritable, as partially writable, or as not writer-eligible on its content type.

The **per-carrier content-type refusal SHALL NOT survive**, and its **four consequences** SHALL be retired
with it: an editing command's `title` / `description` / `notes` edits, every settling edit, and the
runner's take SHALL all dispatch against an entry of any content type. Retiring them SHALL remove **no**
bucket, terminal state, verdict or skip-and-continue behaviour — a genuine transport failure SHALL still
land exactly where it did; only the content-type **cause** stops routing into it.

**Two fail-closed leaves SHALL replace the retired refusal**, each refusing before anything is dispatched
on the carrier: a content type **outside the three**, which has no route; and a content type whose
**content node id was not returned** by the read the write composes from, which has a route and no
address and SHALL be reported as a **transport defect**.

The repository blast radius SHALL be recorded as an **accepted cost**, not as a rejected option: a
title/body write against an issue- or pull-request-backed entry **edits that live repository object**,
changing it for every viewer, entering its edit history, notifying its subscribers, and placing the
backlog's sentinel-fenced metadata block in its body. The transport's repository-scoped issue-edit and
pull-request-edit commands SHALL remain **rejected as mechanisms**, requiring repository coordinates the
board read does not publish and reaching nothing the admitted content mutation does not already reach by
node id.

#### Scenario: An issue-backed entry keeps its status writes

- **WHEN** a status transition is requested against an issue-backed entry and the operation plans no title
  or body row
- **THEN** the commit is dispatched normally through the field-value route and no content-type refusal
  fires

#### Scenario: An issue-backed entry accepts a body write

- **WHEN** an edit plans a `notes` change against a pull-request-backed entry
- **THEN** the operation dispatches the content mutation addressed by the item's content node id, writes
  nothing through a repository-scoped edit command, and reports that a repository object was edited

#### Scenario: The write surface is published per content type

- **WHEN** the board contract is read
- **THEN** it carries a table naming, per content type, the title/body path and the `Status` path, records
  no absent title/body path, and states that every content type is both `Status`-writable and
  title/body-writable
