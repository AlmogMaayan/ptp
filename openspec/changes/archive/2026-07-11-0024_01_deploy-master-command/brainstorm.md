# Brainstorm — `0024_01_deploy-master-command`

> Autonomous brainstorm (run from `/ptp:plan`). No clarifying questions were asked; ambiguities
> are resolved to the most reasonable interpretation and recorded under **Assumptions**.

## Problem

ptp's shipping family (`/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`) all
operate on the **current feature branch** and always begin by committing, pushing, and opening a
PR. There is no ptp command that simply **triggers the project's deploy CI/CD action against the
current `master`** — i.e. "master is already in the state I want live; run the deploy, nothing
else." Today the only way to reach the deploy-trigger machinery is to go through the full
commit → push → PR → merge pipeline of `/ptp:deploy`, which is wrong when there is nothing to
land (master is already merged/current).

## Goal

Add a new command `/ptp:deploy-master` and a new skill `ptp-deploy-master` that **reuse the exact
CI/CD-trigger machinery `/ptp:deploy` already owns** (phase `deploy` / step 7 of the `ptp-deploy`
skill) but restricted to **only** that trigger, run against the current `master`. It explicitly
**excludes** commit, push, PR-open, the PR-stage fix loop, the approval gate, merge, branch
deletion, the deploy-stage `deploy-fix` loop, and the `ptp-master` land — none of which apply when
you are already on `master` and committing nothing.

## The reused CI/CD-trigger action (named exactly)

From `skills/ptp-deploy/SKILL.md`, **Phase `deploy` — Step 7 "run the deploy action"**:

1. Resolve the deploy workflow: if `deploy.workflow` (ptp config) is set, use it; else auto-detect
   a `.github/workflows/*.yml` whose name/file matches `deploy` / `release` / `publish` (prefer an
   exact `deploy.yml`).
2. If the workflow declares `workflow_dispatch`, dispatch it:
   `gh workflow run <wf> [-f key=value …]` using the `deploy.inputs` config map.
3. `gh run watch <run-id>` (or poll `gh run list --workflow <wf>`) to completion; capture the
   conclusion.
4. No deploy workflow found → report "no deploy action detected; skipping" (graceful degradation).

`/ptp:deploy-master` reuses **exactly** this resolution + `gh workflow run` + `gh run watch`
sequence and the same `deploy.workflow` / `deploy.inputs` config keys. `ptp-deploy` remains the
single source of truth for the trigger; the new skill references it rather than forking the logic.

## Decomposition — one unit, not a multi-slice epic

The deliverable is one tightly-coupled vertical feature that mirrors the existing `/ptp:deploy` ↔
`ptp-deploy` pair: one command file, one skill, plus the registration/docs any new ptp command
needs (branch-guard exemption note, README, version bump) and a `deploy`-capability spec delta.
No sub-slice ships independently — a skill with no command is dead code; a command with no skill is
broken; docs without either advertise a non-working command. There is no migration, no phased
rollout, no cross-system dependency. → **Single OpenSpec change.**

## Options considered

**Option A — new command + new dedicated `ptp-deploy-master` skill that references `ptp-deploy`'s
deploy phase as the single source of truth for the trigger (CHOSEN).**
Honors the literal request ("a new command and skill") and the reuse guidance: the new skill owns
the *master-deploy* methodology (preconditions, on-master gate, clean-tree gate, terminal report)
but points at `ptp-deploy` step 7 for the actual `gh workflow run`/`gh run watch` trigger, so the
trigger logic is not duplicated and cannot drift.
Tradeoffs: risk — low; effort — low/medium (mirror an existing pair); reversibility — high (pure
additive markdown); blast radius — small (one shared-doc edit to `ptp-branch-guard`, otherwise new
files). Drift risk is contained by referencing rather than copying the trigger steps.

**Option B — no new skill; add a `deploy-only` mode/start-phase to the existing `ptp-deploy`
skill, driven by a new `/ptp:deploy-master` command.**
Maximal reuse, but **contradicts the explicit "new skill" request**, and — more importantly —
`ptp-deploy` is a regression-sensitive shared skill driving three commands; adding a fourth
mode that also inverts the branch precondition (on-master instead of on-feature-branch) would
complicate its two-dial model and risk the existing commands. Rejected.

**Option C — new command + a thin new skill that fully duplicates the deploy-phase steps inline.**
Simplest to read in isolation, but duplicates the trigger logic → guaranteed drift the next time
`ptp-deploy` step 7 changes. Rejected in favor of A's "reference, don't fork."

## Assumptions (resolved autonomously)

1. **On-master precondition, refuse rather than auto-switch.** The command **requires HEAD to be
   `master`/`main`** and STOPs otherwise, pointing the user at `/ptp:master`. Auto-switching would
   mutate git state (and risks a pull-then-… surprise); refusing is read-only and safest. This is
   the exact inverse of `/ptp:deploy`'s "refuse on master."
2. **Clean-tree gate.** Because the command commits nothing and deploys master "as-is," it refuses
   on a dirty working tree (`git status --porcelain --untracked-files=all` non-empty), mirroring
   `ptp-master`'s clean-tree gate. Dirty tree → STOP, guide to `/ptp:deploy` (to ship changes) or
   commit/stash.
3. **`gh` authenticated is required** (the trigger uses `gh workflow run` / `gh run watch`); STOP
   with install/`gh auth login` guidance otherwise — same as the deploy family.
4. **Non-dispatchable workflow → refuse gracefully.** `ptp-deploy` step 7's non-dispatch fallback
   ("find the run the merge push triggered") has no analog here — there is no push/merge. So if the
   resolved deploy workflow lacks `workflow_dispatch`, the command reports it cannot trigger a
   non-dispatchable workflow against master (no push to piggyback on) and STOPs.
5. **No deploy-fix loop.** A failed deploy run is **reported**, not auto-fixed — the `deploy-fix`
   loop requires the excluded PR/merge mini-flow, so it is out of scope. `deploy.maxFixRounds`,
   `mergeMethod` are unused; only `deploy.workflow` and `deploy.inputs` are read.
6. **No `land` phase.** Already on a clean `master`; nothing to return from. It does **not** invoke
   `ptp-master` and makes no `git switch`/pull.
7. **Runs at `sonnet.medium` via `ptp-run-at-model`**, matching the rest of the deploy family.
8. **Branch-guard classification = the `/ptp:master` land-on-master category**, not the
   ship-from-feature-branch category: it operates on `master`, authors no artifact, cuts no branch,
   and commits nothing. The `ptp-branch-guard` doc is updated to list it there.

## Risks

- **Silent no-op on repos without a dispatchable deploy workflow** — mitigated by explicit
  "no deploy action detected" / "workflow is not dispatchable" STOP reports (never a false success).
- **Drift from `ptp-deploy` step 7** — mitigated by referencing that step as the single source of
  truth rather than copying it.
- **Accidental deploy of an unintended master state** — mitigated by the clean-tree + on-master
  gates and by the command deploying exactly the current `master` HEAD with no mutation.

## Success criteria

- `/ptp:deploy-master` on a clean `master` with a dispatchable deploy workflow dispatches it via
  `gh workflow run` (honoring `deploy.workflow`/`deploy.inputs`), watches to completion, and reports
  the conclusion — with no commit, push, PR, or merge.
- It STOPs (refuses) when: not on master, dirty tree, `gh` missing/unauthenticated, no deploy
  workflow detected, or the workflow is not `workflow_dispatch`-able.
- `ptp-deploy`, `/ptp:deploy-pr-approved`, and `/ptp:merge-to-master` behavior is unchanged.
