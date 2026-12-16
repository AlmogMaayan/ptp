# TLDR — 0045_02_configurable-status-options

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** A new `backlog.statusOptions` config key lets a board declare its own `Status`
column names for the five backlog statuses — keeping today's fixed table verbatim as the default — so a
board already running `Backlog / Doing / Shipped` works as a ptp backlog without renaming a single
column.

## What changes

- **New config key `backlog.statusOptions`**, at `["backlog","statusOptions"]`, owned by
  `ptp-github-projects-mcp` alongside the other `backlog.*` keys. Unset means today's option names for
  today's statuses — the two additions below (the missing-option advisory and the missing-option write
  refusal) are not gated on the key and apply to an unconfigured board too.
- **Merges per status.** Configure only `done` and the other four rows keep their own defaults; an
  invalid row falls back to its own default rather than discarding the whole map. A configured row
  **replaces** its default row rather than extending it.
- **A colliding table is refused, never guessed.** If one option name would mean two statuses, ptp
  refuses non-silently at the configuration gate — before it touches the board — naming the key, the
  name, and both statuses.
- **The read is unchanged in shape.** An option name outside the *resolved* table is still
  `malformed-entry` on `status`, never coerced. The view gains a non-problem advisory naming any status
  the board has no option for.
- **The write path finally says which option it writes** — the first name in the resolved row the board
  actually offers — and **refuses before creating anything** when the board offers none, so a
  misconfiguration never leaves an orphan card behind.
- **`/ptp:config` gains a `map` kind.** Pick the parameter, then pick which of the five status rows to
  set, then type the names comma-separated. One row per invocation; the registry's first three-level
  path. The parameter set goes from fifteen to sixteen everywhere.
- Depends on `0045_01_node-id-entry-identity` and must be applied after it.

## Surface area

**Files**
- `skills/ptp-github-projects-mcp/SKILL.md` — modified — the fourth `backlog.*` key, its per-status-key
  layered resolution, the verdict's new overrides field, and the ownership split.
- `skills/ptp-backlog/SKILL.md` — modified — the default table, the resolved table, the merge, the
  collision rule, the four-situation table, the advisory, and the step-0 gate's third ground.
- `skills/ptp-backlog-write/SKILL.md` — modified — which `Status` option the commit writes, and the
  before-W1 refusal when the board offers none.
- `skills/ptp-config/SKILL.md` — modified — the `map` kind, the registry entry, the member-selection
  step, row validation, two-level parent rules, the error table, and the hard rules.
- `commands/config.md` — modified — the parameter list, the count, and the new hard rule.
- `commands/backlog.md` — modified — the missing-option advisory in the view.
- `README.md` — modified — the board-setup note, a new config subsection, the `/ptp:config` walkthrough,
  and the changelog.
- `openspec/changes/0045_02_configurable-status-options/specs/{config,github-projects-mcp,backlog,backlog-github-projects}/spec.md`
  — added — spec deltas.

**Classes / components** — None.

**Methods / functions** — None.

**Models / data**
- The `backlog.*` configuration schema — modified. Three keys become four; `backlog.statusOptions` is
  the first map-kind parameter and the first with a three-level JSON path.
- The `status` option table — modified. A fixed table becomes a **resolved** table: the built-in table
  (unchanged) merged per status with configured overrides.
- The configuration verdict — modified. Gains the validated per-status overrides, alongside the existing
  completeness and `mcpServerInvalid` fields. The colliding-table check is **not** on this verdict: it is
  evaluated where the resolved table lives, in `ptp-backlog`'s step-0 configuration gate.
- The `/ptp:config` parameter registry — modified. Fifteen entries become sixteen, and a fourth kind
  (`map`, with `members` and `memberKind`) joins `enum`, `integer`, and `string`.
