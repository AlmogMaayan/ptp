# github-projects-gh — archive reachability corrected upward

## MODIFIED Requirements

### Requirement: The preflight establishes whether the transport can see archived board items

The preflight SHALL establish, once per invocation and as a property of the **resolved transport**,
whether the item-listing surface can return **archived** board items, and SHALL publish that fact in its
record under the field name **`archiveReachable`** as exactly one of three literal values: **`true`**
(reachable), **`false`** (not reachable), or **`"unknown"`** (not established). The field name and the
three literals SHALL be used verbatim by every consumer, this field being the seam the backlog read path
reads.

The fact SHALL be established from the **documented inputs of the call surface this contract admits**,
which includes the CLI's own GraphQL passthrough — the same binary, the same authentication, and the same
scope as every other call — and SHALL NOT be established from any result set. Because that surface is
admitted, the fact SHALL be **determinate wherever the board-reachability stage was reached and passed**,
and `"unknown"` SHALL be reachable **only** where that stage was not reached or did not pass.

**The established value SHALL be `true`.** This is the upward correction the transport contract reserved
to this slice, and it SHALL be made on positive schema evidence only: the item-connection surface accepts
a documented archived-state selector whose value domain explicitly includes archived items, and the
archived tier is therefore addressable by an admitted call rather than inferred. The correction SHALL be
an edit to the transport contract's **single** archive-reachability binding point, together with its
evidence, and SHALL NOT be made by editing any consumer. The contract SHALL continue to bind the
established value in exactly one place, so a future transport whose surface lacks that selector is
corrected back downward at the same one place.

Because the established value is now `true`, the read path SHALL actually issue a call that returns the
archived tier **whole** — carrying each archived item's identity, its board stamps, its archive flag, its
content, and its status field value — rather than a call that establishes reachability while returning
archived entries too incomplete to place in the canonical order. A binding of `true` served by a partial
archived read SHALL be treated as a contract violation, because it lifts the withholding condition
without supplying the entries that withholding protected.

**"Whole" SHALL be read as a property of the call's own selection set, not as a runtime guarantee about
every item.** What the schema evidence establishes, and all it needs to establish, is that a call the
contract admits can *ask for* the archived tier with its identity, stamps, archive flag, content, and
status; a read path that asks for less violates this requirement. Whether a *particular* item's content
comes back is a separate question with its own binding elsewhere — an item returned with no interpretable
content is fatal regardless of whether it is archived — and it SHALL NOT be treated as evidence about
archive reachability in either direction, which is the same never-infer-from-a-result-set prohibition
below.

Three absolutes SHALL bind, unchanged. The fact SHALL NOT be inferred from how many archived items a call
returned, a complete listing of a board holding no archived items being indistinguishable from an
archive-limited listing. The fact SHALL **fail closed**: absent positive schema evidence it SHALL NOT be
reported as reachable, because being wrong toward not-reachable withholds the ready set and is repaired by
one correction, while being wrong toward reachable causes the backlog runner to execute the **wrong
epic**, discovered late. The fact SHALL NOT change the verdict, SHALL NOT add a verdict to the closed set
of three, and SHALL NOT add a label to the STOP message's invariant label set.

Consumers SHALL treat **not reachable** and **not established** identically — as archived items not being
reachable — the two being distinguished only so the reported reason is honest, and SHALL treat only
**reachable** as establishing full scope. The degraded-scope machinery SHALL be retained rather than
deleted, archive reachability being a per-transport fact rather than a constant.

#### Scenario: The board stage passed, so the fact is determinate

- **WHEN** the preflight reaches and passes the board-reachability stage
- **THEN** the record publishes archive reachability as `true` or `false` and never as `"unknown"`

#### Scenario: The board stage was never reached

- **WHEN** the preflight stops at the binary, authentication, or scope stage
- **THEN** the record publishes archive reachability as `"unknown"`, that being the only route to that
  value

#### Scenario: A consumer tries to infer reachability from an empty archived set

- **WHEN** a listing call returns no archived items at all
- **THEN** that result establishes nothing about archive reachability, the consumer reads the record's
  published fact instead, and it does not upgrade the fact to reachable

#### Scenario: The established value has exactly one correction point

- **WHEN** the transport contract's archive-reachability section is inspected
- **THEN** the established value appears in exactly one place together with its evidence, reads `true`,
  and cites the schema evidence that justified correcting it upward

#### Scenario: The board stage passed and the archived tier is addressable

- **WHEN** the preflight reaches and passes the board-reachability stage against this transport
- **THEN** the record publishes archive reachability as `true`, the backlog read's degraded scope is not
  entered on that ground, and the ready set is not withheld for store-shaped reasons

#### Scenario: A binding of reachable is served by a partial archived read

- **WHEN** the contract binds archive reachability `true` but the read returns archived items without
  their stamps, content, or status field value
- **THEN** that is a contract violation, because the withholding condition was lifted without supplying
  the entries whose absence the withholding protected
