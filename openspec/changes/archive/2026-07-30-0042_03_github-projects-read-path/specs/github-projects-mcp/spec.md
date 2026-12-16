# github-projects-mcp — delta for 0042_03_github-projects-read-path

The transport capability was shipped **inert**: it defined the configuration resolution, the namespace
rule, the tool set, the preflight and its record, and then stated that nothing consumed any of it. This
change is its first consumer, so the inertness claim stops being true and is retired rather than left to
contradict the read path.

One further requirement is **modified rather than removed**: the skill-ownership requirement carries a
clause stating that the backlog's schema, IO protocol, id allocation, validation vocabulary, transition
table and ready-set definition *"SHALL remain exactly as defined"*. Its intent is that the **transport
skill** does not touch them; read literally it is a standing freeze on the backlog contract, which this
change replaces. The clause is narrowed to its intent — the title is right, so MODIFIED is the correct
shape here rather than REMOVED + ADDED. Its pattern list is also corrected: `ptp-backlog` is no longer
"the backlog file".

Nothing else in the capability changes. The namespace rule, the tool set, the preflight, the record and
the STOP message are consumed exactly as specified and are not restated here.

## MODIFIED Requirements

### Requirement: A single canonical skill owns the GitHub Projects MCP transport contract

The system SHALL provide a single canonical skill (`ptp-github-projects-mcp`) that owns the GitHub
Projects MCP transport contract for the backlog: the layered `backlog.*` configuration resolution and
its completeness verdict, the tool-namespace derivation rule, the closed set of Projects tools a
GitHub-backed backlog requires, the capability preflight and its verdicts, the preflight record
consumers read, and the shape of the preflight's STOP message.

The skill SHALL be a pure prose contract in the same single-source-of-truth pattern as
`ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role
resolution), `ptp-parallel-fanout` (fan-out safety), and `ptp-backlog` (the backlog store contract): it
SHALL read no file on its own, SHALL write no file, SHALL run no git command, and SHALL edit nothing.
Every consumer SHALL reference it rather than restating any part of it.

**The separation of ownership SHALL bind this skill's own content, not the backlog contract's
evolution.** This skill SHALL NOT define, restate, or alter the backlog's entry model, read protocol, id
allocation, validation vocabulary, status transition table, or ready-set definition — those belong to
`ptp-backlog` and SHALL be changed only by a change that owns them. This clause SHALL NOT be read as
freezing that contract: a consumer slice that owns `ptp-backlog` MAY replace any part of it, and doing
so SHALL NOT violate this requirement.

#### Scenario: A later slice needs a Projects tool name

- **WHEN** a ptp slice needs the resolved configuration, the namespace, the required tool set, or the
  failure behavior for a GitHub-Projects backlog operation
- **THEN** it references the `ptp-github-projects-mcp` skill for them, rather than restating any of them
  or composing its own `mcp__` literal

#### Scenario: The transport skill states no backlog contract of its own

- **WHEN** the transport skill's text is inspected
- **THEN** it defines the configuration, the namespace, the tool set, the preflight, the record and the
  STOP message, and it defines no entry model, no read protocol, no id allocation, no validation
  vocabulary, no transition table and no ready-set rule

## REMOVED Requirements

### Requirement: The transport contract is defined but consumed by nothing in this change

**Reason**: The requirement's whole subject is that no command, skill, agent, or workflow runs the
preflight, reads the record, derives a namespace, or calls a Projects tool, and that the README says so.
This change runs the preflight on every `/ptp:backlog`, reads the record's namespace and verdict, and
renders that verdict in the view — so the requirement makes a forward-looking claim this change
falsifies, exactly as *This change ships the backlog contract without a writer* did in the `backlog`
capability. A requirement that no longer describes any reachable behavior is removed rather than left to
contradict the contract that replaced it.

**Migration**: Replaced by *The transport contract's consumer obligations bind every consumer* below,
which carries forward the three obligations the removed requirement created — the per-verdict stop
scoping, the never-silently-proceed prohibition, and taking the namespace from the record rather than
composing an `mcp__` literal — and drops only the inertness. The README statement that nothing consumes
the contract yet is likewise superseded: the read path consumes it, and the README documents that
instead.

## ADDED Requirements

### Requirement: The transport contract's consumer obligations bind every consumer

The obligations the GitHub Projects transport contract defines SHALL bind every consumer of it, in every
change that lands one, and SHALL NOT be restated, relaxed, or re-derived per consumer.

A consumer SHALL take the tool namespace from the preflight record and SHALL NOT compose an `mcp__`
literal of its own. This SHALL bind documentation as well as commands and skills.

A consumer SHALL apply the record's per-verdict stop scoping exactly as the record defines it: an
operation SHALL be stopped when its required tool tier did not fully resolve, and SHALL NOT be stopped
when that tier did.

A consumer that cannot proceed SHALL refuse **non-silently**. It SHALL NOT warn and continue, SHALL NOT
perform a partial operation, SHALL NOT substitute a different MCP server, and SHALL NOT read, create, or
write a local backlog file in place of the configured board, under any verdict and with no override.

#### Scenario: A consumer renders a verdict it took from the record

- **WHEN** a command that reaches the board runs the preflight and renders its verdict
- **THEN** it reads the verdict and the namespace from the preflight record, composes no `mcp__` literal
  of its own, and stops exactly the operations whose required tier did not resolve

#### Scenario: A consumer never falls back to a local file

- **WHEN** the preflight stops a consuming operation for any reason
- **THEN** the consumer refuses non-silently and no local backlog file is read, created, or written as a
  substitute
