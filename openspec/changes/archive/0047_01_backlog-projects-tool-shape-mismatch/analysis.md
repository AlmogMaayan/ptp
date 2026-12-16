# Analysis — /ptp:backlog GitHub Projects preflight failure

> Date: 2026-08-02 — read-only diagnostic, not a change.

## Subject

`/ptp:backlog` reported a failed capability preflight for the GitHub Projects backlog
transport: 0 of the 8 required Projects v2 tools were found on server `mcp-github-git37`
(namespace `mcp__mcp-github-git37__`), because that server exposes Projects functionality
only through three consolidated method-dispatch tools (`projects_get`, `projects_list`,
`projects_write`), not the eight fixed per-verb tool names
(`list_projects`, `get_project`, `list_project_fields`, `list_project_items`,
`get_project_item`, `add_project_item`, `update_project_item`, `delete_project_item`) the
`ptp-github-projects-mcp` contract requires. No backlog operation ran; no board or local
file was read or written. Requested: root cause and options.

## Summary / TL;DR

The preflight behaved exactly as designed (fail closed, non-silent STOP) against a
**real, now-confirmed** transport/tool-shape mismatch: `ptp-github-projects-mcp`'s
required-tool table assumes eight discrete per-verb GitHub Projects v2 tools, but neither
GitHub MCP server visible in this session actually exposes that shape — `mcp-github-git37`
exposes three consolidated method-dispatch tools (`projects_get`/`projects_list`/
`projects_write`), and `mcp-github-almogmaayan` exposes **zero** Projects tools at all. The
skill's own text flags this table as "carried from the superseded design and unverified
against a live server" — that caveat is no longer hypothetical; it has now materialized.
Separately, and out of the scope of the reported symptom, the command's rendered header
("Board: git37 / project #5") is inconsistent with the resolved configuration, which
contains no `backlog.*` keys at all — this is noted as an open question, not root-caused
here.

## What was observed

The `/ptp:backlog` transcript shows:
- A rendered header claiming `Board: git37 / project #5` with `title`/`url`/`Entries`/
  `Version` all `unavailable`.
- A capability-preflight STOP naming server `mcp-github-git37`, namespace
  `mcp__mcp-github-git37__`, `found: 0`, and all eight required tool names listed as
  `missing`.
- A "likely cause" pointing at a transport/tool-shape mismatch (consolidated
  `projects_get`/`projects_list`/`projects_write` vs. the fixed per-verb set) and a
  `repair:` pointing at `/ptp:config → backlog.mcpServer` or enabling the server's
  Projects toolset.
- No board read, no local file read/write — consistent with the contract's "never
  silently proceed" rule.

## Investigation

1. **Contract source read.** `ptp-github-projects-mcp/SKILL.md` (installed at
   `~/.claude/plugins/cache/ptp/ptp/0.2.27/skills/ptp-github-projects-mcp/SKILL.md`) is the
   single source of truth for the required-tool table and the preflight algorithm.
   - The required set is a closed, eight-name table (`SKILL.md:404-416`), explicitly
     "Closed set. Verbatim spellings. No alias table, no fuzzy or suffix near-match"
     (`SKILL.md:418`).
   - The skill itself carries an "Honest caveat" (`SKILL.md:430-433`): *"These spellings
     are carried from the superseded design and are unverified against a live server: no
     MCP server in the authoring environment exposed any Projects v2 tool."* This is a
     pre-existing, self-declared risk in the contract, not a new defect introduced by this
     session.
   - The preflight algorithm (`SKILL.md:439-475`) probes the eight `fullName(bare)` values
     under the derived namespace, with anti-truncation retries and a loaded-inventory
     fallback, and fails closed to `unavailable` when nothing establishes presence
     (`SKILL.md:572-585`).

2. **Live tool inventory cross-check (this session).** The session's deferred-tool listing
   for namespace `mcp__mcp-github-git37__` includes: `get_commit`, `get_file_contents`,
   `get_label`, `get_latest_release`, `get_me`, `get_release_by_tag`, `get_tag`,
   `issue_read`, `list_branches`, `list_commits`, `list_issues`, `list_pull_requests`,
   `list_releases`, `list_repository_collaborators`, `list_tags`, **`projects_get`**,
   **`projects_list`**, **`projects_write`**, `pull_request_read`, `search_code`,
   `search_commits`, `search_issues`, `search_pull_requests`, `search_repositories`,
   `search_users`. None of the eight required per-verb names
   (`list_projects`, `get_project`, `list_project_fields`, `list_project_items`,
   `get_project_item`, `add_project_item`, `update_project_item`, `delete_project_item`)
   appear under this namespace, in either loaded or deferred form. This **corroborates**
   the transcript's `found: 0` result from live evidence, not just the transcript's own
   claim.
   - The sibling server `mcp__mcp-github-almogmaayan__` — also visible this session —
     exposes the same repo/issue/PR-only tool set and **no** `projects_*` tools whatsoever
     (not even the consolidated three). So of the two GitHub MCP servers live in this
     session, one exposes a *different* Projects shape than the contract expects, and the
     other exposes none at all.

3. **Configuration check.** Read both config layers the resolver consults:
   - Project: `E:\git\AlmogMaayan\ptp\.claude\ptp\config.json` → `{"telemetry":{"mode":"on"}}`
     — no `backlog` key.
   - Global: `~\.claude\ptp\config.json` → `{"codex":..., "review":..., "parallel":...}`
     — no `backlog` key.
   - No `backlog.mcpServer`, `backlog.projectOwner`, or `backlog.projectNumber` is set
     anywhere. Per the resolver (`SKILL.md:70-129, 192-216`), an unset `mcpServer` resolves
     to the contract's fixed constant server name **`github`** (`SKILL.md:368-372`), and
     with `projectOwner`/`projectNumber` both unset the completeness verdict is
     **incomplete**, which per `SKILL.md:296-301` should produce a refusal **before** the
     preflight ever runs ("Two gates, in this order... The first is the configuration's
     own verdict").
   - **This does not match what was observed.** The transcript's preflight ran against
     server `mcp-github-git37` (not the `github` constant) and rendered a specific board
     identity (`git37` / project `#5`) that no discovered configuration layer supplies.
     This is flagged as an open question below — it was out of scope to chase further
     without either a config layer this investigation could not locate (e.g. a
     `.claude/settings.json`/environment-level default this session's tooling does not
     expose) or the actual command implementation source (a `.js`/prompt file for
     `/ptp:backlog` was not located and read in this pass).

4. **Scope not examined:** the installed `/ptp:backlog` command's own implementation
   (prompt/script) that produced the header line, GitHub's actual Projects v2 MCP tool
   surface as documented upstream, and whether any other MCP server configuration (not
   visible in this session's tool list) exposes the eight discrete per-verb tools.

5. **MCP server launch config read.** `~\.claude.json` → `mcpServers` was read directly
   (not visible from the session's deferred-tool listing alone). Both GitHub servers run
   the same image, `ghcr.io/github/github-mcp-server`, via Docker:
   - `mcp-github-git37`: `docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN
     ghcr.io/github/github-mcp-server stdio --toolsets=default,projects` — the Projects
     toolset is **already explicitly enabled** via `--toolsets=default,projects`. This is
     precisely what produces the three `projects_get`/`projects_list`/`projects_write`
     tools observed in step 2; there is no further flag on this image that changes the
     tool *shape* from consolidated method-dispatch to eight discrete per-verb tools.
   - `mcp-github-almogmaayan`: `docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN
     ghcr.io/github/github-mcp-server` — **no** `--toolsets` argument at all, so it runs
     with the image's default toolset only, which excludes `projects` entirely. This is
     why it exposes zero `projects_*` tools (step 2). Adding `--toolsets=default,projects`
     to this server's args would bring it up to the same three-tool shape as `git37`, not
     to the eight-tool shape the contract requires.
   - This directly settles the transcript's own `repair:` suggestion ("enabling the
     server's Projects toolset") as **already true and insufficient**: the toolset is on,
     and turning it on elsewhere does not change which tools it exposes.

## Findings / Root cause

**Confirmed root cause of the reported symptom:** `ptp-github-projects-mcp`'s required
Projects-tool table (eight discrete per-verb names) does not match the tool shape either
live GitHub MCP server in this environment actually exposes. `mcp-github-git37` exposes
Projects v2 only via three consolidated method-dispatch tools (`projects_get`,
`projects_list`, `projects_write`), and `mcp-github-almogmaayan` exposes no Projects tools
at all. The preflight's `no-fuzzy-matching` rule (by design — `SKILL.md:380-388`) treats
this as zero of eight required tools resolving, which is a **correct application of the
contract**, not a bug in the preflight logic itself. The failure is upstream: the
contract's tool-name table was written against a design that, per its own caveat, was
never verified against a live server, and this session is the first live corroboration
that the assumption does not hold for either available GitHub MCP server.

**Confirmed not a configuration/toolset problem (step 5):** `mcp-github-git37` already
launches `ghcr.io/github/github-mcp-server` with `--toolsets=default,projects` — the
Projects toolset is on, and it is exactly this that yields the three consolidated tools.
`mcp-github-almogmaayan` omits `--toolsets` entirely, which is why it has none. There is no
launch flag on this image, for either server, that yields the eight discrete per-verb
tools — the shape is a property of the `github-mcp-server` image/version itself, not of
which toolsets are enabled. This forecloses any fix that only touches MCP server
configuration.

**Separate, unconfirmed anomaly (noted, not root-caused):** the command rendered a board
identity (`git37` / project `#5`) and probed `mcp-github-git37` specifically, despite no
discovered `backlog.*` configuration in either config layer. Per the documented contract,
this state should have produced an incomplete-configuration refusal citing missing
`projectOwner`/`projectNumber`, using the `github` constant server, before any preflight
ran. This discrepancy could not be resolved without reading the actual command
implementation, which was out of scope for this pass.

## Confidence & open questions

- **High confidence** on the primary finding: the tool-shape mismatch is real, corroborated
  independently via this session's live MCP tool inventory (not solely the transcript's
  self-report).
- **Low confidence / open question** on why the header showed `git37`/`#5` and probed
  `mcp-github-git37` when no config layer names that server, owner, or project number.
  Possible explanations not yet checked: a config layer outside `~/.claude/ptp/` and
  `<repo>/.claude/ptp/` this investigation didn't search; a different config schema
  version than the one `ptp-github-projects-mcp` documents; or the header simply being
  illustrative placeholder text in the command's rendering rather than resolved values.
  Needs the actual `/ptp:backlog` command source to resolve.
- **Settled (step 5):** the mismatch is not fixable via MCP server reconfiguration —
  neither a `backlog.mcpServer` reassignment between the two live servers nor a
  `--toolsets` flag change produces the eight-tool shape, since both servers run the same
  image and the shape difference between them is fully explained by one flag controlling
  *whether* Projects tools appear, not their shape.
- **Open question:** whether *any* reachable GitHub MCP server (a different image
  entirely, not just different toolset flags on `ghcr.io/github/github-mcp-server`)
  exposes the eight discrete per-verb Projects tools the contract requires, or whether the
  consolidated method-dispatch shape (`projects_get`/`projects_list`/`projects_write`) is
  now the standard shape and the contract's table is simply stale.

## Implications / options

If the consolidated method-dispatch shape is in fact how current GitHub MCP servers expose
Projects v2 (plausible, given both live servers in this session diverge from the eight-tool
assumption in the same direction), then no `backlog.mcpServer` reassignment will produce a
`ready` verdict — the fix has to be in the contract itself, not in configuration. Options,
sketched at a high level only:

1. **Update `ptp-github-projects-mcp`'s required-tool table and preflight** to target the
   consolidated three-tool method-dispatch shape (`projects_get`/`projects_list`/
   `projects_write`) with method/argument-based dispatch, replacing the eight-name
   verbatim-match model. This is the option best supported by the evidence gathered here
   (both live servers diverge from the eight-tool assumption).
2. **Point `backlog.mcpServer` at a different GitHub MCP server** that does expose the
   eight discrete tools. Weakened by step 5: both live servers run the same
   `ghcr.io/github/github-mcp-server` image, and the tool-shape difference between them is
   fully explained by one flag (`--toolsets=default,projects` vs. its absence), not by a
   different server implementation. Reconfiguring launch args changes *whether* Projects
   tools appear, not *which shape* they take. Still unconfirmed whether any other GitHub
   MCP server implementation (a different image entirely) exposes the eight-tool shape;
   this option remains speculative pending further discovery, but "just flip a toolset
   flag" is now ruled out.
3. **Leave the contract as-is and treat this as a known limitation** — the backlog board
   remains unreachable via ptp until either upstream server support or the contract
   changes.

Before committing to option 1, the open question above (why `git37`/`#5` rendered despite
no matching config) should be resolved, since it suggests the command's actual behavior
may already diverge from the documented contract in ways worth understanding first.

## Recommended next step

`/ptp:plan epic:0047` (or `/ptp:brainstorm epic:0047` first, to weigh options 1–3 above)
— to update the `ptp-github-projects-mcp` required-tool table and preflight to match the
GitHub Projects v2 tool shape actually exposed by live MCP servers. Before planning,
consider also reading the `/ptp:backlog` command implementation directly to resolve the
open question about the `git37`/`#5` header, since that discrepancy may bear on how the
fix should be scoped.
