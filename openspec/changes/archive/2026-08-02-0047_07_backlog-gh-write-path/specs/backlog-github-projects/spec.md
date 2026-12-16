## ADDED Requirements

### Requirement: The board's write surface is stated per content type and the refusal is per carrier

The board write surface SHALL be stated as a table over the three content types a board item may carry,
naming for each whether an **in-board** path exists to update the item's **title and body**, and whether
one exists to update the `Status` field.

A **draft-backed** item SHALL have an in-board title/body path — one item-edit call taking the item's
draft-issue content id together with both the title and the body, requiring no project id. An
**issue-backed** or **pull-request-backed** item SHALL have **no in-board title/body path at all**, the
transport's title/body route refusing any identifier that is not a draft-issue content id by an explicit
prefix check. **All three** content types SHALL retain a working `Status` path, the field-value route
carrying no such check.

The consequence SHALL be stated plainly: an issue- or pull-request-backed entry is **`Status`-writable and
body-unwritable**, not wholly unwritable.

The content-type refusal SHALL therefore fire **iff the operation plans a row on the title or the body
carrier**, and SHALL NOT be widened to refuse an operation whose only planned row is the `status` commit.
Any artifact wording that declares such an entry categorically not writer-eligible SHALL be narrowed to
this carrier scope.

The four consequences SHALL be recorded rather than left to inference: the editing command's **pure status
transitions still work** on such an entry; its `title`, `description` and `notes` edits **refuse**; **every
settling edit refuses**, the mandatory `runBaseline` clear being a body row; and the runner **never takes**
such an entry, its take writing `runBaseline` together with `status`.

The refusal SHALL name the **content type**, the **carrier**, the **entry fields riding it** and the
**missing in-board mutation**, and SHALL offer **no workaround ptp performs**.

Writing an issue's or a pull request's body **outside the board** SHALL be recorded as **considered and
rejected** rather than as an oversight: it writes a real repository artifact, which is the blast radius the
write contract's own premise flags, and it requires repository coordinates the board read does not publish.
**No backlog write SHALL reach a repository issue or pull request.**

#### Scenario: An issue-backed entry keeps its status writes

- **WHEN** a status transition is requested against an issue-backed entry and the operation plans no title
  or body row
- **THEN** the commit is dispatched normally and no content-type refusal fires

#### Scenario: An issue-backed entry refuses a body write and names what is missing

- **WHEN** an edit plans a `notes` change against a pull-request-backed entry
- **THEN** the operation refuses, naming the content type, the body carrier, the entry fields riding it and
  the missing in-board mutation, offering no workaround ptp performs and writing nothing outside the board

#### Scenario: The write surface is published per content type

- **WHEN** the board contract is read
- **THEN** it carries a table naming, per content type, the in-board title/body path or its absence and the
  `Status` path, and states that an issue- or pull-request-backed entry is `Status`-writable and
  body-unwritable

### Requirement: The board write path is documented with its transport prerequisites

The plugin's user-facing documentation SHALL state the backlog board's **write surface** plainly: that the
board is written through the transport the transport contract names; that **creation** and **title/body
updates** work on **draft-backed** entries; and that an **issue- or pull-request-backed** entry is
**`Status`-writable only**, its body having no in-board write path.

The documentation SHALL state the **authorization prerequisite** in user terms — that reading the board
and writing it require different granted scopes, and that the write scope is the stronger of the two — and
SHALL state that **ptp never performs the credential refresh**, obtaining the scope being a user action.

The documentation SHALL NOT restate the preflight, the write sequence, the write journal, or any refusal's
full text, and SHALL NOT spell any transport tool literal.

#### Scenario: A user learns the write surface without reading a skill

- **WHEN** a user reads the plugin's backlog documentation
- **THEN** it states that creation and title/body updates work on draft-backed entries, that an issue- or
  pull-request-backed entry is `Status`-writable only, that reading and writing need different granted
  scopes, and that ptp never performs the credential refresh
