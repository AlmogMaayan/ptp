## Decision

Give ptp's layered config reader a **third layer** — global `~/.claude/ptp/config.json`, then repo
root `<repo>/.claude/ptp/config.json`, then workspace root `<workspace>/.claude/ptp/config.json` —
own it once in the `ptp-workspace` skill and in `scripts/ptp-resolve-workspace.js` (both created by
`0060_01_workspace-root-resolver`), and delete the two-file enumeration from every file that
restates it, replacing each with a citation. The enumeration is currently copied into 14 skills, 7
commands, 8 spec files, the README layer table, and **three executable readers** —
`resolveConfig` in `scripts/ptp-otel-sink.js:145-148`, `scripts/ptp-telemetry-analyze.js:84-87`, and
`scripts/ptp-token-baseline.js:300-303` — so adding a layer without a single owner would mean 30+
independent edits every time the layer list moves again.

The merge stays a **per-key, forgiving, layer-ordered** reader: the four load-bearing properties at
`skills/ptp-github-projects-gh/SKILL.md:113-122` (per-key independence, default-applies-last,
trim-then-resolve, never-throws/never-STOPs) and the same posture at
`skills/ptp-telemetry/references/1-config-resolution.md:60-70` hold unchanged over three layers.
`telemetry.root` may be set by any layer but stays **repo-relative**, validated exactly as
`1-config-resolution.md` §1.1 does today.

## Alternatives

- **Workspace layer replaces the repo layer** (two layers, workspace instead of repo) — rejected:
  it silently drops every existing `<repo>/.claude/ptp/config.json` in a multi-workspace repo and
  gives shared settings no home.
- **Whole-file precedence (last valid layer wins entirely)** — rejected: it diverges from the
  key-by-key precedence every ptp parameter already documents, and would break the cross-layer
  half-configuration behaviour recorded at `skills/ptp-github-projects-gh/SKILL.md:269-275`.
- **Rename the middle layer's provenance label `project` → `repo`** — rejected: the label is
  user-visible in every softened-threshold report (`openspec/specs/review-severity/spec.md:368-372`)
  and renaming it churns output for no behavioural gain. `project` keeps its meaning; `workspace` is
  the new third label.
- **Make `telemetry.root` workspace-relative** — rejected: `1-config-resolution.md` §1.1 records two
  load-bearing reasons for repo-relative (never write outside the repo; never collide with the
  repo's own git-policy files), and per-workspace stores would split one repo's timing history.
- **Leave the three script readers at two layers** — rejected: they are executable readers of the
  same contract; leaving them behind ships code that contradicts the spec this change writes.

## Assumptions

- `0060_01_workspace-root-resolver` exports from `scripts/ptp-resolve-workspace.js` a workspace-root
  resolver taking a start directory and returning a workspace root or nothing, and ships
  `skills/ptp-workspace/SKILL.md` as the prose owner. Basis: the slice contract stated by the epic
  split; the file does not exist yet (`scripts/` listing).
- Workspace root **equal to** the git root is the ordinary single-product case and must behave
  exactly as today. Basis: every existing repo has one.
- `skills/ptp-config/SKILL.md:187-197` (the editor's write-target list) and
  `openspec/specs/config/spec.md:6-60` belong to `0060_03_config-command-workspace-target`; only the
  reader-side sentence at `skills/ptp-config/SKILL.md:202-203` is this slice's. The singular "the other
  config layer" at `:565-566` was also claimed here, but `0060_03` claims the same edit; ownership was
  settled to `0060_03` at cross-slice recheck (see `design.md` Migration) because that sentence names no
  layer and no precedence and is a rule of the editor's collision check. Basis: line numbers re-read in
  place; `0060_03`'s `tasks.md:1.7` and its *Every editor rule applies to the workspace target
  unchanged* requirement.
- `skills/ptp-branch-guard/SKILL.md:22` and `skills/ptp-version/SKILL.md:53` mention the path but
  restate no layer list, so they are left untouched. Basis: read in place.
