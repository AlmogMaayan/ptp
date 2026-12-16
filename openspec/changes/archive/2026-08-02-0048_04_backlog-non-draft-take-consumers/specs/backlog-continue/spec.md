# backlog-continue — delta for 0048_04_backlog-non-draft-take-consumers

The resume write's content-type refusal lapses for the same reason the runner's does:
`0048_03_backlog-write-non-draft-body` routes Issue- and PR-backed title/body writes through a
**content-mutation route**, so no resume target's content type leaves the body without an update path.

**Why REMOVED + ADDED rather than MODIFIED.** OpenSpec matches a MODIFIED block by its **header**, and this
header — *The resume write names its transport dispatches **and refuses an unwritable body per entry*** —
binds a **surviving** obligation to a **lapsed** one. Keeping it would promise a refusal the command no
longer performs; editing only the body cannot repair a header. The same reasoning `0045_01` recorded when
it split identity requirements applies unchanged. The dispatch half is carried forward **in substance,
word for word** in the ADDED requirement below; only the refusal half is dropped.

**Nothing else in this capability moves.** The command's three ordered preconditions, its target-selection
rules, its bare/issue-text split, its branch-safety posture, its single refusal contract and its four
terminal report shapes are all unchanged and are not restated here.

## REMOVED Requirements

### Requirement: The resume write names its transport dispatches and refuses an unwritable body per entry

**Reason**: Half of what the header promises no longer exists. The requirement's second half is keyed on a
resume target whose content type offers **no in-board path to update the body** — refusing the resume write
before dispatch, naming the content type, the body carrier and the missing in-board mutation inside the
command's single refusal contract. After `0048_03_backlog-write-non-draft-body`, each of the three content
types a board item can carry has that path, so the condition never holds, and the header itself asserts a
per-entry refusal the command does not perform. Its issue-backed-refusal scenario goes with it.

**Migration**: Replaced by *The resume write names its transport dispatches* below, which carries every
surviving obligation forward unchanged in substance: the `runBaseline` clear as the **joint title/body
dispatch** the write contract defines — whether the title is sent alongside the body being that
contract's own per-content-type rule, cited and not restated here; the `done` transition as the
**field-value commit** that follows it, on the same content-type-agnostic route on all three content
types; the write group remaining **one** group with the clear as a payload row and `done` as the commit,
touching no other entry; the existing `changeEpics` retention discharged by **planning no row at all**;
the prohibition on a second write shape entering the contract; and the untouched **issue-text flow**,
which performs no board write. The requirement that the command carry **exactly one refusal contract** is
stated elsewhere in the `backlog-github-projects` capability and is neither weakened nor restated here.

## ADDED Requirements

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
