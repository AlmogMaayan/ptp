# PtP — autonomous, dual-reviewed change pipeline for Claude Code

PtP turns a one-line feature or bug description into implemented, dual-reviewed code. It composes **OpenSpec** (durable artifacts and execution order) and **Codex** (an independent second reviewer), on top of PtP's own brainstorm/plan/review discipline skills.

Drive it a step at a time (`brainstorm → plan → apply → review → archive`), or hand it everything with `/ptp:full`.

---

## Prerequisites

| # | Install | Command |
|---|---------|---------|
| 1 | **OpenSpec CLI** (required) | `npm install -g @fission-ai/openspec` |
| 2 | **Codex CLI** (optional, second reviewer) | put `codex` on PATH; verify with `codex --version` |
| 3 | Superpowers (optional — required only when `tdd-plugin=superpowers`) | `/plugin install superpowers@claude-plugins-official` |

Without Codex, behavior follows `codex.mode`.

At session start, inside a ptp workspace, ptp checks the installed OpenSpec version and only recommends an update (`npm install -g @fission-ai/openspec@latest`) when it is behind; it never installs anything, and it stays silent when OpenSpec is missing or the network is down.

OpenSpec 1.14.1 or newer fails strict validation of an `ADDED` requirement whose description is over 500 characters, and 2.1.1 or newer does so for a `MODIFIED` requirement that grows past it; OpenSpec 2.4.1 needs Node 22.20.0 or newer.

**Migration note — Superpowers is optional, selected by `tdd-plugin`.** Which skill set PtP uses for planning, TDD, debugging, verification and review is chosen by the `tdd-plugin` config key. Brainstorming always runs `ptp-brainstorming`, under both values. Under **`tdd-plugin=ptp`** (the default, including unset) PtP's own commands, agents, skills, and workflows invoke only PtP-owned skills, so conflict-free operation requires the Superpowers plugin **absent or disabled**. Under **`tdd-plugin=superpowers`** PtP invokes the restored `superpowers:*` skills for everything but brainstorming and requires Superpowers **present and enabled** — selecting that value without the plugin present and enabled is a hard stop, never a silent PtP-native fallback. Either way, an installed Superpowers plugin registers its own `SessionStart` hook, which can inject `superpowers:using-superpowers` and direct an agent toward applicable Superpowers skills — a mechanism outside PtP's reach, so removing PtP's own invocations is not a guarantee that no agent ever invokes a Superpowers skill.

---

## Install PtP

```
/plugin marketplace add https://github.com/AlmogMaayan/ptp
/plugin install ptp@ptp
```

Restart Claude Code (plugins load at session start), then type `/` and confirm the `ptp:` group. `/ptp:status` is a good smoke test.

Update with `/plugin marketplace update ptp`, or run `/ptp:update`.

---

## Configuration

Three optional JSON files. How they merge is owned by `ptp-workspace` (`skills/ptp-workspace/SKILL.md`); this table only says where they live, and states no precedence, override, or merge rule of its own:

| Layer | Path |
|-------|------|
| Global | `~/.claude/ptp/config.json` |
| Project | `<repo>/.claude/ptp/config.json` |
| Workspace | `<workspace>/.claude/ptp/config.json` |

Any missing file, missing key, bad JSON, or invalid value is skipped for that key alone, leaving whatever another layer validly supplied and finally the key's default — the forgiving posture that contract defines. Set values with **`/ptp:config`** (interactive: pick target → parameter → value; safe merge-write, never commits).

```json
{
  "codex":     { "mode": "auto", "model": "<your-codex-model-id>", "reasoningEffort": "high",
                 "mechanical": { "model": "<cheaper-model-id>", "reasoningEffort": "low" },
                 "judgment":   { "model": "<stronger-model-id>", "reasoningEffort": "high" } },
  "roles":     { "main": "claude" },
  "review":    { "maxIterations": 1, "minSeverity": "low" },
  "parallel":  { "mode": "off", "maxConcurrency": 3 },
  "artifact":  { "maxProposalWords": 400, "maxDesignWords": 800, "maxTasksWords": 600,
                 "maxTaskCount": 15, "maxTaskWords": 60, "maxSpecDeltaWords": 1200 },
  "backlog":   { "projectOwner": "<github-org-or-user-login>", "projectNumber": 7 },
  "deploy":    { "mergeMethod": "squash", "maxFixRounds": 3, "workflow": null, "inputs": {} }
}
```

`codex.model` must be a model id your own Codex account supports. Every Codex call now names a model and effort: each field comes from the Codex lookup chain owned by `ptp-codex-mode` (the command family's `codex.<family>` entry, then `codex.judgment.*`, then `codex.model` / `codex.reasoningEffort`), ending at the built-in `gpt-6-astra--high` when nothing is configured.

### Key reference

| Key | Values | Default | Effect |
|-----|--------|---------|--------|
| `codex.mode` | `auto` \| `required` \| `off` | `auto` | `auto`: use Codex when on PATH, else run main-only and report the skip. `required`: stop when `codex` is missing. `off`: never use Codex. Explicit `/ptp:codex-*` commands run Codex regardless of the mode. |
| `codex.model` | string | chain, else `gpt-6-astra` | Third step of the Codex lookup chain for the model passed as `-m <model>` to `codex exec`; the chain ends at `gpt-6-astra`. |
| `codex.reasoningEffort` | `minimal` \| `low` \| `medium` \| `high` | chain, else `high` | Third step of the Codex lookup chain for the effort passed as `-c model_reasoning_effort=<effort>`; the chain ends at `high`. |
| `codex.mechanical.model` | string | unset | Resolved by `ptp-codex-mode`; not yet consumed by any call site until `0076_02_run-at-model-codex-tier-consume`. |
| `codex.mechanical.reasoningEffort` | `minimal` \| `low` \| `medium` \| `high` | unset | Resolved by `ptp-codex-mode`; not yet consumed by any call site until `0076_02_run-at-model-codex-tier-consume`. |
| `codex.judgment.model` | string | unset | Resolved by `ptp-codex-mode`; not yet consumed by any call site until `0076_02_run-at-model-codex-tier-consume`. |
| `codex.judgment.reasoningEffort` | `minimal` \| `low` \| `medium` \| `high` | unset | Resolved by `ptp-codex-mode`; not yet consumed by any call site until `0076_02_run-at-model-codex-tier-consume`. |
| `roles.main` | `claude` \| `codex` | `claude` | Which agent plans/implements; the reviewer is the other one. When no layer sets it, the `PTP_MAIN_AGENT` env var is read. |
| `review.maxIterations` | integer ≥ 1 | `1` | Iteration cap per review loop (each `-full` phase gets its own). |
| `review.minSeverity` | `low` \| `medium` \| `high` \| `critical` | `low` | Lowest severity that gets fixed and counted toward convergence. Lower findings are reported only. |
| `review.autoRecutOnBudgetExceeded` | boolean | `false` | `/ptp:full`'s (and `/ptp:full-plan`'s) plan-convergence gate: on a slice's `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED`, auto-run `/ptp:plan-multiple <id>` re-cut mode instead of stopping. Capped; falls back to stopping on cap. |
| `plan.recutOpusSlices` | boolean | `false` | `/ptp:full`'s (and `/ptp:full-plan`'s) opus re-cut pass: when `true`, a slice whose `effort.md` rates it `opus` is offered one best-effort `/ptp:plan-multiple` re-cut into sonnet-rated children. Off, the pass does not run, no `stages/opus-recut.json` is written, and the report says `Opus re-cut: disabled by config (plan.recutOpusSlices is false)`. It does not touch the `NEEDS SPLIT` or budget re-cuts. |
| `tdd` | `advisory` \| `mandatory` | `advisory` | Resolved but not yet consumed by any command until the epic's enforcement slices land. |
| `tdd-plugin` | `superpowers` \| `ptp` | `ptp` | Which skill set governs planning, TDD, debugging, verification and review. Brainstorming always runs `ptp-brainstorming`, under both values. `ptp` (default, incl. unset) runs the PtP-owned skills and requires Superpowers absent or disabled; `superpowers` invokes the restored Superpowers skills and requires it present and enabled. |
| `models.analyze` | model token | `opus.high` | Per-family model for the `analyze` command family (rule: `skills/ptp-run-at-model/references/family-default-target.md`). |
| `models.prompt` | model token | `opus.high` | Per-family model for the `prompt` command family (rule: `skills/ptp-run-at-model/references/family-default-target.md`). |
| `models.brainstorm` | model token | `opus.high` | Per-family model for the `brainstorm` command family (rule: `skills/ptp-run-at-model/references/family-default-target.md`). |
| `models.plan-review` | model token | `opus.high` | Per-family model for the `plan-review` command family (rule: `skills/ptp-run-at-model/references/family-default-target.md`). |
| `models.apply-review` | model token | `opus.high` | Per-family model for the `apply-review` command family (rule: `skills/ptp-run-at-model/references/family-default-target.md`). |
| `models.brainstorm-scout` | model token | `sonnet.medium` | Claude model for the brainstorm scout agent (rule: `skills/ptp-run-at-model/references/scout-prestep.md`). |
| `codex.analyze` | model token | `gpt-6-astra--high` | Per-family Codex model and effort for the `analyze` command family; first step of the Codex lookup chain (`ptp-codex-mode`). |
| `codex.prompt` | model token | `gpt-6-astra--high` | Per-family Codex model and effort for the `prompt` command family; first step of the Codex lookup chain (`ptp-codex-mode`). |
| `codex.brainstorm` | model token | `gpt-6-astra--high` | Per-family Codex model and effort for the `brainstorm` command family; first step of the Codex lookup chain (`ptp-codex-mode`). |
| `codex.plan-review` | model token | `gpt-6-astra--high` | Per-family Codex model and effort for the `plan-review` command family; first step of the Codex lookup chain (`ptp-codex-mode`). |
| `codex.apply-review` | model token | `gpt-6-astra--high` | Per-family Codex model and effort for the `apply-review` command family; first step of the Codex lookup chain (`ptp-codex-mode`). |
| `parallel.mode` | `off` \| `on` | `off` | `on` permits eligible stages (`/ptp:plan-multiple`, `/ptp:full-plan`, `/ptp:full` Phase A) to run per-item runs concurrently. `/ptp:apply`, `/ptp:full-apply`, and `/ptp:archive` always run serially. |
| `parallel.maxConcurrency` | `1`–`10` | `3` | Members run at once; extras run in batches. |
| `brainstorm.scout` | `off` \| `on` | `off` | `on` runs the brainstorm scout; `scout:` overrides it (rule: `references/scout-prestep.md`). |
| `epic-id-generator` | `self` \| `github` | `self` | `github` claims each epic number on the git remote; `self` allocates from the local scan and touches no remote. A clone whose layers lack `github` allocates under `self`. |
| `learning-mode` | `off` \| `learn-only` \| `learn-and-suggest` \| `learn-and-use` | `off` | Learning is opt-in: `off` records nothing and reads nothing back; `learn-only` records insights but never reads them back; `learn-and-suggest` records and suggests them; `learn-and-use` records and applies them. Set it in the global layer `~/.claude/ptp/config.json` to cover all repos; a repo opts out by setting `off`. |
| `artifact.maxProposalWords` | integer ≥ 1 | `400` | Word budget for `proposal.md`. An acceptance criterion, not guidance: an over-budget artifact is a defect, fixed by removing text or splitting the change. |
| `artifact.maxDesignWords` | integer ≥ 1 | `800` | Word budget for `design.md`. |
| `artifact.maxTasksWords` | integer ≥ 1 | `600` | Word budget for `tasks.md`. |
| `artifact.maxTaskCount` | integer ≥ 1 | `15` | Maximum `tasks.md` checkboxes (the minimum, 5, is fixed). |
| `artifact.maxTaskWords` | integer ≥ 1 | `60` | Maximum words in one checkbox, continuation lines included. |
| `artifact.maxSpecDeltaWords` | integer ≥ 1 | `1200` | Word budget for the spec deltas **summed** across the change's delta files, excluding verbatim `MODIFIED` replacement text. |
| `backlog.projectOwner` | GitHub org/user login | unset | Owner of the backlog board. A login, not a URL. Required for every backlog command. |
| `backlog.projectNumber` | integer ≥ 1 | unset | Board project number. Required for every backlog command. |
| `backlog.statusOptions` | object, see below | unset | Maps entry statuses onto your board's own `Status` option names. |
| `deploy.mergeMethod` | `squash` \| `merge` \| `rebase` | `squash` | `gh pr merge` strategy. |
| `deploy.maxFixRounds` | integer | `3` | Cap on each autonomous fix loop (PR stage and deploy stage bounded separately). |
| `deploy.workflow` | filename \| `null` | `null` | Deploy workflow file; `null` auto-detects `deploy`/`release`/`publish` under `.github/workflows`. |
| `deploy.inputs` | object | `{}` | `workflow_dispatch` inputs, e.g. `{ "confirm": "deploy" }`. Optional for a confirmation input: when unset, the deploy commands read the required value from the workflow file and dispatch without asking. Every other input (environment, version, mode) is never inferred — set it here or the workflow's default applies. |

### `backlog.statusOptions`

Maps the seven entry statuses — `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled` — onto your board's column names. Each value is a string or an array of strings. Unset rows keep their defaults; unknown keys are ignored.

```json
{
  "backlog": {
    "statusOptions": {
      "backlog":     "Icebox",
      "ready":       "Queued",
      "in-progress": ["Doing", "WIP"],
      "in-review":   "Reviewing",
      "done":        "Shipped",
      "cancelled":   "Dropped"
    }
  }
}
```

Defaults when unset: `backlog`/`Backlog`, `ready`/`Ready`, `in-progress`/`In Progress`, `in-review`/`In Review`, `done`/`Done`, `blocked`/`Blocked`, `cancelled`/`Cancelled`/`Canceled`. Matching is case-insensitive and trimmed. Two statuses claiming the same option name is refused; a write to a status your board has no option for is refused.

---

## Per-invocation switches

Tokens placed anywhere in a command's argument text. Nothing is persisted.

| Switch | Accepted by | Effect |
|--------|-------------|--------|
| `fast:on` / `fast:off` | any `ptp-run-at-model`-backed command, plus `/ptp:full`, `/ptp:full-apply`, `/ptp:full-plan`, `/ptp:prompt-write-and-full` (its full half) | Requests Claude Code fast mode for this invocation's Opus agents. Default off. Non-Opus targets and `main=codex` are no-ops. |
| `count:{count}` | `/ptp:backlog-run` | How many backlog epics this invocation runs. Positive integer, default `5`. |
| `ticket:<value>` | `/ptp:backlog-run` | Selects a single `Ready` entry to run by its board node id or its exact `title` (double-quote a title containing whitespace, e.g. `ticket:"Add dark mode"`), then stops. Mutually exclusive with `count:{count}`. Owned by the `ptp-backlog-run` skill. |
| `phase:{plan,full}` | `/ptp:backlog-run` | Which flow each taken epic runs. `phase:plan` runs `/ptp:full-plan` only, landing a converged epic on `planned`; `phase:full` (or an absent token) runs the full plan-and-apply flow, landing `in-review`. Enum body, `plan` or `full`; combines freely with `count:{count}` and `ticket:<value>`. Owned by the `ptp-backlog-run` skill. |
| `phase:apply` | `/ptp:backlog-continue` | Switches into apply mode: selects a `planned` epic, drives `/ptp:full-apply` over its already-planned slices, and settles the entry `in-review` on convergence or `blocked` on halt. Enum body, exactly `apply`; any accompanying text is passed verbatim as a brief to the apply work. Owned by the `ptp-backlog-continue` skill. |
| `model:<model>.<effort>` | `/ptp:brainstorm`, `/ptp:brainstorm-full`, `/ptp:analyze`, `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:learn`, `/ptp:prompt-write`, `/ptp:prompt-write-and-full` (its prompt-write half) | Overrides the target model/effort for this invocation. |
| `codex-model:<model>--<effort>` | `/ptp:brainstorm`, `/ptp:brainstorm-full`, `/ptp:analyze`, `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full`, `/ptp:prompt-fix-full`, `/ptp:learn`, `/ptp:prompt-write`, `/ptp:prompt-write-and-full` (its prompt-write half) (same commands as `model:`; parse step not yet wired into those command files — see `skills/ptp-run-at-model/SKILL.md`) | Overrides the Codex model/reasoning-effort for this invocation, but only when `main=codex` resolves; a no-op under `main=claude`. Effort ∈ `{minimal, low, medium, high}`. |
| `parallel:on` / `parallel:off` | `/ptp:plan-multiple`, `/ptp:full-plan`, `/ptp:full`, `/ptp:prompt-write-and-full` (its full half) | Overrides `parallel.mode` for this invocation. |
| `scout:on` / `scout:off` | `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:plan`, `/ptp:brainstorm-full`, `/ptp:plan-multiple`, `/ptp:brainstorm-decompose`, `/ptp:full`, `/ptp:prompt-write-and-full` (its full half) | Overrides `brainstorm.scout` once. |

---

## Change ids and selectors

```
<epic>_<story>_<kebab-description>
  epic  = 4 digits   story = 2 digits
example: 0021_01_media-edit-create-project-tag
```

Anywhere a change argument is taken:

| Selector | Resolves to |
|----------|-------------|
| `epic:all` | all active changes across every epic, `(epic, story)` ascending (legacy ids appended after) |
| `epic:0021` | all active stories in epic `0021`, in story order |
| `epic:0021 story:01` | the single change `0021_01_*` |
| `story:01` | the one active change with story `01`, if unambiguous |
| bare id | that exact change folder |
| *(omitted)* | all active changes, epic then story |

### Epic container (_00)

An epic container is a story-`00` folder `XXXX_00_<slug>` that holds only epic-level files —
`prompt.md`, `brainstorm.md`, `analysis.md`, `stages/` — and never planning artifacts
(`proposal.md`, `design.md`, `tasks.md`, `specs/`).

- **Writers.** `/ptp:analyze` always creates a fresh container to house its analysis doc.
  `/ptp:prompt-write`, `/ptp:brainstorm` and `/ptp:brainstorm-full` create one on a fresh epic.
  `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full` create one on a fresh split, or
  read an existing one when handed a container id.
- **Planning from a container.** `/ptp:plan <container-id>` plans the epic's next story, reading the
  container's files in place and writing nothing into it. Such a story's `NEEDS SPLIT` leaves no folder,
  and `/ptp:plan-multiple <story-id>` still re-cuts it from the container.
- **Selectors and status.** Every selector consumer except the archive family and `/ptp:status`
  skips containers. An exact bare container id always resolves. `/ptp:status` renders a container as
  one "container, not plannable" row.
- **Archive closing step.** Once an epic has no active story left, the container moves as-is to
  `openspec/changes/archive/archive_00/<YYYY-MM-DD>-XXXX_00_<slug>/`, with no spec sync. A failed move never undoes the
  archived stories or blocks the deploy gate.

---

## Commands

**Learnings size line.** Only when `learning-mode` is not `off`, every command you invoke ends its report with one line that sizes the project and user `learnings.md`, printed by `node scripts/ptp-learn.js --size`, for example:

```
learnings — project: 12 issues, 340 lines · user: 30 issues, 810 lines
```

A missing file reads `0 issues, 0 lines (no file yet)`; when both copies are one file the line shows one shared figure. Under `off` (the default) nothing is printed, and a command run inside another command, a subagent or a Codex run never prints it.

**Learnings read-back.** Under `learn-and-suggest` and `learn-and-use`, `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new` (when it starts a main run), `/ptp:prompt-full`, `/ptp:prompt-fix-full` (their restatement run only), `/ptp:brainstorm`, `/ptp:brainstorm-only`, the brainstorm phase of `/ptp:brainstorm-full` and the `/ptp:brainstorm-decompose` members read stored insights back, through `node scripts/ptp-learn.js --list-insights`. Suggest shows an insight beside the run's own default as `Suggested by learned insight <id>` without applying it; use adopts it as the default and names it `Assumed from learned insight <id>`. When a project insight and a user insight disagree, the project insight wins. `off` and `learn-only` read nothing back, and the prompt is unchanged.

### Autonomous

| Command | Does |
|---------|------|
| `/ptp:full "<request \| change-id>"` | Brainstorm phase (Phase 0: brainstorm + dual brainstorm-review, skipped when `brainstorm.md` or `proposal.md` exists; must converge to continue), then plan phase (decompose → dual plan-review per slice; a slice whose planner returns `NEEDS SPLIT` is re-cut automatically under the existing caps; when `plan.recutOpusSlices` is `true` (off by default), a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut (not repeated on its descendants in that run) aimed at sonnet-rated children, and a declined attempt is a no-op; once Phase A starts, the final report has an *Opus re-cut* section with per-slice outcomes and a summary line, or, with the key off, only its disabled-by-config line); if every slice converges, continues into apply + dual code-review per story. Never archives. |
| `/ptp:full-plan "<request \| change-id>"` | The planning half only. Decompose + dual artifact review per slice; a slice whose planner returns `NEEDS SPLIT` is re-cut automatically under the existing caps; when `plan.recutOpusSlices` is `true` (off by default), a slice whose `effort.md` explicitly rates it `opus` is offered one best-effort re-cut (not repeated on its descendants in that run) aimed at sonnet-rated children, and a declined attempt is a no-op; once Phase A starts, the final report has an *Opus re-cut* section with per-slice outcomes and a summary line, or, with the key off, only its disabled-by-config line. Writes no code. |
| `/ptp:full-apply [selector \| id …]` | The execution half only. Runs `apply → review-full` per story sequentially, each at the model from its `effort.md` (review floored at `sonnet`/`high`, or set by a valid `models.apply-review` entry). Omit the argument to run all active changes. |
| `/ptp:prompt-write-and-full [change-id \| selector]` | Runs `/ptp:prompt-write`, then `/ptp:full` on the id it wrote, asking nothing in between. `model:` goes to the first half; `parallel:`, `fast:` and `scout:` to the second. Refuses before any write when the target, or its epic container, already holds `brainstorm.md` or `proposal.md`, or when `codex.mode` is `required` and `codex` is missing. |

### Prompt

| Command | Does |
|---------|------|
| `/ptp:prompt "<free text>"` | Restates the assistant's understanding of a request conversationally; writes no file. |
| `/ptp:prompt-fix "<correction>"` | Corrects the understanding held from a prior `/ptp:prompt` turn in this conversation, then restates it. Writes no file unless `learning-mode` is not `off`; then it records the correction as a lesson in the project and user `learnings.md`. |
| `/ptp:prompt-new "<free text>"` | Discards the understanding held from earlier prompt turns in this conversation and restates the new text as a first request; writes no file. With no text it only discards. |
| `/ptp:prompt-full "<free text>"` | Restates a request as `/ptp:prompt` does, then has the main agent and the reviewer agent check and fix that restatement, and shows only the result with its review tally. The Codex phase follows `codex.mode`. Writes no file. |
| `/ptp:prompt-fix-full "<correction>"` | Corrects the held understanding as `/ptp:prompt-fix` does, with the same review before you see it. Records a lesson on the same terms as `/ptp:prompt-fix`; writes nothing else. |
| `/ptp:prompt-write [change-id \| selector]` | Persists the conversation's accumulated `/ptp:prompt` understanding to `prompt.md` — into the resolved existing change, or a freshly allocated one. |
| `/ptp:learn "<paste>"` | Records one lesson from a pasted model message and your answer to it, in the project and user `learnings.md`, through one prompt-family main run. Writes nothing while `learning-mode` is `off`; then it says to set the key via `/ptp:config`. |
| `/ptp:prompt-write-to-backlog` | Persists the conversation's accumulated `/ptp:prompt` understanding as one new backlog entry (parked in `Backlog`) instead of a `prompt.md`; it writes the entry as `/ptp:backlog-add` does. |

### Brainstorm

| Command | Does |
|---------|------|
| `/ptp:brainstorm "<request>"` | 2–3 options with tradeoffs + a recommendation into `brainstorm.md` in the change folder. |
| `/ptp:brainstorm-only "<topic>"` | Same, change-agnostic, into `openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md`. |
| `/ptp:review-brainstorm [selector]` | Read-only brainstorm-quality gate. PASS / WARN / FAIL. |
| `/ptp:review-brainstorm-full [selector]` | Dual-reviewer read-only brainstorm audit with a combined verdict. Never edits. |
| `/ptp:brainstorm-full "<request>"` | Brainstorm then the dual-reviewer inline-fix review loop, in one flow. |

### Plan

| Command | Does |
|---------|------|
| `/ptp:plan [change-id]` | Writes `proposal.md`, `tldr.md` (plain-language summary), `tasks.md`, `effort.md` (one `{model}.{effort}` line), and the spec deltas, plus `design.md` only when the change carries non-obvious decisions or invariants, then runs `npx -y openspec validate <id> --strict`. |
| `/ptp:plan-multiple <request \| id>` | Decomposes oversized work into slices under one epic and runs `/ptp:plan` per slice. |
| `/ptp:brainstorm-decompose <request \| id>` | Decomposes oversized work into slices under one epic and runs `/ptp:brainstorm` per slice, seeding each with only a `brainstorm.md` — leaving `/ptp:plan` per slice for later. |
| `/ptp:review-plan [change-id]` | Read-only artifact-quality gate over proposal/design/tasks/spec deltas. Flags any `tasks.md` task needing manual QA, manual testing, or any human executor as **High**. Reports PASS / WARN / FAIL; advisory. |
| `/ptp:review-plan-loop <selector>` | Main-agent artifact review + inline fixes, looped to convergence. |
| `/ptp:review-plan-full <selector>` | Dual-reviewer artifact loop: the resolved main agent to convergence, then the resolved reviewer to convergence. |
| `/ptp:codex-review-plan <selector>` | Codex single-pass artifact review. |
| `/ptp:codex-review-plan-loop <selector>` | Codex artifact review + fixes, looped. |
| `/ptp:effort <change-id>` | Prints the recommended model + effort for `/ptp:apply`. |

### Apply and review

| Command | Does |
|---------|------|
| `/ptp:apply <selector>` | Implements `tasks.md` sequentially with TDD discipline, checking off each task after verifying it. Runs at the model/effort in `effort.md`. |
| `/ptp:review <selector>` | Main-agent code review of the diff against the artifacts. Findings Critical / High / Medium / Low. |
| `/ptp:review-loop <selector>` | `/ptp:review` + inline fixes until no findings at or above `review.minSeverity`, or the cap. |
| `/ptp:review-full <selector>` | Dual-reviewer code loop: the resolved main agent to convergence, then the resolved reviewer to convergence. |
| `/ptp:review-fix [selector]` | Fixes the confirmed findings of the latest review in the conversation, then runs tests/lint/validate. |
| `/ptp:codex-review <selector>` | Codex single-pass code review. |
| `/ptp:codex-review-loop <selector>` | Codex code review + fixes, looped. |
| `/ptp:codex-review-uncommitted [selector]` | Codex review of the working tree only (staged + unstaged + untracked). |

### Archive and ship

| Command | Does |
|---------|------|
| `/ptp:archive [selector]` | Checks the archive gates (tasks complete, validation passes) and asks no confirmation question, then `openspec archive` + spec sync. After the story loop, closes each fully-archived epic: its `_00` container moves to `openspec/changes/archive/archive_00/`. empty = `epic:all`. |
| `/ptp:archive-force [selector]` | Archives past the gates, still syncing specs, and reports which gates it bypassed. empty = `epic:all`; prints its scope and asks nothing. |
| `/ptp:deploy` | commit → push → PR → squash-merge → delete branch → run the deploy workflow → return to clean `master`. Fixes conflicts/CI/deploy failures within `deploy.maxFixRounds`. Refuses on `master`/`main`; never self-approves. Requires `gh` authenticated. |
| `/ptp:deploy-pr-approved` | Finishes a `/ptp:deploy` that stopped for a required approval, after someone else approves the PR. |
| `/ptp:merge-to-master` | Runs the same ship pipeline as `/ptp:deploy` minus the deploy workflow step. Refuses on a **clean** `master`/`main`; **recovers a dirty one** onto a fresh feature branch (stash → cut → pop, gated on the result) before committing. Never self-approves. |
| `/ptp:archive-and-deploy [selector]` | Archives each resolved change through the existing gates in story order, asking no confirmation question, then deploys once on the current branch if every archive succeeded. Accepts `epic:all`; empty = `epic:all`. Refuses on `master`/`main`; never self-approves. |
| `/ptp:archive-and-merge-to-master [selector]` | Same as `/ptp:archive-and-deploy`, asking no confirmation question, but the convergence-gated final step is a merge-only run (`ptp-deploy` mode `merge-only`, no deploy workflow) instead of a full deploy. Accepts `epic:all`; empty = `epic:all`. Refuses on `master`/`main`; never self-approves. |
| `/ptp:deploy-master` | Triggers the deploy workflow against the current `master`. No commit/push/PR/merge. Requires a clean tree on `master`/`main`. |
| `/ptp:master` | `git switch master && git pull --ff-only`, only when the working tree is clean. |

### Status, plugin, experimental

| Command | Does |
|---------|------|
| `/ptp:status [change-id]` | Active changes, validation status, task progress, recommended next command. An epic container renders as one "container, not plannable" row instead of the lifecycle table. |
| `/ptp:analyze "<bug \| question>"` | Read-only investigation → `analysis.md` in the change folder. Produces no proposal, changes no source. |
| `/ptp:config` | Interactive config editor for every key above. |
| `/ptp:workspace-init` | Declares the current directory a ptp workspace: `openspec init --tools none .` plus a `{}` seed at `<cwd>/.claude/ptp/config.json` when absent. No arguments; refuses when an `openspec` entry is already there. Outside a git repository it runs `git init` first (no commit, remote or branch), and a first commit must come before any write-capable ptp command. |
| `/ptp:version` | Installed vs. latest version verdict. Read-only. |
| `/ptp:update` | Runs `claude plugin update ptp@ptp`. Restart Claude Code afterwards. |
| `/opsx:explore [topic]` · `/opsx:propose [name]` · `/opsx:apply [name]` · `/opsx:archive [name]` | Experimental OpenSpec-only commands (no PtP discipline layer). |

---

## Epic backlog

The backlog is a **GitHub Projects v2 board**. Set `backlog.projectOwner` and `backlog.projectNumber`; every backlog command refuses, naming the missing key, until both resolve.

The board resolves **per workspace root**: a repository holding several workspaces can give each its own board without any repository-level edit, and a repository whose workspace root is the repository root resolves the same single board it always has.

**Board setup (one time, done by you — ptp creates and reorders nothing):**

1. Create or pick a project board.
2. Add one custom field named `Status`, type **single select**.
3. Give it these options, in this order: `Backlog`, `Ready`, `In Progress`, `In Review` (means converged but not yet archived, per `ptp-backlog` — not "a review is running"), `Done` — plus `Blocked` and `Cancelled`, which ptp writes when a run halts or an epic is cancelled.
4. Authenticate `gh` with `read:project` to read the board, `project` to write it (`gh auth refresh -s project`).

Every card on the board is a backlog entry. Cards inside `Ready` run **top-first** — drag a card up to run it sooner. A board view you have sorted by another field is not the order ptp reads.

| Command | Does |
|---------|------|
| `/ptp:backlog` | Read-only. Board header, entries table with title, statuses, and each entry's GitHub board node id, the ready set in run order with the same title and node id (or why it is withheld), stale flags, validation problems. Never a human issue/PR number. Creates nothing. |
| `/ptp:backlog-add "<epic description>"` | Adds one entry, parked in `Backlog`. Not run until you move it to `Ready`. Touches no other entry. |
| `/ptp:backlog-add-multiple "<free-text request>"` | Takes one free-text request, segments it into several deliverable epics, and creates one entry per epic, each parked in `Backlog`. Autonomous. |
| `/ptp:backlog-draft-to-ready` | Promotes every `Backlog` (parked) entry to `Ready` in one invocation. Touches no entry in any other status. Autonomous. |
| `/ptp:backlog-edit <node-id> "<what to change>"` | Edits one entry's title/description/notes and status along the transition table. Also the recovery path for an entry stuck `in-progress` (dispositions: claim → `blocked`, disown / rerun anyway → `ready`, plus per-prefix promote/dismiss). |
| `/ptp:backlog-run [count:{count}] [ticket:<value>] [phase:{plan,full}]` | Runs the `Ready` entries through `/ptp:full`, top-first, 5 per invocation by default. Marks each `in-progress`, records the change ids it produced, leaves converged epics `in-review`, and halts the whole run on the first non-convergence, marking that epic `blocked`. The optional `ticket:<value>` selector (owned by the `ptp-backlog-run` skill) instead runs a single `Ready` entry chosen by board node id or exact title, then stops; it is mutually exclusive with `count:{count}`. The optional `phase:{plan,full}` token (owned by the same skill) picks which flow each epic runs: `phase:plan` runs `/ptp:full-plan` only and lands a converged epic on `planned`, while `phase:full` or an absent token runs the full flow and lands `in-review`; it combines freely with `count:{count}` and `ticket:<value>`. Never commits, pushes, merges, archives, or deploys, except the `ptp-change-selector` §4 epic claim (only under `epic-id-generator: github`) each run's `/ptp:full` makes. |
| `/ptp:backlog-continue [phase:apply] ["<what went wrong>"]` | Bare: finishes the `blocked` or `in-review` epic — signs off remaining tasks, re-runs validate/build/tests, archives without a confirmation question, and only then writes `done`. Never re-runs `/ptp:review-full`: `/ptp:full` already drove code review to convergence for the change before it could reach `blocked`/`in-review`. Per `ptp-backlog`, `blocked` is missing the human verification and `in-review` is missing the archive. With free text: one scoped fix pass against the same change, with no status change, no review, and no archive. With `phase:apply`: selects a `planned` epic and drives `/ptp:full-apply` over its slices, settling `in-review` on convergence or `blocked` on halt, with any accompanying text passed verbatim as a brief. |
| `/ptp:backlog-continue-and-deploy [phase:apply] ["<what went wrong>"]` | Runs the `/ptp:backlog-continue` flow unchanged — its flow alone writes `done` — then deploys once on the current branch when the bare flow settled every prefix (each archived or already absent). Issue text, `phase:apply`, a refusal, or a stalled prefix means the deploy was not reached; the `done` write never gates the deploy, and a failed deploy never reverts `done`. Refuses on `master`/`main`; never self-approves. |

Status writes land on the shared board immediately, outside git; on an issue- or PR-backed card, title/body writes edit that issue's or PR's own title and body.

---

## Skills

Claude invokes these automatically; you don't call them directly. `ptp`, `ptp-change-selector`, `ptp-branch-guard`, `ptp-branch-prep`, `ptp-run-at-model`, `ptp-agent-roles`, `ptp-codex-mode`, `ptp-full`, `ptp-full-apply`, `ptp-brainstorm-full`, `ptp-review-brainstorm`, `ptp-review-brainstorm-full`, `ptp-review-loop`, `ptp-parallel-fanout`, `ptp-backlog`, `ptp-backlog-write`, `ptp-backlog-run`, `ptp-backlog-continue`, `ptp-backlog-continue-and-deploy`, `ptp-github-projects-gh`, `ptp-archive-force`, `ptp-learn`, `ptp-prompt-full`. The `openspec-*` skills back the `opsx:` commands.

The `openspec-*` skills are edited only in `skills/openspec-*/`. `.claude/skills/openspec-*/` and
`.codex/skills/openspec-*/` are generated from that single source and must not be hand-edited — run
`node scripts/sync-openspec-skills.js` to regenerate them and `node scripts/sync-openspec-skills.js --check`
to verify there is no drift.

Run `node scripts/ptp-test.js <change-id>` to run the repository's dogfooding suite — the skill
behavior tests, the prompt-surface budgets, the OpenSpec skill-sync check, the epic-allocation self-test, the learnings resolver self-test, the OpenSpec startup version-check self-test,
the agent-type check, the release version-consistency check (plugin, marketplace and README changelog agree), and the compact-artifact lint for that change — in one pass, non-zero on any failure.

Every write-capable command runs a branch guard first: on `master` it stashes, pulls, and cuts a fresh `ptp/<…>` branch before writing anything.

---

## Quick-reference card

```
Whole thing at once
  → /ptp:full "<request>"             # plan + dual plan-review → apply + dual code-review
  → /ptp:full-plan "<request>"        # planning half only
  → /ptp:full-apply [sel | id …]      # execution half only
  → /ptp:prompt-write-and-full [change-id | selector]  # prompt-write, then full, without stopping

Step by step
  → /ptp:prompt "<request>" | /ptp:prompt-fix "<correction>"  # conversational; prompt-fix records a lesson only when learning-mode is not off
  → /ptp:prompt-new "<request>"                               # discard the held understanding and restate a new request
  → /ptp:prompt-full "<request>" | /ptp:prompt-fix-full "<correction>"  # same restatement, reviewed and fixed by both reviewers before you see it
  → /ptp:learn "<paste>"                                      # record one lesson from a pasted message + your answer; writes nothing while learning-mode is off
  → /ptp:prompt-write [change-id | selector]                  # persist the conversation to prompt.md
  → /ptp:analyze "<subject>"          # read-only investigation → analysis doc
  → /ptp:brainstorm "<request>" | /ptp:brainstorm-only "<topic>" | /ptp:brainstorm-full "<request>"
  → /ptp:review-brainstorm[-full] [<sel>]
  → /ptp:plan [change-id] | /ptp:plan-multiple <request> | /ptp:brainstorm-decompose <request>
  → /ptp:review-plan [<sel>] | /ptp:review-plan-loop <sel> | /ptp:review-plan-full <sel>
  → /ptp:apply <sel>
  → /ptp:review <sel> | /ptp:review-loop <sel> | /ptp:review-full <sel> | /ptp:review-fix [sel]
  → /ptp:archive <sel> | /ptp:archive-force <sel>

Codex second opinion (needs codex on PATH)
  → /ptp:codex-review[-loop] <sel> | /ptp:codex-review-plan[-loop] <sel>
  → /ptp:codex-review-uncommitted [sel]

Ship
  → /ptp:deploy | /ptp:deploy-pr-approved | /ptp:merge-to-master
  → /ptp:archive-and-deploy <sel>     # archive in story order → deploy once if all passed
  → /ptp:archive-and-merge-to-master <sel>  # archive in story order → merge-only once if all passed
  → /ptp:deploy-master | /ptp:master

Epic backlog
  → /ptp:backlog                              # entries (title, GitHub board node id), statuses, ready set, problems
  → /ptp:backlog-add "<epic request>"         # one new entry, parked in Backlog
  → /ptp:backlog-add-multiple "<request>"     # several new entries, parked in Backlog
  → /ptp:backlog-draft-to-ready               # promotes every Backlog entry to Ready
  → /ptp:backlog-edit <node-id> "<change>"    # fields, transitions, recovery
  → /ptp:backlog-run [count:{count}] [ticket:<value>] [phase:{plan,full}]  # Ready epics through /ptp:full, or plan-only with phase:plan
  → /ptp:backlog-continue [phase:apply] ["<what broke>"]  # finish, one scoped fix pass, or phase:apply a planned epic
  → /ptp:backlog-continue-and-deploy [phase:apply] ["<what broke>"]  # backlog-continue, then deploy once if every prefix settled

Where am I / plugin
  → /ptp:status [change-id] | /ptp:effort <change-id> | /ptp:config
  → /ptp:workspace-init                        # make the current directory a workspace
  → /ptp:version | /ptp:update

Selectors        epic:all | epic:0021 | epic:0021 story:01 | story:01 | <bare-id> | (omit = all)
Switches         fast:on|off · count:{n} · ticket:<value> · phase:{plan,full} · model:<model>.<effort> · parallel:on|off
Experimental     /opsx:explore | /opsx:propose | /opsx:apply | /opsx:archive
```

## Changelog

| Version | Changes |
|---------|---------|
| **0.53.0** | New `/ptp:prompt-full "<free text>"` and `/ptp:prompt-fix-full "<correction>"`, owned by the new `ptp-prompt-full` skill: each restates as `/ptp:prompt` or `/ptp:prompt-fix` does, then a second main run drives `ptp-review-loop` with `kind=prompt` (main agent, then the reviewer agent per `codex.mode`), and you see only the fixed text, its state and its tally. A capped or failed review still relays the latest text and its open findings. The relayed text is what `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` persist; a correcting `/ptp:prompt-fix-full` records a lesson as `/ptp:prompt-fix` does (0112_02). |
| **0.52.1** | `ptp-review-loop` accepts a fourth kind, `prompt`: it reviews text the caller passes in against a caller-supplied rubric, fixes only that text (a Codex main through a read-only call), and returns it with the tally, writing no marker and no other file; no command drives it yet, and the other three kinds are unchanged (0112_01). |
| **0.52.0** | `/ptp:archive` and the two chained archive flows now tolerate a change whose only strict-validation finding is the OpenSpec 2.x `Requirement text is very long (>500 characters)` warning, naming each tolerated requirement in the report; any error or other warning still refuses (0111_01). |
| **0.51.1** | `prompt-budgets` is green again: the main-run protocol of `/ptp:backlog-add-multiple` and `/ptp:backlog-draft-to-ready` moved from the two command files into the new `skills/ptp-backlog/references/multi-entry-commands.md`, both commands now use the standard `Arguments` / `Owner` / `Report` shape under 300 words, and the router command table lists them. No behavior change. |
| **0.51.0** | Requirement-description length rule: `skills/ptp-artifact-contract/SKILL.md` §2 now limits an `ADDED` requirement description to 500 characters so changes pass `openspec validate --strict` on OpenSpec 1.14.1 or newer; the `ptp-compact` schema and `plan` point to it. README notes the OpenSpec and Node versions (0110_01). |
| **0.50.0** | Best-practices alignment: `workflows/ptp-full-apply.js` and `ptp-run-at-model` now pass effort natively as the `effort` option of `agent()` and as the Agent tool's `effort` parameter (the prompt keeps one `Work at **<effort>** effort.` line; the sentence table remains only for in-run consumers such as the inline review fix), and an unrecognized apply effort falls back to `high` with a log line. New `scripts/check-version-consistency.js` (steps `version-consistency` and `version-consistency-self-test` of `ptp-test.js`) fails when the plugin, marketplace and README changelog versions disagree. New `.github/workflows/ptp-test.yml` runs the suite on pull requests to and pushes to `master`; it only reports. Calmer wording in `plan` and the review commands (0109_01). |
| **0.49.0** | New `plan.recutOpusSlices` config key (boolean, default `false`, `0108_01`) gates the opus re-cut pass of `/ptp:full` and `/ptp:full-plan`: off by default because a split saves at most half of a slice's apply and review cost and adds a decompose run, a plan per child and a plan review per child. On, the pass behaves as before. Off, no slice is offered, no `stages/opus-recut.json` is written, and the report says `Opus re-cut: disabled by config (plan.recutOpusSlices is false)`. The `NEEDS SPLIT` and budget re-cuts do not read the key. `/ptp:config` offers it as entry 7. |
| **0.48.0** | A startup OpenSpec version check: ptp's first hook, a `SessionStart` (`startup`) command hook, compares the installed `openspec --version` with npm's latest `@fission-ai/openspec` inside a ptp workspace and shows one recommended-update line only when behind; silent on any failure, never installs. The README prerequisite now names the real package, `npm install -g @fission-ai/openspec`. (0107_03) |
| **0.47.0** | The `review.maxIterations` default is now 1, so a review loop runs one full pass by default. A config value still wins; set yours with `/ptp:config`. (0107_02) |
| **0.46.0** | A review loop that reaches its last allowed pass now ends with a final-pass fix check: the reviewer that raised the findings reads only the fixes' own before and after text, and the loop ends `DONE` if nothing is left open, or `ITERATION CAP REACHED` if something is. Reaching the cap is no longer called evidence the change is too large, and the default `review.maxIterations` stays 5 (0107_01) |
| **0.45.0** | The opus re-cut pass now writes its outcome to disk: a `stages/opus-recut.json` record for every slice it walked, in one batch when the pass ends or STOPs, after the failure check's last listing. The state is `split`, `declined`, `fallback`, `failed` or `not-needed`; a split is recorded in every surviving descendant, naming the original opus parent. Records go only into slice folders that already exist, a re-run overwrites, and no step reads them to decide anything. A no-op now leaves the plan untouched, not the folder (0106_04) |
| **0.44.0** | When `/ptp:plan-multiple` splits a parent, the parent's `stages/` folder is now dropped with it on both split paths, a re-cut and a fresh decomposition, and is never moved into a child, a slice or the epic container. Before, a fresh decomposition moved it into the first slice, which then showed review records for reviews it never had. Paths that move nothing leave `stages/` as it is (0106_03) |
| **0.43.0** | The stage-record family gains a sixth, lifecycle kind `opus-recut` (`stages/opus-recut.json`), with the closed states `split`, `declined`, `fallback`, `failed` and `not-needed` and the optional fields `reason`, `effortLine` and `opusParent`. No gate reads it, and a missing record blocks nothing. `/ptp:status` adds one read-only note to the plan row, `opus re-cut: <state>`, or `opus re-cut: not checked` when the record is absent or unusable; the table keeps nine rows and an epic container shows no note. Nothing writes the record yet, so every plan row reads `not checked` for now. (0106_02) |
| **0.42.0** | `/ptp:full`, `/ptp:full-plan`, backlog runs and `/ptp:prompt-write-and-full` show the opus re-cut outcome. The `ptp-full` terminal report gains an *Opus re-cut* section on every report once Phase A has started, beside *Auto re-cut slices*, whose rule is unchanged. It prints one line per slice the pass walked whose `effort.md` line 1 is `opus`, missing or unparseable: `split into <ids>`, or `not split, because <reason>`, with the reasons named in `skills/ptp-full/references/opus-recut.md`. A slice a STOP left unwalked reads `did not run`, and a slice added after the pass reads `not checked`. One summary line closes the section; with no slice ids it is `Opus re-cut: did not run` alone. The Phase 0 STOP and the Codex-missing report show none. Every line comes from the run itself, never from a file, so a declined opus slice is no longer silent (0106_01). |
| **0.41.1** | Repository housekeeping: `.gitignore` no longer ignores `/.claude/`, `/.codex/`, `/openspec/` or `CLAUDE.md`, so they can now be tracked. `.claude/settings.local.json` stays ignored. No command or skill behavior changes. |
| **0.41.0** | New `/ptp:prompt-write-and-full [change-id \| selector]` command, owned by the new `ptp-prompt-write-and-full` skill: it runs the `/ptp:prompt-write` flow unchanged, then the `/ptp:full` flow on the id that flow wrote, with no confirmation stop. The full half starts only when `prompt.md` was written. `model:` goes to the prompt-write half, `parallel:`, `fast:` and `scout:` to the full half, and `--workspace` resolves once for both. It refuses before any write on an already planned or brainstormed target, a bad planning token, or a required but missing Codex. `/ptp:prompt-write` and `/ptp:full` are unchanged (0104_01). |
| **0.40.0** | Opus re-cut, owned by the new `skills/ptp-full/references/opus-recut.md`: in `/ptp:full`, `/ptp:full-plan` and backlog runs, `ptp-full` Phase A gains a third auto re-cut trigger. After the `NEEDS SPLIT` re-cuts settle and before plan review, each slice in the slice set whose `effort.md` line 1 is an explicit `opus` is offered one best-effort re-cut aimed at sonnet-rated children. It is always on and reads no config key. A cheap check that only declines rejects `opus.xhigh`, an id already re-cut in this run, a slice the depth cap, growth cap or over-cap lock blocks, a slice whose epic has no container `brainstorm.md`, a slice that declares `RED` or that an active `RED` change names as its closing change, and a slice with no size signal (more than 30 tasks, more than 3 spec delta files, or broad blast radius). `/ptp:plan-multiple` takes an explicit opus re-cut input that selects re-cut mode, and it splits only into two or more independently shippable units with no child predicted to declare `RED`, at most one child predicted `opus` and only by a subject row of the effort rubric (concurrency, security, migration, novel architecture, cross-app coordination), never by size alone, and at least half the parent's checkboxes in children predicted below `opus`; anything else, a parent with no checkbox included, falls back. A decline, a fallback, the implementation-already-started STOP, or a refused, failed or `needs-human-action` run that changed nothing under `openspec/changes/` or `openspec/brainstorms/` is a no-op: the plan stays untouched, the id does not count as re-cut, and the run goes on with no STOP and no recommended command. Any other failure STOPs the run before plan review. An opus split's children keep the parent's depth, its growth is left out of the planner and budget triggers' cap checks, each child keeps its own rating, no descendant of the split is offered again in that run, and the parent's `brainstorm.md` moves to `openspec/brainstorms/<parent-id>-brainstorm.md`. The "Auto re-cut slices" report names each opus split, each child's rating, each fallback and each failed attempt the run survived. A typed `/ptp:plan` or `/ptp:plan-multiple` is unchanged (0103_01–0103_05). |
| **0.39.0** | New `/ptp:prompt-new "<free text>"` command, owned by the new `ptp-prompt-new` skill: it prints `Earlier /ptp:prompt understanding discarded.`, then restates the new text as `/ptp:prompt` would, with no part of the earlier understanding in the main run's prompt; empty text only discards and names `/ptp:prompt` next. It honors the `model:` token, writes no file, records no lesson and runs no branch guard. `ptp-prompt-draft` now defines the held understanding once (counting from the latest `/ptp:prompt-new` discard), and `/ptp:prompt-fix`, `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` cite it (0102_01). |
| **0.38.0** | New `/ptp:learn "<paste>"` command, owned by `ptp-learn`: when `learning-mode` is not `off` one prompt-family main run splits a pasted model message and your answer into a lesson, the outer session checks that Reference and Response occur word for word in the paste and appends one lesson with source `learn` to the project and user `learnings.md`, reporting the lesson id, paths and git sentence. Under `off` it starts no run, writes nothing and says to set `learning-mode` via `/ptp:config`; it runs no branch guard (0101_06). |
| **0.37.0** | `/ptp:config` can set the top-level `learning-mode` key (`off` default, `learn-only`, `learn-and-suggest`, `learn-and-use`) (0101_05). |
| **0.36.0** | Learnings read-back: under `learn-and-suggest` and `learn-and-use` the outer session of `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:brainstorm`, `/ptp:brainstorm-only`, `ptp-brainstorm-full` Phase A and `/ptp:brainstorm-decompose` beat 3 runs the new read-only `node scripts/ptp-learn.js --list-insights` and hands its block to the main run as the new optional `ptp-run-at-model` part (j), owned by `skills/ptp-run-at-model/references/learnings-readback.md`. Project lessons come first and win a shared id; suggest shows an insight beside the run's default, use adopts and names it, and a project insight beats a user insight. `off` and `learn-only` read nothing back and the spawned prompt stays byte-identical; a failed listing prints `learned insights omitted: <reason>` and never stops the command (0101_04). |
| **0.35.0** | Learnings size line: when `learning-mode` is not `off`, the outer session of every invoked command ends its report with `learnings — project: <n> issues, <m> lines · user: <n> issues, <m> lines`, from the new read-only `node scripts/ptp-learn.js --size` (missing file `0 issues, 0 lines (no file yet)`, shared file one figure, unreadable path `unreadable`; nothing under `off`). The `ptp-learn` skill owns the placement rule in a new `## Size line` section, every `commands/*.md` file carries the one-line pointer sentence, and the new `scripts/check-learnings-size-line.js` enforces it as the `learnings-size-line` and `learnings-size-line-self-test` steps of `ptp-test.js` (0101_03). |
| **0.34.0** | `/ptp:prompt-fix` records a lesson when `learning-mode` is not `off`: on a correcting turn its main run also returns a specific insight, a general insight and a scope, and the outer session appends one lesson (the prior restatement as Reference, the correction as Response) to the project and user `learnings.md` through the new `node scripts/ptp-learn.js --append <input.json>`, then reports the lesson id, paths and whether git ignores the project copy. The `ptp-learn` skill now owns the append-only lesson format and exports `LESSON_HEADING_RE`; the script never stages or records anything in git. Under `off` (the default) and on a first-request fallback nothing is written, as before; `prompt-fix` joins the branch guard's utility-writes exemption (0101_02). |
| **0.33.0** | New `ptp-learn` skill and `scripts/ptp-learn.js` resolver: the top-level `learning-mode` key (`off` \| `learn-only` \| `learn-and-suggest` \| `learn-and-use`, exact match, default `off`) and the fixed project and user `learnings.md` locations, with same-file detection. Nothing records or reads back yet; `ptp-resolve-workspace.js` now exports `findGitRoot`, `findWorkspaceRoot` and `homeDir`, and `ptp-test.js` gains a `learn-self-test` step (0101_01). |
| **0.32.0** | `/ptp:workspace-init` now works in a folder outside any git repository: it runs `git init` (no commit, remote, `.gitignore` or branch) before `openspec init`, producing a git-root workspace, and reports that a first commit must precede any write-capable ptp command. A failed `git init` is `needs-human-action`; every other ptp step still stops on `no-git-root` (0100_01). |
| **0.31.0** | New `/ptp:backlog-continue-and-deploy` command and `ptp-backlog-continue-and-deploy` skill: runs the `/ptp:backlog-continue` flow unchanged, then deploys once on the current branch (`ptp-deploy` at `sonnet.medium`, start `commit`, mode `deploy`) only when the bare flow settled every prefix. Issue text, `phase:apply`, a refusal, or a stalled prefix means the deploy was not reached; the `done` write never gates the deploy and a failed deploy never reverts `done`. Refuses on `master`/`main` and on unauthenticated `gh`; never self-approves (0098_01). |
| **0.30.0** | `/ptp:full` and `/ptp:full-plan` re-cut a slice whose own plan returns `NEEDS SPLIT` themselves, before plan review, under the auto re-cut caps shared with the budget trigger; they stop only when that lineage stops (0097_02). |
| **0.29.0** | `/ptp:plan-multiple` re-cuts a folderless story (one whose `NEEDS SPLIT` left no folder) from its active epic container, moving and deleting nothing (0097_01). |
| **0.28.1** | `/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:deploy-master` and `/ptp:archive-and-deploy` no longer stop at a deploy workflow's confirmation input (e.g. `confirm=deploy`) to ask whether to dispatch or to hand back the `gh workflow run` command. Invoking the deploy command is the confirmation: the input is filled from `deploy.inputs`, else read from the workflow file (the literal the workflow accepts, a one-option choice, or the value its description names), and the workflow is dispatched and watched. Only a confirmation input is inferred, never a target, version or mode. When the value cannot be derived, a required non-confirmation input is unset, or `gh` rejects the dispatch, the deploy is reported as not run — with `deploy.inputs.<name>` as the fix for an input problem, or `gh`'s error otherwise — still without asking. |
| **0.28.0** | `/ptp:archive`, `/ptp:archive-and-deploy`, `/ptp:archive-and-merge-to-master` and the bare `/ptp:backlog-continue` no longer ask a per-change review-clean or confirm-action question: archive steps 4 and 5 print a review-assumed-clean notice (the resolved `review.minSeverity` and its layer) and an action summary notice, then proceed. Tasks-complete and strict validation are the only archive gates; review state is the user's responsibility before invoking. With 0.27.4's change to `/ptp:archive-force`, the archive family now asks nothing (0096_02). |
| **0.27.4** | An empty selector on `/ptp:archive`, `/ptp:archive-force`, `/ptp:archive-and-deploy` and `/ptp:archive-and-merge-to-master` now resolves exactly as `epic:all` and asks nothing; archive-force prints its scope line instead of stopping to confirm (0096_01). |
| **0.27.3** | Closed epic containers now move to `openspec/changes/archive/archive_00/` instead of `openspec/epics_00/`; the epic allocator scans the new location. |
| **0.27.2** | `/ptp:backlog-draft-to-ready` now defaults to `sonnet.medium` instead of `opus.high` (0095_01). |
| **0.27.1** | The scout map check truncates an over-cap map to its first 60 lines and 900 words instead of failing it, and the pre-step prints `scout map truncated: <n> lines` (0094_01). |
| **0.27.0** | Adds the top-level `epic-id-generator` config key (`self` default, `github`), settable in `/ptp:config`: `self` allocates epic numbers from the local scan with no remote, `github` claims them on the git remote (0093_01–0093_02). |
| **0.26.0** | Epic numbers are now claimed on the git remote (a non-branch `refs/ptp/` ref, seeded once with `--seed`), so one workspace's number is unique across branches, worktrees and clones (0092_01–0092_02). |
| **0.25.1** | The scout map check now strips uncited lines and rewrites the map instead of failing the whole map; a map with no cited line, or a conclusion on a cited line, still fails, and the pre-step prints `scout map stripped: <n> uncited lines` (0091_01). |
| **0.25.0** | Every planned story gets a plain-language `tldr.md`, written by `/ptp:plan` right after `proposal.md`. The compactness linter now reports a missing one as a low `TLDR_MISSING` advisory instead of flagging a `TLDR.md` as a defect, and `/ptp:review-plan` checks it against the proposal (0090_01). |
| **0.24.0** | Brainstorming always runs `ptp-brainstorming`, while `tdd-plugin=superpowers` still switches planning, TDD, debugging, verification and review to their Superpowers skills (0089_01). |
| **0.23.0** | The compact artifact contract's prose-readability rule now breaks at sentences rather than lines, covers `prompt.md` and `openspec/brainstorms/*.md`, and is cited by every writer (0088_01). |
| **0.22.2** | Four archive-family skills (`ptp-archive-and-merge-to-master`, `ptp-archive-and-deploy`, `ptp-archive-force`, `ptp-backlog-continue`) pointed at `/ptp:archive` steps by number without ever instructing an agent to read `commands/archive.md` itself, so step 8 ("close epic containers") and the `stages/archive.json` write could be silently skipped; each skill now tells the agent to read `commands/archive.md` in full before running the numbered steps it points at. `commands/archive.md` step 8's report is now a required, per-candidate-epic line that a missing report is treated as an error for, and step 6's `stages/archive.json` write is now stated as required in the subagent prompt with a new outer-session check that fails the story if the file is missing after a reported success. |
| **0.22.1** | `ptp-run-at-model` step 5's `main == claude` spawn now pins the harness built-in `general-purpose` agent type, fixing the "Agent type 'ptp:ptp-run-at-model' not found" spawn failure; `node scripts/ptp-test.js` gains an `agent-types` check that fails on any unresolvable `subagent_type`/`agentType` value (0087_01). |
| **0.22.0** | `/ptp:full` gains a reviewed brainstorm phase (Phase 0) before planning, a brainstorm-convergence gate that stops the run before planning unless the brainstorm review converged, and `scout:` forwarding to both the brainstorm and plan phases (0086_01). |
| **0.21.0** | Removes the telemetry surface: the `/ptp:telemetry*` commands, the `ptp-telemetry*` skills, the OTLP receiver script, the analyze script, the `telemetry.*` config keys and the run wiring are gone, along with their README sections (0085_01 to 0085_06). |
| **0.20.0** | Tightens the brainstorming skill: intent-first framing, a bounded search that stops when the blast radius stops growing, specs and prior notes used as an index while every fact is cited from code, and a smallest-change-on-the-existing-architecture decision; adds a behavior fixture and pressure tests PT-B6 to PT-B9 (0084_01). The brainstorm review rubric gains decision-quality checks A-D (missed impact, unnecessary complexity, flow correctness, wrong-approach counterexample) with finding rules (evidence, minimal correction, preferences between equivalent designs dropped, unevidenced findings phrased as a Medium question); the review loop's `brainstorm` kind now points at them instead of restating the rubric, and behavior fixtures cover the rubric, the loop pointer and the unchanged brainstorm-full and review-brainstorm-full orchestration (0084_02). The read-only `ptp-brainstorm-scout` agent, the `scripts/ptp-scout-map-check.js` map check, and the optional part (i) of `ptp-run-at-model` step 5 hand a cited scout map to a main run as an index, never as evidence; `models.brainstorm-scout` (default `sonnet.medium`) sets the scout model, the behavior-test harness gains a `file` field for reference assertions, and the telemetry ledger gains the scout write-point and outcome rows (0084_03). The scout gate arrives: the `scout:on|off` token and the `brainstorm.scout` config key (default `off`, settable in `/ptp:config`) are resolved by `scripts/ptp-resolve-scout-gate.js`, and `/ptp:brainstorm`, `/ptp:brainstorm-only` and `/ptp:plan` each carry one gate line; gate off adds nothing (0084_04_01). (0084_04_02) Adds a single brainstorm-full scout run once on Phase A and forwarded to Phase B as part (i), payload forwarding of the scout map into the brainstorm review loop, the plan-multiple and brainstorm-decompose beat-2 scout sites, and their behavior fixtures. (0084_05) Adds the scout map cache: `scripts/ptp-scout-map-cache.js` keeps a per-epic map under `openspec/scout-cache/`, invalidated by file-hash mismatch; a hit is handed only to the scout as an index, the scout always runs, and every line is re-verified. |
| **0.19.0** | Removes the `/ptp:prd*` surface: six commands, four skills, the `prd` review-loop kind, the `prd.md` budget, and three retired specs (0083_01). Adds the epic container `XXXX_00_<slug>` — a story-`00` folder holding only epic-level files (`prompt.md`, `brainstorm.md`, `analysis.md`, `stages/`), never planning artifacts, skipped by every selector consumer except the archive family and `/ptp:status` (0083_02). `/ptp:analyze`, `/ptp:prompt-write`, `/ptp:brainstorm` and `/ptp:brainstorm-full` write containers directly on a fresh epic, and every reader falls back from a story's file to its epic's container (0083_03). `/ptp:plan`, `/ptp:plan-multiple`, `/ptp:brainstorm-decompose` and `/ptp:full` plan from a container id, reading its files in place and writing nothing into it (0083_04). The archive family's closing step moves a container with no active story left to `openspec/changes/archive/archive_00/<YYYY-MM-DD>-XXXX_00_<slug>/`, with no spec sync and no blocking of the deploy gate on a failed move (0083_05). `/ptp:status` renders a container as one "container, not plannable" row, looked up in `openspec/changes/archive/archive_00/` when moved, and this README documents the container shape (0083_06). |
| **0.18.0** | Adds ten per-family model keys to `/ptp:config` (`models.<family>` and `codex.<family>` for analyze, prompt, brainstorm, plan-review, apply-review), validated by reference to the existing token grammars, with a new `models` parent and the config target relabelled "User". The five Claude families now read their `models.<family>` entry as their default target (a valid `model:` token first, then the entry, then `opus.high`), per the new `skills/ptp-run-at-model/references/family-default-target.md`; `/ptp:full-apply` and `/ptp:full` Phase B take a valid `models.apply-review` entry as every story's review target, replacing the `sonnet`/`high` floor. The `codex.<family>` keys are now read by a per-field Codex lookup chain in `ptp-codex-mode` (the family entry, then `codex.judgment.*`, then flat `codex.*`, then the built-in `gpt-6-astra--high`), so every read-only `codex exec` and every family command's `main=codex` run always sends `-m` and `-c model_reasoning_effort`; the former bare `codex exec -s read-only -` with nothing configured is removed, and `/ptp:full-apply` / `/ptp:full` Phase B take their Codex review target from the `apply-review` chain (0082_03). |
| **0.17.0** | Adds `/ptp:prompt-write-to-backlog`, owned by a new `ptp-prompt-write-to-backlog` skill: like `/ptp:prompt-write`, but it persists the accumulated `/ptp:prompt` understanding as one backlog entry, created as `/ptp:backlog-add` creates one, instead of writing `prompt.md`. Registered in `skills/ptp/SKILL.md` and exempted from the branch guard beside `backlog-add`. |
| **0.16.1** | Adds a phase split to the backlog commands and skills, so an epic can be planned now and applied later. Adds a new `planned` backlog status to the `ptp-backlog` skill — its status enum, board-mapping option table, validator vocabulary, and transition table gain the rows `in-progress → planned`, `planned → in-review`, and `planned → blocked`, with `planned → cancelled` riding the existing `any → cancelled` row (0079_01). Adds a per-invocation `phase:{plan,full}` token to `/ptp:backlog-run`, owned by the `ptp-backlog-run` skill: `phase:plan` runs each ready epic through `/ptp:full-plan` (plan and dual review only) and lands a converged epic on `planned` instead of `in-review`; `phase:full` is an explicit synonym for the default full plan-and-apply run; an absent token is unchanged; an out-of-enum value refuses; the token combines freely with `count:{count}` and `ticket:<value>`; and the terminal report tells a deliberate stop at `planned` apart from a failure to converge (0079_02). Adds a `phase:apply` mode to `/ptp:backlog-continue`, owned by the `ptp-backlog-continue` skill: it selects a `planned` entry, drives `/ptp:full-apply` over that epic's already-planned slices, writes `planned → in-review` on convergence and `planned → blocked` on a halt, and carries any accompanying issue text verbatim as a brief to the apply work; a later bare `/ptp:backlog-continue` still takes `in-review → done` (0079_03). |
| **0.16.0** | Renames the `/ptp:backlog-run` per-invocation token from the former `rounds` prefix to `count:{count}`, updating `skills/ptp-backlog-run/SKILL.md`, `commands/backlog-run.md`, this README, and the cross-reference files that name the token (`skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`, and `commands/effort.md`). Vocabulary-only — the underlying behavior, the round cap, and the `rounds exhausted` terminal state are unchanged (0078_01). Also adds an optional `ticket:<value>` selector to `/ptp:backlog-run`, owned by the `ptp-backlog-run` skill: it runs a single `Ready` entry chosen by board node id or exact title (double-quoted when it contains whitespace), resolves id-first-then-title against the recomputed ready set, refuses a non-ready or ambiguous value, is mutually exclusive with `count:{count}`, and runs as a degenerate single-iteration loop with the effective cap fixed at 1 so no new loop-terminal state is added (0078_02). Also updates `/ptp:backlog`'s rendered view so every entry (entries table and ready set) shows its ticket `title` and its GitHub board node id — labeled as such and never presented as a human issue/PR number — in `commands/backlog.md`, `skills/ptp-backlog/SKILL.md`, and this README (0078_03). |
| **0.15.1** | Extends `## 4. Prose readability` in the contract owner `skills/ptp-artifact-contract/SKILL.md` with two more rules for every change-folder markdown file: a blank line between every prose line, and plain junior-developer English. States that a blank or empty line never counts toward a word, line, or size budget. The blank-line rule binds prose paragraphs only — not list items (including `tasks.md` checkboxes and their continuation lines), fenced code, or table cells (0077_03). |
| **0.15.0** | Adds `/ptp:backlog-add-multiple`, a new `ptp-backlog`-owned command that takes one free-text request describing several epics, segments it autonomously into N deliverable-epic descriptions, and creates one backlog entry per description — each its own operation of the existing ordered write sequence (create, then `status: backlog` as the single commit), reusing `/ptp:backlog-add`'s persistence path with no new transport surface. Fail-stops across operations on the first that does not settle, naming what already landed (0077_01). Also adds `/ptp:backlog-draft-to-ready`, a new `ptp-backlog`-owned command that reads the board, enumerates every `Backlog` (parked) entry, and promotes each to `Ready` in its own operation, becoming a second performer of the `backlog` → `ready` row alongside `/ptp:backlog-edit`; a board with no `Backlog` entry is a reported no-op (0077_02). |
| **0.14.4** | `ptp-run-at-model`'s `main==codex` direction now sources model/effort by **command tier** instead of the flat `codex.model`/`codex.reasoningEffort` pair: a caller's `sonnet.medium` target reads `codex.mechanical.*`, an `opus.high` target reads `codex.judgment.*` (both from `0076_01`), with a forgiving fallback to the flat pair when a tier key is missing/malformed or the target is not one of those two literals — the `effort.md` apply arm is untouched. The "No new config keys" hard rule is overturned to sanction the tier keys as primary with the flat pair as fallback, and the parallel "effort is a prompt directive" phrasing is de-hardcoded to match (0076_02). |
| **0.14.3** | `/ptp:full` / `/ptp:full-apply` now dispatch each story's apply and review Codex work at the **same** target `/ptp:apply` resolves, closing the drift where the full family fell back to flat `codex.model`/`codex.reasoningEffort`. The two launchers (`skills/ptp-full-apply/SKILL.md`, `skills/ptp-full/SKILL.md` Phase B) resolve `roles.main` once and, under `main=codex`, add four optional per-story `args.stories` fields — `codexApplyModel`/`codexApplyEffort` (the apply target, resolved exactly as `ptp-run-at-model`'s `main==codex` branch resolves `/ptp:apply`: the story's own Codex `effort.md` line preferred, else the tier default, else flat `codex.*`) and `codexReviewModel`/`codexReviewEffort` (the judgment tier default, else flat `codex.*`), consumed by reference and never restated. `workflows/ptp-full-apply.js` reads them forgivingly and injects a Codex dispatch directive (new `codexDispatchDirective` helper) into the apply prompt, the first review prompt, and the escalated re-spawn; `agents/ptp-apply.md` and `agents/ptp-review.md` prefer that prompt-supplied target over resolving flat `codex.*`. Under `main=claude` no fields are added and every prompt stays byte-identical (0076_05). |
| **0.14.2** | `ptp-run-at-model` gains an optional per-invocation `codex-model:<model>--<effort>` override token, the `main=codex` sibling of the existing `model:<model>.<effort>` token: it overrides the Codex model/reasoning-effort *The `main=codex` direction* would otherwise resolve (tier-based sourcing, or the `effort.md` line-2 apply arm), for a single invocation, but only takes effect when `ptp-agent-roles` resolves `main=codex` — a no-op under `main=claude`, symmetric with `model:`'s own no-op under `main=codex`. Effort ∈ `{minimal, low, medium, high}`; the delimiter is `--`, not `.` (0076_04). |
| **0.14.1** | `/ptp:effort` now writes `effort.md` as **two lines**: line 1 the unchanged Claude `{model}.{effort}` recommendation, line 2 a Codex `{codex-model}--{codex-effort}` recommendation `/ptp:apply` consumes when `roles.main=codex`. Both lines are written on every apply run regardless of `roles.main`, so the file stays role-agnostic and apply-mode `/ptp:effort` never resolves `roles.main`. The Codex model resolves from the new config triple `codex.effortRubricModels.{low,mid,high}` (`haiku→low`, `sonnet→mid`, `opus→high`), read fresh each run with a forgiving posture; an unset slot leaves the model blank so Codex's own CLI default applies, and `xhigh` caps to Codex `high`. `ptp-run-at-model`'s `main==codex` apply branch now prefers line 2 (split on the last `--`) over the command-tier default, falling back to it when line 2 is absent or unparseable (epic 0076_03). |
| **0.14.0** | Add four resolve-only layered-config keys — `codex.mechanical.model`, `codex.mechanical.reasoningEffort`, `codex.judgment.model`, `codex.judgment.reasoningEffort` — letting a caller later pick a cheaper model for mechanical Codex work and a stronger one for judgment-heavy Codex work, independently of the existing flat `codex.model`/`codex.reasoningEffort` pair. `ptp-codex-mode` resolves them with the same forgiving-reader posture (default unset, independent, never throw/STOP on a typo); no call site consumes them yet — `0076_02_run-at-model-codex-tier-consume` is the first consumer (0076_01). |
| **0.13.1** | Adds a `## 4. Prose readability` section to the contract owner `skills/ptp-artifact-contract/SKILL.md` (renumbering the prior `## 4` version section to `## 5`), stating two authoring rules for every change-folder markdown file: short one-point sentences, and two spaces between sentences within a prose paragraph. The rule is authoring style, not linter-enforced — it changes no artifact's meaning or word budget, and no derived surface is required to restate it (0074_01). |
| **0.13.0** | Epic 0073 turns PtP's Superpowers relationship into a `tdd-plugin`-keyed switch: `tdd-plugin=ptp` (default, incl. unset) runs only PtP-owned skills and requires Superpowers absent or disabled, while `tdd-plugin=superpowers` invokes the restored Superpowers skills with their output, auto-commit, and approval-gate defaults overridden to PtP's autonomous, workspace-relative targets (selecting it without the plugin present and enabled is a hard stop). Adds the executable conditional invocation gate `scripts/ptp-superpowers-invocation-gate.js`, a conditional Superpowers prerequisites row, and the two-environment migration note; closes the epic (0073_07). |
| **0.12.0** | The prompt family now wraps its work through `ptp-run-at-model` and accepts the caller-side `model:<model>.<effort>` override token (epic 0071). `/ptp:prompt` and `/ptp:prompt-fix` run their restatement in one foreground `ptp-run-at-model` main run at a resolved target (`opus.high` by default) instead of inline in the main session; `AskUserQuestion` moves to the outer session, asked only after the main run's restatement is relayed. `/ptp:prompt-write` runs its `prompt.md` write the same way, with the `model:` parse-and-strip, its STOP preconditions, the change resolution/allocation, and the branch guard all still running in the outer session before the main run starts (0071_01). |
| **0.11.1** | `/ptp:analyze` now always allocates a fresh change folder for its analysis doc instead of routing onto an existing active change by scope overlap; `skills/ptp-analyze/SKILL.md` and `skills/ptp-change-selector/SKILL.md` (§4, §5 Role A) are updated so `/ptp:analyze` is a pure producer, never a hybrid one. |
| **0.11.0** | Add `/ptp:brainstorm-decompose` (epic 0070): a decompose-plus-brainstorm-only variant of `/ptp:plan-multiple` that cuts an oversized request into slices under one freshly allocated epic and seeds each slice's change folder with only a scoped `brainstorm.md` — never `proposal.md` / `design.md` / `tasks.md` / spec deltas / `effort.md` — leaving those to a later `/ptp:plan <slice-id>` per slice. It reuses `/ptp:plan-multiple`'s three-beat structure and Beat-2 return grammar verbatim (citing it as owner), swapping only the per-slice writer (`/ptp:brainstorm` in place of `/ptp:plan`) and the sentinel tokens (`BRAINSTORM-DECOMPOSE-SLICES` / `BRAINSTORM-DECOMPOSE-FALLBACK`); it carries no re-cut mode, no preserve/delete step, and no `model:` override token, since an existing input change is read-only and never modified or deleted (0070_01). |
| **0.10.0** | Close a real-browser render-affecting gap in TDD, planning, and completion evidence (epic 0069), after a change whose jsdom test and closed-book review both passed while a real browser's CSS cascade silently dropped the intended visual effect. `skills/ptp-test-driven-development/SKILL.md` adds a "Render-affecting change" clause defining the trigger (CSS specificity/cascade, grid/flex templates, custom-property-driven values, post-layout-only output) and requiring the RED test to run in a real browser engine asserting computed output — a jsdom/happy-dom pass is not evidence for such a task (0069_01). `skills/ptp-writing-plans/SKILL.md`'s testability-shape rule is extended so a render-affecting checkbox's `verify:` clause must name a browser-engine test file and case; automated browser tests are allowed and the "no manual tasks / no 'check in the browser'" ban is unchanged (0069_02). `skills/ptp-verification-before-completion/SKILL.md` adds `VBC-9`: for render-affecting work, a completion claim's evidence MUST include the browser assertion's GREEN output — a LOCAL completion gate, never a CI one (0069_03). |
| **0.9.0** | New conversational prompt-drafting flow (epic 0068): `/ptp:prompt` restates the assistant's understanding of a free-text request directly in the main session, writing no file; `/ptp:prompt-fix` corrects that understanding across further turns in the same conversation; both are owned by a new `ptp-prompt-draft` skill and neither runs the branch guard nor `ptp-run-at-model` (0068_01). `/ptp:prompt-write` persists the accumulated understanding to `prompt.md` — into an existing change resolved via `ptp-change-selector`, or a freshly allocated epic otherwise — as a hybrid producer/consumer, per a new `ptp-prompt-write` skill; it never auto-invokes a downstream producer (0068_02). `/ptp:full` now materializes an existing `prompt.md` into `brainstorm.md` before decomposing, but only when the target folder holds neither `brainstorm.md` nor `proposal.md` yet — richer planning artifacts always take precedence and are left untouched; `/ptp:plan`, `/ptp:brainstorm`, `/ptp:plan-multiple`, and `/ptp:analyze` are unchanged (0068_03). |
| **0.8.0** | Make `roles.main=codex` work end to end (epic 0067); a minor bump because the epic is additive and backward-compatible — at the default `roles.main=claude` every existing flow stays byte-identical per every prior slice's own proposal. (1) The workflow apply agent `agents/ptp-apply.md` resolves the `{main,reviewer}` role pair via `ptp-agent-roles` and branches: at `main=codex` it delivers the same apply protocol to a write-capable `codex exec -s workspace-write` shell-out (model/effort from `codex.model`/`codex.reasoningEffort`) instead of implementing in-session, so `/ptp:full`, `/ptp:full-apply`, and `/ptp:backlog-run` honor `roles.main=codex` on the apply stage, and a new `scripts/ptp-resolve-roles.js` is the resolver's executable embodiment (0067_01). (2) The `ptp-review-loop` `reviewer` input is redefined to name the review dispatch that runs the pass (`ptp` = in-session PTP/Claude dispatch, `codex` = read-only `codex exec` dispatch), not the main-vs-reviewer phase, resolving the contradiction with what the `-full` orchestrators already pass under `roles.main=codex` (0067_02). (3) The review-loop `inline` fix dispatch becomes role-aware: under `roles.main=codex` the fix edits are performed by the Codex main via a write-capable `codex exec` shell-out while the Claude reviewer edits nothing (0067_03). (4) Each `ptp-run-at-model` caller that wraps Skill-tool or slash-command work now documents its own Codex work-prompt delivery — the PTP-owned files delivered to the `main=codex` main run, the `ptp-skill-contract` delivery mode, and the transitive closure (0067_04). (5) The single-pass review commands (`/ptp:review`, `/ptp:review-plan`, `/ptp:review-brainstorm`, `/ptp:review-prd`, `/ptp:review-loop`, `/ptp:review-plan-loop`) resolve `{main,reviewer}` and run the resolved main agent's read-only pass instead of hardcoding a Claude pass or `reviewer=ptp` (0067_05). |
| **0.7.2** | Trigger-scoped two operation-scoped sections out of always-loaded `SKILL.md` bodies to trim per-invocation prompt latency (epic 0066): `skills/ptp-github-projects-gh/SKILL.md`'s "The content-body mutation route" section moved verbatim into `skills/ptp-github-projects-gh/references/content-body-mutation-route.md`, loaded only when writing a title/body onto a non-draft board item, with its three anchor citations re-pointed; and `skills/ptp-backlog/SKILL.md`'s historical "What `0036_01` did not ship" scope note moved verbatim into `skills/ptp-backlog/references/slice-0036_01-scope-note.md`, loaded only when auditing that slice. Both moves are byte-identical relocations behind the existing `prompt-compaction` trigger-scoping pattern; no behavior changes (0066_01). |
| **0.7.1** | `/ptp:analyze` now accepts the optional `model:<model>.<effort>` override token (epic 0065), the same per-invocation opt-out-of-default mechanism already supported by `/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, and `/ptp:prd-full`: an absent token keeps the `opus.high` default, a valid token overrides the target for that invocation only, and an invalid or duplicate token STOPs before the branch guard or any spawn — parsed in `skills/ptp-analyze/SKILL.md`'s outer session, ahead of the branch guard, per the grammar owned by `skills/ptp-run-at-model/SKILL.md` (0065_01). |
| **0.7.0** | New top-level `tdd` config key (`advisory` \| `mandatory`, default `advisory`, epic 0064) that makes ptp's TDD discipline enforceable; the enforcement gates activate only under `mandatory`, and the `advisory` default breaks nothing a consumer depends on. (1) Under `mandatory`, apply MUST load `ptp-test-driven-development` for any task touching executable code (advisory keeps the existing MAY), and one shared test-first sentence is mirrored into both apply paths, `agents/ptp-apply.md` and `commands/apply.md` (0064_02). (2) The apply stage record gains an optional per-task `tests` array recording RED/GREEN evidence (or a `prose contract` exemption); under `mandatory` an executable-code task with neither RED evidence nor a valid exemption may not be checked off — the executor returns `blocked` (0064_02). (3) The review-loop step-`(c1)` missing-test drop is narrowed: under `mandatory` a finding naming a specific spec requirement (its spec file and requirement name) survives, while a vague "needs more tests" with no pointer is still dropped — mirrored into `commands/codex-review.md` (0064_03). (4) `ptp-writing-plans` requires each checkbox to state its testability — a `verify:` clause naming the specific test file and case for behavior-changing work, or a literal `[prose-exempt: <reader>]` marker for prose-only work — and `review-plan` flags a behavior-changing checkbox carrying neither shape (High under `mandatory`, Medium under `advisory`) (0064_04). (5) Reviewers gain a rubric line: under `mandatory`, a `scripts/` / `workflows/` diff whose `tasks.md` or apply stage-record carries prose-exemption **evidence** — the literal `RED: not applicable — prose contract` line, or the apply record's closed `exempt: "prose contract"` entry — is a **High** finding; the detector matches only that evidence form and explicitly excludes the unrelated `[prose-exempt: <reader>]` planner marker from item (4) (0064_03). (6) A new `scripts/ptp-test.js` single entry point (skill-behavior tests, prompt-budget check, openspec-skill sync check, compact lint) is wired into apply's final verification when the workspace root is the ptp repo itself (0064_02). (7) `commands/effort.md`'s dead "fine-grained TDD steps" round-down signal is retired and replaced with a live one — round the effort dial down when every behavior-changing checkbox already names its test case (0064_04). |
| **0.6.2** | New `/ptp:archive-and-merge-to-master <selector>` command + `ptp-archive-and-merge-to-master` skill (epic 0063): the same archive-then-ship chaining as `/ptp:archive-and-deploy` — Phase A archives each resolved change through the unweakened `/ptp:archive` gates in story order, gated by the same all-or-nothing archive-convergence gate — but Phase B runs `ptp-deploy` in `merge-only` mode (start phase `commit`, the same mode `/ptp:merge-to-master` drives) instead of a full deploy, so the deploy workflow never runs. `/ptp:archive-and-deploy` and every other command are unchanged (0063_01). |
| **0.6.1** | New `review.autoRecutOnBudgetExceeded` config key (boolean, default `false`, epic 0062). Off, nothing changes: a slice's `ARTIFACT BUDGET EXCEEDED` / `PHASE 2 ARTIFACT BUDGET EXCEEDED` still STOPs the whole `/ptp:full` (or `/ptp:full-plan`) run as before. On, `/ptp:full`'s plan-convergence gate re-cuts the offending slice itself — `/ptp:plan-multiple <id>` in re-cut mode, splicing the children into the slice set at the parent's position, plan-reviewing each, and re-applying the gate — instead of stopping, identically on the serial and parallel gate paths. Two recursion caps bound it (a per-lineage depth cap of 2, and a total growth cap of `max(originalCount*3, originalCount+2)` with a pre-check before invoking and a post-check after), a single-change fallback or a child's own `NEEDS SPLIT` falls back to stopping that lineage, and every auto re-cut is named in the terminal report — parent, children, moved artifacts. Scoped to the plan-review gate only; a slice's own `/ptp:plan` `NEEDS SPLIT` and `ptp-full-apply`'s apply-convergence gate are both unaffected (0062_01, 0062_02). |
| **0.6.0** | **Size-bounded planning.** Artifact word budgets become **acceptance criteria, not guidance**, configurable via six new `artifact.*` keys (`maxProposalWords` 400, `maxDesignWords` 800, `maxTasksWords` 600, `maxTaskCount` 15, `maxTaskWords` 60, `maxSpecDeltaWords` 1200). The **spec deltas are budgeted for the first time**, summed across the change's delta files, excluding verbatim `MODIFIED` replacement text. Two new terminal states, handled by every orchestrator that consumes them: **`NEEDS SPLIT`** (a *successful* planner state meaning decomposition, not authoring, is the remaining work) and **`ARTIFACT BUDGET EXCEEDED`** (a review halt on an over-budget artifact, or one that grew three rounds running, recommending a split rather than another round). A change id's **story becomes a path** of 2-digit segments, so a split change is replaced by its own children (`0001_03` → `0001_03_01`, `0001_03_02`) without renumbering any sibling; `/ptp:plan-multiple` gains a **re-cut mode** that preserves the parent's `prd.md`/`analysis.md` and repoints sibling dependencies. Reviewers now get an **acceptance criterion** rather than open-ended adversarial instruction, rejecting a finding requires stating what was checked, and fixes **prefer removal** and pay for additions by deleting. `proposal.md` declares a **`## Build state`** (`GREEN`, or `RED — <what breaks> until <change-id>`) so compilability no longer distorts the cut. Codex review rounds **run synchronously**. The compactness linter enforces all of it (`BUDGET_EXCEEDED`, `BUILD_STATE_MISSING`). |
| **0.5.0** | New ptp **workspace** concept (epic 0060): a workspace is one product inside a repository — a directory holding its own `openspec/`. `skills/ptp-workspace/SKILL.md` owns resolution (upward walk bounded by the git root, an explicit `--workspace <path>` override, slug derivation), the three-layer configuration merge (`global` → `project` → `workspace`), and the workspace segment in cut branch names (`ptp/<slug>/<leaf>`); `scripts/ptp-resolve-workspace.js` is its derived, dependency-free executable surface. Every command that resolves a change selector or allocates an epic now resolves its workspace root once, at entry, and every bare `openspec/...` path in ptp text is workspace-relative — except `openspec/telemetry`, pinned to the repository root. A repository with a single `openspec/` at its git root resolves and cuts branches exactly as before, byte for byte (0060_01–0060_06). New command **`/ptp:workspace-init`** (epic 0061) declares the current directory a workspace: no arguments, non-interactive, guard-exempt (the guard needs an already-resolved root, which is exactly what this command lacks before it runs), refuses on an existing `openspec/` at cwd or a stray argument, warns on an ancestor workspace, and seeds `.claude/ptp/config.json` with `{}` (0061_01). |
| **0.4.0** | New review-cycle tally: `ptp-review-loop` now returns a per-reviewer `reviewTally` (`cycles`, `found`, `accepted`, `rejected`, `belowThreshold`, `droppedManual`, `fixed`, `capped`) at every terminal outcome, rendered via a new shared table format (`skills/ptp-review-loop/references/review-tally-table.md`) and persisted in the durable `stages/<kind>.json` marker. The four dual-reviewer orchestrators (`/ptp:review-full`, `/ptp:review-plan-full`, `ptp-review-brainstorm-full`, `ptp-review-prd-full`) join and print it; `/ptp:brainstorm-full` and `/ptp:prd-full` relay it in their single-change reports; `/ptp:full`/`/ptp:full-apply`/`/ptp:full-plan` roll it up per slice across a multi-slice run. `/ptp:apply` and `/ptp:plan`, which wrap no review step, explicitly print no tally. `/ptp:review-fix` synthesizes a one-cycle tally from its frozen single pass (epic 0059). |
| **0.3.1** | `/ptp:analyze` actually reaches `ptp-run-at-model` now — `0056_01`/`0.2.38` had only documented the `opus.high` dispatch in `skills/ptp-analyze/SKILL.md`'s Purpose section without ever performing it, so the command still ran at the session's own model. The dispatch is now an imperative step of the owning skill (not the command file, which stays in its enforced ordinary-command shape): `skills/ptp-analyze/SKILL.md` invokes `ptp-run-at-model` at `opus.high` directly, and `skills/ptp-run-at-model/SKILL.md`'s spawn-site audit plus the telemetry auto-start coverage docs are updated to match (0058_01). |
| **0.3.0** | Minor version bump — the plugin moves from 0.2.38 to 0.3.0 to mark the PTP token-reduction program (epic 0057). No command, skill, agent, workflow, or behavior changed with the bump, and PTP publishes no API-compatibility contract tied to its version number. `/ptp:version` and `/ptp:update` resolve and compare versions exactly as before — only the value they read moved (0057_12). |
| **0.2.38** | `/ptp:analyze` now runs its investigation and analysis-doc write via `ptp-run-at-model` at `opus.high` in one foreground main run, instead of inline at the session's own model/effort — matching every other judgment-carrying ptp command. The branch guard is its only outer-session precondition; change-folder resolution/allocation and the doc write happen inside the routed run, and the terminal result relays as `completed`/`refused`/`needs-human-action` (0056_01). |
| **0.2.37** | `/ptp:merge-to-master` no longer refuses outright on `master`/`main`. It classifies the tree first: clean still STOPs verbatim, but a dirty tree now recovers automatically — derive a branch name, cache-heal, run `ptp-branch-prep` (stash `-u` → cut → pop), gate on its return, then continue the unchanged merge-only pipeline. A failed or conflicted prep hard-STOPs before any git write, so conflict markers can never be committed — including on a re-run. `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:archive-and-deploy` keep refusing unconditionally (0055_01). |
| **0.2.36** | `/ptp:backlog-continue` no longer re-runs `/ptp:review-full` or evaluates any `stages/code.json` review marker on its bare flow — code review is already converged by `/ptp:full` before a change can reach `blocked`/`in-review`, so the bare flow is now sign off → re-verify → archive → `done`, unconditionally. |
| **0.2.35** | BREAKING — the per-kind review-convergence marker family moves from the change folder's `reviews/` to `stages/`, joins a six-kind stage-record family with new `apply`/`archive` lifecycle records, scopes the `code` marker's content fingerprint to the reviewed change's own diff footprint instead of the whole working tree, and clarifies `in-review` semantics (epic 0054). |
| **0.2.34** | Generated `tasks.md` files may never contain manual-QA / manual-test tasks — the ban is authored into `/ptp:plan`, carved out of the review-loop drop filter, and enforced by the plan-review rubrics (epic 0053). |
| **0.2.33** | A code review now leaves a durable, fingerprinted convergence marker, so `/ptp:backlog-continue` can skip a redundant `/ptp:review-full` instead of always re-running it. |
| **0.2.29** | The backlog write path stops refusing issue- and pull-request-backed entries — every board item is now fully writable, not just draft cards. |
| **0.2.28** | BREAKING — the backlog transport moves from the GitHub MCP server to the `gh` CLI, `backlog.mcpServer` is retired, and the `github-projects-mcp` capability is replaced by `github-projects-gh`. |
| **0.2.27** | BREAKING — the backlog board moves to five workflow columns, `Ready` becomes what "runnable" means, and `Todo` stops mapping to anything. |
| **0.2.26** | The board's `Status` option names become configurable — `backlog.statusOptions`. |
| **0.2.25** | BREAKING — the backlog entry's identifier becomes the board item's own node id, and the `Backlog ID` custom field is gone. |
| **0.2.24** | The `ptp-telemetry` monolith is split into one substrate skill plus seven command+skill leaf pairs, with no behavior change. |
| **0.2.23** | Effort rubric gains a round-down trigger, separate from the model dial. |
| **0.2.22** | The epic backlog's write path ships, and every writer is wired to it. |
| **0.2.21** | The epic backlog moves onto a GitHub Projects board — read path. |
| **0.2.20** | Remove the epic-dependency feature from the backlog entirely. |
| **0.2.19** | Give the telemetry analysis engine a **front door**: `/ptp:telemetry` now accepts a **seventh** subcommand, **`analyze`**, dispatched exactly as the existing six are (`commands/telemetry.md` Step 1) rather than falling through the unsupported-subcommand path. |
| **0.2.18** | Make the "lowest severity worth fixing" **configurable** for plan and code reviews. |
| **0.2.17** | Close the one gap `/ptp:backlog-run` + `/ptp:backlog-edit` left open: a **`blocked`** epic whose halted change has since been manually verified had no way back to `done` short of a full reset-and-replan. |
| **0.2.15** | Make the epic backlog **runnable**. |
| **0.2.14** | Make the epic backlog **editable and recoverable**. |
| **0.2.13** | Lay the foundation for the **epic backlog** — a durable place to record epics *before* they become change folders — as a contract-first change that ships **no writer at all**. |
| **0.2.12** | Three non-parallel latency levers, all reached through the single `ptp-run-at-model` spawn site so no per-command duplication is needed. |
| **0.2.11** | Fan out the planning phase's **second** `N ×` `opus.high` stage: `/ptp:full-plan` step 2 and `skills/ptp-full/SKILL.md` **Phase A** now run their per-slice `review-plan-full` members **concurrently** under the `ptp-parallel-fanout` contract, capped and batched by `parallel.maxConcurrency`. |
| **0.2.10** | Give the fan-out contract its **first consumer**: `/ptp:plan-multiple` is restructured into **three beats** so per-slice planning can actually overlap. |
| **0.2.9** | Make concurrent planning runs *permissible* — contract first, no consumer. |
| **0.2.8** | Close the last opaque block in the timing data: **Codex telemetry**, at the fidelity `0032_05_codex-telemetry-scope-spike`'s decision record selected — the **repository-scoped** shape, and **never a user-global Codex configuration**. |
| **0.2.7** | Turn the telemetry store into an answer: **`/ptp:telemetry report [write] [selector]`**. |
| **0.2.6** | Add the OTel span layer on top of the telemetry spine. |
| **0.2.5** | Add the telemetry attribution spine: the `ptp-telemetry` skill (config, per-epic store, NDJSON run ledger, `runs.csv` dual-write) plus a read-only `/ptp:telemetry status` command. |
| **0.2.4** | The workflow-backed `full` family (`/ptp:full`, `/ptp:full-apply`, `/ptp:full-plan`) now honors the per-invocation `fast:` switch. |
| **0.2.3** | `ptp-run-at-model` gains an optional per-invocation `fast:on` / `fast:off` switch, recognized generically by every command that references the skill (no per-command enumeration, no new config key). |
| **0.2.2** | `/ptp:prd-full` accepts the optional `model:<model>.<effort>` override token. |
| **0.2.1** | `/ptp:brainstorm-full` accepts the optional `model:<model>.<effort>` override token — both Phase A (brainstorm) and Phase B (review) now run at the resolved target instead of a hardcoded `opus.high`. |
| **0.2.0** | Rename `/ptp:full-run` to `/ptp:full-apply` (command `commands/{full-run.md => full-apply.md}`, skill/workflow `skills/{ptp-full-run => ptp-full-apply}/SKILL.md`) to align the "full" orchestrator name with the prior run→apply rename; |
| **0.1.38** | `/ptp:brainstorm` and `/ptp:prd` accept an optional `model:<model>.<effort>` override token (e.g. |
| **0.1.37** | Add `ptp-agent-roles` skill and `roles.main` layered-config key (default `claude`) resolving a `{ main, reviewer }` agent pair — the contract for swapping which agent (Claude/Superpowers or Codex) is the main planning/implementation agent vs. |
| **0.1.36** | Add `codex.model` and `codex.reasoningEffort` layered-config keys, resolved by `ptp-codex-mode` (default unset, independent, forgiving reader) and consumed by a single canonical Codex invocation flag-append rule (`-m <model>` / `-c model_reasoning_effort=<effort>` appended before the trailing stdin `-`, both unset ⇒ today's exact `codex exec -s read-only -`). |
| **0.1.33** | `/ptp:prd` with a free-text argument now allocates a fresh epic and authors the PRD into it instead of aborting. |
| **0.1.32** | Relocate PRD artifacts into the change folder: `/ptp:prd` now writes `prd.md` in the change folder (where `<id>` is the epic's lowest-numbered story) instead of a standalone `openspec/prds/` folder; |
| **0.1.31** | Add the PRD-stage orchestrators `/ptp:review-prd-full` (dual-reviewer inline-fix PRD loop) and `/ptp:prd-full` (author → gate → review in one flow). |
| **0.1.30** | Add the PRD-review family — `/ptp:review-prd` command + `ptp-review-prd` skill (read-only single-pass Superpowers PRD-quality gate), `/ptp:codex-review-prd` (closed-book Codex PRD audit), and `/ptp:codex-review-prd-loop` (Codex PRD inline-fix loop). |
| **0.1.29** | Add `/ptp:prd` command + `ptp-prd` skill. |
| **0.1.26** | Add `/ptp:brainstorm-full` command + `ptp-brainstorm-full` skill — seam-free union of `/ptp:brainstorm` and `/ptp:review-brainstorm-full` in one uninterrupted flow (brainstorm → brainstorm-gate → dual-reviewer inline-fix review loop). |
| **0.1.25** | Add `/ptp:review-brainstorm-full` command + `ptp-review-brainstorm-full` skill — inline-fix dual-reviewer convergence loop (Superpowers + Codex) for brainstorm artifacts; |
| **0.1.24** | Convert `/ptp:review-brainstorm-full` to inline-fix convergence loop (replaces read-only dual-reviewer). |
| **0.1.23** | Add `/ptp:review-brainstorm-full` dual-reviewer read-only brainstorm audit command. |
| **0.1.22** | Add `/ptp:review-brainstorm` command + `ptp-review-brainstorm` skill — read-only Superpowers brainstorm-quality gate. |
| **0.1.21** | Add `ptp-codex-mode` skill — single source of truth for `codex.mode` resolution and Codex phase gating across all dual-reviewer commands. |
