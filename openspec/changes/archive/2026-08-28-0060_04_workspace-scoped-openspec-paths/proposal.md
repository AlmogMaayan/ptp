## Why

Every ptp step names openspec with a bare relative literal — `skills/ptp-analyze/SKILL.md:83`,
`skills/openspec-archive-change/SKILL.md:82`, `ptp-change-selector` §3 step 1 — so whichever directory
a step happens to run in decides which openspec tree it means. `0060_01_workspace-root-resolver`
resolves one workspace root, but nothing yet makes openspec resolution derive from it.

## What Changes

- **`skills/ptp-workspace/SKILL.md`** gains the anchoring rule: a step resolves its root **once, at
  entry**, through `0060_01`'s resolution contract — the stripped `--workspace <path>` is that
  contract's override, and a failed resolution STOPs naming the reported code rather than falling back
  to the working directory; every `openspec/…` literal in ptp text is **workspace-relative**; every ptp
  step invokes the openspec CLI with cwd set to the resolved
  workspace root, in the same shell invocation, because the CLI is strictly cwd-local and errors rather
  than searching upward; the resolved root is passed explicitly into every spawned agent and workflow
  and is never re-derived by a child; and `openspec/telemetry` is the one named exception.
  `skills/ptp-workspace/behavior-tests.md` — created by `0060_01_workspace-root-resolver`, which this
  slice applies after — is **extended** with the assertions pinning those rules, never rewritten.
- **`skills/ptp-change-selector/SKILL.md`** — `--workspace <path>` becomes a reserved argument prefix
  stripped before §2 classification (the precedent is `/ptp:telemetry report` stripping `write`); §3
  resolution and §4 epic allocation scan the resolved workspace's `openspec/changes/` and
  `openspec/changes/archive/`; the "no change `<id>`" and "no active changes" STOPs name the resolved
  root.
- **`scripts/ptp-compact-lint.js`** accepts `--workspace` / `--workspace=` as an alias of its existing
  `--repo`, and its three callers (`commands/plan.md:121`, `commands/review-plan.md:65`,
  `commands/codex-review-plan.md:67`) pass the resolved root explicitly instead of relying on
  `process.cwd()`. The join at `:616` is already correct and is not changed.
- **Propagation** — `skills/ptp-run-at-model/SKILL.md` carries the root as a prompt part,
  `skills/ptp-parallel-fanout/SKILL.md` gives every member the caller's root,
  `agents/ptp-apply.md` and `agents/ptp-review.md` take it as a verbatim input,
  `workflows/ptp-full-apply.js` prefixes its two `Change folder:` lines with it and names it on its
  own prompt line, and its launchers (`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md`)
  put it in the workflow's `args`.
- **`argument-hint`** gains `[--workspace <path>]` on the producers and producer-orchestrators:
  `plan`, `plan-multiple`, `brainstorm`, `brainstorm-only`, `analyze`, `prd`, `full`, `full-plan`.

**Out of scope, deliberately:** `scripts/ptp-otel-sink.js` and telemetry's `--repo <repo root>` anchor;
config layering and `/ptp:config`; branch naming; the backlog board.

**One retirement, forced by this slice:** `compactness-linter` still carries `0057_02`'s *The linter is
not wired into any command or workflow* — a transitional constraint the wiring slice discharged without
retiring. This slice's caller requirement names those three callers, so leaving it would make one
capability assert both that no caller exists and that three do. It is REMOVED here rather than deferred.

## Success criteria

- In a repo holding two openspec trees, a ptp step and every agent it spawns resolve the **same**
  workspace root. No check in this repo executes prose contracts end to end; the behavior-tests
  assertions below verify the text states the rule, not that a live multi-agent run obeys it.

## Source

Part of splitting `Introduce a ptp workspace-root concept so one git repo can hold several products,
each with its own openspec folder, config, and backlog board` into slices
`0060_01_workspace-root-resolver`, `0060_02_three-layer-config-merge`,
`0060_03_config-command-workspace-target`, `0060_04_workspace-scoped-openspec-paths`,
`0060_05_workspace-branch-segment`, `0060_06_workspace-scoped-backlog-board`. This slice depends on
`0060_01_workspace-root-resolver`.
