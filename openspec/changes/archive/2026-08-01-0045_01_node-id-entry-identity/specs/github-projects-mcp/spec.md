# github-projects-mcp — delta for 0045_01_node-id-entry-identity

`archiveReachable` was justified by id-collision risk under `max + 1` allocation. Allocation no longer
exists, so the fact's **reason for existing** and its **fail-closed asymmetry** are re-grounded on the
ready set's head. Nothing about how the fact is established, its three values, its verbatim spellings, or
its no-effect-on-the-verdict rule changes.

## MODIFIED Requirements

### Requirement: The preflight establishes whether the transport can see archived board items

The preflight SHALL establish, once per invocation and as a property of the **resolved transport and its
tool set**, whether the item-listing tool can return **archived** board items, and SHALL publish that fact
in its record under the field name **`archiveReachable`** as exactly one of three literal values:
**`true`** (reachable), **`false`** (not reachable), or **`"unknown"`** (not established). The field name
and the three literals SHALL be used verbatim by every consumer, exactly as the required tool set's
spellings and the `mcpServerInvalid` name are — this field being the seam the backlog read path reads, a
consumer that guesses either the name or the value domain reads nothing. The three prose labels below name
the three literals and SHALL NOT be substituted for them in the record. The fact SHALL be established
alongside the verdict — never as a per-call check, never re-derived by a consumer, and never omitted.

The fact SHALL be established from the resolved item-listing tool's **fetched schema** and SHALL NOT be
established from any result set. It SHALL be reported as **reachable** only where that schema exposes an
explicit affordance for including archived items — an include-archived parameter, filter, or equivalent
documented input. It SHALL be reported as **not reachable** where the item-listing tool resolved and its
fetched schema exposes no such affordance, which is the expected case for a GitHub Projects v2 transport,
whose item-listing surface returns only non-archived items and offers no include-archived filter on the
listing itself. It SHALL be reported as **not established** wherever nothing was established — the
item-listing tool is not present, the lookup never resolved, or the tool's presence was established only
by the visible inventory's loaded entries with no schema inspected.

The reason the fact exists SHALL be stated over the backlog's **ready set**, not over identifier
allocation, which no longer exists: the ready set is the `pending` entries in the backlog's canonical
order and a runner consumes its **head**, so an item-listing surface that silently omits archived items
can hide an entry that belongs at that head and cause the runner to take the **wrong epic**.

The fact SHALL fail closed: absent positive schema evidence it SHALL NOT be reported as reachable, because
being wrong toward not-reachable withholds the **ready set** and is repaired by one correction to this
contract the moment the affordance is confirmed, while being wrong toward reachable causes the backlog
runner to **execute the wrong epic**, discovered late. No artifact SHALL justify this field by identifier
collision or by a partial identifier space.

A consumer SHALL NOT infer archive reachability from how many archived items a call returned, a complete
listing of a board holding no archived items being indistinguishable from an archive-limited listing.
Consumers SHALL treat **not reachable** and **not established** identically — as archived items not being
reachable — the two being distinguished only so the reported reason is honest, and SHALL treat only
**reachable** as establishing full scope.

This fact SHALL NOT change the verdict, SHALL NOT add a verdict to the closed set of three, and SHALL NOT
add a label to the STOP message's invariant seven-label set: a transport that cannot see archived items is
still `ready` when all eight required tools are callable.

#### Scenario: The item-listing tool's schema exposes an include-archived affordance

- **WHEN** the item-listing tool resolves and its **fetched schema** exposes an explicit affordance for
  including archived items — an include-archived parameter, filter, or equivalent documented input
- **THEN** the record publishes archive reachability as **reachable**, this being the only route to that
  value, the verdict is unaffected, and a consumer that must see every entry treats the scope as full

#### Scenario: The item-listing tool offers no way to include archived items

- **WHEN** the item-listing tool resolves and its fetched schema exposes no include-archived affordance
- **THEN** the record publishes archive reachability as **not reachable**, the verdict is unaffected, and
  a consumer that must see every entry withholds the ready set

#### Scenario: The fact is justified by the ready set's head, not by identifier collision

- **WHEN** the shipped transport contract's justification for this field is inspected
- **THEN** it names the ready set's head and the risk of running the wrong epic, and it names no
  identifier allocation, no `max + 1` rule, and no identifier collision

#### Scenario: The tool resolved only from the loaded inventory, so no schema was inspected

- **WHEN** the item-listing tool is counted present solely because it appears in the session's visible
  inventory as a loaded tool, with no schema fetched to inspect
- **THEN** the record publishes archive reachability as **not established** rather than as reachable

#### Scenario: A consumer tries to infer reachability from an empty archived set

- **WHEN** a listing call returns no archived items at all
- **THEN** that result establishes nothing about archive reachability, the consumer reads the record's
  published fact instead, and it does not upgrade the fact to reachable
