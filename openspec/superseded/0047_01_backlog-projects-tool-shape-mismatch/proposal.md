# 0047_01 — Backlog Projects tool-shape mismatch

## Why

`ptp-github-projects-mcp` requires eight discrete per-verb Projects v2 MCP tools that **no live GitHub
MCP server exposes**, so `/ptp:backlog`'s capability preflight fails closed at `found: 0` and the epic
backlog board is unreachable through ptp at all. The mismatch is not fixable by MCP-server
reconfiguration, so the contract itself is the only place it can be fixed.

## What Changes

- **BREAKING** The required Projects set stops being **eight tools** and becomes **three carrier tools**
  (`projects_list`, `projects_get`, `projects_write`) **plus eight required `method` values** those
  carriers' schemas enumerate. The eight verb spellings survive **verbatim** as methods, in the same
  canonical order — the vocabulary is re-addressed, not discarded.
- **BREAKING** Every board call becomes a **carrier tool plus a `method` argument**. No consumer may
  name a bare verb as a tool name.
- The capability preflight probes **three** `fullName(bare)` values instead of eight, with the
  anti-truncation floor and the retry rules restated at the new count.
- The preflight **verifies method presence off each carrier schema's `method` enum** rather than
  assuming it from the carrier's existence.
- The two-tier read/write gate is preserved by mapping the read tier onto `projects_list` +
  `projects_get` and the write tier onto `projects_write`.
- `archiveReachable`'s establishment source moves from the (non-existent) `list_project_items` tool's
  schema to `projects_list`'s schema, and gains two tightenings that stop a **generic filter/query
  parameter** from being read as an include-archived affordance.
- **BREAKING** The preflight record gains one field, `carriers`, and its `present`/`missing` vocabulary
  now names **required methods** rather than tools.
- The STOP message's `required:` / `found:` / `missing:` content rules are updated and the
  conditional-repair table gains one row for the new *carrier-present-but-method-missing* failure mode.
  The **label set stays invariant at seven**, in the same order.
- The falsified **"Honest caveat"** is deleted and replaced by the live corroborating evidence.
- Propagated to `README.md`'s eight-tool paragraph and to the single bare-verb reference in
  `skills/ptp-backlog/SKILL.md`.

## Context

`skills/ptp-github-projects-mcp/SKILL.md` is the single source of truth for reaching the epic backlog
board. Its §*Required Projects tools* (L404–416) demands eight discrete per-verb tools —
`list_projects`, `get_project`, `list_project_fields`, `list_project_items`, `get_project_item`,
`add_project_item`, `update_project_item`, `delete_project_item` — under a *"Closed set. Verbatim
spellings. No alias table, no fuzzy or suffix near-match"* rule (L418), and the preflight (L441–475)
probes exactly those eight names under the derived namespace. The skill has always carried an **"Honest
caveat"** at L430–433 conceding those spellings were *"carried from the superseded design and unverified
against a live server."* `openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/analysis.md`
records that caveat coming true: live `ghcr.io/github/github-mcp-server`, launched with
`--toolsets=default,projects`, exposes Projects v2 through **three consolidated method-dispatch tools**,
so a correct algorithm over a wrong table produces `found: 0` and a STOP that names eight tools no
server can ever have.

The evidence forecloses every fix outside the contract. Both GitHub MCP servers in the environment run
the same image; the one **with** `--toolsets=default,projects` yields the three carriers, and the one
**without** it yields no `projects_*` tools at all. The flag therefore controls *whether* Projects tools
appear, never their *shape*, and no `backlog.mcpServer` reassignment or launch-flag change can produce
the eight-tool shape. Meanwhile the eight verbs are not wrong — every one of them appears **verbatim**
in one of the three carriers' `method` enums. Only their *address* was wrong.

`openspec/superseded/0041_03_github-projects-mcp-dispatch/` is where the eight-name table originated;
its "dispatch" is the dispatch between two backlog *systems* under the deleted `backlog.system` key, not
method dispatch, so it holds none of the thinking this change needs — it holds the origin of the defect,
and the fact that the spellings were never evidence-backed at any point in their lineage.

Part of splitting the epic-0047 GitHub Projects backlog transport fix into slices
`0047_01_backlog-projects-tool-shape-mismatch`, `0047_02_backlog-config-gate-enforcement`,
`0047_03_backlog-read-path-transport-fit`, `0047_04_backlog-write-path-transport-fit`. This slice is the
root slice and depends on none of them; slices 03 and 04 depend on it.

## Goals

1. `skills/ptp-github-projects-mcp/SKILL.md` requires exactly three carrier tools and exactly eight
   required methods, and the string *"Honest caveat"* no longer appears in it.
2. The preflight probes three `fullName(bare)` values with the anti-truncation floor restated at `>= 3`,
   and no `>= 8` floor survives anywhere in the file.
3. Method presence is established **only** from a carrier schema's `method` enum, never inferred from
   the carrier's existence.
4. The two-tier gate still produces all three verdicts, with `read-only` reachable through a missing or
   method-incomplete `projects_write`.
5. `archiveReachable` establishes off `projects_list`, and a generic free-text filter/query parameter
   explicitly does **not** establish `true`.
6. The preflight record carries eight fields, every one defined under every verdict, with `carriers`
   always an object of exactly three boolean keys.
7. The STOP message still renders exactly seven labels in the same order, with `found:` carrying both
   the method count and the carrier count.
8. No consumer — `README.md` included — names a bare verb as a tool, and no new `mcp__…__` literal
   appears outside the transport skill.
9. Walked by hand against the recorded live evidence, the rewritten contract yields **`ready`** — the
   exact inverse of the `found: 0` that opened this epic.
10. `npx -y openspec validate 0047_01_backlog-projects-tool-shape-mismatch --strict` passes.

## Non-goals

- **The pre-preflight configuration gate.** `analysis.md`'s open question — why the command rendered
  `Board: git37 / project #5` and probed `mcp-github-git37` when no config layer supplies any `backlog.*`
  key — is `0047_02_backlog-config-gate-enforcement`. This change touches no configuration resolution,
  no completeness verdict, and no board-identity provenance.
- **What the read can actually return**, and the degraded-scope / ready-set consequence of it — that is
  `0047_03_backlog-read-path-transport-fit`. This change establishes only *which methods must exist*, never
  what a call to one returns.
- **The write path's fit to `projects_write`** — argument shapes, the `updated_field` by-id-versus-by-name
  duality, and the never-a-blind-write rule's transport cost — that is
  `0047_04_backlog-write-path-transport-fit`. (`projects_get` requiring only `method` while its siblings
  also require `owner` is noted in `design.md` and deliberately left to 03/04.)
- **Any MCP server or `.claude.json` reconfiguration.** The evidence rules it out as a remedy, and this
  change edits no server configuration.
- **The installed plugin cache** at `~/.claude/plugins/cache/ptp/...` — a downloaded mirror overwritten
  on plugin update. This repository is the canonical source and is the only thing edited.
- **No code.** The contract is prose; nothing executable is added, and the repository has no test
  framework to add one to.

## Alternatives considered

### A — Adapter layer: keep the eight-name table, translate at the call site

Keep the required-tool table verbatim and add a `bare verb → (carrier, method)` mapping consulted only
when a call is composed.

- *Effort:* lowest — one new table, no preflight rewrite. *Reversibility:* high. *Blast radius:* smallest.
- *Risk:* it requires repealing the contract's own **"No alias table"** absolute (`SKILL.md:418`), which
  exists because *"a preflight that accepts near-matches passes a server it cannot actually drive."* The
  mapping **is** an alias table. Worse, `missing:` would keep printing tool names that cannot exist on
  any server — precisely the misleading STOP that produced this epic's bug report — and the contract
  would still describe a transport nobody ships.
- **Rejected:** it hides the mismatch behind a translation instead of correcting the contract, and it
  buys its low effort by keeping the document wrong.

### B — Carrier-only preflight: require the three tools, drop the method vocabulary

Require only `projects_list`, `projects_get`, `projects_write`; never inspect a `method` enum; let a
wrong method fail at call time.

- *Effort:* low — the tier mapping is clean, so the two-tier gate survives untouched. *Reversibility:*
  high. *Blast radius:* small.
- *Risk:* it repeats the exact mistake that caused this epic one level down. The eight spellings were
  assumed and never verified; carrier-only verification assumes the methods *inside* the carriers are the
  ones the backlog needs and never verifies that either. A server whose `projects_write` lacked
  `delete_project_item` would pass `ready` and fail mid-write — the false `ready` the contract itself
  calls strictly worse than a false `unavailable` (`SKILL.md:577-581`). It also discards the
  `missing:`-carries-names rule, leaving only three nameable things.
- **Rejected:** a preflight that verifies a third of what will be called is not a preflight.

### C — Three carriers plus a method vocabulary verified off each carrier's `method` enum — **chosen**

- *Effort:* medium — a section-by-section rewrite of one skill, one spec delta, two one-paragraph
  propagations. *Reversibility:* high — all prose in tracked files; `git checkout` restores the previous
  contract exactly. *Blast radius:* one skill, one spec capability, README, one sentence in
  `ptp-backlog`; no code, no configuration, no data.
- *Why it won:* the eight verbs survive verbatim, so the vocabulary, its canonical order, its two tiers,
  the `missing:`-names rule and the record's downstream shape all carry over at zero cost. It corrects
  the *class* of defect rather than the instance — after this change a future upstream reshuffle of
  methods between carriers surfaces as a **named missing method** rather than as a silent mid-run
  failure. And it preserves every one of the contract's absolutes (closed set, verbatim spellings, no
  fuzzy matching, fail-closed, non-silent STOP, invariant seven labels) instead of repealing one.

## Design

Full drill-down in `design.md`; the shape in summary:

**Contract shape.** §*Required Projects tools* becomes two tables. A **carrier table** in canonical probe
order — `projects_list` (read: `list_projects`, `list_project_fields`, `list_project_items`),
`projects_get` (read: `get_project`, `get_project_item`), `projects_write` (write: `add_project_item`,
`update_project_item`, `delete_project_item`) — and a **required-method table** whose eight rows keep the
existing order and the existing "why a backlog needs it" text, gaining only a `Carrier` column. The
closed-set absolutes bind both vocabularies. One rule is new and load-bearing: a carrier's enum MAY
enumerate **more** methods than required (live `projects_write` enumerates six), so the requirement is
**subset, not equality** — reading an extra method as a closed-set violation would fail a working server.

**Dispatch rule.** A new subsection beside the existing literal-namespace containment rule
(`SKILL.md:390-398`): every board call is `namespace + carrier` as the tool name plus the verb as the
`method` argument, and **no consumer names a bare verb as a tool**. Like its neighbour, it binds
documentation too — which is what forces the `README.md` and `skills/ptp-backlog/SKILL.md:364` edits.

**Preflight algorithm.** Structurally identical to today's: step 3 keeps 3a/3b/3c, the anti-truncation
floor and the retry-then-fall-back rule, with the count changed from eight to three. **One step is new**
— a step 4 establishing method presence from the `method` enum of a schema actually in hand, whether that
schema came from the lookup or from a **loaded** inventory entry (which the contract's own existing table
at `SKILL.md:541` defines as carrying *name **and** schema*). No schema, or no enum on it, establishes
**nothing**. The verdict tail is unchanged apart from reading *method* for *tool*.

**Error handling.** Fail-closed direction unchanged: anything unestablished counts missing, and
`unavailable` is always preferred to a false `ready`. `LOOKUP_CAUSE` keeps precedence and its fixed
string. `PARTIAL_CAUSE` and `WRITE_CAUSE` change only *tools* → *methods*. The repair table gains one row
— *every carrier present, a required method absent from its enum* — which renders a **server-version
mismatch** and names **no** configuration key, because the user named a server that is plainly there and
plainly serving Projects.

**Record.** Eight fields. `present`/`missing` stay method-level, preserving the canonical order and the
always-an-array discipline. `carriers` is the one addition: an object of exactly three boolean keys,
never null and never partial, existing because without it *"the carrier is absent"* and *"the carrier is
present but its enum lacks the method"* are indistinguishable — `projects_write`'s three required methods
all sit in one carrier, so both failure modes empty the same three slots, and they have **different
repairs**.

## Risks & edge cases

- **The `archiveReachable` trap — the highest-severity risk in this change.** The existing `true`
  condition reads *"an include-archived parameter, **filter**, or equivalent documented input"*, and live
  `projects_list` carries a `query` parameter documented as *"advanced filtering using GitHub's project
  filtering syntax"*. A careless reading marks that `true`, breaching the one absolute whose failure mode
  is **the backlog runner executing the wrong epic**. Closed by two tightenings: the affordance must be
  **explicitly about archived items** (capability the schema does not document is not schema evidence),
  and it must be **attributable to the `list_project_items` method**, the carrier schema now being
  coarser than the method. Under both, live `projects_list` establishes `false`.
- **Silent assumption of method presence** would re-create the original defect one level down. Closed by
  the explicit *never inferred from the carrier's existence* absolute and a spec scenario for
  carrier-present-method-absent.
- **Deleting the anti-truncation section** because three now fits under every default result cap. The
  floor is a property of the mechanism, not of the count; the section is restated at three and says so.
- **Breaking the loaded-inventory fallback.** A loaded entry carries a schema by the contract's own
  definition, so its enum is readable and the existing *"lookup fails but tools are loaded → `ready`"*
  scenario still holds. If that assumption were ever false, the fourth presence row governs — schema in
  hand with no enum establishes nothing — which fails closed, never toward a false `ready`.
- **Reading the enum's extra methods as a closed-set violation** — closed by the explicit
  subset-not-equality rule.
- **Boundary cases.** `present: []` with `carriers` all-`true` is the new repair row; `present: []` with
  `carriers` all-`false` is the classic zero-tools case; both are `unavailable`, and `carriers` is the
  only thing distinguishing them. A write shortfall is `read-only`; a read shortfall is `unavailable`.
- **Concurrency:** none introduced. Memoization stays once-per-invocation on the resolved server name,
  never persisted.
- **Cross-slice:** sibling slices 02/03/04 are planned concurrently. This change touches the required
  set, the preflight, the record, the STOP message and two propagation lines — and nothing about the
  configuration gate, the read's returns, or the write's argument fit.
- **Upstream drift:** if a future server moved a write method into `projects_list`, the clean tier/carrier
  split would break. The design survives it — the gate is defined over **methods**, the carrier being only
  the address — and only the *"no carrier straddles the tiers"* sentence would need deleting. The
  contract states that dependency rather than letting a later editor build on it.

## Impact

**Affected spec capability:** `github-projects-mcp` only — `openspec/specs/github-projects-mcp/spec.md`,
which is the sole file under `openspec/specs/` naming any Projects tool. Five of its eight requirements
are modified: the required-set requirement, the preflight requirement, the record requirement, the
archive-reachability requirement, and the STOP-message requirement; the namespace requirement gains the
dispatch clause. The delta lives at
`openspec/changes/0047_01_backlog-projects-tool-shape-mismatch/specs/github-projects-mcp/spec.md`; the
shipped spec is **not** hand-edited — `/ptp:archive` syncs it.

**Backwards compatibility:** breaking at the contract level, non-breaking in practice. No consumer today
successfully reaches the board — the preflight has never returned anything but `unavailable` against a
live server — so there is no working behavior to break. Nothing is persisted, migrated, or versioned:
the preflight record is in-memory and never written to disk (`SKILL.md:639`), no config key changes, and
no board data is touched. The `ptp-backlog-version:` marker and the board's own schema are untouched.

**Docs / migration:** `README.md` §*The transport contract* is rewritten in place; users need take no
action, because a user whose server was already misdiagnosed as broken simply starts working. There is no
migration step, no deprecation window, and nothing for a user to change in `~/.claude/ptp/config.json`.

## Success criteria

Each is checkable during review, and Task 12 of `tasks.md` maps to them one-for-one:

1. `rg 'Honest caveat' skills/ptp-github-projects-mcp/SKILL.md` returns nothing, and the file names all
   three carriers.
2. `rg '>= 8' skills/ptp-github-projects-mcp/SKILL.md` returns nothing; `>= 3` and `` `method` enum ``
   both match.
3. `rg 'resolved .list_project_items. tool' skills/ptp-github-projects-mcp/SKILL.md` returns nothing, and
   the generic-filter exclusion is stated.
4. §*The label set is invariant at seven* still lists exactly `server:`, `namespace:`, `required:`,
   `found:`, `missing:`, `likely cause:`, `repair:` in that order, the example renders all seven plus the
   unlabeled trailing line, and `found:` carries both counts.
5. `rg -l 'mcp__' README.md skills/ commands/` returns **only**
   `skills/ptp-github-projects-mcp/SKILL.md`, and every remaining verb reference outside that file reads
   as a method.
6. Walked by hand against §*Live evidence*, the algorithm yields `ready` — the inverse of `found: 0`.
7. `npx -y openspec validate 0047_01_backlog-projects-tool-shape-mismatch --strict` passes.
8. `git status --short` shows modifications confined to `skills/ptp-github-projects-mcp/SKILL.md`,
   `skills/ptp-backlog/SKILL.md`, `README.md`, and this change folder — and nothing is committed.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\brainstorm.md`
  — the design rationale, the three options and their tradeoffs, and the recorded assumptions.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\analysis.md`
  — the read-only diagnostic that established the root cause and the live tool inventory.
- `E:\git\AlmogMaayan\ptp\openspec\changes\0047_01_backlog-projects-tool-shape-mismatch\design.md`
  — the architectural drill-down this section summarizes.
