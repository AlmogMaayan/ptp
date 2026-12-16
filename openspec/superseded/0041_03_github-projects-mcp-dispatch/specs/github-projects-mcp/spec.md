## ADDED Requirements

### Requirement: A single canonical skill owns the GitHub Projects MCP transport contract

The system SHALL provide a single canonical skill (`ptp-github-projects-mcp`) that owns the GitHub
Projects MCP transport contract for the backlog: the tool-namespace derivation rule, the closed set of
Projects tools a GitHub-backed backlog requires, the capability preflight and its verdicts, the
preflight record consumers read, and the shape of the preflight's STOP message.

The skill SHALL be a pure prose contract in the same single-source-of-truth pattern as
`ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role
resolution), `ptp-parallel-fanout` (fan-out safety), and `ptp-backlog` (the backlog file): it SHALL read
no file on its own, SHALL write no file, SHALL run no git command, and SHALL edit nothing. Every
consumer SHALL reference it rather than restating any part of it.

The skill SHALL NOT modify the `ptp-backlog` file contract — the backlog schema, IO protocol, id
allocation, validation vocabulary, status transition table, and ready-set definition SHALL remain
exactly as defined — and SHALL add no configuration parameter and no per-invocation token.
`backlog.system` and `backlog.mcpServer` SHALL remain owned by the config slice that defines them.

#### Scenario: A later slice needs a Projects tool name

- **WHEN** a ptp slice needs the namespace, the required tool set, or the failure behavior for a
  GitHub-Projects backlog operation
- **THEN** it references the `ptp-github-projects-mcp` skill for them, rather than restating any of
  them or composing its own `mcp__` literal

#### Scenario: The transport contract does not touch the backlog file contract

- **WHEN** the transport contract is added
- **THEN** the backlog file's schema, IO protocol, id allocation, validation vocabulary, transition
  table, and ready-set definition are unchanged, and no configuration parameter is added

### Requirement: The MCP tool namespace is derived by one stated rule and never guessed

The tool namespace for a resolved MCP server SHALL be `"mcp__" + sanitize(serverName) + "__"`, where
`sanitize` replaces every character outside `[A-Za-z0-9_-]` with `_` and alters nothing else —
hyphens and letter case SHALL be preserved. A full tool name SHALL be composed as
`namespace + bareToolName`.

The server name SHALL resolve from the resolved backlog system: `global-github-projects` SHALL resolve
to the fixed server name `github`; `custom-github-projects` SHALL resolve to the configured
`backlog.mcpServer` value; and under `local-files` no server SHALL be resolved and no namespace SHALL
be derived. `backlog.mcpServer` SHALL be read only when the resolved system is
`custom-github-projects`.

The derived namespace SHALL be treated as a **candidate**, never as proof that any tool exists. The
system SHALL NOT discover a server by fuzzy or partial matching: it SHALL NOT scan visible tools for
names containing `project`, SHALL NOT substitute a similarly-named server for the one resolved, and
SHALL NOT adopt any server the user did not name. `global-github-projects` SHALL probe the single
namespace `mcp__github__` and no other.

No consumer outside this skill SHALL compose an `mcp__` literal; consumers SHALL take the namespace
from the preflight record.

#### Scenario: A custom server name contains only allowed characters

- **WHEN** the resolved system is `custom-github-projects` and `backlog.mcpServer` is
  `mcp-github-git37`
- **THEN** the derived namespace is `mcp__mcp-github-git37__`, with the hyphens and case preserved and
  nothing replaced

#### Scenario: A custom server name contains characters outside the allowed set

- **WHEN** the resolved system is `custom-github-projects` and `backlog.mcpServer` is `plugin:prd:go`
- **THEN** the derived namespace is `mcp__plugin_prd_go__`, each colon having been replaced by `_`

#### Scenario: Several similarly named GitHub servers are connected

- **WHEN** the resolved system is `custom-github-projects` naming one server, and other GitHub MCP
  servers are also connected in the session
- **THEN** only the named server's namespace is probed, and no tool from any other server is used,
  even if another server exposes the required tools

#### Scenario: The custom system has no server name

- **WHEN** the resolved system is `custom-github-projects` and `backlog.mcpServer` resolves to unset —
  because **no** configuration layer supplied a valid value for that key, the configuration contract's
  forgiving per-key reader having ignored any layer whose value was invalid while leaving any prior
  valid layer's value in force
- **THEN** the preflight verdict is `misconfigured`, no namespace is derived, no tool is probed, and
  the failure names `backlog.mcpServer` and `/ptp:config`

### Requirement: The required Projects tool set is a closed, two-tier, verbatim list

The Projects tools a GitHub-backed backlog requires SHALL be exactly these eight bare names, in two
tiers:

- **Read tier (5):** `list_projects`, `get_project`, `list_project_fields`, `list_project_items`,
  `get_project_item`.
- **Write tier (3):** `add_project_item`, `update_project_item`, `delete_project_item`.

The spellings SHALL be used verbatim by every consumer. The system SHALL NOT define an alias table,
SHALL NOT accept a fuzzy or suffix near-match for a required name, and SHALL NOT treat any other tool
as an equivalent substitute. Adding to or renaming an entry in this set SHALL be a change to this one
table rather than a per-consumer accommodation.

The read tier SHALL gate read operations and the read tier plus the write tier SHALL gate write
operations, so that a server able to read but not write is reported distinctly rather than as an
undifferentiated failure.

#### Scenario: A server exposes a differently named tool with the same purpose

- **WHEN** the resolved server exposes a tool that plausibly serves the purpose of a required name but
  is not spelled exactly as listed
- **THEN** the required name is counted as missing, no substitution is made, and the failure names the
  exact missing spelling

### Requirement: A capability preflight verifies the tool set before any backlog operation

Before any backlog operation runs under a GitHub backlog system, the system SHALL run a capability
preflight that resolves the system and the server name, derives the namespace, probes for all eight
required tools, and computes one verdict from the probed tool set.

That sequence **short-circuits** rather than running to completion in every case: it proceeds to
derivation and probing **only once a server name has been resolved**. Where the resolved system supplies
no server name — the custom system with no configured server — the preflight SHALL return
`misconfigured` at that point, deriving no namespace and probing nothing, and the verdict SHALL NOT be
required to be computed from a probed tool set that was never obtained. The same is true of
`not-applicable` below. A verdict reached without probing is therefore a defined outcome of this
requirement, not an exception to it.

The verdict SHALL be exactly one of: `not-applicable` (the resolved system is `local-files`, in which
case **no capability probe SHALL run**: no server name is resolved, no namespace is derived, and no tool
is probed — the verdict is reached without any probing rather than by probing and finding nothing),
`misconfigured`, `unavailable` (at least one
read-tier tool missing), `read-only` (all read-tier tools present and at least one write-tier tool
missing), or `ready` (all eight present).

**Tool presence SHALL be the authority.** A required tool SHALL be counted present when its full name
is callable in the session, established either by a tool-schema lookup or by the tool's appearance in
the session's visible tool inventory **as a loaded, directly callable tool** — presence SHALL NOT be
defined as the result of one lookup mechanism, so a tool that is callable but not returned by that
mechanism SHALL NOT be counted missing.

**A name alone SHALL NOT establish callability.** Where the visible inventory lists a tool by name only
— as a deferred entry whose schema has not been fetched and which cannot be invoked until it is — that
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

A lookup mechanism's own **result-count limit** SHALL NOT be read as tool absence. **Every** lookup —
the initial probe and every subsequent re-request alike — SHALL select the tools by their exact full
names and SHALL request at least as many results as the number of names in that same call. Where a
lookup returns fewer results than names requested, the shortfall SHALL be resolved **in this order**
before any name is counted missing: **first** by re-requesting, by exact name and under the same
result-count floor, only the required names not yet returned; **then** by the visible inventory's loaded
entries for whatever remains unresolved. A name SHALL be counted missing only after both steps have been
taken.

Where no required tool resolves, the reported cause SHALL distinguish **why**. If the lookup itself never
resolved — it errored or returned nothing interpretable, its retry failed, and the inventory's loaded
entries established nothing, including the case where the names appear only as unfetched deferred entries
— the cause SHALL name the unresolved lookup and SHALL NOT describe the server, and no connectivity
listing SHALL be consulted; a server-shaped cause would be false there, since nothing was ever
successfully asked of the server. Only where the lookup **did** resolve and returned none of the required
tools SHALL the cause describe the server.

Server connectivity SHALL NOT determine the verdict. A
connectivity listing SHALL be consulted only when no required tool resolves **and the lookup resolved**,
and only to sharpen the reported likely cause; its unavailability, timeout, or error SHALL degrade that cause line rather than
change the verdict or raise an error. A server reported as connected SHALL NOT be treated as usable,
and a server absent from a connectivity listing whose tools are present SHALL NOT be treated as
unusable.

The preflight SHALL run **at most once per ptp invocation**, memoized in memory on the resolved system
and server name. Its result SHALL NOT be persisted — not to any cache file and not into the backlog
file — so that no verdict can outlive the MCP configuration that produced it, and so that no read-only
command becomes a writer.

The preflight SHALL NOT be presented as liveness monitoring: a server failing mid-invocation SHALL
surface through the failing operation's own error path. The preflight SHALL NOT be presented as an
authorization guarantee: a visible write tool SHALL NOT be described as a permitted call, and
token-scope failures SHALL remain runtime errors of the write path.

The preflight SHALL NOT be presented as a completeness check on the backlog configuration. Its
`misconfigured` verdict SHALL be scoped to the configuration this contract itself consumes — the server
name required to derive the namespace — and SHALL NOT be extended to the board-identity configuration
(the project owner and project number), which the read path owns and which this contract SHALL NOT read.
A `ready` verdict SHALL therefore be stated as meaning that the required tools are callable, and SHALL
NOT be stated or implied to mean that the backlog configuration is complete.

The preflight SHALL expose a record carrying the resolved system, the resolved server name, the derived
namespace, the verdict, the present and missing bare tool names, and the likely cause; consumers SHALL
read the namespace from this record.

Every field of that record SHALL have a defined value under every verdict. The present and missing tool
lists SHALL always be lists and SHALL NOT be null, so a consumer can read them without a nullity check.
The missing list SHALL carry the required tools' bare names for every verdict that stops, including a
verdict reached without probing, where it SHALL name all eight and mark them as not probed rather than
reducing them to a count. A likely cause SHALL be present for every verdict that stops a backlog operation — including the two
partial-presence verdicts, where the connectivity listing SHALL NOT be consulted (the server's presence
is already established by the tools that did resolve) and the cause SHALL instead state that the server
exposes only part of the required set. Where a verdict is reached without probing, the missing list SHALL
still name every required tool, because they remain required, and the message SHALL report them as not
probed rather than as a probe result of zero.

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
  name first, the visible inventory's loaded entries are consulted for anything still unresolved, and the
  verdict is `ready` rather than a truncation-induced `read-only` or `unavailable`

#### Scenario: The board can be read but not written

- **WHEN** all five read-tier tools resolve and at least one write-tier tool does not
- **THEN** the verdict is `read-only`, the missing write tools are named, the likely cause states that
  the server exposes the read tools but no write tools without consulting any connectivity listing, and
  every writer refuses

#### Scenario: The default system skips the preflight entirely

- **WHEN** the resolved backlog system is `local-files`
- **THEN** the verdict is `not-applicable`, no namespace is derived, no tool is probed, no
  connectivity listing is consulted, and no output differs from the behavior before this contract
  existed

#### Scenario: Two backlog operations run in one invocation

- **WHEN** a single ptp invocation performs more than one backlog operation under the same resolved
  system and server
- **THEN** the preflight is evaluated once and its verdict is reused, and nothing about it is written
  to disk

### Requirement: A failed preflight is a non-silent STOP that never falls back to local files

Any preflight verdict other than `ready` or `not-applicable` SHALL cause a **non-silent STOP of every
operation that would reach the store and whose required tool tier did not fully resolve** — and of no
other operation. Both conditions are load-bearing: an operation that reaches no store at all owes the
header verdict line rather than the full STOP block, even where its nominal tier is unresolved, because
there was no store access to stop. The STOP is therefore scoped by verdict **and** by store access,
never blanket:

- `misconfigured` and `unavailable` — the **full read tier did not resolve** (whether no required tool
  resolved at all or only some of the read tier did) — SHALL stop **every** backlog operation that would
  reach the store, read or write.
- `read-only` — the whole read tier resolved and at least one write tool did not — SHALL stop **writers
  only**. It SHALL NOT stop a read operation, because the tier that gates reads is fully present; that
  is the purpose of reporting `read-only` distinctly rather than as an undifferentiated failure.

A verdict SHALL NOT be used to stop an operation whose required tier fully resolved.

**The full STOP-message shape below is the stopping operation's obligation, not the read-only view's.**
It is owed by whichever operations the verdict stops per the scoping above.
`/ptp:backlog` performs no store read under a system whose backend is not registered — so it does not
satisfy the store-access condition above and SHALL NOT be
required to emit the full STOP message, whatever the verdict; its obligation is instead the header verdict
line defined by the read-only-surfacing requirement, which SHALL name the resolved system, the resolved server, the derived
namespace and — when the verdict is not `ready` — the missing tools and the repair path, the repair
path itself being subject to the conditional rule below (so `/ptp:config` is named there only where a
configuration change can actually help). The reader SHALL
NOT be read as exempt from the fallback prohibition: the prohibition below binds every command
unconditionally, whatever each renders. The system SHALL NOT warn and continue, SHALL NOT degrade to a partial operation,
and SHALL NOT fall back to the `local-files` backlog — reading, creating, or writing
`openspec/backlog.json` in place of the configured board is prohibited, with no exception and no
override flag. A silent fallback would record a backlog locally that the user believes is on their
board.

The STOP message SHALL name, every time: the resolved backlog system, together with the configuration
layer it came from **where the configuration resolution reports one** — and where it does not, the layer
annotation SHALL state that it was not reported rather than naming a layer, since this contract defines no
provenance output and SHALL NOT infer one; the resolved server name together with its **source** — the configuration key that supplied
it under the custom system, or, under the global system where no key supplies it, that the name is a
fixed constant selected by the resolved backlog system (a configuration key SHALL NOT be named as the
source where none supplied the value); the derived namespace;
the **required count**, the **found count**, and the **missing tools by bare name** — a count for the
first two and names for the third, matching the fixed message shape exactly, so that a missing-tool count
alone SHALL NOT be substituted for the names; a likely cause; and a
repair path. It SHALL state explicitly that no fallback to `local-files` occurred
and that no backlog file was read, created, or written.

The repair path SHALL name `/ptp:config` wherever a configuration change can actually help, and SHALL
NOT present a configuration change as the remedy where none can. Specifically, where the resolved system
names the server itself, the repair SHALL name the server-name configuration key. Where the resolved
system supplies the server name as a fixed constant and that constant **is** resolvable while exposing
none of the required tools, the repair SHALL name the server-side remedy and SHALL NOT present a
configuration change as the fix, because no configuration change reaches that failure. Where that
fixed-constant name is **not** resolvable, the repair SHALL state that the fixed server is not
resolvable and SHALL offer the custom-server route — selecting the custom system and naming a server
through its configuration key — as an available next step. That offer SHALL be phrased as a route the
user may take with a server they have, and SHALL NOT assert that another GitHub server exists: this
contract performs no server discovery and so establishes nothing about which other servers are
available.

**A repair path SHALL be defined for every branch that stops, not only for the zero-tool ones.** Where
the fixed-constant server is resolvable and exposes **part** of the required set — a partial
`unavailable` with a read-tier tool missing, or `read-only` with a write-tier tool missing — the repair
SHALL name the server-side remedy for the missing tier (enabling the missing part of the server's
projects toolset, or granting the token project scope for writes) and SHALL NOT present a configuration
change as the fix, since the server is present and serving Projects tools. Where the tool lookup itself
never resolved, the repair SHALL instead direct the user to re-run and SHALL identify the lookup
mechanism rather than the configuration as the likely fault; it SHALL NOT name a configuration key, and
SHALL assert nothing about the server or about any other server, because nothing was established about
either. This lookup-failure rendering SHALL take precedence over the system-dependent renderings above
under both GitHub systems, so that no stopping branch is left without a defined repair path and none
blames a configuration the preflight never implicated.

The message's label set SHALL be **invariant across every verdict that stops**, and that set SHALL be
exactly these eight labels, in this order — `system:`, `server:`, `namespace:`, `required:`, `found:`,
`missing:`, `likely cause:`, `repair:` — followed by the trailing fallback-prohibition line, which
carries no label. Enumerating them is the point: the shape exists to be reviewable and greppable, so a
conforming implementation SHALL NOT substitute its own label names or reorder them.

Where a failure path returned before producing one of those values — as `misconfigured` does, resolving no server name,
deriving no namespace, and probing nothing — the label SHALL still be emitted and its value SHALL state
that it was not produced. The message SHALL NOT omit the label, and SHALL NOT report a value the
preflight never established as though it had been observed.

#### Scenario: A writer runs under a misconfigured GitHub system

- **WHEN** `/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, or `/ptp:backlog-continue` runs
  under a GitHub backlog system whose preflight does not return `ready`
- **THEN** the command stops before performing any backlog operation, emits the full STOP message, and
  neither reads, creates, nor writes `openspec/backlog.json`

#### Scenario: The STOP message for a verdict reached before anything was probed

- **WHEN** the verdict is `misconfigured`, so no server name was resolved, no namespace was derived, and
  no tool was probed
- **THEN** the STOP message still emits the server, namespace, found, and missing labels, each stating
  that the value was not produced, and reports no probe result as though a probe had run

#### Scenario: The fixed-constant server is not resolvable at all

- **WHEN** the resolved system supplies the server name as a fixed constant, that name is not resolvable
  in the session, and the preflight returns `unavailable`
- **THEN** the repair path states that the fixed server is not resolvable and offers the custom-server
  route — selecting the custom system and naming a server through its configuration key — as an
  available next step, phrased as a route the user may take with a server they have, and it neither
  asserts that another GitHub server exists nor asserts that none does

#### Scenario: The fixed-constant server exposes only part of the required tool set

- **WHEN** the resolved system supplies the server name as a fixed constant, that server is resolvable
  and exposes some Projects tools, and the preflight returns `read-only` because a write-tier tool is
  missing — or a partial `unavailable` because a read-tier tool is missing
- **THEN** the repair path names the server-side remedy for the missing tier — enabling the missing part
  of the server's projects toolset, or granting the token project scope for writes — and does not present
  a configuration change as the fix, because the server is present and serving Projects tools

#### Scenario: The repair path when the tool lookup itself never resolved

- **WHEN** no required tool resolves because the tool lookup errored or returned nothing interpretable,
  its retry failed, and the inventory's loaded entries established nothing — under either GitHub system
- **THEN** the repair path directs the user to re-run and identifies the lookup mechanism rather than the
  configuration as the likely fault, names no configuration key, and asserts nothing about the server or
  about any other server — this rendering taking precedence over the system-dependent renderings

#### Scenario: The user's board is unreachable

- **WHEN** the preflight fails for any reason
- **THEN** no local backlog file is written as a substitute, and the message states that ptp does not
  fall back to `local-files`

### Requirement: The preflight verdict is surfaced read-only and every writer refuses up front

Under a GitHub backlog system, `/ptp:backlog` SHALL surface the preflight verdict as a read-only line
in the header of whatever it renders, naming the resolved system, the resolved server, the derived
namespace, and — when the verdict is not `ready` — the missing tools and the repair path. The header's
repair path SHALL follow the same conditional rule the STOP message's does: it SHALL name `/ptp:config`
where a configuration change can actually help, and SHALL NOT present one as the remedy where none can
(as when the fixed-constant server is resolvable but exposes no Projects tools, where the repair is
server-side).

The header line SHALL apply the same not-produced rendering rule the STOP message applies: where the
verdict was reached without producing one of those values — as `misconfigured` does, resolving no server
name and deriving no namespace — the header SHALL state that the value was not produced and SHALL name
the configuration key at fault, rather than omitting the field or reporting a value the preflight never
established. Surfacing the
verdict SHALL NOT weaken any existing guarantee of that command: it SHALL still create no file
(including `openspec/backlog.json`), modify and delete nothing, run no git command, run no
`openspec validate`, run no branch guard, and SHALL NOT be wrapped in a `ptp-run-at-model` main run.

**This requirement's entire demand on the read-only view is the header placement of the verdict line.**
It SHALL NOT be read as requiring that the backlog entries view be rendered under a GitHub backlog
system, and equally SHALL NOT be read as requiring, authorizing, or asserting that any section of that
view be omitted. Whether a store read occurs under a system whose backend is not yet registered — and
therefore which sections the view contains — is governed **entirely** by the store-abstraction contract
and by the read-only view's own requirement, neither of which this requirement modifies. Whatever those
two contracts cause the command to render, the verdict line SHALL appear in its header, and the verdict
line's position — the header — SHALL be unchanged whether the sections below it are populated or absent.

Where those two contracts disagree about section omission for a system with no registered backend, the
disagreement SHALL be resolved by their owners; this requirement takes no position on it and SHALL NOT be
cited as licensing either outcome.

Under the `local-files` system `/ptp:backlog` SHALL render exactly as it did before this contract
existed, with no added line.

While the GitHub read and write paths are absent, every backlog writer SHALL refuse up front under a
GitHub backlog system. The preflight SHALL be evaluated **before** the not-implemented refusal, and the
refusal SHALL report **both** facts: the preflight verdict and that the GitHub read/write paths are not
yet implemented. Neither statement SHALL be omitted in favor of the other.

#### Scenario: The read-only view under a GitHub system with a failing preflight

- **WHEN** `/ptp:backlog` runs under the `custom-github-projects` system — where the user named the
  server, so a configuration change can always help — and its preflight returns `unavailable`
- **THEN** its header carries the verdict, the resolved server, the derived namespace, the missing
  tools, and `/ptp:config` as the repair path, and it still creates no file and writes nothing

#### Scenario: The read-only view where no configuration change can repair the failure

- **WHEN** `/ptp:backlog` runs under the `global-github-projects` system, the fixed-constant server is
  resolvable, and the preflight returns `unavailable` because that server exposes no Projects tools
- **THEN** the header still carries the verdict, the resolved server, the derived namespace and the
  missing tools, and its repair path names the server-side repair rather than presenting `/ptp:config`
  as the remedy

#### Scenario: The read-only view under a GitHub system whose backend is not registered

- **WHEN** `/ptp:backlog` runs under a GitHub backlog system while no GitHub backend is registered, so
  the store-abstraction contract refuses and reads nothing
- **THEN** the preflight verdict line appears in the header of whatever that refusal renders, and nothing
  is written — whichever sections appear below that header being the store-abstraction contract's and the
  read-only view requirement's to determine, not this requirement's

#### Scenario: A writer under a GitHub system with a passing preflight

- **WHEN** a backlog writer runs under a GitHub backlog system whose preflight returns `ready`, while
  the GitHub read and write paths are still absent
- **THEN** it refuses up front, stating that the preflight passed and that the GitHub read/write paths
  are not yet implemented, and it writes nothing

#### Scenario: README documents the transport contract

- **WHEN** a user consults the README about a GitHub-backed backlog
- **THEN** it documents the two GitHub systems and their namespaces, the eight required Projects tools,
  the five verdicts, and that a failed preflight never falls back to `local-files`
