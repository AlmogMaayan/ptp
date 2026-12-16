# github-projects-gh Specification

## Purpose
TBD - created by archiving change 0047_05_backlog-gh-cli-transport. Update Purpose after archive.
## Requirements
### Requirement: A single canonical skill owns the GitHub Projects `gh` transport contract

The system SHALL provide a single canonical skill (`ptp-github-projects-gh`) that SHALL own the GitHub
Projects backlog transport contract: the layered `backlog.*` configuration resolution and its
completeness verdict, the acting identity, the enumerated `gh` surface, the capability preflight and its
verdicts, the preflight record consumers read, the archive-reachability fact, the shape of the
preflight's STOP message, and the shell-invocation contract every consumer builds its calls from.

The skill SHALL be a pure prose contract in the same single-source-of-truth pattern as
`ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role
resolution), `ptp-parallel-fanout` (fan-out safety), and `ptp-backlog` (the backlog store contract): it
SHALL read no file on its own, SHALL write no file, SHALL run no git command, and SHALL edit nothing.
Every consumer SHALL reference it rather than restating any part of it.

The `backlog.*` keys this skill owns SHALL be exactly three — `backlog.projectOwner`,
`backlog.projectNumber`, and `backlog.statusOptions` — and the skill SHALL state that
`backlog.statusOptions` is the only one whose members sit at a **three-level** JSON path
(`["backlog","statusOptions",<status>]`) rather than the two-level depth every other ptp parameter uses.
**No key naming a transport endpoint, server, account, or host SHALL exist**, because the acting identity
is resolved by `gh` rather than configured.

The ownership split for `backlog.statusOptions` SHALL be stated explicitly and SHALL NOT be collapsed:
this skill SHALL own the key's JSON path, its kind, its per-status-key validity rules, its layered
forgiving resolution, and the publication of the validated per-status overrides on the configuration
verdict, while the built-in default option table, the merge onto it, the resolved table's matching
semantics, and the collision rule SHALL belong to `ptp-backlog`.

The completeness verdict SHALL carry `statusOptionOverrides` as an object under **every** completeness
outcome — `{}` when no layer supplied a valid value — so a consumer reads it without a presence or
nullity check.

This skill SHALL NOT define, restate, or alter the backlog's entry model, read protocol, validation
vocabulary, status transition table, status option table, or ready-set definition — those belong to
`ptp-backlog`.

#### Scenario: A later slice needs a transport fact

- **WHEN** a ptp slice needs the resolved configuration, the acting identity, the `gh` surface, the
  preflight verdict, or the failure behavior for a GitHub-Projects backlog operation
- **THEN** it references the `ptp-github-projects-gh` skill for them, rather than restating any of them

#### Scenario: The transport skill states no backlog contract of its own

- **WHEN** the transport skill's text is inspected
- **THEN** it defines the configuration, the identity, the surface, the preflight, the record, the STOP
  message, and the shell-invocation contract, and it defines no entry model, no read protocol, no
  validation vocabulary, no transition table, no status option table, and no ready-set rule

#### Scenario: The configuration exposes no transport endpoint key

- **WHEN** the transport skill's `backlog.*` configuration section is inspected
- **THEN** it lists exactly three keys, none of which names a server, an account, a host, or any other
  transport endpoint

### Requirement: The acting identity has exactly one source and is read rather than chosen

The identity ptp acts as when reaching a GitHub Projects board SHALL have exactly **one** source: `gh`'s
own resolved active account for the resolved host. **There SHALL be no second source**, and no
configuration key, contract constant, environment override, or session observation SHALL supply it.

ptp SHALL neither select nor override that identity. It SHALL pass no host-selection argument, SHALL set
no `GH_HOST`, `GH_TOKEN`, or `GITHUB_TOKEN`, and SHALL NOT run `gh auth switch`, `gh auth login`, or
`gh auth refresh` under any circumstance, in any slice, and with no override — those being the user's
actions, changing a credential ptp does not own.

Because more than one account MAY be authenticated at once, the resolved account and host SHALL be a
**mandatory rendering position**: every surface that renders the board identity, and every failure
message, SHALL render them together with their provenance — that they were **resolved by `gh`** — and
SHALL NOT name any configuration key as their source, no key having supplied them.

A **rendering-position exemplar** — any filled-in example of a value a consumer must itself emit,
including the preflight record's example and the STOP message's exemplar — SHALL NOT be populated with an
account, owner, or board that is live in the authoring or consuming session. Such an exemplar is a
template rather than a fact, and a live name placed in a template reads as a value to copy.

#### Scenario: The active account is read, not selected

- **WHEN** the transport resolves the identity it will act as, with more than one account authenticated
- **THEN** it takes `gh`'s own active account for the resolved host, sets no token or host environment
  variable, runs no account-switching command, and renders that account with its host

#### Scenario: No exemplar names a live identity

- **WHEN** the transport contract's record example or STOP-message exemplar is read
- **THEN** neither names an account, owner, or board that is live in the session, each using a
  placeholder instead

#### Scenario: A credential-changing command is never run by ptp

- **WHEN** the preflight establishes that the authenticated token lacks a required scope
- **THEN** the repair **names** the refreshing command for the user to run and ptp runs no
  credential-changing command itself

### Requirement: The `gh` surface is enumerated and never probed

A subcommand's existence SHALL be treated as a property of the **binary**, not of the session.
The contract SHALL therefore probe **no** subcommand, SHALL publish **no** list of present capabilities,
and SHALL publish **no** list of missing capabilities.

The contract SHALL instead **enumerate** the `gh` surface its calls are built from, one row per
subcommand, each naming the preflight stage or the consuming slice that uses it. That enumeration SHALL
be documentation of the surface rather than a probe target, so that a change in the `gh` surface is a
single edit to that table rather than a per-consumer accommodation.

The **one row per subcommand** property SHALL be preserved. Where a single admitted subcommand carries
operations of materially different kinds — a query and a mutation on the GraphQL passthrough — those
**operations** SHALL be enumerated in a **companion table** naming each admitted operation, its target
input coordinate, and the one path admitted to issue it, rather than by adding a second row for the same
subcommand or by overloading the subcommand row's usage cell. The two tables answer different questions —
*which binary surface is called* versus *which operations of one surface are admitted, and to whom* — and
separating them is what lets the mutation admission be closed and enumerable while the subcommand table
stays an inventory.

The contract SHALL record the `gh` version its surface was verified against. A lower version SHALL be
**reported, never refused**: the resolved version SHALL be captured onto the preflight record and
rendered in every failure message, and the preflight SHALL NOT refuse on version alone, so that no
working configuration is refused against a version floor that was never tested.

#### Scenario: No capability list is produced

- **WHEN** the preflight completes under any verdict
- **THEN** its record carries no list of present subcommands and no list of missing subcommands, and no
  subcommand was probed for existence

#### Scenario: An older CLI is reported rather than refused

- **WHEN** the resolved `gh` binary reports a version below the one the contract was verified against
- **THEN** the preflight does not refuse on that ground, the version is carried on the record, and it is
  rendered in any failure message

#### Scenario: The passthrough's admitted mutations are enumerated without a second surface row

- **WHEN** the contract's surface enumeration is inspected after the content mutations are admitted
- **THEN** the GraphQL passthrough still occupies exactly one row of the subcommand table, and the
  admitted mutations appear in a companion table naming each mutation, its target input coordinate, and
  the path admitted to issue it

### Requirement: A four-stage capability preflight establishes the transport before any backlog operation

Before any backlog operation that reaches the board runs, the system SHALL run a capability preflight of
exactly **four ordered stages**: **binary** (the `gh` executable is present and reports a version),
**authentication** (an active account for the host is authenticated and healthy), **token scope** (which
Projects scopes the authenticated token carries), and **board reachability** (the configured board is
retrievable and yields its node identifier).

The board-reachability stage SHALL pass **only** where the response both parses **and** carries a usable
board node identifier. A parseable response from which no identifier can be bound SHALL be a **failure**
of that stage, not a pass — otherwise a passing verdict would publish a null identifier, contradicting
the record's *non-null exactly where the board stage passed* invariant and leaving the write path unable
to construct the field writes that require it.

The stages SHALL be taken **in that order**, and the ladder SHALL stop at the first failing stage without
attempting a later one — so that a failure is attributed to the layer that actually failed rather than
surfacing as a later stage's error. The **last stage reached** SHALL be published on the preflight
record.

Every stage's mechanism SHALL be **non-mutating**. No stage SHALL change a board, an item, a credential,
a git state, or any file. Consequently the contract SHALL NOT define any best-effort or skippable
diagnostic step, and SHALL NOT define a degraded rendering conditioned on such a step having been
skipped.

The preflight SHALL have **no short-circuit branch**: no configuration value SHALL bypass a stage, and no
path SHALL reach a passing verdict without all four stages passing.

The authentication stage's state SHALL be read from that stage's **structured output**, not from its exit
code and not from a human-readable rendering, because the command that reports authentication state
exits successfully even when an account is unhealthy. The **token scope** stage SHALL read the scopes
from **that same output**, issuing no second call, so that the two stages cannot observe different
states.

Because that output is keyed by host and **more than one host MAY carry an active account**, the
authentication stage SHALL take the entry for the host the CLI itself would call — its own default host,
ptp passing no host-selection argument and setting no host environment variable. Where a single such
entry **cannot be identified**, the stage SHALL **fail** rather than select among the candidates, a
guessed host being a guessed identity and the identity being the one thing this contract resolves from
exactly one source.

The preflight SHALL run **at most once per ptp invocation**, memoized in memory on the resolved board
identity. Its result SHALL NOT be persisted — not to a cache file and not into any store — so that no
verdict outlives the authentication state that produced it and no read-only command becomes a writer.

The preflight SHALL NOT be presented as liveness monitoring, and SHALL NOT be presented as a completeness
check on the backlog configuration: a passing verdict SHALL mean that the transport was established, and
SHALL NOT be stated or implied to mean that the configuration is complete, which remains the separate
verdict of the configuration rule. The preflight SHALL NOT be presented as an **authorization
guarantee**: the contract MAY state which scopes the token carries, because the scope stage reads them,
but SHALL NOT state or imply that any particular write will be permitted, repository- and
organization-level project permissions not being token scopes and a permission failure remaining a
runtime error of the write path.

#### Scenario: A logged-out user is told about authentication, not about the board

- **WHEN** the `gh` binary is present but no account is authenticated for the host
- **THEN** the preflight stops at the authentication stage, does not attempt to retrieve the board, and
  reports authentication rather than an unreachable board

#### Scenario: The board response parses but carries no identifier

- **WHEN** the board-reachability call exits zero and its response parses, but no board node identifier
  can be bound from it
- **THEN** the stage fails, the verdict is `unavailable`, the record's board node identifier is null, and
  no passing verdict is reached with an unbound identifier

#### Scenario: Two hosts each carry an active account

- **WHEN** the authentication stage's output carries an active account for more than one host
- **THEN** the entry for the host the CLI itself would call is taken, and where no single such entry can
  be identified the stage fails rather than selecting one

#### Scenario: The scope stage issues no second call

- **WHEN** the preflight evaluates which Projects scopes the token carries
- **THEN** it reads them from the authentication stage's own structured output rather than issuing a
  second authentication call

#### Scenario: Two backlog operations run in one invocation

- **WHEN** a single ptp invocation performs more than one backlog operation against the same resolved
  board
- **THEN** the preflight is evaluated once and its verdict is reused, and nothing about it is written to
  disk

#### Scenario: A passing verdict is not read as a permission guarantee

- **WHEN** the preflight passes and reports that the token carries the write-capable Projects scope
- **THEN** the contract does not state that any particular write will be permitted, and a later
  permission failure is handled as a runtime error of the write path

### Requirement: The two Projects token scopes map onto the existing three verdicts

The preflight's verdict SHALL be exactly one of three, and the set SHALL remain closed at three: `ready`,
`read-only`, and `unavailable`. **No fourth verdict SHALL be added**, and no verdict SHALL be defined for
a store other than a GitHub Projects board, no such store existing.

The mapping SHALL be derived from the two Projects token scopes the CLI itself distinguishes — a
read-capable scope and a write-capable scope, the write-capable scope being a superset of the
read-capable one — and SHALL NOT invent a tier the CLI does not distinguish. Those two scopes SHALL be
named by their **literal spellings**, `read:project` (read-capable) and `project` (write-capable), and
SHALL NOT be left to a generic description: they are the exact strings the CLI emits in its own
insufficient-scope errors and the exact strings the repair path renders back, so an implementation that
matched some other spelling would be nonconforming while appearing to satisfy the mapping.

- `ready` SHALL be the verdict where all four stages pass and the token carries the **write-capable**
  Projects scope, `project`.
- `read-only` SHALL be the verdict where all four stages pass and the token carries the **read-capable**
  scope, `read:project`, without `project`.
- `unavailable` SHALL be the verdict where **any** stage failed — no binary, no healthy authenticated
  account, neither `read:project` nor `project` among established scopes, or a board that could not be
  retrieved or whose response could not be interpreted.

A token carrying **both** scopes SHALL resolve `ready`, `project` being the superset.

Where the token's scopes **cannot be established** while all four stages otherwise pass, the verdict
SHALL be `read-only` rather than `ready` or `unavailable`. That direction SHALL be justified in place:
the board-reachability stage has **demonstrated** that reads work by performing one, while nothing has
demonstrated that writes do — so refusing reads would refuse a provably working configuration, and
admitting writes would dispatch a writer against a token that may fail partway through an ordered write
sequence on a store with no compensating writes.

The per-verdict stop scoping SHALL be carried forward unchanged: under `ready` every operation proceeds;
under `read-only` reads proceed and writers stop, the tier gating reads having passed; under
`unavailable` every operation that would reach the store stops. A verdict SHALL NOT stop an operation
whose required tier passed.

#### Scenario: The token can read but not write

- **WHEN** all four stages pass and the token carries the read-capable Projects scope but not the
  write-capable one
- **THEN** the verdict is `read-only`, reads proceed, every writer stops, and the reported cause names
  the missing write-capable scope

#### Scenario: The token carries both scopes

- **WHEN** all four stages pass and the token carries both the read-capable and the write-capable
  Projects scope
- **THEN** the verdict is `ready`, the write-capable scope being the superset

#### Scenario: The token's scopes cannot be established

- **WHEN** all four stages pass, the board is retrieved successfully, and the token's granted scopes
  cannot be read or cannot be interpreted
- **THEN** the verdict is `read-only`, reads proceed, writers stop, and the reported cause states that
  reads are demonstrated by the successful board retrieval while writes are not

#### Scenario: Neither Projects scope is granted

- **WHEN** the binary and authentication stages pass and the token's established scopes contain neither
  Projects scope
- **THEN** the verdict is `unavailable`, the board is not retrieved, and every operation reaching the
  store stops

### Requirement: The preflight record is a seam whose every field is defined under every verdict

The preflight SHALL expose a record carrying the resolved CLI version, the resolved account, the resolved
host, the token source, the established scopes, the write-capability determination, the
**content-write-capability determination** defined by the requirement above, the **last stage reached**,
the resolved **board node identifier**, the verdict, the likely cause, and the archive-reachability fact
defined by the requirement below.

The record SHALL NOT carry a transport server name, a tool namespace, a list of present capabilities, or
a list of missing capabilities. The **last stage reached** SHALL serve in place of the capability lists,
naming the layer that failed and the repair that addresses it rather than a symptom.

Every field SHALL have a **defined value under every verdict**; the record SHALL define no "value not
produced" state, and no consumer SHALL be required to render one. The established scopes SHALL always be
a list and SHALL NOT be null, so a consumer iterates them without a nullity check. The write-capability
determination, the **content-write-capability determination**, the last stage reached, the verdict, and
the archive-reachability fact SHALL never be null. The likely cause SHALL be null **only** for the `ready`
verdict and SHALL be non-null for both verdicts that stop an operation. The board node identifier SHALL be
non-null exactly where the board stage passed and null otherwise.

The board node identifier SHALL be published on the record rather than re-fetched by a consumer, because
the CLI requires it on every field write against a non-draft item, and because a re-fetch could observe a
different board than the one the preflight admitted. It SHALL be a **transport dispatch coordinate and
SHALL NOT be an entry identity**: an entry's identity remains the board item's own node id, and the board
identifier SHALL NOT enter the entry model, any report, or any identifier comparison.

Consumers SHALL take the verdict, the account, the host, the board node identifier, the
**content-write-capability determination**, and the archive-reachability fact **from this record** and
SHALL NOT re-derive any of them.

**Adding the content-write-capability determination SHALL change no existing field's name, type, or
meaning**, so that a consumer reading the record's fields **by name** is unaffected by the seam growing.
A consumer that instead depends on the record's **shape or cardinality** — one that states the field
count, treats the field set as closed, or rejects an unrecognized key — SHALL be corrected by the change
that owns it **before** it consumes the widened record; the record's growth SHALL NOT be described as
breaking nothing.

#### Scenario: A consumer reads the record without nullity checks

- **WHEN** a consumer reads the record under any of the three verdicts
- **THEN** the established scopes are a list, the write-capability determination, the
  content-write-capability determination, the last stage reached, the verdict, and the
  archive-reachability fact are all non-null, and the consumer needs no special case for an absent value

#### Scenario: A stopping verdict names its failing stage

- **WHEN** the preflight stops at the authentication stage
- **THEN** the record's last-stage-reached field names authentication, the board node identifier is null,
  the cause is non-null, and no list of present or missing capabilities appears on the record

#### Scenario: The board identifier is never used as an entry identity

- **WHEN** a consumer dispatches a field write using the record's board node identifier
- **THEN** that identifier is used only as a dispatch coordinate, and the entry's own identity remains the
  board item's node id in every report and every comparison

#### Scenario: An existing consumer survives the seam growing

- **WHEN** a consumer written against the record before the content-write-capability determination existed
  reads the record afterwards
- **THEN** every field it already read carries the same name, type, and meaning, and the added field is
  the only difference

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

### Requirement: A failed preflight is a non-silent STOP whose repair names itself

Any preflight verdict other than `ready` SHALL cause a **non-silent STOP** of every operation that would
reach the store and whose required tier did not pass — and of no other operation. The system SHALL NOT
warn and continue, SHALL NOT degrade to a partial operation, SHALL NOT substitute a different identity or
board, and SHALL NOT read, create, or write the local `openspec/backlog.json` file in place of the
configured board. That prohibition SHALL take no exception and no override flag, because a silent
fallback would record a backlog locally while the user believes their board is the record.

The STOP message's label set SHALL be **invariant across every verdict that stops**, and SHALL be exactly
these six labels, in this order — `stage:`, `gh:`, `account:`, `board:`, `likely cause:`, `repair:` —
followed by a trailing statement that no fallback occurred, which carries no label. A conforming
implementation SHALL NOT substitute its own label names and SHALL NOT reorder them, the shape existing to
be reviewable and greppable.

The message SHALL name, every time: the **last stage reached**; the resolved CLI version, or that the
binary was not found; the resolved **account and host together with their provenance** — that they were
resolved by the CLI — with **no configuration key named as their source**; the **board's owner and
project number, each with the configuration layer that supplied it, rendered by role**; a likely cause;
and a repair path. The archive-reachability fact SHALL carry **no label**, being a record field consumers
read rather than a line this message renders.

Where the authentication stage has **not passed**, no account and no host have been resolved. The
account label SHALL still be **present**, the label set being invariant, and it SHALL state that the
identity was **not established and which stage did not pass**, carrying **no value**. It SHALL NOT
render an invented or substituted login, SHALL NOT render a placeholder value as though it were the
account, and SHALL NOT adopt an authenticated-but-inactive account. A mandatory **label** and an
unsourced **value** are reconciled this way and not by relaxing either rule: naming an absence is a
disclosure, whereas rendering a value nothing supplied is the thing the provenance rule forbids. The
board labels need no such case, the configuration gate having already established that both their values
resolved.

The repair path SHALL be **derived from the failing stage**, so that every stopping branch has a defined
repair and none depends on a diagnostic step that may not have run. Where the CLI itself names the
command that repairs a failure, the repair SHALL render that command **verbatim** rather than a
paraphrase. A configuration key SHALL be named as the repair **only** where a configuration change can
actually help, and SHALL NOT be presented as the remedy where none can — in particular, a missing binary,
an unauthenticated account, and a missing token scope SHALL name no configuration key.

#### Scenario: A writer runs with a failing preflight

- **WHEN** a backlog writer runs and the preflight returns `read-only` or `unavailable`
- **THEN** the command stops before performing any backlog operation, emits the full STOP message with
  all six labels in order, and neither reads, creates, nor writes `openspec/backlog.json`

#### Scenario: A missing token scope repairs itself in the CLI's own words

- **WHEN** the preflight stops at the token-scope stage because the token lacks the read-capable Projects
  scope
- **THEN** the repair renders the CLI's own refreshing command verbatim, names no configuration key, and
  ptp does not run that command itself

#### Scenario: A missing binary names no configuration key

- **WHEN** the preflight stops at the binary stage
- **THEN** the repair directs the user to install the CLI and names no configuration key, while the
  message still carries all six labels — disclosing that the identity was not established and rendering
  the configured board with its provenance — and it asserts nothing about whether that account or that
  board is reachable or valid

#### Scenario: A stop before authentication still renders the account label

- **WHEN** the preflight stops at the binary or authentication stage, so no account and no host were
  resolved
- **THEN** the message still carries all six labels in order, the account label states that the identity
  was not established and which stage did not pass, and no login, host, or placeholder is rendered in
  its place

#### Scenario: An unreachable board is the one stage a configuration change can repair

- **WHEN** the preflight stops at the board-reachability stage
- **THEN** the repair names the board-identity configuration keys and carries the CLI's own error output
  verbatim

#### Scenario: A read operation is not stopped by a write-tier failure

- **WHEN** the verdict is `read-only` and a read operation runs
- **THEN** the read operation is not stopped, because the tier gating reads passed, while every writer
  stops

### Requirement: Every transport call obeys one shell-invocation contract

The contract SHALL define, in one place, how every CLI call it admits is constructed, executed, and
interpreted, and every consumer SHALL build its calls from that definition rather than deciding quoting,
exit-code, parsing, or error-surface behavior for itself.

**One contract call SHALL be one process.** A contract call SHALL NOT use a shell pipeline, command
chaining, or any command substitution **that produces, filters, or transforms the call's data**; the
CLI's own in-process JSON filtering SHALL be used in place of piping to an external filter, so that no
quoting crosses a pipe boundary and no second binary is required. That prohibition SHALL be **absolute**
and SHALL admit **no exception** — in particular no exception for materializing an already-composed body
from a temporary file the caller itself wrote, that construction having been retired, so that the
body-construction rule below and this rule agree by there being only one admitted construction rather than
by a carve-out. Composing a body in a **statement that precedes the call**, the call itself then
passing only the composed value, SHALL NOT be an exception at all, being outside a contract call rather
than within one — and the contract SHALL say so, so that its own prescribed body construction is not read
as a violation of its own prohibition.

**Every value originating in configuration, on the board, or in an entry SHALL be passed as its own
argument**, and SHALL NOT be interpolated into a single command string, so that a value containing a
quote, a dollar sign, or a brace requires no per-value escaping rule. **On the GraphQL passthrough that
same rule SHALL bind the query document**: every such value SHALL ride a **variable**, the query document
SHALL be a constant, and no value of configuration, board, or entry origin SHALL be interpolated into it.

**A multi-line body SHALL be passed without shell expansion.** The contract SHALL specify **exactly one**
non-expanding construction — a single-quoted heredoc captured into a variable, the call then passing only
that variable — and SHALL prohibit constructions that expand or reinterpret the body's contents. That
single construction SHALL be the whole of what this contract admits, so a construction that writes a
composed body to a file as an intermediate step is outside it; **whether such a construction is
permissible at all SHALL NOT be settled here**, that question's **normative home** being the write path's
own contract, which this contract SHALL **cite and SHALL NOT restate**. The specification SHALL bind **by
construction and not by flag spelling**, binding a body-carrying flag value and a GraphQL variable
argument identically. A body SHALL
carry **no carriage returns**: a carriage return surviving into a body is stored on the board and then
breaks the metadata block's byte-for-byte preservation rule on the next read.

**The composed body's emission obligations SHALL bind identically on a GraphQL variable argument and on a
body-carrying flag value, and no additional obligation SHALL be added for either route.** The binding
SHALL be **by reference and SHALL NOT be a second statement of the obligations**: their single normative
home SHALL remain the write path's own statement of them, and this contract SHALL neither restate nor
renumber them. What this contract SHALL state is the **argv shape they bind to on the passthrough** —
that the whole variable argument is the one argument the obligations govern, so that each obligation has
an unambiguous subject on this route.

**The variable argument SHALL be a raw string field and SHALL NOT be a typed one**, a typed field reading
a leading `@` as a file reference and coercing number- and boolean-shaped values, either of which would
silently change a body or a title that is ordinary content. Where such an argument is spelled
`name=value`, the contract SHALL state that the value is everything after the **first** `=`, so that a
body or title containing `=` needs no escaping rule of its own.

**Only a zero exit status SHALL be success.** Every non-zero exit SHALL be a failure carrying the CLI's
own error output, and **no non-zero exit SHALL be interpreted as an empty result**. The contract SHALL
NOT branch on the CLI's authentication-specific exit status to detect an authentication problem, that
status not being the one an insufficient-scope failure actually returns; authentication SHALL be decided
at the authentication stage from its structured output.

**Every data-consuming call SHALL yield structured output**, requesting it by flag where the subcommand
takes a structured-output flag and consuming the native structured response where it does not — the
GraphQL passthrough taking no such flag, so the obligation SHALL be stated as *the response is consumed
as structured data*, never as *the flag is passed*, which would make an admitted call unconstructable.
**A zero exit whose output does not parse SHALL be a failure and SHALL NOT be interpreted as an empty
result** — an unparsed response read as an empty result would present a broken call as a board with no
entries — and that rule SHALL bind every data-consuming call identically, whichever route produced the
structured output. In-process filtering SHALL be permitted for projection only and SHALL NOT decide any
fact the record publishes.

**Diagnostics and data SHALL NOT be merged.** The contract SHALL prohibit redirecting the error stream
into the output stream, which can corrupt structured output, and a failure's reported detail SHALL be the
CLI's error output **verbatim, untruncated and unparaphrased**, because those messages are self-repairing
precisely by naming their own fix.

**The set of mutating verbs SHALL be a closed, enumerated prohibition** for every call outside the write
path, and the credential-changing commands SHALL be prohibited in **every** slice with no exception. That
prohibition's exception clause SHALL be anchored on the **write path itself** rather than on an archived
change identifier, and the enumerated verb set SHALL NOT change membership on account of the content
mutations, which add no subcommand to it.

**The GraphQL passthrough SHALL be admitted as a query everywhere, and as a mutation only on the write
path and only from the closed enumerated set of admitted mutations.** Outside the write path it SHALL be
a query and never a mutation. The prohibition on a non-idempotent HTTP method SHALL be stated as binding
an **explicitly set** method, the passthrough endpoint's own intrinsic method not being such a setting, so
that the rule does not read as forbidding the call the contract admits.

No contract call SHALL open a browser, and no contract call SHALL be interactive — every call SHALL be
fully specified on its arguments, and a call that would prompt SHALL be a contract violation.

#### Scenario: A body containing a JSON block and a dollar sign is written intact

- **WHEN** a consumer passes an entry body containing newlines, braces, double quotes, and a dollar sign
- **THEN** it is constructed without shell expansion, contains no carriage returns, and reaches the board
  byte-for-byte as composed

#### Scenario: The same body is written through the passthrough

- **WHEN** that same body is written by an admitted content mutation rather than by the project
  subcommand
- **THEN** it rides a variable rather than the query document, arrives as one raw-string argument built by
  the same non-expanding construction, carries LF line endings only, and is subject to no additional
  obligation

#### Scenario: A body written to a file and read back at the call site is admitted on no route

- **WHEN** a body construction that writes the composed body to a temporary file and reads it back with a
  command substitution at the call site is considered, on the body-carrying flag route or on the GraphQL
  variable route
- **THEN** it is admitted on neither, the single non-expanding construction is the only one specified,
  and that binding is read by construction rather than by flag spelling

#### Scenario: A body or title containing an equals sign

- **WHEN** a composed body or a title contains an `=` character and is passed as a `name=value` argument
- **THEN** the value is everything after the first `=`, the content is unchanged, and no per-value
  escaping rule is applied

#### Scenario: A failing call is never read as an empty board

- **WHEN** a data-consuming call exits non-zero, or exits zero with output that does not parse
- **THEN** it is treated as a failure carrying the CLI's error output, and it is not reported as a board
  with no entries

#### Scenario: Authentication is not detected from an exit status

- **WHEN** a call fails because the token lacks a required scope
- **THEN** the failure is not classified from its exit status, and authentication and scope remain
  decided by the preflight's own stages

#### Scenario: A read path never invokes a mutating verb

- **WHEN** a read operation runs against the board
- **THEN** it invokes no verb from the enumerated mutating set, runs no credential-changing command, uses
  no mutation and no explicitly set non-idempotent method on the GraphQL passthrough, opens no browser,
  and prompts for nothing

#### Scenario: A mutation is attempted outside the write path

- **WHEN** any call outside the write path is constructed against the GraphQL passthrough
- **THEN** it is a query, it is not one of the admitted mutations, and issuing a mutation there is a
  contract violation

### Requirement: The `gh` transport contract's consumer obligations bind every consumer

The obligations this transport contract defines SHALL bind every consumer of it, in every change that
lands one, and SHALL NOT be restated, relaxed, or re-derived per consumer.

**Two gates SHALL be taken, in this order.** The **first** is the configuration's own completeness
verdict, refused non-silently by the consuming command as its own first action and before its branch
guard, on its **two** grounds. The **second** is this contract's preflight verdict. A consumer SHALL NOT
reach the preflight on a configuration the first gate would refuse.

A consumer SHALL take the verdict, the resolved account and host, the board node identifier, and the
archive-reachability fact **from the preflight record**, and SHALL NOT re-derive, re-fetch, or infer any
of them.

A consumer SHALL apply the record's per-verdict stop scoping exactly as this contract defines it: an
operation SHALL be stopped when its required tier did not pass, and SHALL NOT be stopped when that tier
did.

A consumer that cannot proceed SHALL refuse **non-silently**. It SHALL NOT warn and continue, SHALL NOT
perform a partial operation, SHALL NOT substitute a different identity or board, and SHALL NOT read,
create, or write a local backlog file in place of the configured board, under any verdict and with no
override.

**No live repository file SHALL spell an MCP tool-namespace literal for this transport**, this
containment being stricter than the retired rule permitting exactly one file to spell one, and it SHALL
bind documentation as well as commands and skills. The containment SHALL be scoped to **this
transport's** namespace and SHALL NOT be stated as a repository-wide prohibition on MCP tool-namespace
literals as such: literals belonging to **unrelated** integrations remain legitimate, and a sweep written
as if they did not would either report a permanent false residue or license deleting a load-bearing name
from a skill this change does not touch.

#### Scenario: A consumer renders a verdict it took from the record

- **WHEN** a command that reaches the board runs the preflight and renders its verdict
- **THEN** it reads the verdict, the account, and the host from the preflight record, derives none of
  them, and stops exactly the operations whose required tier did not pass

#### Scenario: A consumer never falls back to a local file

- **WHEN** the preflight stops a consuming operation for any reason
- **THEN** the consumer refuses non-silently and no local backlog file is read, created, or written as a
  substitute

#### Scenario: No namespace literal for this transport survives anywhere

- **WHEN** the repository's skills, commands, and README are searched for an MCP tool-namespace literal
  belonging to this transport
- **THEN** no occurrence is found in any live file, while a literal belonging to an unrelated
  integration is left intact and is not reported as residue

### Requirement: The transport admits a content-body mutation addressed by the content node id

The contract SHALL admit a route by which an existing **non-draft** board item's content **title** and
**body** are written, and that route SHALL be the CLI's **GraphQL passthrough** invoking the content
type's own update mutation addressed by the **content node id**, carrying title and body in **one**
mutation. The admitted mutations SHALL be exactly two, one per non-draft content type, and SHALL be named
by their **literal spellings** — **`updateIssue`** for an issue-backed item and **`updatePullRequest`**
for a pull-request-backed one — rather than left to a generic description, an implementation that issued
some other operation being nonconforming while appearing to satisfy the admission. The admission SHALL be
**closed**: no other mutation SHALL be issued through the passthrough.

The two mutations' **target input field names differ and SHALL NOT be assumed uniform**: the issue
mutation takes its target under `id` and the pull-request mutation under `pullRequestId`, both being a
required node identifier, and both accepting an optional title and an optional body. The contract SHALL
name both spellings, an implementation that assumed one spelling for both failing on exactly one content
type and only against the rarer one.

The issue- and pull-request-editing **porcelain subcommands SHALL NOT be admitted** for this purpose, and
the reason SHALL be stated as a decision with **two grounds that resolve differently**:

- the porcelain's **repository coordinates** ground **dissolves** — those coordinates are what the board
  read does not publish and what the write path's existing refusal cites as unobtainable, while a global
  node identifier is itself the address and needs none;
- the porcelain's **blast-radius** ground **does not dissolve and SHALL be recorded as accepted**: an
  admitted content mutation writes a **real repository issue or pull request body**, visible outside the
  board and recorded in that object's own edit history. The contract SHALL state this consequence in
  terms and SHALL NOT present the node-identifier route as removing it.

The admitted mutations SHALL write **only** a title and/or a body. They SHALL NOT set state, labels,
assignees, milestones, or project membership; SHALL NOT create, close, delete, lock, or transfer an issue
or pull request; and SHALL NOT be used to write any **board field value**, which remains the field-value
route's. The board node identifier SHALL NOT be an input to them, that requirement belonging to the
field-value route alone.

The content node identifier SHALL be a **transport dispatch coordinate and SHALL NOT be an entry
identity**: it SHALL NOT enter the entry model, any report, or any identifier comparison, and it SHALL NOT
be conflated with the board item's own node id or with the board node identifier. **This contract SHALL
NOT state how the content node identifier is obtained**, that being the read path's.

A response carrying a non-empty GraphQL error list SHALL be a **failure regardless of exit status**, and
SHALL NOT be read as a partial success or as a landed write.

#### Scenario: A non-draft content body is written through the passthrough

- **WHEN** the write path needs to write an existing issue-backed board item's title and body
- **THEN** it issues the admitted issue update mutation through the GraphQL passthrough, addressed by the
  content node identifier, carrying both the title and the body in one mutation, and passing no board
  node identifier

#### Scenario: The two mutations' target field names are not interchangeable

- **WHEN** the contract's admitted-mutation enumeration is read
- **THEN** it names the issue mutation's target field and the pull-request mutation's target field
  separately, rather than describing one target field shared by both

#### Scenario: The porcelain rejection's second ground survives the admission

- **WHEN** the contract's account of why the editing porcelain is not admitted is read
- **THEN** the repository-coordinates ground is recorded as dissolved by the node-identifier route, while
  the blast-radius ground is recorded as accepted, stating that the admitted mutation writes a real
  repository object outside the board

#### Scenario: The admission is closed rather than open-ended

- **WHEN** a consumer needs to change something other than a title or a body on a non-draft item's content
- **THEN** no mutation for it is admitted, the enumerated set carries exactly the two update mutations,
  and board field values remain written by the field-value route

#### Scenario: A mutation response carries errors alongside a zero exit

- **WHEN** an admitted mutation returns a response carrying a non-empty GraphQL error list while the call
  exits zero
- **THEN** it is treated as a failure carrying that output, and it is not reported as a landed or
  partially landed write

### Requirement: The content-write token scope is disclosed on the record and adds no stage, verdict, or label

Writing a body onto a repository issue or pull request SHALL be understood to require the **repository**
token scope — `repo`, or `public_repo` for public repositories only — which is **not** a Projects scope
and is **not** what the Projects-scope mapping decides. The contract SHALL publish that determination on
the preflight record as a **disclosure**, under the field name **`contentScope`** — that field name and
its literals SHALL be used verbatim by every consumer, this field being the seam a later write path
reads, exactly as the archive-reachability field's name and literals are.

The determination SHALL be resolved **inside the existing token-scope stage, from the authentication
stage's own output**, issuing **no second call** and making **no second observation**, so the *the scope
stage costs no call* property is preserved. It SHALL be **initialized before the first stage runs**, so
that every early return carries a defined value out with it, for the same reason the archive-reachability
fact is initialized there.

The determination SHALL be exactly one of three literals — `"yes"`, `"no"`, `"indeterminate"` — mirroring
the write-capability determination's literals, and SHALL never be null. The mapping SHALL be: the
full repository scope present resolves `"yes"`; the public-only repository scope present without the full
one resolves `"indeterminate"`, whether the target repository is public being a fact **no stage reads**;
neither present with established scopes resolves `"no"`; and scopes that could not be established resolve
`"indeterminate"`.

**It SHALL NOT change the verdict.** It SHALL NOT add a verdict to the closed set of three, SHALL NOT add
a stage to the four, SHALL NOT introduce a stopping branch of its own, and SHALL NOT add a label to the
STOP message's invariant set of six. The asymmetry against the write-capability determination SHALL be
justified in place: with neither Projects scope **no** backlog operation can reach the store at all,
whereas with no repository scope **every draft entry write and every board field-value write still
works** — so refusing on this ground would refuse a provably working configuration.

The determination SHALL be a **disclosure and SHALL NOT be an authorization guarantee**, even at `"yes"`:
repository- and organization-level permissions are not token scopes, so the contract SHALL NOT state or
imply that any particular content write will be permitted, and a permission failure SHALL remain a
**runtime error of the write path** rather than being retro-classified as a preflight failure.

A consumer **MAY** refuse a planned content write ahead of dispatch on a determinate `"no"`. A consumer
**SHALL NOT** treat `"indeterminate"` as `"no"`, sessions whose tokens report no scopes at all being
ordinary. A consumer **SHALL NOT** convert either value into a preflight stop, and SHALL NOT render such a
refusal through the six-label STOP message, which renders preflight-stopping verdicts only; a refusal a
consumer chooses to make SHALL name the refreshing command as the **user's** action, ptp running a
credential-changing command remaining prohibited with no exception.

#### Scenario: A Projects-scoped token without the repository scope

- **WHEN** all four stages pass, the token carries the write-capable Projects scope, and it carries
  neither repository scope
- **THEN** the verdict is `ready`, the record discloses the content-write determination as `"no"`, no
  stage was added, no verdict was added, and the preflight stops nothing on that ground

#### Scenario: A token reporting no scopes at all

- **WHEN** the authentication output carries no interpretable scope list
- **THEN** the content-write determination is `"indeterminate"`, and a consumer does not treat it as a
  refusal

#### Scenario: Only the public-repository scope is granted

- **WHEN** the token carries the public-only repository scope and not the full one
- **THEN** the determination is `"indeterminate"`, because no stage established whether the target
  repository is public, and neither `"yes"` nor `"no"` is reported

#### Scenario: The determination is defined on a stopping path

- **WHEN** the preflight stops at the binary or authentication stage
- **THEN** the record still carries a defined content-write determination, it being initialized before the
  first stage rather than assigned after the verdict branches

#### Scenario: A permitted-looking token is refused by the repository

- **WHEN** the determination is `"yes"` and an admitted content mutation is refused by the server for lack
  of repository permission
- **THEN** that failure is handled as a runtime error of the write path, and the preflight is not restated
  as having failed

### Requirement: An obligation whose subject is the composed value binds the value and not the whole argument

An obligation whose subject is the composed **value** SHALL bind that value and SHALL NOT bind the whole
argument that carries it.

The shell-invocation contract states that on the GraphQL passthrough the **whole variable argument** —
spelled `name=value` — is the one argument the composed body's emission obligations govern. That statement
SHALL be read as binding the obligations whose subject **is the argv encoding**, and SHALL NOT be read as
binding an obligation whose subject is the composed **value** itself.

**Where an obligation's subject is the composed value rather than its argv encoding, its subject on the
passthrough SHALL be the value portion after the first `=`, and SHALL NOT be the whole `name=value`
element.** An argument spelled `body=` is a **present, non-empty argument whose value is empty**, so
reading a presence-or-integrity obligation over the element rather than over the value would satisfy that
obligation on **precisely the input it exists to reject**.

**This rule SHALL fix the obligation's subject and SHALL NOT decide its outcome.** Whether a given value
passes or refuses is the obligation's own question, answered in its normative home; this contract only
determines **what the obligation is asked about** on this route. In particular, an empty value portion
SHALL NOT be refused **by this rule** — a value that was composed empty passes on this route exactly as it
does on any other, and a value that fails does so on the obligation's terms rather than on its argv
spelling.

This SHALL be recorded as an **application of the existing rule** that a `name=value` argument's value is
everything after the first `=`, and SHALL NOT be recorded as a new obligation, as a per-route obligation,
or as a restatement of the obligations themselves. The obligations' **single normative home SHALL remain
the write path's own statement of them**, and this contract SHALL continue to bind them **by reference**,
neither restating nor renumbering them.

The rule that **no obligation is added for either route** SHALL remain true and SHALL be stated as the
**per-route** prohibition it has always been: it forbids one route acquiring an obligation the other does
not have, and SHALL NOT be read as constraining how many obligations the home states.

#### Scenario: An empty value on the passthrough is judged on its value, not on its argument prefix

- **WHEN** a presence-or-integrity obligation is evaluated for a value passed on the GraphQL passthrough
  as a `name=value` argument whose value portion is empty, and a **non-empty** value was composed
- **THEN** the obligation is evaluated over the value portion after the first `=` rather than over the
  whole element, it fails on the obligation's own terms, and the operation refuses before dispatch — the
  non-empty `name=` prefix never satisfying it

#### Scenario: A composed-empty value on the passthrough is not refused by this rule

- **WHEN** the same obligation is evaluated for a value whose value portion is empty and which the
  operation composed empty
- **THEN** the obligation is still evaluated over the value portion rather than the whole element, and
  this contract's subject rule contributes no refusal — the outcome being the obligation's own, decided in
  its normative home

#### Scenario: The count of obligations changing does not add a per-route obligation

- **WHEN** the obligations' normative home states a further obligation binding every route identically
- **THEN** this contract's citation reflects the new count, the *no obligation added for either route*
  rule remains true, and this contract still neither restates nor renumbers the obligations

### Requirement: The `backlog.*` board identity resolves through the workspace-scoped layered merge

The layered resolution of the `backlog.*` keys SHALL follow the layered configuration contract owned by
`ptp-workspace`, **citing** that owner and restating neither its layer list nor its precedence, so that
the added **workspace-root** layer reaches board identity through that one contract rather than through
a second enumeration in this capability. Only the granularity this capability owns SHALL be stated
here: the unit of override is the individual key for `backlog.projectOwner` and `backlog.projectNumber`,
and the individual **status key** for `backlog.statusOptions`.

The four load-bearing properties SHALL survive the added layer unchanged: per-key independence across
every layer the contract supplies; a key's default applying only when **no** layer supplied a valid
value; trimming applying to the **resolved** value and not only to the validity test; and resolution
that **never throws and never STOPs**. The per-status consequences SHALL likewise survive: per-status
independence, the per-row default applied by `ptp-backlog`'s merge rather than substituted by this
resolver, trimming of the resolved names, and an empty row being invalid rather than a wildcard. A
layer that is missing, unreadable, unparseable, non-object-rooted, or whose `backlog` value is not an
object SHALL be skipped **whichever layer it is**.

Where the resolved workspace root **is** the repository root, `backlog.*` SHALL resolve to exactly what
it resolves to today, so such a repository resolves unchanged and no user action is required. How the contract reaches that outcome for a duplicated candidate SHALL be left to
`ptp-workspace` and SHALL NOT be restated here.

Adding the layer SHALL NOT resurrect the retired `backlog.mcpServer`: it SHALL be read at **no** layer.
No configuration key SHALL be added by this scoping — board identity SHALL remain owner-login plus
project-number, and no key SHALL name the transport's acting **account**, endpoint, server, or host,
that identity being resolved by `gh` rather than configured.

Nothing in this resolution SHALL key on the workspace **slug**. What is rooted at the workspace **root
path** — the workspace's identity per `ptp-workspace` — is the *resolution*, meaning which configuration
a workspace reads; the identity it resolves to SHALL remain owner-login plus project-number. Two
distinct workspace roots whose derived slugs happen to collide SHALL therefore still resolve
independently, each from the configuration at its own root path, and whether their two resolutions land
on the same board SHALL depend only on the owner and number they resolve — never on the slug. This capability therefore SHALL NOT own slug-collision detection, and
SHALL NOT be named as its owner by any artifact. Its declining SHALL NOT leave the concern unassigned:
under the `workspace` capability's own handoff of it to a later capability that **keys on the slug**, it
falls to the capability that derives ptp **branch names** from the slug — the only surface that keys on
the slug rather than on the workspace root path — and SHALL NOT be left with no owner.

#### Scenario: A workspace layer overrides only the project number

- **WHEN** an earlier layer the contract supplies gives a valid `backlog.projectOwner` and
  `backlog.projectNumber`, and the workspace-root layer gives only a valid `backlog.projectNumber`
- **THEN** the resolved identity carries that earlier layer's owner and the workspace-root number, the
  override having applied per key rather than per block

#### Scenario: A repository with no workspace layer resolves exactly as before

- **WHEN** the resolved workspace root is the repository root
- **THEN** the resolution is identical to the one that same repository gets today, and no key, default,
  or trimmed value differs

#### Scenario: An invalid workspace-layer value is ignored without throwing

- **WHEN** the workspace-root layer's `backlog.projectOwner` is whitespace-only, contains a `/`, or is
  not a string, while its `backlog.projectNumber` is a valid integer
- **THEN** the earlier layer's `projectOwner` stays in force, the workspace layer's `projectNumber` is
  applied, and resolution neither throws nor STOPs

#### Scenario: Two workspaces whose slugs collide still resolve independently

- **WHEN** two distinct workspace roots in one repository derive the same workspace slug
- **THEN** each resolves from the configuration at its own workspace root path, the owner-and-number
  pair each resolves is unaffected by the collision, and this capability detects, reports, and refuses
  nothing about it

#### Scenario: The retired key is not read at the new layer

- **WHEN** any layer the contract supplies carries a `backlog.mcpServer` value
- **THEN** it is not read, not reported as an error, not warned about, and not removed

### Requirement: The completeness verdict is evaluated once on the workspace-merged resolution

The board-configuration completeness verdict SHALL be evaluated **once, on the resolved combination of
every layer the contract supplied** — never per layer, and never on a fixed layer count, the contract
supplying no workspace layer where no workspace root resolves — and SHALL remain the single invariant
that the configuration is
**complete** when `projectOwner` and `projectNumber` both resolved. Its `missing` list SHALL carry
fully-qualified configuration key names, and `statusOptionOverrides` SHALL remain an object under every
outcome, `{}` when no layer supplied a valid value.

The cross-layer half-configuration consequence SHALL be restated under the added layer — a workspace
layer supplying only one of the two keys inherits the other from an outer layer and can resolve complete
against the wrong board — and SHALL remain documented and deliberately unenforced, whole-block
precedence for one key group being a divergence from how every other ptp parameter resolves.

The capability preflight's memoization key SHALL remain the **resolved board identity** and SHALL NOT
gain a workspace component, two workspaces resolving the same owner and number addressing the same
board.

Every exemplar of a resolved owner, board, or account in this contract SHALL remain a placeholder and
SHALL NOT be populated with a live account, owner, or board.

#### Scenario: Completeness spans the layers rather than requiring one of them

- **WHEN** an earlier layer the contract supplies gives `backlog.projectOwner` and the workspace-root
  layer gives `backlog.projectNumber`
- **THEN** the verdict is complete, its `missing` list is empty, and no layer is required to have
  carried both keys

#### Scenario: Two workspaces on one board share the memoized preflight

- **WHEN** two workspace roots resolve the same `projectOwner` and `projectNumber`
- **THEN** the preflight key is that resolved pair, with no workspace component, and one ptp invocation
  runs the ladder at most once

