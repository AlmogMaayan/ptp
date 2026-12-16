# backlog-github-projects — delta for `0047_03_backlog-read-path-transport-fit`

The board-shaped half: the handle table's two identifiers, the permanence of degraded scope on a
transport with no include-archived input, and the two project values the transport does not return.

**Scope note.** The `archiveReachable` **determination rule** lives in the transport capability and is
**applied** here, not amended: a transport whose item-listing method exposes no documented
include-archived input already resolves `false` under the rule as written. No requirement of the
`github-projects-mcp` capability is touched by this change.

## ADDED Requirements

### Requirement: A project value the resolved transport does not return renders `unavailable` and is never composed

A **successful** project read SHALL NOT be treated as a promise that every value the header renders came
back. Where the resolved transport's project payload does not carry a value the view renders, that value
SHALL render `unavailable` on **every** path — the successful read included — and the view SHALL state
that the transport does not return it.

This SHALL stand alongside, and SHALL NOT replace, the existing rule that the project title and URL
render `unavailable` on a path that never retrieved the project. The two are different causes with the
same rendering, and neither SHALL be described as the other.

The project **URL** SHALL NOT be composed from the owner, the owner type, and the project number, or
from any other combination of resolved values, where the payload does not carry it. A composed
identifier that is wrong points a user at a different board, and nothing in ptp follows the link, so the
value is decorative while the failure is not. Rendering it `unavailable` SHALL satisfy the
always-show-the-store-identity rule; composing or omitting it SHALL NOT.

#### Scenario: A successful read still renders an uncarried value unavailable

- **WHEN** the project is retrieved successfully and its payload carries no URL
- **THEN** the header renders the owner, the project number and the project title, renders the URL as
  `unavailable`, and states that the resolved transport does not return it

#### Scenario: The URL is never composed

- **WHEN** the owner, the owner type and the project number are all resolved and the payload carries no
  URL
- **THEN** the view does not construct a URL from them and does not omit the field

### Requirement: The version marker's readme limb is inert where the transport returns no project README

The readme limb of the version marker's precedence rule SHALL be **inert** where the resolved
transport's project payload does not carry the project's readme, and the short-description limb SHALL
decide alone.

Every **refusing** direction of the version gate SHALL survive unchanged: a marker parsing to an integer
greater than the supported version SHALL still be `unsupported-version` and fatal, and a present marker
that is non-integer, empty, or less than one SHALL still be `malformed-file` and fatal, both being found
in the short description. Only the **fallback** SHALL be lost, and it could only ever have promoted an
absent marker to a present one.

An unreachable readme SHALL **NOT** be fatal and SHALL NOT be a problem code. Treating it as fatal would
make every board on such a transport unviewable, which is the outcome the absent-marker row's own
reasoning already rejects, and it would do so for a condition no user can repair.

The rendered version SHALL state the limitation rather than assert a check that did not happen: it SHALL
say that no marker was found in the board's short description **and** that the project README is not
reachable through the resolved transport. It SHALL NOT render a bare `1`, and SHALL NOT render wording
that asserts the README was consulted and found to carry no candidate.

Any other description-like field the project payload carries SHALL NOT be substituted as the readme
source, and the fallback SHALL NOT be re-pointed at one. It is not the readme; re-pointing would invent a
marker location and silently change which string a user must edit to set the marker.

#### Scenario: The assumed version says why

- **WHEN** the project's short description carries no marker candidate and the transport returns no
  README
- **THEN** the version renders as assumed `1`, states that no marker was found in the short description,
  states that the README is not reachable through the resolved transport, and is not rendered as a bare
  `1`

#### Scenario: A high marker in the short description still refuses

- **WHEN** the project's short description carries a marker parsing to an integer greater than the
  supported version and the transport returns no README
- **THEN** the read refuses with `unsupported-version`, naming the found version and the supported one

## MODIFIED Requirements

### Requirement: The read returns the document and the board handles as separate results

A read that produces a document SHALL return, alongside it, a **handle table keyed by the board item's
node id**, carrying for each entry the item identifier, the content type, and whether the item is
archived. It SHALL NOT carry a `Backlog ID` value, that field no longer being read.

Each cell SHALL be bound to the transport's item payload: the **key** to the payload's **node id**, which
is also the entry's `id`; the **item identifier** to the payload's **numeric item identifier**; the
**content type** to the payload's content type; and **archived** to the payload carrying a non-empty
archived stamp.

**The item identifier SHALL be required rather than decorative.** Where the transport's item-scoped
methods take a numeric item identifier, that value is the **only** route from an entry's `id` to a
callable address, which makes this table a **required input to every write** and not a convenience. The
node id SHALL remain the entry's **identity** and the value rendered verbatim; the numeric identifier
SHALL be the **address**; and neither SHALL be substituted for the other in either direction.

An item payload carrying **neither** identifier, or **only** the numeric one, SHALL NOT yield an entry
and SHALL be reported as `unparseable-file`, fatal, per the entry-identifier requirement.

Where archived items are not reachable, the archived cell SHALL be uniformly false because no archived
item is returned to carry the stamp. That uniformity SHALL be understood as **consistent** and SHALL NOT
be reported, rendered, or relied on as evidence that the board holds no archived items.

The handles SHALL be kept **outside** the entry objects, so the entry model gains no store-specific
field.

The table SHALL be keyed by node id, which is also the entry's `id`, so the key is the entry's own
identifier and the justification is trivially true: every entry has exactly one, no two entries share one,
and no derived second lookup SHALL be defined.

#### Scenario: Every entry has exactly one handle

- **WHEN** a read produces a document over a board carrying several items
- **THEN** the handle table carries one row per entry, keyed by that entry's own node id, and no entry
  lacks a handle and no two entries share one

#### Scenario: The handle carries both identifiers in distinct roles

- **WHEN** a read produces a document from item payloads carrying both a node id and a numeric item
  identifier
- **THEN** each row is keyed by the node id, carries the numeric identifier as the item identifier, and
  neither value is rendered or stored in place of the other

#### Scenario: An empty archived list is not a claim

- **WHEN** archived items are not reachable and a read produces a document
- **THEN** no entry is reported as archived, and the view does not state that the board holds no
  archived entries

### Requirement: Unreachable archived items degrade scope without manufacturing defects

A transport that can enumerate board items but cannot return **archived** ones SHALL be a **transport capability limit and not a document defect**.
It SHALL raise no problem code, and the read SHALL still proceed.

Exactly **one** thing SHALL be withheld: the **ready set**, because an incomplete set of `ready` entries
can put the wrong entry at the **head** of the canonical order and the head is exactly what a runner
consumes. The view SHALL state that it is withheld and why. Nothing else SHALL be withheld, no id
allocation existing to withhold.

Everything else SHALL still be reported, on the criterion of **soundness over a subset**: each surviving
problem code SHALL only ever be *missed* when an entry is unreturnable, never manufactured. The residual
SHALL be stated rather than hidden — an archived entry is not seen at all, and its only consequence is on
the order, which the withheld ready set already bounds.

Degraded scope SHALL **not** make the store writer-ineligible, raising no problem code. What it
establishes SHALL be narrower: a writer that consumes the ready set cannot proceed.

Archive reachability SHALL be read from the capability preflight's record and SHALL **never** be inferred
from the result set, a complete fetch of a board with no archived cards being indistinguishable from an
archive-limited fetch. Only **reachable** SHALL establish full scope; **not reachable** and **not
established** SHALL be treated identically and both SHALL degrade, the two being distinguished only so the
reported reason is honest. Where the record publishes no such fact, the read SHALL degrade rather than
claim a scope it cannot establish.

**A general-purpose filter input on the item-listing method SHALL NOT be read as an include-archived
affordance.** A filter narrows a result set where an include-archived input widens it; a free-text filter
whose accepted qualifiers the fetched schema does not enumerate documents no such qualifier; and the
affordance SHALL NOT be established by **trying** one, a board with no archived cards returning exactly
what an archive-limited transport returns.

**Where the resolved transport exposes no such affordance the degraded state SHALL be reported as
standing rather than occasional.** Under it the ready set is withheld on **every** invocation, and a
consumer of the ready set — the backlog runner above all — can never proceed. The view SHALL state this
plainly rather than leaving it to be discovered across repeated invocations, and SHALL name the
transport-side condition that would lift it.

**The repair SHALL be a transport property rather than a contract edit.** The fact being derived from the
resolved tool's fetched schema, a transport that documents an include-archived input SHALL report
reachable and the ready set SHALL return with no rule of this capability changed.

#### Scenario: Degraded scope withholds the ready set alone

- **WHEN** the preflight record reports archived items as not reachable and `/ptp:backlog` runs
- **THEN** the entries render, no problem code is raised, the ready set is withheld with the reason named
  in the scope note, and no other value is withheld

#### Scenario: A filter input does not establish reachability

- **WHEN** the resolved item-listing method's fetched schema exposes a free-text filter input and no
  documented include-archived input
- **THEN** archive reachability is not established, the read degrades, and no call is made to test
  whether some filter expression would return archived items

#### Scenario: A standing degraded state is reported as standing

- **WHEN** the resolved transport exposes no include-archived affordance and `/ptp:backlog` runs
- **THEN** the scope note states that the ready set is withheld on every invocation, that the backlog
  runner therefore cannot start, and what would lift the condition

#### Scenario: The id-allocating refusal is gone

- **WHEN** `/ptp:backlog-add` runs under degraded scope
- **THEN** it proceeds and creates the entry, allocating nothing, and does not refuse on archived
  unreachability
