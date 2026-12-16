# Design — `/ptp:deploy` and `/ptp:deploy-pr-approved`

> Architectural drill-down. The at-a-glance summary is in `proposal.md > Design`; the exact
> file contents to write are in `tasks.md` (transcribed verbatim from the approved plan at
> `docs/plans/2026-06-09-ptp-deploy.md`). This file explains *why the pieces fit together*.

## Component layout

```
commands/deploy.md                 → thin wrapper, start phase `commit`  ─┐
commands/deploy-pr-approved.md     → thin wrapper, start phase `merge`   ─┤→ Skill: ptp-deploy
skills/ptp-deploy/SKILL.md         → ALL methodology (single source of truth)
skills/ptp-branch-guard/SKILL.md   → +special-case paragraph (ship-from-feature-branch)
skills/ptp/SKILL.md                → +ship-step flow paragraph; +exception note on the
                                      never-write-to-master prohibition
README.md                          → +`deploy` config block; +Shipping catalog subsection
.claude-plugin/plugin.json         → version 0.1.4 ┐ lockstep
.claude-plugin/marketplace.json    → version 0.1.4 ┘
```

Methodology lives **only** in `skills/ptp-deploy/SKILL.md`. The two command files reference it
and never restate it — the same single-source-of-truth rule the rest of ptp follows.

## Why inline skill-driven (not a workflow)

`ptp-full-run` uses a `workflows/*.js` script because it fans out parallel apply/review
agents. `ptp-deploy` is the opposite shape: a strictly *sequential* pipeline that needs live
file edits, `gh`/`git` shell calls, and bounded retry loops with conditional branching on
command output. Workflow scripts cannot do file I/O and gain nothing from parallelism here.
So `ptp-deploy` is driven **inline** by the skill, exactly like `/ptp:review-full` drives its
loops through `ptp-review-loop` rather than a workflow.

## Start-phase routing (how two commands share one skill)

| Command | Enters at | Skips | Re-verifies |
|---------|-----------|-------|-------------|
| `/ptp:deploy` | Phase `commit` (step 1) | nothing | — |
| `/ptp:deploy-pr-approved` | Phase `merge` (step 5) | commit / push / PR-create | PR exists, branch pushed, required approval now present |

`/ptp:deploy-pr-approved` is needed **only** when `/ptp:deploy` stopped at the approval gate
because the repo *required* a review. For repos with no required approval, `/ptp:deploy`
already ran straight through.

## The pipeline (phase by phase)

1. **`commit`** — derive a Conventional-Commit message from the branch's openspec change(s)
   (prefer the branch name `ptp/<change-id>` / `ptp/epic-XXXX`, fall back to changed paths
   under `openspec/changes/`, then to a diff-summary). `git add -A`; commit if anything
   staged; `git push -u origin HEAD`. Clean tree → skip commit but ensure pushed.
2. **`pr`** — reuse an existing open PR (`gh pr view`) or `gh pr create --base <default>`.
3. **`fix` (PR-stage), bounded ≤ `maxFixRounds`** — make the PR mergeable + green: resolve
   conflicts by merging base into the feature branch; fix failing required checks from their
   logs (delegate substantial fixes to a subagent), commit, push, re-evaluate. Exhaust the
   cap → STOP.
4. **`merge` — the approval gate (detected, never self-approve).** Read `reviewDecision`:
   `REVIEW_REQUIRED`/`CHANGES_REQUESTED` → STOP + hand off; else `gh pr merge --<method>
   --delete-branch`. A merge that still fails on a required approval → STOP + hand off (no
   `--admin`).
5. **`deploy`** — resolve workflow in this order: `deploy.workflow` override first; else
   auto-detect under `.github/workflows` by matching the workflow file basename or its `name:`
   against `deploy`/`release`/`publish`, **preferring an exact `deploy.yml`**. Dispatch via
   `workflow_dispatch` with `deploy.inputs` if supported, else watch the push-triggered
   base-branch run; `gh run watch` to completion. None found → report + skip to land.
6. **`deploy-fix` (deploy-stage), bounded ≤ `maxFixRounds`** — a failed deploy run can NOT be
   fixed by committing to the base branch (invariant). Cut `ptp/deploy-fix-<id>`, fix, run the
   commit→PR→merge mini-flow, re-dispatch, re-watch. Exhaust the cap → STOP.
7. **`land`** — invoke the `ptp-master` skill (clean-tree gate → `git switch <base>` → `git
   pull --ff-only`); report the final state.

## Approval-gate state machine (the core correctness invariant)

```
read gh pr view --json reviewDecision,mergeStateStatus
  reviewDecision ∈ {REVIEW_REQUIRED, CHANGES_REQUESTED}
        → STOP: print PR URL, instruct "a *different* collaborator must approve",
                 hand off to /ptp:deploy-pr-approved.  NEVER gh pr review --approve. NEVER --admin.
  reviewDecision ∈ {APPROVED, null/empty}
        → proceed to gh pr merge --<mergeMethod> --delete-branch
            merge fails citing required approval (gate slipped) → same STOP + handoff (no --admin)
            other merge failure → report
```

This is the behavioral correction over the original design: there is no configured
auto-approval path at all, so `gh pr review --approve` and `--admin` must appear **only** in
prohibitions ("never …") — never as an action — across the skill and both commands.

## Branch-safety wiring (the inverse of `/ptp:master`)

`ptp-branch-guard` is the single source of truth for "never write ptp work onto `master`."
`/ptp:deploy` is documented there as a *special case*, parallel to `/ptp:master` but
opposite-direction:

- `/ptp:master` does not run the guard because it *lands on* `master` (running the guard
  would cut a branch and defeat it).
- `/ptp:deploy` / `/ptp:deploy-pr-approved` do not run the guard either, but because they are
  **not read-only** (they commit/push/merge) and operate on the **already-cut feature
  branch**, *requiring* one — they refuse to run on `master`/`main`. Running the guard would
  be a pointless no-op (HEAD is already a feature branch) or harmful (on the base branch it
  would cut a throwaway branch rather than STOP as deploy intends).

The internal deploy-fix sub-flow *does* cut `ptp/deploy-fix-*` branches and merges them
through the PR mini-flow, so a fix is **never** committed to the base branch directly — the
never-commit-to-base invariant holds end to end.

## Configuration contract

Mirror `codex.mode` exactly: merged global+project JSON, every key optional, any missing
file/key/unknown value falls back to its default — ptp never fails to start over a config
typo. Keys: `mergeMethod` (`"squash"`), `maxFixRounds` (`3`), `workflow` (`null` → auto-
detect), `inputs` (`{}` → `workflow_dispatch` inputs). **No `autoApprove` key.**

## Version lockstep

`plugin.json` and `marketplace.json` must move together to `0.1.4`. The repo previously
shipped commit `13ff499` to fix a drift between them; the verification task re-greps both to
guard against regressing it.

## Testing / validation (no live deploy)

There is no safe sandbox PR/deploy to exercise. Validation is:
- structural/markdown review against ptp conventions (frontmatter, thin-wrapper, Hard rules);
- cross-reference consistency (branch-guard + ptp skill + README + both commands + skill all
  reference each other; **no** `autoApprove`/`--auto` anywhere; `gh pr review --approve` /
  `--admin` only in negative context);
- version lockstep between `plugin.json` and `marketplace.json`;
- a reasoning dry-run of the `gh`/`git` sequence — explicitly **not** an executed
  `gh pr create`/`merge`/`workflow run` against any real repo.
