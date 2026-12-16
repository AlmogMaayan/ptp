# TLDR — 0041_03_github-projects-mcp-dispatch

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define ptp's first MCP contract — how a GitHub Projects tool name is composed, the
closed eight-tool set a GitHub-backed backlog needs, and a capability preflight that verifies the
resolved server actually exposes them — so that a server which cannot serve a backlog produces a loud
STOP naming the applicable repair path (`/ptp:config` where a configuration change can actually help,
the server-side repair where it cannot) instead of a silent fallback to a local backlog file.

> ✅ **Resolved cross-slice conflict — no longer a blocker.** An earlier draft of `0041_01`'s spec delta
> required that `global-github-projects` resolve via discovery among usable GitHub MCP servers, with the
> discovery mechanism delegated to this slice. This slice instead resolves the **fixed constant `github`**
> and performs no discovery — the two spec deltas disagreed. **Resolved via option 1** (this slice's
> recommendation): `0041_01` narrowed its requirement to name the fixed server `github` directly, with
> no discovery and no ambiguity handling at the config layer, matching what this slice already does. See
> `design.md` §2.3 for the historical record. The never-fall-back-to-`local-files` guarantee was never at
> risk either way — both slices already prohibit a silent local write.

## What changes

- **New skill `ptp-github-projects-mcp`** — a pure prose contract in the mold of `ptp-codex-mode`:
  it resolves and decides, and performs nothing.
- **Namespace rule, once:** `"mcp__" + sanitize(serverName) + "__"` (every character outside
  `[A-Za-z0-9_-]` → `_`; hyphens and case preserved). `global-github-projects` → the fixed server name
  `github`; `custom-github-projects` → `0041_01`'s `backlog.mcpServer`. **No fuzzy matching, ever** —
  three plausible GitHub servers can be live at once and guessing wrong means writing to the wrong
  organization's board.
- **Required tool set, once:** 5 read (`list_projects`, `get_project`, `list_project_fields`,
  `list_project_items`, `get_project_item`) + 3 write (`add_project_item`, `update_project_item`,
  `delete_project_item`). Verbatim, closed, no alias table.
- **Preflight** returning one of `not-applicable` / `ready` / `read-only` / `unavailable` /
  `misconfigured`. **Tool presence is the authority, not connectivity** — measured: `claude mcp list`
  omits the `github` server whose tools are present, and reports `✔ Connected` for two GitHub servers
  exposing zero Projects tools and zero writes. Memoized once per invocation, **never persisted**.
- **A failed preflight is a non-silent STOP** with a fixed message shape (system, server, namespace,
  required/found/missing, likely cause, repair path — the repair path naming `/ptp:config` only where a
  configuration change can actually help) and **never falls back to `local-files`** — no
  exception, no `--force`.
- **Shipped surface:** one read-only verdict line in `/ptp:backlog`'s header — riding on `0041_02`'s
  unregistered-backend refusal, since no GitHub backend is registered yet. Header placement is this
  slice's *only* demand on the reader; which sections appear below it is `0041_02`'s behavior and the
  archived view requirement's to settle, not something this slice asserts. Plus an up-front refusal from all four writers that reports **both**
  the preflight verdict and that the GitHub read/write paths do not exist yet.
- **Inert under the default `local-files` system** — nothing probes, nothing renders differently.
- **No GitHub read or write path, no config key, no change to `ptp-backlog`'s file contract.**

## Surface area

**Files**
- `skills/ptp-github-projects-mcp/SKILL.md` — added — the whole contract: derivation rule, tool table,
  preflight algorithm, preflight record, verdict obligations, STOP shape, hard rules, ordering rule.
- `commands/backlog.md` — modified — one header-verdict subsection and one hard rule; no output section
  2–6, no entries-table row, no ready-set rule touched.
- `commands/backlog-add.md`, `commands/backlog-edit.md`, `commands/backlog-run.md`,
  `commands/backlog-continue.md` — modified — the up-front preflight-then-refuse preamble.
- `README.md` — modified — one `## Skills` table row for the new skill, plus one subsection beside the
  existing `### Backlog` material: the two systems' namespaces, the eight tools, the five verdicts, the
  never-fall-back rule.
- `openspec/changes/0041_03_github-projects-mcp-dispatch/specs/github-projects-mcp/spec.md` — added —
  a new capability with six ADDED requirements.

**Classes / components**
None.

**Methods / functions**
None. The contract's `sanitize` / `namespace` / `fullName` / `PREFLIGHT` are prose pseudocode in a
Markdown skill, not shipped code — the repository has no test framework and this slice adds no
JavaScript.

**Models / data**
- One in-memory, never-persisted preflight record:
  `{ system, serverName, namespace, verdict, present, missing, cause }`.
- No stored file, schema, or config key is added, migrated, or invalidated. `openspec/backlog.json`'s
  v1 schema is untouched, and `backlog.system` / `backlog.mcpServer` remain `0041_01`'s.
