# 0041_03_github-projects-mcp-dispatch

## Why

Three slices of this epic (`0041_04` read path, `0041_05` write path, `0041_06` runner wiring) are all
about to call GitHub Projects MCP tools, and **ptp has no MCP contract of any kind today** — the only
MCP reference in the entire repository is one single-tool ToolSearch probe in `skills/ptp-prd/SKILL.md`.
Without a contract, each of those slices would invent its own tool-name spelling, its own namespace
guess, and its own failure behavior, and the three would drift.

The failure behavior is the urgent half. A GitHub-backed backlog needs Projects-v2 tools that a
GitHub MCP server may not expose at all — **most likely** because its `projects` toolset is disabled or
its token lacks `project` scope, the two causes the STOP message names as *likely* rather than as
established prerequisites (no upstream guarantee is cited here, and none is needed: the preflight decides
on observed tool callability, never on a theory of why a tool is absent)
— and in the authoring session, *every* GitHub server visible in the session (`github`,
`mcp-github-almogmaayan`, `mcp-github-git37`) advertises **zero** Projects tools and **zero** write
tools, while two of the three additionally report `✔ Connected` in `claude mcp list` and the third
(`github`) is absent from that listing while plainly serving tools. A server that cannot serve a backlog is therefore not an exotic
edge case; it is the **modal** misconfiguration. The preflight this slice defines is load-bearing, not
defensive garnish.

And the wrong response to that failure is specific and catastrophic: **falling back to `local-files`**.
The user configures a board, ptp cannot reach it, ptp quietly writes `openspec/backlog.json`, and the
user plans against a board that is missing everything ptp recorded. That is data loss by divergence,
discovered late, with two half-backlogs and no merge story. One hard STOP naming the applicable repair
path — `/ptp:config` where a configuration change can help, the server-side repair where it cannot —
costs a config fix; the fallback costs the user's trust in their own board.

## What Changes

- **New skill `ptp-github-projects-mcp`** — a pure prose contract in the mold of `ptp-codex-mode`,
  owning the tool-namespace derivation rule, the closed eight-tool required set, the capability
  preflight, its five verdicts, the preflight record consumers read, and the STOP-message shape.
- **The namespace derivation rule, defined once:** `"mcp__" + sanitize(serverName) + "__"`, where
  `sanitize` replaces every character outside `[A-Za-z0-9_-]` with `_`. `global-github-projects` uses the
  fixed server name `github`; `custom-github-projects` uses `0041_01`'s `backlog.mcpServer`.
  **No fuzzy matching, ever** — the derived prefix is a candidate, never an authority.
- **The required tool set, defined once:** five read tools (`list_projects`, `get_project`,
  `list_project_fields`, `list_project_items`, `get_project_item`) and three write tools
  (`add_project_item`, `update_project_item`, `delete_project_item`), verbatim, with no alias table.
- **A capability preflight** that verifies the resolved server actually **exposes** that tool set —
  tool presence is the authority, connectivity is only corroboration for the message — and returns one
  of `not-applicable` / `ready` / `read-only` / `unavailable` / `misconfigured`, memoized once per
  invocation and **never persisted**.
- **A non-silent STOP** on any failed preflight, with a fixed message shape naming the resolved system,
  the server, the derived namespace, required/found/missing tools, a likely cause, a repair path
  (naming `/ptp:config` where a configuration change can actually help — see `design.md` §6's
  conditional-repair table), and the fallback prohibition as an absolute. **It never falls back to
  `local-files`.**
- **Shipped surface:** the verdict appears as one read-only line in `/ptp:backlog`'s header, and all
  four writers (`/ptp:backlog-add`, `-edit`, `-run`, `-continue`) refuse up front under a GitHub system.
  **No GitHub read or write path is implemented here.**
- **Inert under the default system.** With `backlog.system` = `local-files` nothing probes, nothing is
  rendered differently, and no message changes.

## Context

ptp is a Claude Code plugin made of prose: `commands/*.md` front doors over `skills/*/SKILL.md`
contracts. The backlog stack already follows a strict single-source-of-truth discipline —
`skills/ptp-backlog/SKILL.md` owns the backlog file's location, v1 schema, IO protocol, `BK-NNNN` id
allocation, its nine-code validation vocabulary, the status transition table, and the ready set, and
every backlog command references it rather than restating any of it. `ptp-branch-guard` (branch
safety), `ptp-codex-mode` (the reviewer gate), `ptp-agent-roles` (role resolution), and
`ptp-parallel-fanout` (fan-out safety) are the same species of artifact. This slice adds the missing
member of that family for MCP transport.

Two environment facts were measured in the authoring session and shaped the design rather than being
assumed:

1. **The namespace rule is empirically recoverable.** Live tool names show hyphens and case surviving
   while `:`, `.`, and space become `_` — `mcp-github-git37` → `mcp__mcp-github-git37__`,
   `plugin:prd:go` → `mcp__plugin_prd_go__`, `claude.ai Facebook Ads` → `mcp__claude_ai_Facebook_Ads__`.
2. **`claude mcp list` is not authoritative for tool availability**, in both directions. It omits the
   `github` server whose `mcp__github__*` tools are demonstrably present, and it reports
   `✔ Connected` for two GitHub servers that expose no Projects tools and no writes at all. A
   connectivity-first preflight would both refuse a working setup and pass a useless one — which is
   exactly why the verdict is a function of the probed tool set and nothing else.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction.

## Goals

1. Exactly **one** definition, in exactly one file, of how a GitHub Projects tool name is composed.
2. Exactly **one** closed list of the Projects tools a GitHub-backed backlog requires, with verbatim
   spellings and explicit read/write tiers matching `0041_04` / `0041_05`.
3. A preflight that fails **loudly and actionably** on the modal misconfiguration — a connected server
   that exposes no Projects tools — naming the resolved system, server, namespace, missing tools, and a
   repair path. The repair path is **conditional**: it names `/ptp:config` where a configuration change
   can actually help, and names the server-side repair instead where none can (which is precisely this
   modal case under `global-github-projects`) — `design.md` §6's conditional-repair table.
4. A `local-files` fallback that is **impossible**, not merely discouraged.
5. Zero behavior change under the default `backlog.system` = `local-files`.
6. A consumable seam: `0041_04` and `0041_05` call the preflight and read `namespace` from its record,
   composing no `mcp__` literal of their own.

## Non-goals

- **No GitHub read path and no GitHub write path.** No project is resolved, no item is listed, created,
  updated, or deleted. Those are `0041_04` / `0041_05`.
- **No config key.** `backlog.system` and `backlog.mcpServer` are `0041_01`'s; `skills/ptp-config/SKILL.md`
  and `commands/config.md` are not touched here.
- **No change to `ptp-backlog`'s file contract** — schema, IO protocol, ids, validation vocabulary,
  transition table, and ready set all stay exactly as they are. `skills/ptp-backlog/SKILL.md` is not
  edited (`0041_02` is editing it concurrently).
- **No store-operations interface.** That is `0041_02`'s; this slice is its precondition, not a second
  seam.
- **No board-semantics mapping** — which project is *the* board, how backlog `status` maps onto a
  single-select field, pagination, rate limits, GraphQL node ids. All `0041_04`.
- **No authorization check.** A visible tool is not a permitted call; token-scope failures are runtime
  errors owned by `0041_05`.
- **No liveness monitoring.** A server dying mid-run is the caller's error path, not the preflight's.
- **No new MCP server, no MCP server configuration, and no edit to the user's MCP setup.**

## Alternatives considered

**A. Preflight before every MCP call, instead of once per invocation (memoized).**
Rejected. A backlog run touches many operations, so this is N identical probes and N identical report
lines for one unchanged fact. It also buys almost nothing: the preflight exists to catch
*misconfiguration* at the invocation boundary, and a server that dies mid-run already surfaces as a
failing tool call in the caller's own error path. Once-per-invocation memoization on `(system,
serverName)` gets the whole benefit at one probe's cost. Adopted: memoize per invocation, in memory.

**B. Persist the verdict (a cache file, or a field inside `openspec/backlog.json`).**
Rejected on two independent grounds. First, a stored `ready` verdict outlives the MCP configuration
that justified it — the user removes the server and ptp proceeds on a stale pass, which is the silent
wrong-board failure this slice exists to prevent. Second, `/ptp:backlog` is read-only *in the strongest
sense* — it creates **no** file, not even the backlog itself — so persisting anything would turn the
read-only view into a writer and violate an already-archived requirement.

**C. Connectivity-first preflight: ask `claude mcp list` whether the server is connected.**
Rejected on measured evidence, in both directions. `claude mcp list` omits the `github` server whose
tools are demonstrably present (so this would refuse a working configuration), and it reports
`✔ Connected` for two GitHub servers exposing no Projects tools and no writes (so this would pass a
server that cannot serve a backlog). Adopted instead: tool presence is the authority; `claude mcp list`
is consulted **only** when zero tools resolve and **only** to sharpen the "likely cause" line, never to
change the verdict.

**D. Discover the server by fuzzy matching (`*project*` tools on any GitHub-ish server).**
Rejected. Three plausible GitHub servers are live simultaneously in the authoring session; adopting one
the user never named risks writing to the wrong organization's board. Guessing is prohibited precisely
where it is most tempting. `global-github-projects` probes the single fixed prefix `mcp__github__`;
`custom-github-projects` probes only the server the user named.

**E. Make the user type the full `mcp__…__` prefix into config.**
Rejected. It leaks a Claude Code tool-naming detail into user-facing config, and `0041_01` already
defines `backlog.mcpServer` as a *server name*. The derivation belongs in ptp, stated once.

**F. Fold this contract into `0041_02`'s store-abstraction skill instead of a new skill.**
Rejected. `0041_02` owns the backend-agnostic store-operations interface; a transport-specific tool
table and namespace rule inside it would make the abstraction leak its most GitHub-specific detail, and
the two slices are being authored concurrently, so co-editing one file invites conflict. A separate
skill also matches ptp's established one-concern-per-skill pattern.

**G. Warn instead of STOP, and continue against `local-files`.**
Rejected — this is the failure mode the slice exists to prevent. See `design.md` §6.1: a hard STOP costs
one config fix; a silent fallback costs a divergent board discovered late. The rule takes no exceptions
and no `--force`.

## Design

Full detail in `design.md`. In brief:

- **§2 Namespace derivation** — `"mcp__" + sanitize(serverName) + "__"`; fixed constant `github` for
  `global-github-projects`, `backlog.mcpServer` for `custom-github-projects`; no fuzzy matching; a
  literal-namespace containment rule so no consumer writes an `mcp__` literal. **§2.3 additionally
  keeps a historical record of a now-RESOLVED normative conflict with `0041_01` over what
  `global-github-projects` resolves to** (see the struck-through **second** data row of *Risks & edge
  cases* — not the adjacent first row, which covers only the still-live *assumption* that the constant
  is named `github`). The decision this slice recommended — option 1, `0041_01` narrows to the fixed
  server — has been taken; §2.3's requires-vs-does table is provenance, not an open item.
- **§3 The required tool set** — eight tools, five read + three write, verbatim, closed, no aliases;
  the tiers map one-to-one onto `0041_04` and `0041_05`.
- **§4 The preflight algorithm** — resolve system, resolve server, derive namespace, probe the eight
  names in one ToolSearch `select:` call, compute the verdict from the probed set alone; **§4.0** reduces
  the server-resolution step to its **one reachable condition** (`backlog.mcpServer` unset) because
  `0041_01`'s forgiving per-key reader already turns an invalid value into an absent one; **§4.2b** defines
  *present* as "callable in this session" (the lookup **or** the visible tool inventory), fails a
  broken lookup closed toward `unavailable`, never `ready`, and adds the **anti-truncation rule** — the
  lookup's default result cap (5) is smaller than the eight names probed, so the call must request at
  least eight and a short result set never by itself establishes absence; the
  corroboration probe is best-effort and message-only; memoized once per invocation, never persisted;
  explicitly not a liveness monitor and explicitly not an authorization guarantee.
- **§5 The preflight record** — `{ system, serverName, namespace, verdict, present, missing, cause }`,
  plus the per-verdict reader/writer obligation table. Under `local-files` the change is inert.
- **§6 The STOP message** — a fixed nine-part shape with verbatim labels, ending in the fallback
  prohibition: **eight labels plus the unlabeled prohibition line**. `design.md` §6 reconciles the
  three counts these artifacts use for that one shape (8 labels / 9 parts / 7 mandatory-content items,
  the last grouping `required:` / `found:` / `missing:`), so no count is later "corrected" by deleting
  a row.
- **§7 Ordering against `0041_02`** — preflight first, and report **both** the preflight verdict and
  the "GitHub read/write paths are not implemented yet" line, because either alone misleads. **§7.1**
  extends the rule to the *reader*: `0041_02`'s refusal is not writer-only, so under a GitHub system
  `/ptp:backlog`'s verdict line rides in the header of that refusal and no entries view is required.
- **§8 Spec placement** — a new capability `github-projects-mcp`, justified on subject matter,
  precedent, concurrency with sibling slices, and non-contradiction with the archived `backlog` view
  requirement (whose section list is inclusive, not exhaustive, so an added header line contradicts
  nothing). **§8.1** handles the other half honestly: the *omission* of sections 2–6 under a GitHub
  system is `0041_02`'s refusal, not this slice's header line, and the archived requirement's only
  carve-out is a fatal validation problem — so `0041_02` is recorded as owing the `MODIFIED`
  carve-out, and this slice's delta **observes** the absence rather than legislating it away.

## Risks & edge cases

| Risk | Handling |
|---|---|
| `global-github-projects` binding to the server name `github` is an **assumption** (grounded: that is what exposes `mcp__github__*` here) | Isolated to **one constant** in one file, so a rename by the official plugin is a one-line correction. Recorded as assumption A1 in `brainstorm.md` §6. |
| ~~The binding normatively conflicted with `0041_01`'s spec delta~~ — **RESOLVED.** `0041_01` originally required that when **exactly one** usable GitHub MCP server exists that one server is used, with discovery delegated to this slice by name — contradicting this slice's fixed-constant, no-discovery design. Resolved via option **(1)** (the recommended fix): `0041_01`'s spec delta, design, proposal, and tasks were narrowed so `global-github-projects` names the **fixed, statically-known** official-plugin server with **no discovery and no ambiguity handling** at the config layer — exactly what this slice already implements. `design.md` §2.3's requires-vs-does table is now a **historical record** of the resolved conflict, not an open blocker. The never-fall-back guarantee was never at risk either way. |
| The STOP's `repair:` line, now that the fixed-server binding is settled | Since `0041_01` no longer promises discovery or ambiguity-handling, the fixed server being absent/unusable is a plain unavailability case — `design.md` §6's conditional-repair table's fixed-server branch applies without the earlier hedge. |
| Upstream Projects tool names differ from the eight assumed spellings | The §3 table is the **single** place corrected; no alias table and no fuzzy suffix matching are permitted, so the failure is a loud preflight STOP naming the exact missing names — not a silent near-match. |
| The sanitization rule is empirical, not documented | Stated as *a rule ptp applies*, never as a Claude Code guarantee — which is exactly why tool presence, not derivation, decides the verdict. |
| A passing preflight is mistaken for an authorization guarantee | `design.md` §4.3 forbids that wording; token-scope errors are `0041_05` runtime failures. |
| A passing preflight is mistaken for **"the backlog configuration is complete"** — `0041_01` also requires `backlog.projectOwner` / `backlog.projectNumber` under a GitHub system, and this preflight reads neither | `design.md` §4.3's third anti-overclaim rule scopes `misconfigured` to the transport input this contract consumes and forbids the completeness reading; the board-identity gate is recorded as a cross-slice obligation on `0041_04` (the slice that resolves the board) rather than a sixth verdict here, and until it lands `0041_02`'s unregistered-backend refusal still stops every operation. |
| `commands/backlog.md` is plausibly also edited by `0041_04` | This slice confines itself to one header paragraph plus one hard rule, touching no row of the entries table and no output section 2–6. |
| Double ownership of the refusal with `0041_02` ("not implemented" vs "transport unusable") | `design.md` §7 fixes the order (preflight first) and requires **both** lines, so neither message can swallow the other. |
| `0041_02`'s unregistered-backend refusal is **not writer-only** — it makes `/ptp:backlog` refuse rather than render, so there is no entries view to hang a header line on | `design.md` §7.1 decides it: the verdict line rides in the header of whatever the reader renders, output sections 2–6 are absent because no store was read, and this slice does **not** require an entries view under a GitHub system. |
| The corroboration probe runs an external command from a strictly read-only command | It runs **only** in the zero-tools failure path, is read-only and repo-external, creates nothing, and its own failure/timeout degrades the cause line rather than changing the verdict or erroring. |
| A server present but returning tools under an unexpected namespace | Treated as `unavailable` with the derived namespace printed, so the mismatch is visible in the STOP message and diagnosable — never worked around by scanning. |
| **The probe mechanism itself misreports** — a `select:`-style lookup surfaces *deferred* tools and can return nothing for tools that are loaded and callable, its behavior on unknown names is not a documented guarantee, and its **result count defaults to 5 — three short of the eight names probed**, so a naive single call is truncated every time | `design.md` §4.2b defines **presence** as *callable in this session*, established by the lookup **or** by the inventory's **loaded, directly callable** entries, so a working setup is confirmed by two routes before it is called broken — while a **deferred name-only** listing counts as neither, since a name proves the tool is advertised, never that it is invocable. A lookup that errors is retried once, then falls back to the loaded-inventory route, and is **never** resolved as `ready` — the fail-safe closes toward `unavailable`, which is self-diagnosing. The **anti-truncation rule** bounds the third mode: the call requests at least as many results as names probed, and a short result set is resolved by re-requesting the outstanding names rather than counting as absence. |
| The change accidentally alters `local-files` behavior | Verified by a byte-identical-rendering check plus a negative grep for fallback wording (`tasks.md` § verification). |

## Impact

**Affected specs:** new capability `github-projects-mcp` (ADDED requirements only). No existing
capability is modified.

**Affected code (prose):**
- `skills/ptp-github-projects-mcp/SKILL.md` — **created**.
- `commands/backlog.md` — one header-verdict paragraph, one hard rule.
- `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`,
  `commands/backlog-continue.md` — the up-front refusal preamble.
- `README.md` — one `## Skills` table row for the new skill (every other ptp skill has one) plus one
  subsection beside the existing `### Backlog` material.

**Explicitly untouched:** `skills/ptp-backlog/SKILL.md`, `skills/ptp-config/SKILL.md`,
`commands/config.md`, `skills/ptp-branch-guard/`, `ptp-run-at-model`, `ptp-codex-mode`,
`ptp-agent-roles`, `ptp-parallel-fanout`, every `workflows/*.js`, `plugin.json`, `marketplace.json`.

**User-visible change:** none under the default `backlog.system` = `local-files`. Under a GitHub system,
one new header line in `/ptp:backlog` and a clear up-front refusal from every writer.

## Success criteria

1. `skills/ptp-github-projects-mcp/SKILL.md` exists and states the derivation rule, the eight-tool
   two-tier table, the algorithm, the record, the five verdicts, and the STOP shape.
2. The literal `mcp__github__` appears in exactly one skill file plus this change folder — nowhere else.
3. All eight bare tool names appear verbatim in the skill and in the spec delta, with no alias, no
   "or equivalent", and no ninth tool.
4. `/ptp:backlog` carries the verdict line **in the header of whatever it renders** under a GitHub
   system — which today is `0041_02`'s unregistered-backend refusal. This slice's criterion is the
   header placement **only**: it asserts nothing about which sections appear below the header (that is
   `0041_02`'s and the archived view requirement's to settle — see §8.1), so the criterion is met
   identically whether they are absent today or populated once `0041_04` lands. Its rendering under
   `local-files` is **byte-identical** to `HEAD`.
5. All four writers carry the up-front refusal, each naming the resolved system, server, missing tools,
   and a repair path — `/ptp:config` where a configuration change can help, the server-side repair where
   it cannot (`design.md` §6's conditional-repair table). The `repair:` **label** is present every time.
6. No file anywhere contains wording that permits falling back to `local-files` after a failed
   preflight; the prohibition appears explicitly in the skill, in all four writers, and in the spec.
7. No GitHub read or write operation is described as implemented; the "paths not implemented yet" line
   accompanies every writer refusal.
8. `skills/ptp-config/SKILL.md`, `commands/config.md`, every `workflows/*.js`,
   `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json` carry no edit attributable to
   this slice, and no config key is added. For the **three files a sibling slice legitimately edits** —
   `skills/ptp-config/SKILL.md` and `commands/config.md` (`0041_01`) and `skills/ptp-backlog/SKILL.md`
   (`0041_02`) — this is checked by **hunk inspection**, not by asserting the file is clean, since a
   clean-tree assertion there can fail on a correct implementation of this slice. For `workflows/` and
   the two manifests, which no sibling slice edits, the strict byte-identical assertion holds.
9. `npx -y openspec validate 0041_03_github-projects-mcp-dispatch --strict` passes.

## Source

Beat 3 of `/ptp:plan-multiple` for the GitHub-Projects-backlog request, executing `/ptp:plan`'s steps
2–6 inline for this one pre-allocated slice. Design inputs: `brainstorm.md` (this folder, autonomous
mode — see its §6 Assumptions), `skills/ptp-backlog/SKILL.md`, `commands/backlog.md`,
`skills/ptp-codex-mode/SKILL.md` (the pure-prose-contract template),
`skills/ptp-prd/SKILL.md` §Phase 0 (the only pre-existing MCP probe in the repository), and live
environment evidence from `claude mcp list` plus the session's visible MCP tool inventory.

Part of splitting the GitHub-Projects-backlog request into slices 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction, 0041_03_github-projects-mcp-dispatch,
0041_04_github-projects-read-path, 0041_05_github-projects-write-path,
0041_06_github-projects-runner-wiring. This slice depends on 0041_01_backlog-system-config,
0041_02_backlog-store-abstraction.
