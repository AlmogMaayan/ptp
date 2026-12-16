## ADDED Requirements

### Requirement: Each write stage names one concrete transport invocation

Every stage of the ordered write sequence SHALL name **one concrete transport invocation** with its
required arguments, so that no stage is described only in the abstract and no implementer has a gap to
improvise into.

The bindings SHALL be: the **existence** stage creates a draft item carrying its composed **title and
body** in **one** call, addressed by project number and owner and returning the created item's node id in
a machine-readable form; the **payload** stage's title and body carriers are written by **one** item-edit
call taking the item's draft-issue content id together with both the title and the body; and the
**commit** stage writes the `Status` field by an item-edit call taking the **item node id**, the
**project node id**, the **`Status` field id** and the **selected option's id**.

The stage set SHALL be unchanged — three stages, `status` last, the identity stage still deleted, the
same disjointness claim, and the same coverage of every mapped field with a writable carrier exactly once
per operation kind. **Only the dispatch mechanics are bound.**

The payload stage SHALL have **no carrier other than the item's title and body** in this version, the
field mapping placing every non-`status` field on one of the two, and the artifacts SHALL say so rather
than leaving an apparently open slot. No board custom field SHALL be added to make one.

The transport's own requirement that a created item carry a **non-empty title** SHALL be recorded as
agreeing with the schema's non-empty `title`, and SHALL therefore add **no** new refusal.

The transport's invocation mechanics — argument construction, exit-code classification, output parsing
and the stderr surface — SHALL be cited from the transport contract and SHALL NOT be restated here.

The existing rule that an **empty value is written as a field-value clear, never as an empty string**
SHALL be **scoped by carrier** rather than left to contradict the mapping. On a **board-field** carrier it
SHALL survive unchanged, and SHALL presently be **vacuous**, the one such carrier being `Status`, which is
never written empty — so **no field-value clear SHALL be dispatched in this version**. On the **body**
carrier a clear SHALL be the metadata key **emitted with its empty value inside the composed body**,
dispatched through the joint title/body write like any other body row, its representation being the field
mapping's and cited rather than restated. The distinction SHALL be justified from the transport: the
clear flag is evaluated **before** the title/body route, so a clear invocation never reaches the
draft-content mutation at all.

#### Scenario: A creation is two dispatches with the payload carried by the first

- **WHEN** the creating writer creates an entry
- **THEN** the create call carries the composed title and body together, the commit call writes `Status`,
  the operation is two dispatches, no identifier is written, and the payload stage plans no further
  carrier write

#### Scenario: Each stage is inspectable as a concrete invocation

- **WHEN** the shipped write contract is read
- **THEN** each of the three stages names one concrete invocation with its required arguments, and the
  payload stage states that it has no carrier beyond the item's title and body in this version

#### Scenario: The mandatory runBaseline clear is a body row, not a field-value clear

- **WHEN** a settling edit or the resume write clears `runBaseline` on a draft-backed entry
- **THEN** the clear is emitted as the metadata key's empty value inside the composed body and dispatched
  through the joint title/body write, no field-value-clear invocation is issued, and the `Status` commit
  that follows is unaffected

### Requirement: The title and body carriers are dispatched together

The item's **title** carrier and its **body** carrier SHALL be **dispatched together** on this transport —
in the existence stage and in the payload stage alike — because the transport writes both in a single
mutation and, when given only one of them, **fetches and re-sends the other from its own read**.

The carrier table SHALL be **unchanged**: title and body remain **two carriers**. Only their dispatch is
joint, generalizing to the payload stage the rule the contract already states of the existence stage —
that the create call is one carrier write of two carriers.

**Both values SHALL always be sent** when the joint dispatch occurs, even where only one carrier has a
planned row. Omitting one would hand that carrier's value to the transport's own read, writing a body the
operation never composed over a body a concurrent edit may have changed. The value sent for a carrier with
no planned row SHALL be the one composed from the **fresh read of that carrier**, which this requirement
therefore makes **load-bearing rather than prudent**.

The **skip rule** SHALL take the joint dispatch as its unit: the dispatch SHALL be omitted only where
**every** planned row on **both** carriers is `skipped-identical`. A row whose own value already matched
SHALL still be `skipped-identical` even where the joint dispatch went out for a sibling row on the other
carrier.

**Halt propagation** SHALL cover both carriers. A pre-write-check halt on any planned row of the joint
dispatch SHALL mark every other non-`skipped-identical` row of **both** carriers `not-dispatched`, nothing
having been sent; a dispatched-then-failed or dispatched-then-ambiguous joint write SHALL be shared by
every planned row of **both** carriers, they having been sent. The two rules SHALL remain **disjoint**, so
every planned row still carries exactly one outcome.

The **mixed-verification** rule SHALL be unchanged and SHALL apply to the joint dispatch: where the
verification read finds some of its planned fields at their intended values and others not, **every**
planned row of the dispatch is settled `unresolved` together, the operation halts, and the report names
the mixed observation field by field. Settling matching rows `landed` and the rest `failed` SHALL remain
forbidden.

#### Scenario: A title-only edit still writes the composed body

- **WHEN** an edit plans a row on the title carrier and none on the body carrier, against a draft-backed
  entry
- **THEN** one dispatch sends both the new title and the body composed from the fresh read of the body
  carrier, the body's carried-through constituents are preserved verbatim, and the journal carries one
  planned row for `title` on that dispatch

#### Scenario: The joint dispatch is skipped only when both carriers already match

- **WHEN** every planned row on the title carrier and on the body carrier is `skipped-identical`
- **THEN** no title/body dispatch occurs at all, and each such row is reported as `skipped-identical` and
  never as `landed`

### Requirement: The draft-issue content id is a dispatch coordinate and never an identity

The **draft-issue content id** SHALL be treated as a **dispatch coordinate** and SHALL NEVER be treated as
an entry's identity. It is the identifier the transport's title/body route requires, distinct from the
item node id by an explicit prefix the transport enforces.

It SHALL NOT enter the entry model, SHALL NOT enter any command's argument grammar, and SHALL NOT appear
in any report as an entry's identifier. Every report SHALL continue to name an entry by its **item node
id** and title, and the entry `id` SHALL remain the item node id.

The coordinate SHALL be obtained from the **fresh read of the carrier** the contract already requires
immediately before composing a carrier write, so that no additional read and no additional handle is
introduced. That read SHALL return the item's **content type** for **every** content type, and — for a
**draft-backed** item — its current title and body and the content id. A non-draft-backed item SHALL be
refused on the content type **before** anything is composed, so it requires neither the coordinate nor the
carrier contents and the read is not obliged to return them.

The coordinate SHALL NOT be taken from the pre-dispatch snapshot, a snapshot-era coordinate being stale
exactly where staleness is destructive. Where the read path publishes such a coordinate it MAY be consumed
as a **hint**, and the fresh read SHALL remain authoritative.

That same read's **content type** SHALL be the input to the per-content-type refusal, evaluated
**immediately before dispatch**, so that an item converted from a draft to an issue after the snapshot is
caught with nothing dispatched on that carrier.

The read SHALL remain **not a third check**: nothing is compared against it and it grants no decision, so
no difference can halt on it. Its existing failure path SHALL be inherited unchanged — a compose read that
cannot be completed halts before that carrier's dispatch, every non-`skipped-identical` row of the
dispatch is `not-dispatched`, the report names the carrier rather than a difference, and the verdict is
`refused` where nothing had been dispatched and `uncommitted-partial` otherwise.

#### Scenario: A card converted to an issue mid-operation is caught before dispatch

- **WHEN** the pre-dispatch snapshot saw a draft-backed entry, the compose read reports a non-draft
  content type, and the operation plans a body row
- **THEN** the operation refuses on the content-type ground with nothing dispatched on that carrier, and
  the refusal names the content type rather than a stale coordinate

#### Scenario: No report names the dispatch coordinate as an identity

- **WHEN** any write report, refusal, or command argument grammar is inspected
- **THEN** entries are identified by item node id and title only, and the draft-issue content id appears
  nowhere as an identifier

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

These obligations SHALL bind the **existence** stage's body and the **payload** stage's body
**identically**. The concrete quoting realization SHALL be the transport contract's, cited and not
restated; where that contract offers a dispatch that does not pass through a shell, it supersedes the
realization while these obligations still bind.

**No composed body SHALL be written to a file as an intermediate step**, which would create an on-disk
artifact indistinguishable in kind from the second store the backlog contract forbids absolutely.

#### Scenario: A body containing a fenced JSON block survives unaltered

- **WHEN** an entry's composed body contains a fenced JSON block, backticks and `$` characters
- **THEN** the dispatched body is byte-identical to the composed value except for trailing newlines, no
  expansion has been applied to any byte, and the next read parses the sentinel block successfully

#### Scenario: A delimiter collision refuses rather than truncating

- **WHEN** the composed body contains a line equal to the chosen delimiter
- **THEN** the operation refuses before dispatching, names the collision, and writes nothing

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
