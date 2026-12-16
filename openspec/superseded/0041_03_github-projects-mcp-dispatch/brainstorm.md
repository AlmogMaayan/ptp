# Brainstorm — 0041_03_github-projects-mcp-dispatch

*Superpowers brainstorm, run in **autonomous mode** as beat 3 of `/ptp:plan-multiple`. No clarifying
questions were asked; every open interpretation is recorded under **Assumptions** below and carried
into `design.md` as a decision rather than left open.*

Slice: **`0041_03_github-projects-mcp-dispatch`**
Depends on: `0041_01_backlog-system-config`, `0041_02_backlog-store-abstraction`
Consumed by: `0041_04_github-projects-read-path`, `0041_05_github-projects-write-path`,
`0041_06_github-projects-runner-wiring`

---

## 1. Project context (what actually exists today)

- ptp is a **Claude Code plugin made of prose**: `commands/*.md` front doors over `skills/*/SKILL.md`
  contracts, plus a handful of `workflows/*.js`. Nothing in the backlog stack is code.
- The backlog contract is already single-sourced in `skills/ptp-backlog/SKILL.md` (1167 lines): file
  location `openspec/backlog.json`, v1 schema, tolerant read / canonical write, whole-file
  read-modify-write IO, `BK-NNNN` allocation, a nine-code validation vocabulary with a fatal /
  structural split and a **narrower writer-eligibility rule**, the ready set, dependency detection,
  the eight-row status transition table with four guards, and the recovery/reconciliation gate.
- Backlog **readers**: `/ptp:backlog`. Backlog **writers**: `/ptp:backlog-add`, `/ptp:backlog-edit`,
  `/ptp:backlog-run`, `/ptp:backlog-continue`.
- **ptp has no MCP contract at all today.** The only MCP reference anywhere in the repo is
  `skills/ptp-prd/SKILL.md:151`, which probes one tool by name:
  *"perform a ToolSearch for `mcp__atlas-engine__engine_preflight`. If found → MCP mode."* That is the
  entire precedent — a single-tool presence probe with a graceful degrade — and it is the only
  grounded pattern this slice can build on.
- The single-source-of-truth pattern this slice must imitate is well established:
  `ptp-branch-guard` (branch safety), `ptp-codex-mode` (the reviewer gate + `codex exec` flag rule),
  `ptp-agent-roles` (role resolution), `ptp-parallel-fanout` (fan-out safety), `ptp-backlog` (the
  backlog file). Each is a **pure prose contract** that reads nothing, writes nothing, and is
  *referenced*, never restated.

### 1.1 Environment evidence gathered for this brainstorm

Two facts were measured in this session, not assumed, and both change the design.

**(a) The tool-namespace derivation rule is empirically recoverable.** Observed live tool names next
to their server names:

| Server name (as configured) | Observed tool prefix |
|---|---|
| `mcp-github-git37` | `mcp__mcp-github-git37__*` |
| `mcp-github-almogmaayan` | `mcp__mcp-github-almogmaayan__*` |
| `gtm-mcp-server` | `mcp__gtm-mcp-server__*` |
| `npm-registry` | `mcp__npm-registry__*` |
| `plugin:playwright:playwright` | `mcp__plugin_playwright_playwright__*` |
| `plugin:prd:go` | `mcp__plugin_prd_go__*` |
| `claude.ai Facebook Ads` | `mcp__claude_ai_Facebook_Ads__*` |

So: **hyphens survive, case survives, and every other non-`[A-Za-z0-9_-]` character (`:`, `.`, space)
becomes `_`.** That is a derivation rule, not a guess.

**(b) `claude mcp list` is NOT authoritative for tool availability.** Its live output lists twelve
servers — and **`github` is not among them**, yet `mcp__github__*` tools are present in this session.
Meanwhile every listed GitHub server (`mcp-github-git37`, `mcp-github-almogmaayan`) reports
`✔ Connected` while exposing **zero** Projects-v2 tools and **zero** write tools: only
`list_*` / `search_*` / `get_*` / `issue_read` / `pull_request_read`. Grep of the live tool inventory
finds no tool whose name contains `project`.

**Both halves of (b) are load-bearing.** "Connected" does not imply "can serve a backlog", and
"absent from `claude mcp list`" does not imply "unusable". Therefore **tool presence is the authority
and connectivity is only corroboration** — the inverse of the obvious design.

---

## 2. The problem, stated precisely

Slices 04/05/06 will call GitHub Projects MCP tools. Before any of them can, three questions need
exactly one answer each, in exactly one place:

1. **Which namespace?** Given `backlog.system` ∈ {`global-github-projects`, `custom-github-projects`}
   and (for the custom case) `backlog.mcpServer`, what is the literal `mcp__…__` prefix to call?
2. **Which tools?** What is the exact, closed set of Projects tools a GitHub-backed backlog needs?
3. **What if they are not there?** What happens when the resolved server cannot serve a backlog?

Question 3 is the reason this slice is a slice. In **this very session** the two custom GitHub servers
a user would most plausibly name in `backlog.mcpServer` expose no Projects tools and no writes at all.
A server that cannot serve a backlog is therefore not an exotic failure — it is the **modal**
misconfiguration. A preflight here is load-bearing, not defensive garnish.

And the failure mode to prevent is specific: **a silent fallback to `local-files`.** The user
configures a GitHub board, ptp cannot reach it, ptp quietly writes `openspec/backlog.json`, the user
believes their board is the record. They then plan against a board that is missing everything ptp
recorded. That is data loss by divergence, and it is worse than a hard STOP by a wide margin.

---

## 3. Approaches considered

### 3.1 Namespace resolution

**A — Fixed constant per system, derived prefix for the custom case (recommended).**
`global-github-projects` resolves to one hardcoded prefix (`mcp__github__`). `custom-github-projects`
sanitizes `backlog.mcpServer` by the empirical rule in §1.1(a). Predictable, auditable, and one
constant to correct if the official plugin is ever renamed.

**B — Discovery by fuzzy match.** Scan every visible tool for `*project*` and adopt whichever server
looks GitHub-ish. Rejected outright: with `github`, `mcp-github-git37`, and `mcp-github-almogmaayan`
all live in this session, fuzzy matching would pick a server the user never named — and the cost of
picking wrong is *writing to the wrong organization's board*. Guessing is unacceptable precisely where
it is most tempting.

**C — Ask the user to type the full `mcp__…__` prefix into config.** Rejected: pushes an
implementation detail of Claude Code's tool naming into user-facing config, and 0041_01 already owns
`backlog.mcpServer` as a *server name*. The derivation belongs in ptp, once.

### 3.2 Preflight timing

**A — Preflight once per ptp invocation, memoized in-memory (recommended).** First backlog operation
of an invocation runs it; the rest of that invocation reuses the verdict. Nothing is persisted.

**B — Preflight before every single MCP call.** Rejected: a backlog run touches many operations, so
this is N identical probes and N identical report lines for one unchanged fact. It also buys almost
nothing — see §5's *the preflight is not a liveness monitor*.

**C — Persist the verdict to disk (a cache file, or a field in `backlog.json`).** Rejected hard. A
persisted "ready" verdict outlives the MCP config that justified it; the user removes the server and
ptp proceeds on a stale pass. It would also make `/ptp:backlog` — read-only "in the strongest sense",
which creates *no* file, not even the backlog — into a writer. Two independent disqualifications.

### 3.3 Granularity of the verdict

**A — Two tiers, read and write (recommended).** Five read tools gate reading; three write tools
additionally gate writing. This matches the dependent slices exactly (04 = read, 05 = write) and lets
`/ptp:backlog`'s header say something *true and useful* about a read-capable-only server instead of
collapsing everything to "broken".

**B — All-or-nothing.** Simpler, but throws away the single most actionable distinction a user can
act on ("your token can read the board but not write it" is a different repair from "wrong server").

### 3.4 Ordering against 0041_02's "backend not implemented yet" refusal

Under a GitHub system today, nothing can actually run: 0041_02 has the seam, 04/05 have not shipped
the paths. So a writer has two true things to say. **Recommended: run the preflight first and report
both** — the preflight verdict *and* the "GitHub read/write paths are not implemented yet" line.
Preflight-first because the misconfiguration is the actionable half; report-both because emitting only
"not implemented" would hide a broken server the user will hit the moment 05 lands, and emitting only
the preflight failure would imply a passing preflight is enough to proceed. Neither message alone is
honest.

---

## 4. The design, in one page

**New skill `ptp-github-projects-mcp`** — a pure prose contract in the exact mold of
`ptp-codex-mode`: it resolves, it decides, it performs nothing. It owns three things and nothing else.

**(1) Namespace derivation.**
`prefix = "mcp__" + sanitize(serverName) + "__"`, where `sanitize` replaces every character outside
`[A-Za-z0-9_-]` with `_` and changes nothing else. `global-github-projects` uses the fixed server
name `github`; `custom-github-projects` uses `backlog.mcpServer`, which must be a non-empty string.
The derived prefix is a **candidate**, never an authority — §1.1(b) forbids treating configuration as
proof of availability.

**(2) The required tool set — eight tools, two tiers, one table.**

| Tier | Bare name | Why the backlog needs it |
|---|---|---|
| read | `list_projects` | resolve the configured board among the owner's projects |
| read | `get_project` | confirm the board and read its metadata |
| read | `list_project_fields` | map backlog `status` onto the board's single-select field options |
| read | `list_project_items` | enumerate entries — the backlog's rows |
| read | `get_project_item` | re-read one entry (the never-a-blind-write rule needs this) |
| write | `add_project_item` | create an entry (`/ptp:backlog-add`) |
| write | `update_project_item` | field and status writes (`/ptp:backlog-edit`, the runner) |
| write | `delete_project_item` | remove an entry |

Closed set, verbatim spellings, **no alias table and no fuzzy suffix matching** — the same discipline
`ptp-backlog` applies to its nine problem codes ("reuse the spellings verbatim rather than inventing
per-command names"). If upstream names differ, this table is the one place to correct.

**(3) The preflight and its verdict.** Probe the eight `prefix + bareName` candidates via ToolSearch
`select:` (the `ptp-prd` precedent, generalized to a set). Verdicts:

| Verdict | Condition | Readers | Writers |
|---|---|---|---|
| `not-applicable` | `backlog.system` = `local-files` | preflight never runs | never runs |
| `ready` | all 8 present | proceed | proceed (once 04/05 exist) |
| `read-only` | all 5 read present, ≥1 write missing | proceed | **STOP** |
| `unavailable` | ≥1 read tool missing | **STOP** | **STOP** |
| `misconfigured` | `custom-github-projects` with absent/empty `backlog.mcpServer` | **STOP** | **STOP** |

`claude mcp list` is consulted **only** when zero of the eight resolve, and **only** to sharpen the
"likely cause" line — *connected but Projects toolset off* vs *server not present at all*. It never
changes the verdict. This is the honest posture `/ptp:telemetry status` already takes ("configured;
delivery not verified") rather than overclaiming.

**The STOP is non-silent and shaped.** It names the resolved system (and the config layer it came
from), the resolved server, the derived namespace, found-vs-required counts, the missing bare names,
a likely cause, and `/ptp:config` as the repair path — closing with the fallback prohibition stated
as an absolute: **ptp does not fall back to `local-files`.**

**Shipped surface in this slice:** the verdict appears as one read-only line in `/ptp:backlog`'s
header, and every writer refuses up front. No GitHub read or write path is implemented here.

---

## 5. Risks, edge cases, and things deliberately not solved

- **The preflight is not a liveness monitor.** It catches *misconfiguration* at the invocation
  boundary. A server that dies mid-run surfaces as a failing tool call, which is the caller's error
  path, not a preflight concern. Stating this is what makes once-per-invocation memoization sound.
- **A passing preflight proves the tools exist, not that the token can use them.** `add_project_item`
  being visible says nothing about the PAT's `project` scope; a permission error is a runtime failure
  belonging to 05. The preflight must not imply otherwise, and the verdict wording must not read as an
  authorization guarantee.
- **`global-github-projects` binding to the name `github` is an assumption** (A1). It is grounded —
  that is the server exposing `mcp__github__*` here — but if the official plugin ships under another
  server name, exactly one constant changes. Isolating it to one constant is the mitigation.
- **Sibling-slice file collision.** `commands/backlog.md` is plausibly also touched by 0041_04. This
  slice confines itself to a single header line plus one reference to the new skill, and touches no
  row of the entries table, no ready-set rule, and no output section 2–6.
- **Double ownership of the refusal.** 0041_02 owns "this backend has no implementation yet"; this
  slice owns "this backend's transport is unusable". §3.4 fixes the order and requires both lines, so
  neither slice's message can silently swallow the other's.
- **Not solved here, on purpose:** which project is *the* board, how a backlog field maps onto a
  board field, pagination, rate limits, GraphQL node ids, and any actual read or write. 04/05 own
  those. This slice guarantees only that the tools are there and the namespace is right.

---

## 6. Assumptions (autonomous mode — recorded, not asked)

1. **`global-github-projects` → `mcp__github__*`.** The official GitHub MCP/plugin server is reachable
   under the server name `github`; that is what exposes `mcp__github__*` in this session.
2. **Bare tool names follow the official `github-mcp-server` `projects` toolset spellings** as listed
   in §4(2). If upstream differs, the table is corrected in place; no aliasing, no guessing.
3. **0041_01 provides** `backlog.system` (enum including `local-files`, `global-github-projects`,
   `custom-github-projects`) and `backlog.mcpServer` (string, meaningful only for the custom system),
   both resolved from layered global-then-project config with a never-throw reader posture.
4. **0041_02 provides** a store-operations interface plus the backend-resolution seam; this slice's
   preflight is that seam's **precondition**, not a new seam.
5. **ToolSearch `select:` is the discovery mechanism.** A name absent from its result is treated as
   absent. No other enumeration API is assumed.

   > **SUPERSEDED by `design.md` §4.2b — do not implement this assumption as written.** The second
   > sentence was wrong: a `select:`-style lookup surfaces *deferred* tools, can return nothing for tools
   > that are loaded and callable, and caps its result count below the eight names probed. The design
   > therefore defines **presence** as *callable in this session*, established by the lookup **or** the
   > session's visible tool inventory, retries a failed lookup once before falling back to the inventory,
   > never resolves a probe failure as `ready`, and never reads a short result set as absence. The first
   > sentence stands: the lookup is still the mechanism used to look. Recorded here rather than rewritten,
   > so the brainstorm remains an accurate record of what was assumed at brainstorm time.
6. **The sanitization rule is the empirical rule of §1.1(a).** It is asserted only over observed
   evidence and is stated as a rule ptp applies, not as a documented Claude Code guarantee.
7. **This slice ships prose only** — one new `SKILL.md`, small edits to `commands/backlog.md` and the
   four writer commands, a README subsection, and a spec delta. No JS, no config key (0041_01 owns
   those), no change to `ptp-backlog`'s file contract.
8. **Spec placement:** a **new capability** `github-projects-mcp` rather than a `backlog` modification
   — justified in `design.md` §Spec placement.
