# github-projects-mcp — delta for 0045_02_configurable-status-options

The transport skill gains a fourth `backlog.*` key. The only requirement that changes is the ownership
statement, which must make the split explicit: this skill owns the **key** and publishes the validated
**overrides**, while `ptp-backlog` keeps the **default table**, the **merge**, and the **collision
rule**.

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

**The `backlog.*` keys this skill owns SHALL include `backlog.statusOptions`**, and the skill SHALL
state that this key is the **only** one of them whose members sit at a **three-level** JSON path
(`["backlog","statusOptions",<status>]`) rather than the two-level depth every other ptp parameter uses.
Any claim that the `backlog` parameters match every existing ptp parameter's depth SHALL be amended
rather than left standing.

**The ownership split for `backlog.statusOptions` SHALL be stated explicitly and SHALL NOT be
collapsed.** This skill SHALL own the key's JSON path, its kind, its per-status-key validity rules, its
layered forgiving resolution, and the publication of the **validated per-status overrides** on the
configuration verdict. It SHALL NOT hold the built-in default option table, the merge of overrides onto
that table, the resolved table's matching semantics, or the collision rule — those SHALL belong to
`ptp-backlog`, which already owns the board mapping. Consequently this skill SHALL be able to publish
its overrides without knowing the default table.

**The completeness verdict SHALL gain exactly one field for this key: `statusOptionOverrides`.** Its
value SHALL be an object keyed by entry status value, carrying only those statuses for which some layer
supplied a valid value, each mapped to that status's resolved, trimmed, de-duplicated list of names. It
SHALL be **present under every completeness outcome and SHALL always be an object, never null or absent**
— `{}` when no layer supplied any valid value — so a consumer reads it without a presence or nullity
check, the same property `complete`, `missing`, and `mcpServerInvalid` already carry. A status absent
from `statusOptionOverrides` SHALL mean *no override resolved for this status*; the verdict SHALL NOT
substitute that status's built-in default row, because applying the default is the merge, and the merge
belongs to `ptp-backlog`. The verdict SHALL NOT carry a collision field, a resolved table, or the default
table.

#### Scenario: The overrides field is always an object

- **WHEN** no config layer supplies any valid `backlog.statusOptions` value, whatever the completeness
  outcome
- **THEN** the verdict carries `statusOptionOverrides` as `{}` — present, an object, and not null — and
  carries no defaulted rows, no resolved table, and no collision field

**The separation of ownership SHALL bind this skill's own content, not the backlog contract's
evolution.** This skill SHALL NOT define, restate, or alter the backlog's entry model, read protocol,
validation vocabulary, status transition table, status option table, or ready-set definition — those
belong to `ptp-backlog` and SHALL be changed only by a change that owns them. This clause SHALL NOT be
read as freezing that contract: a consumer slice that owns `ptp-backlog` MAY replace any part of it, and
doing so SHALL NOT violate this requirement.

#### Scenario: A later slice needs a Projects tool name

- **WHEN** a ptp slice needs the resolved configuration, the namespace, the required tool set, or the
  failure behavior for a GitHub-Projects backlog operation
- **THEN** it references the `ptp-github-projects-mcp` skill for them, rather than restating any of them
  or composing its own `mcp__` literal

#### Scenario: The transport skill states no backlog contract of its own

- **WHEN** the transport skill's text is inspected
- **THEN** it defines the configuration, the namespace, the tool set, the preflight, the record and the
  STOP message, and it defines no entry model, no read protocol, no validation vocabulary, no
  transition table, no status option table and no ready-set rule

#### Scenario: The status-option key is resolved here and merged elsewhere

- **WHEN** `backlog.statusOptions` is resolved
- **THEN** the transport skill validates and layers it per status key and publishes the resulting
  overrides on the configuration verdict, and the built-in default table, the merge onto it, and the
  collision rule are found in `ptp-backlog` rather than restated here

#### Scenario: The depth claim is amended rather than left standing

- **WHEN** the transport skill's `backlog.*` configuration section is inspected
- **THEN** it lists four keys, and it states that `backlog.statusOptions` is a map whose members sit one
  level deeper than every other ptp parameter rather than claiming that all `backlog` keys match the
  usual depth
