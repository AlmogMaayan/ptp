## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: The draft-issue content id is a dispatch coordinate and never an identity

**Reason**: Its subject is narrower than the write path it governs. It names **the draft-issue content
id** specifically, and it requires the compose read to return the carrier contents and the coordinate for
a **draft-backed** item only, on the stated ground that "a non-draft-backed item SHALL be refused on the
content type before anything is composed". Both the narrowing and its ground are falsified by this change:
every content type now has a payload route, addressed by **its own** content node id, and the content type
now **selects** that route rather than deciding a refusal. Replaced by *The content node id is a dispatch
coordinate and never an identity*, which keeps every surviving clause — the identity separation, the
hint-versus-authoritative rule, the immediately-before-dispatch placement, the not-a-third-check claim and
the inherited failure path — verbatim in substance.

## ADDED Requirements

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
