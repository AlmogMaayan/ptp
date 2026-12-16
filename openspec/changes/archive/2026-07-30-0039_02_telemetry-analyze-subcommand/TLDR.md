# TLDR — 0039_02_telemetry-analyze-subcommand

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Give `0039_01`'s analysis engine a front door by making `analyze` the seventh
`/ptp:telemetry` subcommand — with its own posture (deletes nothing) and its own selector posture (no
selector at all) — without touching `report`.

## What changes

- `/ptp:telemetry` accepts **seven** subcommands instead of six; `analyze` is added to the
  frontmatter, the `argument-hint`, the prose count, the table, and — the one edit that actually
  matters — the **Step-1 dispatch enumeration**.
- `analyze`'s posture is stated as *creates no file, modifies no existing file, and **deletes
  nothing***, deliberately contrasting with `report`'s *"deletes only aged raw files"*. `analyze`
  may be called read-only; `report` still may not.
- `analyze` takes **no selector**: no grammar, store-wide over the raw store including
  `_unattributed`, optional day/session narrowing via explicit non-selector flags, and never
  delegated to `ptp-change-selector`. `report` stays the only selector-resolving subcommand.
- The skill gains one appended subsection recording **why** `analyze` is a subcommand and not a
  `report` mode — it reads `raw/` (which `report` may never do), it deletes nothing (a default
  `report` prunes), and it is store-wide over `_unattributed` (which `report` excludes) — and states
  that the shared invariants are inherited **by reference**, never restated.
- The `/ptp:analyze` name collision is called out in three places; spec deltas land in `telemetry`
  (and `plugin-docs` for the README), never in the pre-existing `analyze` capability.
- Deferred on purpose: no `write` keyword, no `analyze.md` — there is no resolved epic to key a path
  on.

## Surface area

**Files**
- `commands/telemetry.md` — modified — adds the seventh subcommand, its dispatch entry, and three
  hard rules.
- `skills/ptp-telemetry/SKILL.md` — modified (append-only) — one *Dispatch and selector posture*
  subsection plus two `## Hard rules` bullets.
- `README.md` — modified — catalog line, subcommand bullet, a dedicated `analyze` subsection, version
  history.
- `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` — modified — version in lockstep.
- `openspec/changes/0039_02_.../specs/telemetry/spec.md` — added — five ADDED requirements.
- `openspec/changes/0039_02_.../specs/plugin-docs/spec.md` — added — one ADDED requirement.

**Classes / components** — None.

**Methods / functions** — None. No executable code is written or modified; the engine
(`scripts/ptp-telemetry-analyze.js`) belongs to `0039_01` and is not touched.

**Models / data** — None. No record shape, column, or store-layout change; nothing is written, moved,
or deleted at runtime.
