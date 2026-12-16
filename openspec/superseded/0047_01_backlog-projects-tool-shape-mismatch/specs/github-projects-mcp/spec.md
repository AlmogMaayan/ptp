# github-projects-mcp — spec delta for 0047_01

## ADDED Requirements

### Requirement: Board calls dispatch through a carrier tool and a method argument

Every call that reaches a GitHub Projects board SHALL be composed as a **carrier tool name plus a
`method` argument**: the tool name SHALL be `namespace + carrierBareName`, taken from the preflight
record's namespace, and the required verb SHALL be passed as the `method` argument.

No consumer SHALL name a required verb as a tool. Composing `namespace + "list_project_items"`, or any
other required verb, as a tool name SHALL be prohibited, because it names nothing the transport exposes.

This dispatch rule SHALL bind **documentation as well as skills and commands**, exactly as the
literal-namespace containment rule does: the project README and every sibling skill SHALL present the
required verbs as **methods** and SHALL NOT present any of them as a tool name.

#### Scenario: A consumer composes a board call

- **WHEN** a consumer needs to enumerate the board's items
- **THEN** it composes the tool name from the record's namespace plus the carrier `projects_list`, and
  passes `list_project_items` as the `method` argument, rather than composing a tool name ending in
  `list_project_items`

#### Scenario: Documentation describes the required verbs

- **WHEN** the project README or a sibling skill names a required verb
- **THEN** it presents that verb as a method dispatched through a carrier tool, and does not present it
  as the name of a tool

## MODIFIED Requirements

### Requirement: The required Projects tool set is a closed, two-tier, verbatim list

The Projects transport a GitHub-backed backlog requires SHALL be exactly **three carrier tools** and
exactly **eight required methods** those carriers dispatch, in two tiers.

The three carrier tools, in canonical probe order, SHALL be:

- `projects_list` — read tier — dispatching `list_projects`, `list_project_fields`, `list_project_items`.
- `projects_get` — read tier — dispatching `get_project`, `get_project_item`.
- `projects_write` — write tier — dispatching `add_project_item`, `update_project_item`,
  `delete_project_item`.

The eight required methods SHALL be exactly these bare names, and this SHALL be their canonical order,
used by every missing list and every missing-tool message line:

- **Read tier (5):** `list_projects`, `get_project`, `list_project_fields`, `list_project_items`,
  `get_project_item`.
- **Write tier (3):** `add_project_item`, `update_project_item`, `delete_project_item`.

Both vocabularies — the three carrier names and the eight method names — SHALL be used verbatim by every
consumer. The system SHALL NOT define an alias table, SHALL NOT accept a fuzzy or suffix near-match for a
required carrier name or a required method name, and SHALL NOT treat any other tool or method as an
equivalent substitute. Adding to or renaming an entry in either vocabulary SHALL be a change to these one
or two tables rather than a per-consumer accommodation.

**The required-method check SHALL be containment, not equality.** A carrier's schema MAY enumerate methods
beyond the required ones, and such extra methods SHALL be neither required, nor prohibited, nor used. The
presence of an unrequired method in a carrier's enumeration SHALL NOT be treated as a violation of the
closed-set discipline, which governs what the system requires and never what the server may additionally
offer.

The read tier SHALL gate read operations and the read tier plus the write tier SHALL gate write
operations, so that a server able to read but not write is reported distinctly rather than as an
undifferentiated failure. **The tier gate SHALL be defined over methods, not over carriers**, the carrier
being only the address through which a method is reached, so that an upstream server which redistributed
methods among carriers would not invalidate the gate.

The contract SHALL record the live evidence its required set is derived from — the server image, its
launch configuration, the three carrier tools, and each carrier's enumerated methods — and SHALL NOT
carry a caveat claiming the required names are unverified against a live server. It SHALL nonetheless
state that recorded evidence grounds the **required** set only, and that the **present** set is
established per invocation from the schemas actually in hand.

#### Scenario: A server exposes a differently named carrier with the same purpose

- **WHEN** the resolved server exposes a tool that plausibly serves the purpose of a required carrier but
  is not spelled exactly as listed
- **THEN** the required carrier is counted as missing, no substitution is made, and the failure names the
  exact missing spelling

#### Scenario: A carrier enumerates methods beyond the required ones

- **WHEN** a resolved carrier's schema enumerates every required method for its tier **and** additional
  methods the backlog does not require
- **THEN** every required method it carries is counted present, the additional methods are ignored rather
  than treated as a mismatch, and the verdict is unaffected by their presence

#### Scenario: The contract's evidence replaces the unverified-spellings caveat

- **WHEN** the shipped transport contract's required-set section is inspected
- **THEN** it records the observed server image, its launch flags, the three carrier tools and their
  enumerated methods, and it carries no claim that the required names are unverified against a live
  server

### Requirement: A capability preflight verifies the tool set before any backlog operation

Before any backlog operation that reaches GitHub Projects runs, the system SHALL run a capability
preflight that resolves the server name, derives the namespace, probes for the **three required carrier
tools**, establishes which **required methods** those carriers enumerate, and computes one verdict from
the established methods. The preflight SHALL have no short-circuit branch: a server name SHALL always be
resolved, a namespace SHALL always be derived, and a carrier probe SHALL always run.

The obligation SHALL be scoped to operations that reach GitHub Projects, and SHALL NOT be read as
applying to backlog operations against the local `openspec/backlog.json` file. No such operation exists in
this change's own scope — nothing here reaches a board — so this requirement binds the read-path and
write-path slices when they land, and it SHALL NOT be read as contradicting the inertness requirement
below, under which every current `/ptp:backlog*` command continues to operate on the local file with no
preflight.

The verdict SHALL be exactly one of three: `unavailable` (at least one read-tier **method** not
established, including the case where none is), `read-only` (every read-tier method established and at
least one write-tier method not), or `ready` (all three carriers callable and all eight required methods
established). No verdict SHALL be defined for a system that does not use GitHub Projects, because no such
system exists, and no verdict SHALL be defined for a missing server name, because an unset server name is
a valid configuration naming the fixed official server.

**Carrier presence SHALL be the authority for the carrier, and the carrier's own enumeration SHALL be the
authority for its methods.** A required carrier SHALL be counted present when its full name is callable in
the session, established either by a tool-schema lookup or by the tool's appearance in the session's
visible tool inventory **as a loaded, directly callable tool** — presence SHALL NOT be defined as the
result of one lookup mechanism, so a carrier that is callable but not returned by that mechanism SHALL NOT
be counted missing.

**A required method SHALL be counted present only where a schema for its carrier is in hand and that
schema enumerates the method verbatim.** The schema MAY have come from the lookup or from a loaded
inventory entry; the rule SHALL be stated over a schema in hand rather than over one particular retrieval
mechanism. Where no schema for a carrier is in hand, or the schema in hand carries no method enumeration,
that carrier's required methods SHALL NOT be established. **Method presence SHALL NEVER be inferred from
the carrier's existence**, so a callable carrier whose enumeration was never read SHALL NOT produce
`ready`.

**A name alone SHALL NOT establish callability.** Where the visible inventory lists a carrier by name only
— as a deferred entry whose schema has not been fetched and which cannot be invoked until it is — that
listing SHALL NOT count the carrier as present and SHALL establish none of its methods. It SHALL be
treated as evidence that the carrier is advertised and as grounds to attempt a schema fetch; a successful
fetch SHALL then count as presence by the lookup route and its enumeration SHALL establish methods. A
lookup that errors or returns nothing interpretable SHALL be retried once and then fall back to the
inventory's loaded entries only. Where **neither** the retry **nor** that loaded-inventory fallback
establishes the required methods, the lookup failure SHALL NOT be resolved as `ready`: the verdict SHALL
fail closed toward `unavailable`. The fail-closed rule is scoped to that case precisely so it cannot
refuse a working configuration — where the loaded-inventory fallback **does** establish the carriers and
their schemas establish the full required method set, the verdict follows the established methods and
`ready` remains correct despite the lookup having failed. In particular, a failed lookup whose carrier
names appear in the inventory solely as deferred, unfetched entries establishes nothing callable and SHALL
resolve as `unavailable`, never as `ready`.

A lookup mechanism's own **result-count limit** SHALL NOT be read as carrier absence. **Every** lookup —
the initial probe and every subsequent re-request alike — SHALL select the carriers by their exact full
names and SHALL request at least as many results as the number of names in that same call, which is at
least three for the initial probe. That floor SHALL be stated as a property of the lookup **mechanism**
rather than of the number of names probed, so that it is not dropped merely because the current count
happens to fit under a mechanism's default limit. Where a lookup returns fewer results than names
requested, the shortfall SHALL be resolved **in this order** before any carrier is counted missing:
**first** by re-requesting, by exact name and under the same result-count floor, only the carriers not yet
returned; **then** by the visible inventory's loaded entries for whatever remains unresolved. A carrier
SHALL be counted missing only after both steps have been taken.

Where no required method resolves, the reported cause SHALL distinguish **why**. If the lookup itself never
resolved — it errored or returned nothing interpretable, its retry failed, and the inventory's loaded
entries established nothing, including the case where the names appear only as unfetched deferred
entries — the cause SHALL name the unresolved lookup, SHALL NOT describe the server, and no connectivity
listing SHALL be consulted; a server-shaped cause would be false there, since nothing was ever
successfully asked of the server. Only where the lookup **did** resolve and returned none of the required
carriers SHALL the cause describe the server.

Server connectivity SHALL NOT determine the verdict. A connectivity listing SHALL be consulted only when
no required method resolves **and the lookup resolved**, and only to sharpen the reported likely cause; its
unavailability, timeout, error, or the caller's inability to establish it as non-mutating SHALL degrade
that cause line rather than change the verdict or raise an error. A server reported as connected SHALL
NOT be treated as usable, and a server absent from a connectivity listing whose carriers are present SHALL
NOT be treated as unusable.

For the two partial-presence verdicts the connectivity listing SHALL NOT be consulted — the server's
presence is already established by the carriers that did resolve — and the cause SHALL instead be a fixed
string stating that the server exposes only part of the required set, or that it exposes all the read
methods while one or more required write methods are missing. That second cause SHALL NOT assert that the
server exposes **no** write methods, because the `read-only` verdict is reached whenever *at least one*
write-tier method is missing and the record's present list explicitly carries any write methods that did
resolve.

The preflight SHALL run **at most once per ptp invocation**, memoized in memory on the resolved server
name. Its result SHALL NOT be persisted — not to any cache file and not into any store — so that no
verdict can outlive the MCP configuration that produced it, and so that no read-only command becomes a
writer.

The preflight SHALL NOT be presented as liveness monitoring: a server failing mid-invocation SHALL
surface through the failing operation's own error path. The preflight SHALL NOT be presented as an
authorization guarantee: an enumerated write method SHALL NOT be described as a permitted call, an
enumerated method being an advertised method and never a guarantee that the call succeeds, and
token-scope failures SHALL remain runtime errors of the write path. The preflight SHALL NOT be presented
as a completeness check on the backlog configuration: a `ready` verdict SHALL be stated as meaning that
the three carriers are callable and the eight required methods are enumerated, and SHALL NOT be stated or
implied to mean that the backlog configuration is complete. The board-identity requirement SHALL remain
the separate completeness verdict of the configuration contract, and SHALL NOT be folded into this verdict
set.

#### Scenario: The resolved server is connected but exposes no Projects tools

- **WHEN** the resolved server is reported connected and exposes none of the three carrier tools
- **THEN** the verdict is `unavailable`, all eight required methods are reported missing, and the likely
  cause states that the server is connected but exposes no Projects tools

#### Scenario: A carrier is callable but its enumeration was never read

- **WHEN** all three carriers are established callable and no schema for one of them is in hand, so none
  of that carrier's methods is enumerated
- **THEN** that carrier's required methods are counted missing rather than assumed present, and the
  verdict is `unavailable` or `read-only` according to the tier those methods belong to, never `ready`

#### Scenario: A carrier is present but lacks a required method

- **WHEN** all three carriers resolve with schemas in hand, and `projects_write`'s enumeration omits
  `delete_project_item`
- **THEN** the verdict is `read-only`, `delete_project_item` is reported missing by name, and the record
  records `projects_write` as a present carrier, so the failure is distinguishable from the carrier being
  absent

#### Scenario: The server's carriers are present but it is absent from the connectivity listing

- **WHEN** all three carriers resolve under the derived namespace and enumerate all eight required
  methods, while the server name does not appear in the connectivity listing
- **THEN** the verdict is `ready`, because tool presence is the authority

#### Scenario: The tool-schema lookup fails but the carriers are loaded and callable in the session

- **WHEN** the tool-schema lookup for the three carrier names errors or returns nothing interpretable,
  while the session's visible tool inventory carries all three under the derived namespace **as loaded,
  directly callable tools** whose schemas are available
- **THEN** the lookup is retried once, the loaded inventory entries establish the carriers and their
  schemas establish the eight required methods, and the verdict is `ready` rather than a refusal of a
  working configuration

#### Scenario: The lookup fails and the carriers are visible only as unfetched deferred names

- **WHEN** the tool-schema lookup for the three carrier names errors or returns nothing interpretable,
  and those names appear in the session's visible inventory **only as deferred entries whose schemas were
  never fetched**, so none of them can be invoked
- **THEN** the verdict is `unavailable` rather than `ready`, because a name alone establishes neither
  callability nor any method, and the reported cause names the unresolved lookup

#### Scenario: The lookup returns fewer results than the names requested

- **WHEN** the single lookup for the three carrier names returns only some of them because the
  mechanism's result-count limit truncated the response, while the server exposes all three
- **THEN** the shortfall is not counted as absence: the names not yet returned are re-requested by exact
  name first under the same result-count floor, the visible inventory's loaded entries are consulted for
  anything still unresolved, and the verdict follows the established methods rather than a
  truncation-induced `read-only` or `unavailable`

#### Scenario: The board can be read but not written

- **WHEN** all five read-tier methods are established and at least one write-tier method is not
- **THEN** the verdict is `read-only`, the missing write methods are named, and the likely cause states
  that the server exposes the read methods while one or more required write methods are missing, without
  consulting any connectivity listing

#### Scenario: Some but not all write methods resolve

- **WHEN** all five read-tier methods are established and exactly two of the three write-tier methods
  also are
- **THEN** the verdict is `read-only`, the present list carries the five read methods **and the two write
  methods that resolved**, the missing list carries only the one absent write method, and the likely cause
  says one or more required write methods are missing rather than asserting the server exposes no write
  methods

#### Scenario: Two backlog operations run in one invocation

- **WHEN** a single ptp invocation performs more than one backlog operation under the same resolved
  server name
- **THEN** the preflight is evaluated once and its verdict is reused, and nothing about it is written to
  disk

### Requirement: The preflight exposes a record whose every field is defined under every verdict

The preflight SHALL expose a record carrying the resolved server name, the derived namespace, the
verdict, the present required-method bare names, the missing required-method bare names, a
**carrier-presence fact** whose field name SHALL be exactly `carriers`, the likely cause, and the
**archive-reachability fact** defined by the requirement below, whose field name SHALL be exactly
`archiveReachable` and whose value SHALL be exactly one of the literals `true`, `false`, or `"unknown"` —
pinned here for the same reason `mcpServerInvalid` is pinned in the configuration contract, so that the
field two consumer slices read is a stable seam rather than a name and a value domain each consumer
guesses. Consumers SHALL read the namespace from this record rather than composing one.

**The present and missing lists SHALL carry required-method bare names, not carrier names**, so that the
canonical order, the two tiers, and the naming of individual missing capabilities are preserved from the
list they replace.

**`carriers` SHALL always be an object carrying exactly the three required carrier bare names as keys,
each mapped to a boolean stating whether that carrier was established callable.** It SHALL be present
under every verdict, SHALL never be null, and SHALL never be partial, so that a consumer reads it without
a presence or nullity check. It SHALL exist because a carrier that is absent and a carrier that is present
while lacking a required method empty the same slots of the missing list while calling for **different
repairs**, and no other field distinguishes them.

Every field SHALL have a defined value under every verdict. The resolved server name and the derived
namespace SHALL never be null, because the preflight always resolves a name and always derives a
namespace. The present and missing lists SHALL always be lists and SHALL NOT be null, so a consumer
can read them without a nullity check. The missing list SHALL carry the required methods' bare names in
the required-method table's order. The likely cause SHALL be null only for the `ready` verdict and SHALL be
non-null for both verdicts that stop an operation. The archive-reachability fact SHALL be one of exactly three
values — `true` (reachable), `false` (not reachable), or `"unknown"` (not established) — under every
verdict, and SHALL never be null, so that a consumer reads it without a nullity check and without any
"value not produced" state.

Because no verdict is reached without probing, the record SHALL NOT define any "value not produced"
state, and no consumer SHALL be required to render one.

The record SHALL define, per verdict, which operations proceed: under `ready` all operations proceed;
under `read-only` writers stop while reads proceed, because the tier that gates reads fully resolved;
under `unavailable` every operation that would reach the store stops. A verdict SHALL NOT be used to stop
an operation whose required tier fully resolved.

#### Scenario: A consumer iterates the method lists without a nullity check

- **WHEN** a consumer reads the record under any of the three verdicts
- **THEN** the present and missing fields are both lists of required-method bare names, the server name
  and namespace are both non-null, `carriers` is an object of exactly three boolean keys, and the consumer
  needs no special case for an absent value

#### Scenario: Two failures empty the same missing list

- **WHEN** the record is read under `read-only` in two sessions — one where `projects_write` was absent
  entirely, and one where `projects_write` was present but enumerated none of its three required methods
- **THEN** the present and missing lists are identical across the two, and `carriers` distinguishes them
  by recording `projects_write` as `false` in the first and `true` in the second

#### Scenario: A consumer reads the archive-reachability fact under a stopping verdict

- **WHEN** a consumer reads the record under `unavailable`, the item-listing carrier not being among the
  established carriers
- **THEN** the archive-reachability field still carries a defined value — not established — rather than
  being null or absent

#### Scenario: A read operation is not stopped by a write-tier failure

- **WHEN** the verdict is `read-only` and a read operation runs
- **THEN** the read operation is not stopped, because the read tier fully resolved, while every writer
  stops

### Requirement: The preflight establishes whether the transport can see archived board items

The preflight SHALL establish, once per invocation and as a property of the **resolved transport and its
tool set**, whether the item-listing capability can return **archived** board items, and SHALL publish that
fact in its record under the field name **`archiveReachable`** as exactly one of three literal values:
**`true`** (reachable), **`false`** (not reachable), or **`"unknown"`** (not established). The field name
and the three literals SHALL be used verbatim by every consumer, exactly as the required carrier and method
spellings and the `mcpServerInvalid` name are — this field being the seam the backlog read path reads, a
consumer that guesses either the name or the value domain reads nothing. The three prose labels below name
the three literals and SHALL NOT be substituted for them in the record. The fact SHALL be established
alongside the verdict — never as a per-call check, never re-derived by a consumer, and never omitted.

The fact SHALL be established from the schema of the **carrier that dispatches the item-listing method**
and SHALL NOT be established from any result set. It SHALL be reported as **reachable** only where that
schema exposes an explicit affordance for including archived items and **both** of the following hold:

- **The affordance is explicitly about archived items.** A generic free-text filter, query, or search
  parameter SHALL NOT establish reachability, however capable the underlying filter syntax may be, because
  capability the schema does not document is not schema evidence.
- **The affordance is attributable to the item-listing method.** The carrier's schema being shared by
  several methods and therefore coarser than any one of them, an affordance the schema documents for a
  different method of the same carrier SHALL establish nothing about the item-listing method.

It SHALL be reported as **not reachable** where the item-listing carrier resolved with a schema in hand
exposing no qualifying affordance, which is the expected case for a GitHub Projects v2 transport, whose
item-listing surface returns only non-archived items and offers no include-archived filter on the listing
itself. It SHALL be reported as **not established** wherever nothing was established — the item-listing
carrier is not present, the lookup never resolved, or no schema was actually inspected.

The reason the fact exists SHALL be stated over the backlog's **ready set**, not over identifier
allocation, which no longer exists: the ready set is the **`ready`** entries in the backlog's canonical
order and a runner consumes its **head**, so an item-listing surface that silently omits archived items
can hide an entry that belongs at that head and cause the runner to take the **wrong epic**. The
justification SHALL name the status value the readiness predicate actually tests and SHALL NOT cite a
value the entry schema does not define.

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
still `ready` when the three carriers are callable and all eight required methods are enumerated.

#### Scenario: The item-listing carrier's schema exposes an include-archived affordance

- **WHEN** the item-listing carrier resolves and its schema exposes an explicit affordance for including
  archived items, documented as applying to the item-listing method
- **THEN** the record publishes archive reachability as **reachable**, this being the only route to that
  value, the verdict is unaffected, and a consumer that must see every entry treats the scope as full

#### Scenario: The carrier exposes a generic filter parameter rather than an archived-items affordance

- **WHEN** the item-listing carrier resolves and its schema exposes a free-text filter or query parameter
  documented as supporting advanced filtering, with no documented affordance for including archived items
- **THEN** the record publishes archive reachability as **not reachable**, the generic parameter not being
  positive schema evidence, and the fact is not upgraded on the reasoning that the filter syntax might
  express archived-ness

#### Scenario: An archived-items affordance is documented for a different method of the same carrier

- **WHEN** the item-listing carrier's shared schema exposes an include-archived affordance documented as
  applying to some other method the same carrier dispatches
- **THEN** the record publishes archive reachability as **not reachable** for the item-listing method,
  because the affordance is not attributable to it

#### Scenario: The item-listing capability offers no way to include archived items

- **WHEN** the item-listing carrier resolves with a schema in hand exposing no qualifying affordance
- **THEN** the record publishes archive reachability as **not reachable**, the verdict is unaffected, and
  a consumer that must see every entry withholds the ready set

#### Scenario: The carrier resolved with no schema inspected

- **WHEN** the item-listing carrier is counted present with no schema in hand to inspect
- **THEN** the record publishes archive reachability as **not established** rather than as reachable

#### Scenario: A consumer tries to infer reachability from an empty archived set

- **WHEN** a listing call returns no archived items at all
- **THEN** that result establishes nothing about archive reachability, the consumer reads the record's
  published fact instead, and it does not upgrade the fact to reachable

### Requirement: A failed preflight is a non-silent STOP that never silently proceeds

Any preflight verdict other than `ready` SHALL cause a **non-silent STOP** of every operation that would
reach the store and whose required tool tier did not fully resolve — and of no other operation. The
system SHALL NOT warn and continue, SHALL NOT degrade to a partial operation, SHALL NOT substitute a
different MCP server, and SHALL NOT read, create, or write the local `openspec/backlog.json` file in
place of the configured board. That prohibition SHALL take no exception and no override flag, because a
silent fallback would record a backlog locally while the user believes their board is the record.

The STOP message's label set SHALL be **invariant across every verdict that stops**, and that set SHALL
be exactly these seven labels, in this order — `server:`, `namespace:`, `required:`, `found:`,
`missing:`, `likely cause:`, `repair:` — followed by a trailing statement that no fallback occurred,
which carries no label. Enumerating them is the point: the shape exists to be reviewable and greppable,
so a conforming implementation SHALL NOT substitute its own label names or reorder them. Neither the
carrier-presence fact nor the archive-reachability fact SHALL add a label to this set.

The message SHALL name, every time: the resolved server name together with its **source** — the
configuration key that supplied it, or, where the key is unset, that the name is a fixed constant of this
contract (a configuration key SHALL NOT be named as the source where none supplied the value); the
derived namespace; the **required carriers and the required method counts per tier**; a **found** line;
and the **missing required methods by bare name** — so that a missing-capability count alone SHALL NOT be
substituted for the names; a likely cause; and a repair path.

**The found line SHALL carry two counts under its single label:** how many required methods were
established, and how many of the three carriers were established. Both SHALL be rendered, because a
session in which no carrier resolved and a session in which every carrier resolved while enumerating no
required method are different faults with different repairs, and a single count renders them identically.
**A missing carrier SHALL render every one of its required methods as missing**, that being the
consequence of no method being reachable through an absent carrier.

The repair path SHALL name the configuration key wherever a configuration change can actually help, and
SHALL NOT present a configuration change as the remedy where none can. **Where every required carrier is
present and a required method is absent from its carrier's enumeration, the repair SHALL identify a
server-version mismatch and direct the user to update the MCP server, SHALL NOT name any configuration
key, and SHALL take precedence over every rendering below it**, since the user named a server that is
demonstrably present and demonstrably serving Projects, so no configuration change can reach that failure.
Where the server name came from configuration, the repair SHALL name that key. Where the server name is
the fixed constant and that server **is** resolvable while exposing none or only part of the required set,
the repair SHALL name the server-side remedy — enabling the missing part of the server's projects toolset,
or granting the token project scope for writes — and SHALL NOT present a configuration change as the fix.
Where that fixed constant is **not** resolvable, the repair SHALL state that the fixed server is not
resolvable and SHALL offer naming another server through the configuration key as an available next step,
phrased as a route the user may take and asserting nothing about which other servers exist, since this
contract performs no discovery. Because the connectivity listing that would establish whether the fixed
constant is resolvable is best-effort and MAY be skipped, the repair path SHALL also define a rendering
for the branch in which the lookup resolved, no required method resolved, and that listing was **skipped
or returned no determinate answer**: it SHALL offer both the server-side remedy and naming another server
through the configuration key, and SHALL assert neither that the server is present nor that it is absent.
That rendering SHALL be the default for an unset server name, and the two renderings above SHALL apply
only where the listing returned a determinate answer, so that no stopping branch depends on an answer this
contract permits itself not to obtain. Where the tool lookup itself never resolved, the repair SHALL
instead direct the user to re-run and SHALL identify the lookup mechanism rather than the configuration as
the likely fault, naming no configuration key and asserting nothing about the server; this rendering SHALL
take precedence over every other rendering, so that no stopping branch is left without a defined repair
path and none blames a configuration the preflight never implicated.

#### Scenario: A writer runs with a failing preflight

- **WHEN** a backlog writer runs and the preflight returns `read-only` or `unavailable`
- **THEN** the command stops before performing any backlog operation, emits the full STOP message with
  all seven labels in order, and neither reads, creates, nor writes `openspec/backlog.json`

#### Scenario: The found line distinguishes an absent surface from an incomplete one

- **WHEN** the preflight stops with no required method established, in one case having established no
  carrier and in another having established all three
- **THEN** the found line renders both the method count and the carrier count, so the two sessions are
  distinguishable from the message alone

#### Scenario: The repair path when every carrier is present but a method is missing

- **WHEN** all three required carriers are established callable and at least one required method is absent
  from its carrier's enumeration
- **THEN** the repair path identifies a server-version mismatch and directs the user to update the MCP
  server, names no configuration key, and takes precedence over every configuration-keyed rendering

#### Scenario: The fixed-constant server is not resolvable at all

- **WHEN** the server name is the fixed constant, that name is not resolvable in the session, and the
  preflight returns `unavailable`
- **THEN** the repair path states that the fixed server is not resolvable and offers naming another
  server through the configuration key as an available next step, phrased as a route the user may take,
  and it neither asserts that another GitHub server exists nor asserts that none does

#### Scenario: The connectivity listing is skipped, so the fixed constant's reachability is unknown

- **WHEN** the server name is the fixed constant, the tool lookup resolved and returned none of the
  required carriers, and the connectivity listing is skipped or returns no determinate answer — because the
  caller could not establish it as non-mutating, its read-only posture forbade it, or it errored
- **THEN** the verdict is still `unavailable`, the likely cause degrades to stating that the server is
  unreachable or exposes no Projects tools, and the repair path offers both the server-side remedy and
  naming another server through the configuration key while asserting neither that the server is present
  nor that it is absent, so the mandatory repair label has a defined value on a branch where reachability
  was never established

#### Scenario: The fixed-constant server exposes only part of the required set

- **WHEN** the server name is the fixed constant, that server is resolvable and exposes some Projects
  carriers, and the preflight returns `read-only` because a write-tier method is missing — or a partial
  `unavailable` because a read-tier method is missing
- **THEN** the repair path names the server-side remedy for the missing tier and does not present a
  configuration change as the fix, because the server is present and serving Projects tools

#### Scenario: The repair path when the tool lookup itself never resolved

- **WHEN** no required carrier resolves because the tool lookup errored or returned nothing interpretable,
  its retry failed, and the inventory's loaded entries established nothing
- **THEN** the repair path directs the user to re-run and identifies the lookup mechanism rather than the
  configuration as the likely fault, names no configuration key, and asserts nothing about the server —
  this rendering taking precedence over every other rendering

#### Scenario: The user's board is unreachable

- **WHEN** the preflight fails for any reason
- **THEN** no local backlog file is written as a substitute, and the message states that ptp does not
  silently proceed and that no backlog file was read, created, or written
