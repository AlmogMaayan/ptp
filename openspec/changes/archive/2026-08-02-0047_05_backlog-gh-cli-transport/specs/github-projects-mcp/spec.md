## REMOVED Requirements

### Requirement: A single canonical skill owns the GitHub Projects MCP transport contract

**Reason**: The requirement's subject is a skill (`ptp-github-projects-mcp`) that owns an **MCP**
transport — the layered `backlog.*` resolution including `backlog.mcpServer`, the tool-namespace
derivation rule, the closed set of Projects tools, and a preflight over those tools. The transport is no
longer MCP, so every noun in the requirement's enumeration except the configuration has no referent.
`openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md` established that no
reachable MCP server exposes the required tool shape, and the superseded read- and write-path plans
established that the shape it does expose can carry neither five of the entry model's ten slots nor nine
of its ten writes.

**Migration**: Replaced by *A single canonical skill owns the GitHub Projects `gh` transport contract* in
the new `github-projects-gh` capability, which carries forward every transport-independent property —
the pure-prose-contract posture, the sibling single-source-of-truth pattern, the reference-never-restate
consumer rule, the `backlog.statusOptions` three-level path and its ownership split with `ptp-backlog`,
and the `statusOptionOverrides` field on the completeness verdict — and drops only the MCP nouns and
`backlog.mcpServer`.

### Requirement: The MCP tool namespace is derived by one stated rule and never guessed

**Reason**: There is no tool namespace. The `gh` CLI is a binary on PATH, not a set of session-scoped
tools reached under a derived `mcp__…__` prefix, so the sanitization rule, the candidate-never-authority
caveat, the observed-prefix evidence table, the no-fuzzy-matching prohibitions, and the
literal-containment invariant all lose their subject at once.

**Migration**: The server-name resolution half is replaced by *The acting identity has exactly one
source and is read rather than chosen* in `github-projects-gh`, which is strictly stronger: the identity
is `gh`'s own resolved active account for the resolved host, ptp neither selects nor overrides it, and
there is therefore no name to derive, substitute, or guess. The literal-containment invariant is
replaced by a stronger one — **no live repository file spells an `mcp__` literal for this transport at
all**, rather than exactly one being permitted to — asserted in that capability's consumer-obligations
requirement, and scoped to this transport's namespace so that an unrelated integration's literal is
neither residue nor a deletion target.

### Requirement: The required Projects tool set is a closed, two-tier, verbatim list

**Reason**: The eight per-verb tool names match no reachable server, per
`openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md`, and the requirement's whole
mechanism — a closed table of verbatim spellings probed per session — has no analogue for a CLI: a
subcommand's existence is a property of the **binary**, not of the session.

**Migration**: Replaced by *The `gh` surface is enumerated and never probed* in `github-projects-gh`,
which publishes the subcommands the contract's calls are built from as **documentation of the surface,
not a probe target**, and states explicitly that no `present` list and no `missing` list is produced.
The two-tier read/write split the removed requirement created **survives** — carried by the two token
scopes `read:project` and `project` — so the verdict distinction it existed to enable is preserved.

### Requirement: A capability preflight verifies the tool set before any backlog operation

**Reason**: The requirement is written entirely over tool-set verification: probing eight full names,
tool presence as the authority, loaded-versus-deferred inventory entries, a result-count anti-truncation
floor, retry-then-fall-back, and a connectivity listing consulted for corroboration. None of those
mechanisms exists once the transport is a binary invoked with arguments.

**Migration**: Replaced by *A four-stage capability preflight establishes the transport before any
backlog operation* in `github-projects-gh`. Every transport-independent property is carried forward
verbatim: the preflight runs before any operation reaching the board; it has no short-circuit branch; it
runs at most once per invocation, memoized in memory and **never persisted**; and it is neither a
liveness monitor, nor an authorization guarantee, nor a completeness check on the configuration. The
verdict set of exactly three — `ready`, `read-only`, `unavailable` — is carried forward **unchanged in
name and in consumer semantics**.

### Requirement: The preflight exposes a record whose every field is defined under every verdict

**Reason**: Four of the record's seven fields — `serverName`, `namespace`, `present`, and `missing` —
name MCP artifacts that no longer exist, and the requirement's central obligation ("consumers SHALL read
the namespace from this record rather than composing one") is written over one of them.

**Migration**: Replaced by *The preflight record is a seam whose every field is defined under every
verdict* in `github-projects-gh`. The **every-field-defined-under-every-verdict** discipline, the
lists-are-never-null rule, the cause-is-null-only-under-`ready` rule, the no-"value not produced"-state
rule, and the per-verdict operation-stop scoping are all carried forward unchanged. The four MCP fields
are dropped; `stage`, `ghVersion`, `account`, `host`, `tokenSource`, `scopes`, `writeScope`, and
`projectId` are added, `stage` replacing `present`/`missing` as the record's what-went-wrong fact.

### Requirement: The preflight establishes whether the transport can see archived board items

**Reason**: The requirement's establishment rule is *the resolved item-listing tool's **fetched schema***
— an MCP tool-schema lookup — and its `"unknown"` value exists as the fail-safe for the cases where no
such schema was inspected. Both are MCP mechanisms. The **fact itself is not removed**; only its
establishment rule is.

**Migration**: Replaced by *The preflight establishes whether the transport can see archived board
items* in `github-projects-gh`, which keeps the field name `archiveReachable` and the three literals
`true` / `false` / `"unknown"` **verbatim**, so that no consumer of the fact changes. It keeps all three
absolutes — never inferred from a result set, fails closed, never changes or adds a verdict or a STOP
label — and keeps the ready-set justification. Only the establishment rule moves: the fact is
determinate wherever the board stage passed, `"unknown"` being reachable only where it did not.

### Requirement: A failed preflight is a non-silent STOP that never silently proceeds

**Reason**: The requirement pins the STOP message's label set at **seven**, and five of those seven —
`server:`, `namespace:`, `required:`, `found:`, `missing:` — name MCP artifacts. Its conditional-repair
table is keyed on MCP-specific branches (a fixed-constant server's resolvability, a connectivity listing
that may be skipped, a tool lookup that never resolved).

**Migration**: Replaced by *A failed preflight is a non-silent STOP whose repair names itself* in
`github-projects-gh`. The non-silent-STOP absolute, its scoping to operations whose required tier did not
pass, the no-warn-and-continue / no-partial-operation / no-`openspec/backlog.json`-fallback prohibitions,
the no-exception-and-no-override rule, and the invariant-greppable-label-set discipline are all carried
forward unchanged. The label set becomes **six** — `stage:`, `gh:`, `account:`, `board:`,
`likely cause:`, `repair:` — and the conditional-repair table is replaced by a per-stage repair ladder in
which each failure is itself the diagnosis. The rule that **a configuration key is never named as the
repair where no configuration change can help** is carried forward verbatim.

### Requirement: The transport contract's consumer obligations bind every consumer

**Reason**: Its first obligation — take the namespace from the record and compose no `mcp__` literal —
is written over an artifact that no longer exists, and the requirement as a whole is scoped to "the
GitHub Projects **MCP** transport contract".

**Migration**: Replaced by *The `gh` transport contract's consumer obligations bind every consumer* in
`github-projects-gh`, which carries forward the per-verdict stop scoping, the non-silent-refusal rule,
and the never-fall-back-to-a-local-file prohibition unchanged, and replaces the namespace obligation with
two: consumers take the verdict, the account, the host, `projectId`, and `archiveReachable` **from the
record** rather than re-deriving any of them, and **no live repository file spells an `mcp__` literal for
this transport**.

### Requirement: The resolved server name has exactly two sources and is never adopted from observation

**Reason**: Added by `0047_02_backlog-config-gate-enforcement` to close the hole by which a server name
observed in the session's tool inventory could be adopted. Its subject is a **server name** — a value ptp
chose from a configuration key or from a contract constant. Under the `gh` transport ptp chooses no
identity at all, so a two-source enumeration, a never-adopt-from-observation prohibition, and a
stated-alongside-fuzzy-matching placement rule each have no subject.

**Migration**: Replaced by *The acting identity has exactly one source and is read rather than chosen*
in `github-projects-gh`, which is **strictly stronger**: the identity comes from `gh`'s own resolved
active account for the resolved host and from nowhere else; ptp passes no `--hostname`, sets no
`GH_HOST` / `GH_TOKEN` / `GITHUB_TOKEN`, and never runs `gh auth switch`, `gh auth login`, or
`gh auth refresh`. The intent — *ptp never acts against an identity the user did not establish* — is
preserved and made structural rather than prohibitive, and the disclose-at-every-rendering-position
obligation is carried forward onto the account and host.

### Requirement: The transport contract's examples are evidence, never an adoptable server menu

**Reason**: Added by `0047_02_backlog-config-gate-enforcement`. Its subject is the namespace-derivation
evidence table and the `mcp__…__` rendering exemplars in the preflight record and the STOP message. All
three artifacts are removed with the namespace rule, so the requirement's evidence clause, its
non-adoptable-marking clause, and its literal-containment survival clause each have no subject.

**Migration**: Its **operative discipline is carried forward** into *The acting identity has exactly one
source and is read rather than chosen* and *A failed preflight is a non-silent STOP whose repair names
itself* in `github-projects-gh`: a **rendering-position exemplar** — any filled-in example of a value a
consumer must itself emit — SHALL NOT be populated with an account, owner, or board that is live in the
authoring or consuming session. The hazard-inventory permission it granted (prose may name real servers
in order to argue a hazard is real) lapses with the hazard, there being no server to name.
