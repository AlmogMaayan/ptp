# Tasks — 0005_05 apply runs at its change's effort.md model/effort

> Depends on **0005_01** (`ptp-run-at-model` skill must exist). Part of epic **0005**.

## 1. Wire `/ptp:apply` to `ptp-run-at-model` (read-from-effort target)

- [x] 1.1 In `commands/apply.md`, keep the existing **Branch safety** step and the **selector
  resolution** (`ptp-change-selector`) as **outer-session** abort-guaranteeing preconditions — state
  explicitly that they run in the outer session *before* any subagent spawns (a subagent cannot launch
  the `ptp-branch-prep` Workflow).
- [x] 1.2 In `commands/apply.md`, restructure the **Steps** so that, for **each resolved change** (in
  ascending story order, **sequentially** — one change fully applied before the next), the command
  invokes the **`ptp-run-at-model`** skill with the **"read from `effort.md`"** target for that change
  id and the work description "run the apply per-task implementation protocol for this single change."
  Reference that `ptp-run-at-model` reads line 1 of `openspec/changes/<id>/effort.md`, parses
  `{model}.{effort}`, and defaults to `opus.high` (noted) when missing/unparseable — exactly like
  `ptp-full-run`. Do not restate the skill's mechanism; reference it (the single-source-of-truth pattern).
- [x] 1.3 In `commands/apply.md`, move the per-task **work** (read artifacts, re-validate
  `npx -y openspec validate <id> --strict`, implement tasks one at a time with TDD, check `[x]` only
  after verification, final verification) into the **subagent's** responsibility — textually preserving
  every existing discipline rule (one-task-at-a-time, no jumping ahead, bounce to `/ptp:plan` on plan
  mismatch). The outer session no longer runs the per-task loop in-session.
- [x] 1.4 In `commands/apply.md`, preserve the existing **Hard rules** verbatim in meaning: never
  archive, never invent tasks not in `tasks.md`, never check off an unverified task. Also carry the
  never-commit discipline into the subagent (apply defers commit to deploy, as `ptp-full-run` already
  instructs its apply agent) — note it is reinforced here, not a pre-existing `apply.md` rule. Add that the
  subagent's own `ptp-branch-guard` check is a **no-op** (HEAD already on the feature branch — it must
  not launch `ptp-branch-prep`), and that the subagent's terminal result (completed / refused) is
  **relayed** per `ptp-run-at-model`, never swallowed; a refusal does not silently proceed to the next
  change.
- [x] 1.5 In `commands/apply.md`, update the closing report/next-step text so it still tells the user the
  next command is `/ptp:review <change-id>` and, for a multi-change selector, reports **per change**
  (id, model used from its `effort.md`, outcome).

## 2. Spec delta

- [x] 2.1 Create `openspec/changes/0005_05_apply-run-at-effort/specs/run-at-model/spec.md` with
  `## ADDED Requirements` and one requirement: `/ptp:apply` runs at its change's `effort.md`
  model/effort via `ptp-run-at-model`, **per-change** for a multi-change selector. Include scenarios:
  (1) single change runs at its `effort.md` target; (2) multi-change selector spawns a separate subagent
  per change, sequentially in ascending story order; (3) missing/unparseable `effort.md` defaults to
  `opus.high`, noted.

## 3. Docs + version

- [x] 3.1 Update the README **Step 3 — Apply** `/ptp:apply` line to note it now runs the implementation
  work at the model + effort from the change's `effort.md` (per change for a multi-change selector),
  via `ptp-run-at-model`. (Do **not** add a `ptp-run-at-model` Skills-table row — that row is owned by
  0005_01.)
- [x] 3.2 Bump the **patch** version in `.claude-plugin/plugin.json` to **current + 1** (relative to the
  version present when this slice is applied — do not hardcode a brittle absolute; if 0005_01 already
  merged, current is `0.1.9` → `0.1.10`).
- [x] 3.3 Bump the **patch** version in `.claude-plugin/marketplace.json` to the **same** value as
  `plugin.json` (keep the two manifests in lockstep).

## 4. Verification (maps to Success criteria)

- [x] 4.1 `commands/apply.md` contains `ptp-run-at-model` and references reading the change's
  `effort.md` (read-from-effort target), and **no longer** runs the per-task implementation loop in the
  outer session (the per-task work is delegated to the subagent).
- [x] 4.2 `commands/apply.md` documents **one subagent per change, sequentially** in ascending story
  order for a multi-change selector, each at its own `effort.md` model; and states the `opus.high`
  default for missing/unparseable `effort.md`.
- [x] 4.3 `commands/apply.md` still contains the never-archive / one-task-at-a-time /
  bounce-to-`/ptp:plan` discipline (grep the hard rules and TDD wording), and the subagent is
  instructed to never commit (apply defers commit to deploy).
- [x] 4.4 `openspec/changes/0005_05_apply-run-at-effort/specs/run-at-model/spec.md` exists with the
  ADDED requirement and the three scenarios.
- [x] 4.5 Both manifests read the same bumped patch version (current + 1); README Step-3 line updated.
- [x] 4.6 `npx -y openspec validate 0005_05_apply-run-at-effort --strict` passes.
