# Brainstorm — `/ptp:deploy` ship step

> **Source of truth for the design.** This brainstorm is transcribed from the approved
> design produced by an earlier `superpowers:brainstorming` session. The full approved
> design doc lives at `docs/plans/2026-06-09-ptp-deploy-design.md` (Status: *Approved —
> brainstorming complete; revised to drop autoApprove/--auto in favor of dynamic
> approval-gate detection*) and the task-by-task implementation plan (the
> `superpowers:writing-plans` output) at `docs/plans/2026-06-09-ptp-deploy.md`. This file
> captures the rationale + alternatives so the OpenSpec artifacts have a co-located
> brainstorm source as the ptp flow requires.

## Problem

ptp plans, applies, reviews, and archives a change — but stops short of git history. There
is no terminal "ship it" step that takes the work already on a feature branch and lands it
in production. The user has to leave ptp and hand-run commit/push/PR/merge/deploy.

## The chosen direction

Add a terminal **ship** step: a `ptp-deploy` skill holding all methodology, driven by two
thin command wrappers that differ only by a **start phase**:

- `/ptp:deploy` → start phase `commit` (the full pipeline: commit → push → PR → merge →
  delete branch → run deploy CI/CD → bounded autonomous fixes → return to clean `master`).
- `/ptp:deploy-pr-approved` → start phase `merge` (the continuation for when branch
  protection *required* an approval `/ptp:deploy` could not provide itself).

This is the **single deliberate, documented exception** to ptp's never-auto-commit /
never-auto-push invariant — the one step allowed to commit, push, and merge — mirroring how
`/ptp:master` is the documented exception to `ptp-branch-guard` (but the *inverse*
direction: deploy *requires* a feature branch and refuses `master`).

## The approval reality (why there is NO `autoApprove` knob)

GitHub **blocks a PR author from approving their own PR** — a hard rule with no setting,
admin toggle, or API override. So approval matters *only* as a merge gate, and only when
branch protection **requires** an approving review:

- **No required approval** (solo repos / no protection): the merge proceeds; `/ptp:deploy`
  runs straight to production.
- **A required, unmet approval**: the merge is blocked until a *different* identity
  approves. `/ptp:deploy` cannot satisfy that itself (it authored the PR), so it **STOPs at
  the PR** and hands off to `/ptp:deploy-pr-approved`.

Therefore the gate is **detected, not configured**: read the PR's `reviewDecision` and
behave accordingly. Never run `gh pr review --approve` (fails as author, pointless); never
`--admin`-bypass a required approval (a deliberate human checkpoint). The earlier
`deploy.autoApprove` key and `--auto` switch were **removed** — they modeled a choice
GitHub does not offer.

## Decisions (from brainstorming)

| Decision | Choice |
|----------|--------|
| Scope | General-purpose (any repo a consumer project runs ptp in). |
| PR approval | **Detected, not configured.** Never self-approve. Required-but-unmet → STOP after the PR, hand off to `/ptp:deploy-pr-approved`. Otherwise merge straight through. |
| Deploy trigger | Auto-detect a `deploy`/`release`/`publish` workflow in `.github/workflows`; dispatch via `workflow_dispatch` (with configured inputs) if supported, else watch the push-triggered base-branch run. |
| Merge method | Squash (configurable via `deploy.mergeMethod`). |
| Fix-loop bound | `maxFixRounds`, default **3** — PR-stage and deploy-stage loops bounded *independently*. |
| Deploy-failure fix | **New-PR mini-flow** on a `ptp/deploy-fix-*` branch (preserves never-commit-to-base). |
| Commit / PR message | Derived from the branch's openspec change(s) (Conventional Commit), diff-summary fallback. |
| Architecture | **Inline skill-driven** (like `/ptp:review-full`), NOT a `workflows/*.js` script. |

## Alternatives considered

1. **`autoApprove` config key / `--auto` switch** (original design) — *rejected.* It modeled
   a self-approval that GitHub structurally forbids; the merge-gate behavior is fully
   determined by the repo's branch protection, so detection is both simpler and correct.
2. **A `workflows/*.js` orchestration script** (like `ptp-full-run`) — *rejected.* The
   pipeline is strictly sequential, needs live file edits + `gh`/`git` calls + bounded retry
   loops, and gains nothing from workflow parallelism (and workflow scripts cannot do file
   I/O). Inline skill-driven matches `/ptp:review-full`.
3. **Commit deploy-failure fixes directly to the base branch** — *rejected.* It would break
   ptp's never-commit-to-base invariant. Fixes go through `ptp/deploy-fix-*` PR mini-flows.
4. **One mega-command with a flag instead of two commands** — *rejected.* Two thin wrappers
   sharing one skill via a start-phase keeps each command's intent legible and matches the
   existing wrapper-defers-to-skill house style.

## Why this is one coherent change (not split)

`/ptp:plan-multiple` inspected the request and chose **not** to split: both commands defer
to one `ptp-deploy` skill that must be authored whole (its merge/approval phases serve
both), `/ptp:deploy-pr-approved` is a ~40-line wrapper with no methodology of its own, the
version bump (0.1.4) is a single atomic release, and the cross-reference consistency check
spans every touched file — there is no clean independently-shippable sub-slice.

## Assumptions

- The approved design + plan docs are authoritative; this change transcribes them.
- No implementation has started (confirmed: zero active OpenSpec changes/specs).
- Validation is structural + cross-reference + version-lockstep only — **no live deploy** is
  exercised (there is no safe sandbox PR/deploy here).
