# TLDR — 0042_02_github-projects-config-preflight

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Add three layered ptp config keys — `backlog.mcpServer` (optional; **unset means
the official GitHub-plugin MCP server**), `backlog.projectOwner`, `backlog.projectNumber` — wire them
into `/ptp:config`, give them a forgiving layered resolver with a completeness verdict, and create ptp's
first MCP transport contract (namespace rule, eight required Projects tools, a three-verdict capability
preflight, a fixed non-silent STOP) — all of it deliberately consumed by nothing.

## What changes

- **New `backlog` config parent holding three keys.** `backlog.mcpServer` names the MCP server that
  reaches Projects; **leaving it unset means the fixed official GitHub-plugin server**, setting it names
  your own (e.g. a per-account Docker MCP). `backlog.projectOwner` + `backlog.projectNumber` identify the
  board.
- **There is no `backlog.system` key and no `local-files` value.** The superseded design had a
  three-value enum; the epic makes GitHub Projects the only store, so the enum's only remaining job would
  have been to say whether a sibling key is meaningful. A single optional key makes both incoherent
  states — "custom with no name", "named but ignored" — unrepresentable, which **deletes** a verdict, a
  preflight branch, two nullable record fields, and a whole message-rendering rule instead of specifying
  them. The one cost: reverting to the official server means deleting the key by hand, because
  `/ptp:config` writes values and never removes keys — a pre-existing limitation `codex.model` and
  `codex.reasoningEffort` already carry, stated plainly at the point of selection.
- **Board identity is owner-login + project-number, not a URL** — the two values the Projects v2 API and
  `gh project` actually take, keeping the config a data problem rather than a parsing problem written
  twice.
- **Completeness verdict:** complete when owner and number both resolved; `mcpServer` is never required
  and never ignored. Evaluated once on the resolved combination, never per layer. Output is a verdict,
  never an action, and it never throws. It also carries `mcpServerInvalid`, because **unset and
  set-but-invalid must not collapse**: a hand-edited `mcpServer: ""` would otherwise resolve to the
  *official* server, silently swapping in a different GitHub account's server — the exact substitution
  the never-proceed rule forbids. Such a config is not actionable even with owner and number set.
- **Never silently proceeds.** An incomplete or unactionable configuration must refuse loudly — never
  warn-and-continue, never a partial operation, never a substituted server, and never a read, creation,
  or write of `openspec/backlog.json` in place of the board. That last clause is load-bearing, not
  vacuous: `0042_04` removes the local file, so until then the fallback is *available* — exactly when
  someone would reach for it.
- **New `ptp-github-projects-mcp` skill** — ptp's first MCP contract. It owns the namespace rule
  `mcp__` + sanitize(server) + `__` (grounded in ten observed tool prefixes, stated as a rule ptp
  applies rather than a documented guarantee), the **closed eight-tool** Projects v2 set in read (5) and
  write (3) tiers, and a **once-per-invocation, never-persisted** capability preflight.
- **Three verdicts, not five:** `ready`, `read-only`, `unavailable`. `not-applicable` served a system
  that no longer exists; `misconfigured`'s one reachable condition is now unrepresentable. Both deletions
  were the *non-probing* verdicts, so the preflight has no short-circuit branches at all.
- **Tool presence is the authority, never connectivity** — measured in both directions: a connectivity
  listing can omit a server whose tools are plainly advertised, and two *connected* GitHub servers in the
  authoring session expose **zero** Projects tools. A deferred, name-only tool listing establishes
  nothing; every lookup requests at least as many results as names it probes; the fail-safe closes toward
  `unavailable`, never a false `ready`.
- **The record publishes `archiveReachable`** (`true` / `false` / `unknown`) — whether the resolved
  transport's item-listing tool can return **archived** board items, established once alongside the
  verdict from the tool's schema, **never** inferred from a result set, and failing closed to
  not-reachable. It closes a real cross-slice blocker: `0042_03` allocates `BK-NNNN` ids as `max+1` over
  board items with no persisted counter, so it refuses to allocate unless this fact says archived items
  are visible — without it, `/ptp:backlog-add` would refuse on **every** invocation. It adds a record
  field only: still three verdicts, still seven STOP labels.
- **A fixed seven-label STOP message** with a repair path defined for every stopping branch — naming
  `/ptp:config` only where a configuration change can actually help, and the server-side remedy where
  none can. Six rows, not five: because the connectivity check that would say whether the official
  server is reachable is best-effort and skippable, there is a default row that offers both routes and
  asserts neither presence nor absence, so no stopping branch depends on an answer the contract lets
  itself skip.
- **`/ptp:config` gains three parameters** (registry **twelve → fifteen**), with **one** `backlog` parent
  shape-validation rule and **one** parent-creation clause shared by all three keys.
- **Zero behavior change.** Nothing reads the keys, nothing runs the preflight, no `/ptp:backlog*`
  command or skill is touched, and the epic backlog remains `openspec/backlog.json`. Those are
  `0042_03` and `0042_04`.

## Surface area

**Files**
- `skills/ptp-github-projects-mcp/SKILL.md` — **added** — the resolver + completeness verdict, the
  namespace derivation rule and its evidence table, the eight-tool two-tier set, the preflight with its
  presence definition / anti-truncation rule / cause precedence / memoization, the record, the STOP
  shape, and the consumer obligations. The **only** file this change lets contain an `mcp__` literal
  (`skills/ptp-prd/SKILL.md` already carries an unrelated `mcp__atlas-engine__` probe — pre-existing,
  out of scope, untouched, and excluded from the containment grep).
- `skills/ptp-config/SKILL.md` — modified — eight enumeration sites: three registry entries, the count
  sentence (twelve → fifteen), the Step-2 menu, **one** parent-shape rule, one new string
  value-selection subsection plus the integer subsection, **one** parent-creation clause, five
  error-table rows, three hard rules.
- `commands/config.md` — modified — frontmatter description, prose list (twelve → fifteen), three hard
  rules, **plus the change's one non-`backlog` edit**: two hard rules this file was already missing
  (`codex.model`, `codex.reasoningEffort`), without which the every-enumeration-agrees parity this change
  asserts at fifteen would stay violated.
- `README.md` — modified — new `backlog.*` Configuration subsection, `backlog` block in the JSON example,
  `/ptp:config` count, a transport-contract paragraph (describing the derivation with **no** `mcp__`
  literal), and one `## Skills` table row.
- `openspec/changes/0042_02_.../specs/config/spec.md` — added — one MODIFIED and three ADDED requirements
  (`config` capability 11 → 14).
- `openspec/changes/0042_02_.../specs/github-projects-mcp/spec.md` — added — a new capability, ADDED
  requirements only.

Not touched: `commands/backlog*.md` (the superseded design edited five of them; this slice edits none —
that is command behavior), `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-run/`,
`skills/ptp-backlog-continue/`, `openspec/specs/backlog/spec.md` (left clean for `0042_03` / `0042_04`
to MODIFY), `agents/`, `workflows/`, `plugin.json`, `marketplace.json`, the README version-history table.

**Classes / components**
None.

**Methods / functions**
None. The `sanitize` / `namespace` / `fullName` derivation and the preflight algorithm are prose
pseudocode inside a skill contract, not executable code.

**Models / data**
- The ptp config JSON schema gains one optional parent object, `backlog`, with three optional keys. No
  stored file is migrated, rewritten, or invalidated; existing config files and existing
  `openspec/backlog.json` files remain valid unchanged.
- Two in-memory verdict records are defined and produced by nothing: the **completeness verdict**
  (`{ mcpServer, projectOwner, projectNumber, complete, missing[], mcpServerInvalid }`) and the **preflight record**
  (`{ serverName, namespace, verdict, present[], missing[], cause, archiveReachable }`, with
  `serverName` / `namespace` never null, both lists always arrays, and `archiveReachable` always one of
  `true` / `false` / `unknown`). Neither is ever persisted to disk.
- `openspec/backlog.json`'s own schema is **not** modified.
