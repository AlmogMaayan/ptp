## ADDED Requirements

### Requirement: A single canonical skill owns the GitHub Projects MCP transport contract

The system SHALL provide a single canonical skill (`ptp-github-projects-mcp`) that owns the GitHub
Projects MCP transport contract for the backlog: the layered `backlog.*` configuration resolution and
its completeness verdict, the tool-namespace derivation rule, the closed set of Projects tools a
GitHub-backed backlog requires, the capability preflight and its verdicts, the preflight record
consumers read, and the shape of the preflight's STOP message.

The skill SHALL be a pure prose contract in the same single-source-of-truth pattern as
`ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role
resolution), `ptp-parallel-fanout` (fan-out safety), and `ptp-backlog` (the backlog file): it SHALL read
no file on its own, SHALL write no file, SHALL run no git command, and SHALL edit nothing. Every
consumer SHALL reference it rather than restating any part of it.

The skill SHALL NOT modify the `ptp-backlog` file contract — the backlog schema, IO protocol, id
allocation, validation vocabulary, status transition table, and ready-set definition SHALL remain
exactly as defined — and SHALL NOT change the behavior of any command. Placing the configuration
resolver in this skill rather than in the backlog file skill SHALL keep this change's edits away from
the file contract that the read-path and write-path slices replace.

#### Scenario: A later slice needs a Projects tool name

- **WHEN** a ptp slice needs the resolved configuration, the namespace, the required tool set, or the
  failure behavior for a GitHub-Projects backlog operation
- **THEN** it references the `ptp-github-projects-mcp` skill for them, rather than restating any of them
  or composing its own `mcp__` literal

#### Scenario: The transport contract does not touch the backlog file contract

- **WHEN** the transport contract is added
- **THEN** the backlog file's schema, IO protocol, id allocation, validation vocabulary, transition
  table, and ready-set definition are unchanged, and no `/ptp:backlog*` command file is modified

### Requirement: The MCP tool namespace is derived by one stated rule and never guessed

The tool namespace for a resolved MCP server SHALL be `"mcp__" + sanitize(serverName) + "__"`, where
`sanitize` replaces every character outside `[A-Za-z0-9_-]` with `_` and alters nothing else — hyphens
and letter case SHALL be preserved. A full tool name SHALL be composed as `namespace + bareToolName`.

The rule SHALL be presented as a rule ptp applies, grounded in observed tool-name prefixes, and SHALL NOT
be presented as a documented guarantee of the host environment. The derived namespace SHALL be treated
as a **candidate**, never as proof that any tool exists.

The server name SHALL resolve from the resolved `backlog.mcpServer`: an **unset** value SHALL resolve to
the fixed, statically-known official GitHub-plugin MCP server, whose concrete name SHALL be recorded — as
an actual value, not merely described — as a named constant in the canonical transport skill, which SHALL
be its single authoritative definition, so that a consumer can derive the default namespace without
inventing the name. **That value SHALL be `github`**, grounded in the observed `mcp__github__` tool
prefix; stating it here rather than leaving it to the implementation is what makes this requirement
testable, since a requirement to record "a concrete value" would otherwise be satisfied by any name at
all. Should the official server ever be renamed upstream, correcting this contract SHALL be a correction
to that one named constant rather than to any consumer. A
**set** value SHALL resolve to that configured server name. That constant SHALL NOT be duplicated into any
configuration file or default, so that no user's stored configuration can be invalidated by an upstream
rename. There SHALL be no third case, and no configuration parameter SHALL select
between the two.

The system SHALL NOT discover a server by fuzzy or partial matching: it SHALL NOT scan visible tools for
names containing `project`, SHALL NOT substitute a similarly-named server for the one resolved, and
SHALL NOT adopt any server the user did not name. Exactly one namespace SHALL be probed.

No consumer outside this skill SHALL compose an `mcp__` literal; consumers SHALL take the namespace from
the preflight record. This containment SHALL bind documentation as well, so that the project README
describes the derivation and names the server without spelling an `mcp__` literal of its own.

#### Scenario: A configured server name contains only allowed characters

- **WHEN** `backlog.mcpServer` resolves to `mcp-github-git37`
- **THEN** the derived namespace is `mcp__mcp-github-git37__`, with the hyphens and case preserved and
  nothing replaced

#### Scenario: A configured server name contains characters outside the allowed set

- **WHEN** `backlog.mcpServer` resolves to `plugin:prd:go`
- **THEN** the derived namespace is `mcp__plugin_prd_go__`, each colon having been replaced by `_`

#### Scenario: An unset server name resolves to the fixed official server

- **WHEN** `backlog.mcpServer` is unset in every configuration layer
- **THEN** the server name resolves to the fixed official GitHub-plugin MCP server constant, no
  configuration key is named as the source of that value, and exactly that server's namespace is probed

#### Scenario: Several similarly named GitHub servers are connected

- **WHEN** `backlog.mcpServer` names one server and other GitHub MCP servers are also connected in the
  session
- **THEN** only the named server's namespace is probed, and no tool from any other server is used, even
  if another server exposes the required tools

### Requirement: The required Projects tool set is a closed, two-tier, verbatim list

The Projects tools a GitHub-backed backlog requires SHALL be exactly these eight bare names, in two
tiers:

- **Read tier (5):** `list_projects`, `get_project`, `list_project_fields`, `list_project_items`,
  `get_project_item`.
- **Write tier (3):** `add_project_item`, `update_project_item`, `delete_project_item`.

The spellings SHALL be used verbatim by every consumer. The system SHALL NOT define an alias table,
SHALL NOT accept a fuzzy or suffix near-match for a required name, and SHALL NOT treat any other tool as
an equivalent substitute. Adding to or renaming an entry in this set SHALL be a change to this one table
rather than a per-consumer accommodation.

The read tier SHALL gate read operations and the read tier plus the write tier SHALL gate write
operations, so that a server able to read but not write is reported distinctly rather than as an
undifferentiated failure.

#### Scenario: A server exposes a differently named tool with the same purpose

- **WHEN** the resolved server exposes a tool that plausibly serves the purpose of a required name but is
  not spelled exactly as listed
- **THEN** the required name is counted as missing, no substitution is made, and the failure names the
  exact missing spelling

### Requirement: A capability preflight verifies the tool set before any backlog operation

Before any backlog operation that reaches GitHub Projects runs, the system SHALL run a capability
preflight that resolves the server name, derives the namespace, probes for all eight required tools, and
computes one verdict from the probed tool set. The preflight SHALL have no short-circuit branch: a server
name SHALL always be resolved, a namespace SHALL always be derived, and a probe SHALL always run.

The obligation SHALL be scoped to operations that reach GitHub Projects, and SHALL NOT be read as
applying to backlog operations against the local `openspec/backlog.json` file. No such operation exists in
this change's own scope — nothing here reaches a board — so this requirement binds the read-path and
write-path slices when they land, and it SHALL NOT be read as contradicting the inertness requirement
below, under which every current `/ptp:backlog*` command continues to operate on the local file with no
preflight.

The verdict SHALL be exactly one of three: `unavailable` (at least one read-tier tool not callable,
including the case where none is), `read-only` (all read-tier tools callable and at least one write-tier
tool not callable), or `ready` (all eight callable). No verdict SHALL be defined for a system that does
not use GitHub Projects, because no such system exists, and no verdict SHALL be defined for a missing
server name, because an unset server name is a valid configuration naming the fixed official server.

**Tool presence SHALL be the authority.** A required tool SHALL be counted present when its full name is
callable in the session, established either by a tool-schema lookup or by the tool's appearance in the
session's visible tool inventory **as a loaded, directly callable tool** — presence SHALL NOT be defined
as the result of one lookup mechanism, so a tool that is callable but not returned by that mechanism
SHALL NOT be counted missing.

**A name alone SHALL NOT establish callability.** Where the visible inventory lists a tool by name only —
as a deferred entry whose schema has not been fetched and which cannot be invoked until it is — that
listing SHALL NOT count the tool as present. It SHALL be treated as evidence that the tool is advertised
and as grounds to attempt a schema fetch; a successful fetch SHALL then count as presence by the lookup
route. A lookup that errors or returns nothing interpretable SHALL be retried once and then fall back to
the inventory's loaded entries only. Where **neither** the retry **nor** that loaded-inventory fallback
establishes the required tools as callable, the lookup failure SHALL NOT be resolved as `ready`: the
verdict SHALL fail closed toward `unavailable`. The fail-closed rule is scoped to that case precisely so
it cannot refuse a working configuration — where the loaded-inventory fallback **does** establish the
full required set, the verdict follows the established tools and `ready` remains correct despite the
lookup having failed. In particular, a failed lookup whose required names appear in the inventory solely
as deferred, unfetched entries establishes nothing callable and SHALL resolve as `unavailable`, never as
`ready`.

A lookup mechanism's own **result-count limit** SHALL NOT be read as tool absence. **Every** lookup — the
initial probe and every subsequent re-request alike — SHALL select the tools by their exact full names
and SHALL request at least as many results as the number of names in that same call. Where a lookup
returns fewer results than names requested, the shortfall SHALL be resolved **in this order** before any
name is counted missing: **first** by re-requesting, by exact name and under the same result-count floor,
only the required names not yet returned; **then** by the visible inventory's loaded entries for whatever
remains unresolved. A name SHALL be counted missing only after both steps have been taken.

Where no required tool resolves, the reported cause SHALL distinguish **why**. If the lookup itself never
resolved — it errored or returned nothing interpretable, its retry failed, and the inventory's loaded
entries established nothing, including the case where the names appear only as unfetched deferred
entries — the cause SHALL name the unresolved lookup, SHALL NOT describe the server, and no connectivity
listing SHALL be consulted; a server-shaped cause would be false there, since nothing was ever
successfully asked of the server. Only where the lookup **did** resolve and returned none of the required
tools SHALL the cause describe the server.

Server connectivity SHALL NOT determine the verdict. A connectivity listing SHALL be consulted only when
no required tool resolves **and the lookup resolved**, and only to sharpen the reported likely cause; its
unavailability, timeout, error, or the caller's inability to establish it as non-mutating SHALL degrade
that cause line rather than change the verdict or raise an error. A server reported as connected SHALL
NOT be treated as usable, and a server absent from a connectivity listing whose tools are present SHALL
NOT be treated as unusable.

For the two partial-presence verdicts the connectivity listing SHALL NOT be consulted — the server's
presence is already established by the tools that did resolve — and the cause SHALL instead be a fixed
string stating that the server exposes only part of the required set, or that it exposes all the read
tools while one or more required write tools are missing. That second cause SHALL NOT assert that the
server exposes **no** write tools, because the `read-only` verdict is reached whenever *at least one*
write-tier tool is missing and the record's present list explicitly carries any write tools that did
resolve.

The preflight SHALL run **at most once per ptp invocation**, memoized in memory on the resolved server
name. Its result SHALL NOT be persisted — not to any cache file and not into any store — so that no
verdict can outlive the MCP configuration that produced it, and so that no read-only command becomes a
writer.

The preflight SHALL NOT be presented as liveness monitoring: a server failing mid-invocation SHALL
surface through the failing operation's own error path. The preflight SHALL NOT be presented as an
authorization guarantee: a callable write tool SHALL NOT be described as a permitted call, and
token-scope failures SHALL remain runtime errors of the write path. The preflight SHALL NOT be presented
as a completeness check on the backlog configuration: a `ready` verdict SHALL be stated as meaning that
the required tools are callable, and SHALL NOT be stated or implied to mean that the backlog
configuration is complete. The board-identity requirement SHALL remain the separate completeness verdict
of the configuration contract, and SHALL NOT be folded into this verdict set.

#### Scenario: The resolved server is connected but exposes no Projects tools

- **WHEN** the resolved server is reported connected and exposes no Projects tools at all
- **THEN** the verdict is `unavailable`, all eight required names are reported missing, and the likely
  cause states that the server is connected but exposes no Projects tools

#### Scenario: The server's tools are present but it is absent from the connectivity listing

- **WHEN** all eight required tools resolve under the derived namespace while the server name does not
  appear in the connectivity listing
- **THEN** the verdict is `ready`, because tool presence is the authority

#### Scenario: The tool-schema lookup fails but the tools are loaded and callable in the session

- **WHEN** the tool-schema lookup for the eight required names errors or returns nothing interpretable,
  while the session's visible tool inventory carries all eight under the derived namespace **as loaded,
  directly callable tools**
- **THEN** the lookup is retried once, the loaded inventory entries establish the tools as present, and
  the verdict is `ready` rather than a refusal of a working configuration

#### Scenario: The lookup fails and the tools are visible only as unfetched deferred names

- **WHEN** the tool-schema lookup for the eight required names errors or returns nothing interpretable,
  and the required names appear in the session's visible inventory **only as deferred entries whose
  schemas were never fetched**, so none of them can be invoked
- **THEN** the verdict is `unavailable` rather than `ready`, because a name alone does not establish
  callability, and the reported cause names the unresolved lookup

#### Scenario: The lookup returns fewer results than the names requested

- **WHEN** the single lookup for the eight required names returns only some of them because the
  mechanism's result-count limit truncated the response, while the server exposes all eight
- **THEN** the shortfall is not counted as absence: the names not yet returned are re-requested by exact
  name first under the same result-count floor, the visible inventory's loaded entries are consulted for
  anything still unresolved, and the verdict is `ready` rather than a truncation-induced `read-only` or
  `unavailable`

#### Scenario: The board can be read but not written

- **WHEN** all five read-tier tools resolve and at least one write-tier tool does not
- **THEN** the verdict is `read-only`, the missing write tools are named, and the likely cause states
  that the server exposes the read tools while one or more required write tools are missing, without
  consulting any connectivity listing

#### Scenario: Some but not all write tools resolve

- **WHEN** all five read-tier tools resolve and exactly two of the three write-tier tools also resolve
- **THEN** the verdict is `read-only`, the present list carries the five read tools **and the two write
  tools that resolved**, the missing list carries only the one absent write tool, and the likely cause
  says one or more required write tools are missing rather than asserting the server exposes no write
  tools

#### Scenario: Two backlog operations run in one invocation

- **WHEN** a single ptp invocation performs more than one backlog operation under the same resolved
  server name
- **THEN** the preflight is evaluated once and its verdict is reused, and nothing about it is written to
  disk

### Requirement: The preflight exposes a record whose every field is defined under every verdict

The preflight SHALL expose a record carrying the resolved server name, the derived namespace, the
verdict, the present bare tool names, the missing bare tool names, the likely cause, and the
**archive-reachability fact** defined by the requirement below, whose field name SHALL be exactly
`archiveReachable` and whose value SHALL be exactly one of the literals `true`, `false`, or `"unknown"` —
pinned here for the same reason `mcpServerInvalid` is pinned in the configuration contract, so that the
field two consumer slices read is a stable seam rather than a name and a value domain each consumer
guesses. Consumers SHALL read the namespace from this record rather than composing one.

Every field SHALL have a defined value under every verdict. The resolved server name and the derived
namespace SHALL never be null, because the preflight always resolves a name and always derives a
namespace. The present and missing tool lists SHALL always be lists and SHALL NOT be null, so a consumer
can read them without a nullity check. The missing list SHALL carry the required tools' bare names in the
required-set table's order. The likely cause SHALL be null only for the `ready` verdict and SHALL be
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

#### Scenario: A consumer iterates the tool lists without a nullity check

- **WHEN** a consumer reads the record under any of the three verdicts
- **THEN** the present and missing fields are both lists, the server name and namespace are both
  non-null, and the consumer needs no special case for an absent value

#### Scenario: A consumer reads the archive-reachability fact under a stopping verdict

- **WHEN** a consumer reads the record under `unavailable`, the item-listing tool not being among the
  present tools
- **THEN** the archive-reachability field still carries a defined value — not established — rather than
  being null or absent

#### Scenario: A read operation is not stopped by a write-tier failure

- **WHEN** the verdict is `read-only` and a read operation runs
- **THEN** the read operation is not stopped, because the read tier fully resolved, while every writer
  stops

### Requirement: The preflight establishes whether the transport can see archived board items

The preflight SHALL establish, once per invocation and as a property of the **resolved transport and its
tool set**, whether the item-listing tool can return **archived** board items, and SHALL publish that fact
in its record under the field name **`archiveReachable`** as exactly one of three literal values:
**`true`** (reachable), **`false`** (not reachable), or **`"unknown"`** (not established). The field name
and the three literals SHALL be used verbatim by every consumer, exactly as the required tool set's
spellings and the `mcpServerInvalid` name are — this field being the seam two later slices read, a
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

The fact SHALL fail closed: absent positive schema evidence it SHALL NOT be reported as reachable, because
being wrong toward not-reachable withholds an id allocation and is repaired by one correction to this
contract, while being wrong toward reachable causes an id to be allocated over a partial id space and
collide with an id an archived item already holds.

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
  value, the verdict is unaffected, and a consumer that must see the whole id space treats the scope as
  full

#### Scenario: The item-listing tool offers no way to include archived items

- **WHEN** the item-listing tool resolves and its fetched schema exposes no include-archived affordance
- **THEN** the record publishes archive reachability as **not reachable**, the verdict is unaffected, and
  a consumer that must see the whole id space withholds rather than allocating an id

#### Scenario: The tool resolved only from the loaded inventory, so no schema was inspected

- **WHEN** the item-listing tool is counted present solely because it appears in the session's visible
  inventory as a loaded tool, with no schema fetched to inspect
- **THEN** the record publishes archive reachability as **not established** rather than as reachable

#### Scenario: A consumer tries to infer reachability from an empty archived set

- **WHEN** a listing call returns no archived items at all
- **THEN** that result establishes nothing about archive reachability, the consumer reads the record's
  published fact instead, and it does not upgrade the fact to reachable

#### Scenario: A transport that cannot see archived items is still ready

- **WHEN** all eight required tools are callable and archive reachability is not reachable
- **THEN** the verdict is `ready`, no fourth verdict is defined, and the STOP message's label set is
  unchanged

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
so a conforming implementation SHALL NOT substitute its own label names or reorder them.

The message SHALL name, every time: the resolved server name together with its **source** — the
configuration key that supplied it, or, where the key is unset, that the name is a fixed constant of this
contract (a configuration key SHALL NOT be named as the source where none supplied the value); the
derived namespace; the **required count**, the **found count**, and the **missing tools by bare name** —
a count for the first two and names for the third, so that a missing-tool count alone SHALL NOT be
substituted for the names; a likely cause; and a repair path.

The repair path SHALL name the configuration key wherever a configuration change can actually help, and
SHALL NOT present a configuration change as the remedy where none can. Where the server name came from
configuration, the repair SHALL name that key. Where the server name is the fixed constant and that
server **is** resolvable while exposing none or only part of the required set, the repair SHALL name the
server-side remedy — enabling the missing part of the server's projects toolset, or granting the token
project scope for writes — and SHALL NOT present a configuration change as the fix. Where that fixed
constant is **not** resolvable, the repair SHALL state that the fixed server is not resolvable and SHALL
offer naming another server through the configuration key as an available next step, phrased as a route
the user may take and asserting nothing about which other servers exist, since this contract performs no
discovery. Because the connectivity listing that would establish whether the fixed constant is resolvable
is best-effort and MAY be skipped, the repair path SHALL also define a rendering for the branch in which
the lookup resolved, no required tool resolved, and that listing was **skipped or returned no determinate
answer**: it SHALL offer both the server-side remedy and naming another server through the configuration
key, and SHALL assert neither that the server is present nor that it is absent. That rendering SHALL be
the default for an unset server name, and the two renderings above SHALL apply only where the listing
returned a determinate answer, so that no stopping branch depends on an answer this contract permits
itself not to obtain. Where the tool lookup itself never resolved, the repair SHALL instead direct the
user to re-run and SHALL identify the lookup mechanism rather than the configuration as the likely fault, naming
no configuration key and asserting nothing about the server; this rendering SHALL take precedence over
every other rendering, so that no stopping branch is left without a defined repair path and none blames a
configuration the preflight never implicated.

#### Scenario: A writer runs with a failing preflight

- **WHEN** a backlog writer runs and the preflight returns `read-only` or `unavailable`
- **THEN** the command stops before performing any backlog operation, emits the full STOP message with
  all seven labels in order, and neither reads, creates, nor writes `openspec/backlog.json`

#### Scenario: The fixed-constant server is not resolvable at all

- **WHEN** the server name is the fixed constant, that name is not resolvable in the session, and the
  preflight returns `unavailable`
- **THEN** the repair path states that the fixed server is not resolvable and offers naming another
  server through the configuration key as an available next step, phrased as a route the user may take,
  and it neither asserts that another GitHub server exists nor asserts that none does

#### Scenario: The connectivity listing is skipped, so the fixed constant's reachability is unknown

- **WHEN** the server name is the fixed constant, the tool lookup resolved and returned none of the
  required tools, and the connectivity listing is skipped or returns no determinate answer — because the
  caller could not establish it as non-mutating, its read-only posture forbade it, or it errored
- **THEN** the verdict is still `unavailable`, the likely cause degrades to stating that the server is
  unreachable or exposes no Projects tools, and the repair path offers both the server-side remedy and
  naming another server through the configuration key while asserting neither that the server is present
  nor that it is absent, so the mandatory repair label has a defined value on a branch where reachability
  was never established

#### Scenario: The fixed-constant server exposes only part of the required tool set

- **WHEN** the server name is the fixed constant, that server is resolvable and exposes some Projects
  tools, and the preflight returns `read-only` because a write-tier tool is missing — or a partial
  `unavailable` because a read-tier tool is missing
- **THEN** the repair path names the server-side remedy for the missing tier and does not present a
  configuration change as the fix, because the server is present and serving Projects tools

#### Scenario: The repair path when the tool lookup itself never resolved

- **WHEN** no required tool resolves because the tool lookup errored or returned nothing interpretable,
  its retry failed, and the inventory's loaded entries established nothing
- **THEN** the repair path directs the user to re-run and identifies the lookup mechanism rather than the
  configuration as the likely fault, names no configuration key, and asserts nothing about the server —
  this rendering taking precedence over every other rendering

#### Scenario: The user's board is unreachable

- **WHEN** the preflight fails for any reason
- **THEN** no local backlog file is written as a substitute, and the message states that ptp does not
  silently proceed and that no backlog file was read, created, or written

### Requirement: The transport contract is defined but consumed by nothing in this change

The transport contract SHALL be **inert** in this change: no command, skill, agent, or workflow SHALL run
the preflight, read the preflight record, derive a namespace, or call any Projects tool. No
`/ptp:backlog*` command file and no backlog skill SHALL be modified, no rendering SHALL change, and no
GitHub read path or write path SHALL be implemented.

The skill and the `README.md` section documenting it SHALL each state plainly that nothing consumes the
contract yet and SHALL name the read-path and write-path slices as its first consumers, so that no reader
concludes the backlog can be placed on a board today.

The consumer obligations this contract defines — the per-verdict stop scoping, the never-silently-proceed
prohibition, and the rule that consumers take the namespace from the record rather than composing an
`mcp__` literal — SHALL bind those consumer slices when they land, and SHALL NOT require any command edit
in this change.

#### Scenario: No command behaves differently after this change

- **WHEN** any `/ptp:backlog*` command runs after this change, with the `backlog.*` keys set or unset in
  any combination
- **THEN** its behavior, its output, and its terminal state are identical to what they would be before
  this change, because nothing runs the preflight and nothing reads the resolved configuration

#### Scenario: The README states the contract is not yet consumed

- **WHEN** a user consults the README about a GitHub-backed backlog
- **THEN** it documents the server-name resolution, the eight required Projects tools in their two tiers,
  the three verdicts, and the never-silently-proceed rule, and it states plainly that no command consumes
  any of it yet
