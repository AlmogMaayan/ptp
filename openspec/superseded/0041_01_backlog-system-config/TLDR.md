# TLDR — 0041_01_backlog-system-config

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Define four new layered ptp config keys — `backlog.system`
(`local-files` default | `global-github-projects` | `custom-github-projects`), `backlog.mcpServer`,
`backlog.projectOwner`, `backlog.projectNumber` — wire them into `/ptp:config`, give them a forgiving
layered resolver plus a cross-key completeness rule, and deliberately leave them consumed by nothing.

## What changes

- New `backlog` config parent holding four keys. `backlog.system` picks where the epic backlog lives;
  `backlog.mcpServer` names the MCP server (meaningful only under `custom-github-projects`);
  `backlog.projectOwner` + `backlog.projectNumber` identify the GitHub Projects board.
- **Board identity is in scope by assumption** — the request named only `system` and `mcpServer`, but a
  Projects board cannot be addressed without knowing *which* board, and adding those keys later would
  re-touch all eight `/ptp:config` enumeration sites a second time. All config churn for epic `0041`
  stays in this one slice.
- **Cross-key rule:** `local-files` requires nothing; `global-github-projects` requires owner + number
  and ignores `mcpServer`; `custom-github-projects` requires all three. Evaluated once on the resolved
  combination, never per layer. Its output is a verdict, never an exception.
- **Never silently downgrades.** An incomplete GitHub configuration is *not* rewritten to
  `local-files` — that would put backlog data in a local file while the user believes it is on a shared
  board. Refusing is the consumer slices' obligation, made normative here.
- `/ptp:config` gains four parameters (registry **twelve → sixteen**), with **one** `backlog` parent
  shape-validation rule and **one** parent-creation clause shared by all four keys.
- `skills/ptp-backlog/SKILL.md` gains one purely additive `## Backlog system configuration` section:
  global then project, keys resolved independently, invalid layer ignored, never throws, never STOPs.
- README documents all four keys and — plainly — that nothing reads them yet.
- **Zero behavior change.** The epic backlog remains `openspec/backlog.json` under every configured
  value, and no `/ptp:backlog*` command is touched. Those are slices `0041_02`…`0041_06`.

## Surface area

**Files**
- `skills/ptp-config/SKILL.md` — modified — eight enumeration sites: four registry entries, the count
  sentence, the Step-2 menu, one parent-shape rule, two new value-selection subsections plus the
  integer subsection, one parent-creation clause, six error-table rows, four hard rules.
- `commands/config.md` — modified — frontmatter description, prose list (twelve → sixteen), four hard
  rules, **plus the change's one non-`backlog` edit**: two hard rules this file was already missing
  (`codex.model`, `codex.reasoningEffort`), without which the every-enumeration-agrees parity this
  change asserts at sixteen would stay violated.
- `skills/ptp-backlog/SKILL.md` — modified — one new section inserted after `## The file`; the Location
  sentence, schema, version gate, IO protocol, validator, ready set, transitions, and recovery
  machinery are byte-identical to `HEAD`.
- `README.md` — modified — new `backlog.*` Configuration subsection, `backlog` block in the JSON
  example, `/ptp:config` count and kind grouping.
- `openspec/changes/0041_01_backlog-system-config/specs/config/spec.md` — added — one MODIFIED and
  three ADDED requirements (`config` capability 11 → 14).

Not touched: `commands/backlog*.md`, `skills/ptp-backlog-run/`, `skills/ptp-backlog-continue/`,
`openspec/specs/backlog/spec.md` (left clean for `0041_02` to MODIFY), `agents/`, `workflows/`,
`plugin.json`, `marketplace.json`, the README version-history table.

**Classes / components**
None.

**Methods / functions**
None.

**Models / data**
- The ptp config JSON schema gains one optional parent object, `backlog`, with four optional keys. No
  stored file is migrated, rewritten, or invalidated; existing config files and existing
  `openspec/backlog.json` files remain valid unchanged.
- `openspec/backlog.json`'s own v1 schema is **not** modified.
