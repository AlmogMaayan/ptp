## MODIFIED Requirements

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
names containing `project`, and SHALL NOT substitute a similarly-named server for the one resolved.
Exactly one namespace SHALL be probed. The set of sources from which a server name may be resolved at all
SHALL be closed by the two-source requirement below rather than by a prohibition phrased over servers the
user did not name; such a phrasing SHALL NOT be used, because in the unset case the user names no server
while the contract mandates the fixed constant, so the phrasing forbids the behaviour it requires and
must be narrowed by every reader to a meaning that no longer covers adoption from observation.

No consumer outside this skill SHALL compose an `mcp__` literal; consumers SHALL take the namespace from
the preflight record. This containment SHALL bind documentation as well, so that the project README
describes the derivation and names the server without spelling an `mcp__` literal of its own.

#### Scenario: A configured server name contains only allowed characters

- **WHEN** `backlog.mcpServer` resolves to a hyphenated, mixed-case server name
- **THEN** the derived namespace wraps that name unchanged between the `mcp__` prefix and the `__`
  suffix, with the hyphens and case preserved and nothing replaced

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

## ADDED Requirements

### Requirement: The resolved server name has exactly two sources and is never adopted from observation

The resolved server name SHALL come from **exactly two** sources: a configuration layer's
`backlog.mcpServer`, or — when that key is unset in **every** layer — this contract's fixed constant.
**There SHALL be no third source**, and the enumeration SHALL be stated positively and declared
exhaustive, so that the unset case is covered by naming the constant as an admissible source rather than
by carving an exception out of a prohibition.

A server name SHALL NOT be resolved **because** it was observed in the session's tool inventory,
**because** it appears in this contract's own evidence table or examples, **because** a sibling document
names it, or **because** it was inferred from a live `mcp__…__` namespace. Adopting a name on any of
those grounds SHALL be a contract violation regardless of how plausible the name looks, how many GitHub
servers are connected in the session, or whether the adopted server would in fact answer.

**The test SHALL be the *source* of the resolution, never whether the resulting string also occurs
somewhere in this contract.** Stating it the other way would forbid the behaviour this contract
mandates: the fixed constant necessarily appears in the evidence table — that row is precisely what
grounds the constant — so a rule phrased over mere appearance would make the mandated unset-case
resolution inadmissible, reproducing in mirror image the self-undermining phrasing this requirement
replaces. An occurrence in the evidence table or an example therefore confers **no** standing on a name
and removes **none** from a name that the configured key or the constant independently supplies.

This requirement SHALL be stated **alongside** the no-fuzzy-matching rule and SHALL NOT be merged into
it. The two forbid different things — fuzzy matching governs matching a name against a name, while this
governs where a name may come from at all — and merging them would let the merged rule inherit the
ambiguity that the narrower phrasing carried in the unset case.

Where the configuration supplies no server name and the contract's constant is used, that SHALL be
disclosed at every **user-facing** rendering position, with **no configuration key named as the source**.

**The preflight record is expressly not such a position.** It is a machine-facing seam with a fixed,
fully-defined field set that this change does not widen, and it carries no provenance field; the
disclosure obligation SHALL therefore fall on the surfaces a user actually reads — the board-identity
header and the STOP message's `server:` label — and SHALL NOT be read as requiring a new record field or
any change to that seam. The record remains subject to the **exemplar** rule below, which is a different
obligation: not putting a real-looking name in an example needs no carrier.

#### Scenario: A live server in the session is not adopted

- **WHEN** no configuration layer sets `backlog.mcpServer` and the session's tool inventory advertises one
  or more GitHub MCP servers by name
- **THEN** the resolved server name is the contract's fixed constant, no observed server name is adopted,
  and no observed server's namespace is probed

#### Scenario: A name from the contract's own examples is not adopted

- **WHEN** a server name appears in this contract's namespace-evidence table, its preflight-record
  example, or its STOP-message exemplar, and no configuration layer sets `backlog.mcpServer` to it
- **THEN** that appearance confers no standing, and the name is never used as the resolved server name
  for any invocation

#### Scenario: The fixed constant is admissible even though it appears in the evidence table

- **WHEN** `backlog.mcpServer` is unset in every layer and the fixed constant is also one of the rows of
  the namespace-evidence table
- **THEN** the constant is still the resolved server name, its appearance in the table neither making it
  inadmissible nor being the reason it was chosen

#### Scenario: The two-source rule is stated separately from fuzzy matching

- **WHEN** the transport contract is read
- **THEN** the two-source rule appears as its own rule alongside the no-fuzzy-matching rule, which
  retains its own prohibitions on scanning visible tools for names containing `project` and on
  substituting a similarly-named server

### Requirement: The transport contract's examples are evidence, never an adoptable server menu

The transport contract's namespace-derivation table SHALL remain a table of **observed** name-to-prefix
pairs, because the derivation rule's authority rests on it being observation rather than documentation,
and substituting invented rows would turn the contract's evidence into fiction. The table SHALL carry an
explicit statement that its rows are observations of a derivation and **never** a menu of servers to
adopt, bound to the two-source requirement above.

A **rendering-position exemplar** — any filled-in example of a value a consumer must itself emit,
including the preflight record's `serverName` and `namespace` fields and the STOP message's `server:` and
`namespace:` lines — SHALL be populated with a **manifestly illustrative placeholder**, and SHALL NOT be
populated with any name that could be a real server's. Such an exemplar is a template rather than a
fact, and a real-looking name placed in a template reads as a value to copy.

**The prohibition SHALL be stated over a decidable property, not over session liveness.** Which servers
are live in a session is unknowable to a reader of this contract, varies per user, and changes over
time, so "not live in the session" is not a condition any reviewer or verification can discharge. The
binding test SHALL instead be both of: the placeholder is **self-evidently a placeholder** on its face,
and it **reuses no name appearing anywhere in this contract outside the rendering exemplars
themselves** — in particular none from the namespace-evidence table or the hazard rationale, the two
places real names legitimately survive. A **single** placeholder MAY be shared by every rendering
exemplar, and sharing it SHALL NOT be read as a breach of that test; requiring a distinct placeholder
per exemplar would suggest the choice of name carried meaning, which is the opposite of the point.
Session liveness is the **reason** for the rule and SHALL be recorded as such; it is not the rule's test.

A neutralized exemplar SHALL keep its derivation visibly consistent between the server name and the
namespace, that demonstration being the exemplar's purpose, and SHALL keep the source annotation on the
`server:` line.

Prose that names real servers in order to **argue that a hazard is real** — that several plausible GitHub
servers can be live in one session and that guessing wrong writes to the wrong organization's board —
SHALL be permitted to keep those names, that naming being the argument itself, and SHALL be positioned
under the two-source requirement so that it reads as a hazard inventory rather than as a catalogue.

The literal-namespace containment invariant SHALL survive this neutralization unchanged: a
GitHub-Projects `mcp__…__` literal SHALL continue to appear in exactly one live **executable-prose**
file — that is, one file among `skills/`, `commands/`, and the project README, the surfaces a consumer
actually executes.

**The invariant's domain SHALL be stated rather than left implicit.** Published OpenSpec capability
files are not in it and SHALL NOT be counted as breaches: a spec that pins the derivation rule must
quote derived namespaces to be testable at all, and this very capability's published file already does.
An invariant asserted over "every live repository file" would therefore be false on the day it was
written.

That invariant SHALL also be read with its other qualifier. It is scoped to a **GitHub-Projects
namespace literal**, and SHALL NOT be read as a prohibition on every occurrence of the token `mcp__` — which also
appears, legitimately, in the prose that **states** the prohibition and in an unrelated plugin's own
namespace. A verification that treats a bare occurrence of the token as a breach SHALL be understood as
reporting the rule's own statement as a violation of the rule, and SHALL NOT be used as grounds for
deleting either.

#### Scenario: The evidence table keeps its observations and gains a warning

- **WHEN** the namespace-derivation evidence table is read
- **THEN** its rows are the observed name-to-prefix pairs, unaltered and not replaced by invented names,
  and an accompanying statement declares that they are observations and never a menu of servers to adopt

#### Scenario: No real-looking server name occupies a rendering exemplar

- **WHEN** the preflight-record example or the STOP-message exemplar is read
- **THEN** each is populated with a self-evidently illustrative placeholder that appears nowhere in the
  contract outside the rendering exemplars — not in the namespace-evidence table and not in the hazard
  rationale, the two exemplars being free to share one placeholder — each still shows a server name and
  its correctly derived namespace, and the STOP message's `server:` line still carries its source
  annotation

#### Scenario: Containment is unaffected by the neutralization

- **WHEN** the repository is searched for `mcp__` literals across skills, commands, and the README
- **THEN** every **GitHub-Projects** namespace literal is in the single canonical transport skill, no
  command file or README line spells one of its own, and the neutralization adds no occurrence anywhere
  — occurrences of the bare token in prose that states the containment prohibition, and in an unrelated
  plugin's own namespace, being unchanged and not breaches
