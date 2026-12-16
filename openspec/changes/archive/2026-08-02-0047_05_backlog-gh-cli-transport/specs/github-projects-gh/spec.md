## ADDED Requirements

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
host, the token source, the established scopes, the write-capability determination, the **last stage
reached**, the resolved **board node identifier**, the verdict, the likely cause, and the
archive-reachability fact defined by the requirement below.

The record SHALL NOT carry a transport server name, a tool namespace, a list of present capabilities, or
a list of missing capabilities. The **last stage reached** SHALL serve in place of the capability lists,
naming the layer that failed and the repair that addresses it rather than a symptom.

Every field SHALL have a **defined value under every verdict**; the record SHALL define no "value not
produced" state, and no consumer SHALL be required to render one. The established scopes SHALL always be
a list and SHALL NOT be null, so a consumer iterates them without a nullity check. The write-capability
determination, the last stage reached, the verdict, and the archive-reachability fact SHALL never be
null. The likely cause SHALL be null **only** for the `ready` verdict and SHALL be non-null for both
verdicts that stop an operation. The board node identifier SHALL be non-null exactly where the board
stage passed and null otherwise.

The board node identifier SHALL be published on the record rather than re-fetched by a consumer, because
the CLI requires it on every field write against a non-draft item, and because a re-fetch could observe a
different board than the one the preflight admitted. It SHALL be a **transport dispatch coordinate and
SHALL NOT be an entry identity**: an entry's identity remains the board item's own node id, and the board
identifier SHALL NOT enter the entry model, any report, or any identifier comparison.

Consumers SHALL take the verdict, the account, the host, the board node identifier, and the
archive-reachability fact **from this record** and SHALL NOT re-derive any of them.

#### Scenario: A consumer reads the record without nullity checks

- **WHEN** a consumer reads the record under any of the three verdicts
- **THEN** the established scopes are a list, the write-capability determination, the last stage reached,
  the verdict, and the archive-reachability fact are all non-null, and the consumer needs no special case
  for an absent value

#### Scenario: A stopping verdict names its failing stage

- **WHEN** the preflight stops at the authentication stage
- **THEN** the record's last-stage-reached field names authentication, the board node identifier is null,
  the cause is non-null, and no list of present or missing capabilities appears on the record

#### Scenario: The board identifier is never used as an entry identity

- **WHEN** a consumer dispatches a field write using the record's board node identifier
- **THEN** that identifier is used only as a dispatch coordinate, and the entry's own identity remains the
  board item's node id in every report and every comparison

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

The contract SHALL bind the established value in **exactly one place**, together with its evidence, and
SHALL mark it as an assumption that a later slice MAY correct **upward on positive schema evidence
only**, naming that slice. Correcting it SHALL be an edit to that one place rather than to any consumer.

**The established value SHALL be `false`**, on the evidence that the item-listing surface admitted here
exposes no include-archived input and that the underlying item connection returns only non-archived
items. That binding SHALL name **`0047_06_backlog-gh-read-path`** as the **single** slice permitted to
correct it upward, and SHALL be the only place the value is **bound**, so the correction is one edit at
one line. The exactly-one invariant SHALL be read over **bindings**, not over occurrences: a statement
*about* the binding — this requirement, its scenario, a consumer citing the fact — is not itself a
binding and SHALL NOT be counted as a second one, since a rule that forbade the value being *mentioned*
twice would forbid specifying it at all. Leaving the value unbound at this level SHALL NOT be conformant:
an unbound value gives a later upward correction nothing to correct, and leaves a reader of the published
capability unable to tell what the transport actually establishes.

Three absolutes SHALL bind. The fact SHALL NOT be inferred from how many archived items a call returned,
a complete listing of a board holding no archived items being indistinguishable from an archive-limited
listing. The fact SHALL **fail closed**: absent positive schema evidence it SHALL NOT be reported as
reachable, because being wrong toward not-reachable withholds the ready set and is repaired by one
correction, while being wrong toward reachable causes the backlog runner to execute the **wrong epic**,
discovered late. The fact SHALL NOT change the verdict, SHALL NOT add a verdict to the closed set of
three, and SHALL NOT add a label to the STOP message's invariant label set.

Consumers SHALL treat **not reachable** and **not established** identically — as archived items not being
reachable — the two being distinguished only so the reported reason is honest, and SHALL treat only
**reachable** as establishing full scope.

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
- **THEN** exactly one place **binds** the established value, that binding reads `false` and carries its
  evidence, it is marked as correctable upward on positive schema evidence only, and it names
  `0047_06_backlog-gh-read-path` as the single slice that may correct it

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
quoting crosses a pipe boundary and no second binary is required. The single admitted exception SHALL be
**materializing an already-composed body** from a temporary file the caller itself wrote, which computes
nothing and introduces no second process into the call's meaning; the prohibition SHALL be stated with
that exception rather than absolutely, so that the body-construction rule below and this rule do not
contradict each other. Composing a body in a **statement that precedes the call**, the call itself then
passing only the composed value, SHALL NOT be an exception at all, being outside a contract call rather
than within one — and the contract SHALL say so, so that its own prescribed body construction is not read
as a violation of its own prohibition.

**Every value originating in configuration, on the board, or in an entry SHALL be passed as its own
argument**, and SHALL NOT be interpolated into a single command string, so that a value containing a
quote, a dollar sign, or a brace requires no per-value escaping rule.

**A multi-line body SHALL be passed without shell expansion.** The contract SHALL specify a non-expanding
construction — a single-quoted heredoc captured into a variable, or a temporary file read at the call
site — and SHALL prohibit constructions that expand or reinterpret the body's contents. A body SHALL
carry **no carriage returns**: a carriage return surviving into a body is stored on the board and then
breaks the metadata block's byte-for-byte preservation rule on the next read.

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
path, and the credential-changing commands SHALL be prohibited in **every** slice with no exception. The
GraphQL passthrough SHALL be admitted **read-only**: a query, never a mutation, and never with a
non-idempotent HTTP method outside the write path. No contract call SHALL open a browser, and no contract
call SHALL be interactive — every call SHALL be fully specified on its arguments, and a call that would
prompt SHALL be a contract violation.

#### Scenario: A body containing a JSON block and a dollar sign is written intact

- **WHEN** a consumer passes an entry body containing newlines, braces, double quotes, and a dollar sign
- **THEN** it is constructed without shell expansion, contains no carriage returns, and reaches the board
  byte-for-byte as composed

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
  no non-idempotent method on the GraphQL passthrough, opens no browser, and prompts for nothing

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
