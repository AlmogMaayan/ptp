# Proposal — `/ptp:deploy` terminal ship step

## Why

ptp plans, applies, reviews, and archives a change but stops short of git history — there is
no terminal step that takes the reviewed work on a feature branch and lands it in
production. This adds that "ship it" step as the single, deliberately-documented exception to
ptp's never-auto-commit / never-auto-push invariant.

## What Changes

- Add a new skill `skills/ptp-deploy/SKILL.md` holding the entire ship pipeline methodology
  (config read → preconditions → commit → push → PR → bounded PR-stage fix loop → detected
  approval gate → squash-merge + delete branch → deploy-action detect/dispatch/watch →
  bounded deploy-stage fix loop via `ptp/deploy-fix-*` mini-flows → land on clean base via
  `ptp-master`).
- Add command `commands/deploy.md` (`/ptp:deploy`) — thin wrapper, start phase `commit`.
- Add command `commands/deploy-pr-approved.md` (`/ptp:deploy-pr-approved`) — thin wrapper,
  start phase `merge`, for the required-approval continuation.
- Add a `deploy` config block (`mergeMethod`, `maxFixRounds`, `workflow`, `inputs`) to the
  README Configuration section, with the same "missing/typo falls back to default" contract
  as `codex.mode`. **There is no `autoApprove` key.**
- Update `skills/ptp-branch-guard/SKILL.md` to document `/ptp:deploy` +
  `/ptp:deploy-pr-approved` as a deliberate ship-from-a-feature-branch special case (the
  inverse of the `/ptp:master` land-on-master exception).
- Update `skills/ptp/SKILL.md` to add the ship step to the flow and note that `/ptp:deploy`
  is the one documented commit/push/merge exception that still never commits to the base
  branch directly.
- Add a "Shipping" subsection to the README command catalog for both commands.
- Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.1.4` **in
  lockstep**.

## Context

ptp is a Claude Code plugin (prose skills + YAML-frontmatter command wrappers + JS
workflows) whose foundational invariant is that no command auto-commits, auto-pushes, or
writes onto `master` — enforced by `skills/ptp-branch-guard/SKILL.md` and reiterated in the
main `skills/ptp/SKILL.md` flow. The pipeline today ends at `/ptp:archive`; there is no
command that lands the work in production. Consumers must drop out of ptp to run
commit/push/PR/merge/deploy by hand.

The closest existing precedents are `/ptp:master` (the documented exception to
`ptp-branch-guard` — it *lands on* `master` and so deliberately does not cut a branch) and
`/ptp:review-full` (an inline, strictly-sequential skill-driven loop, not a workflow). This
change follows both: it is the *inverse* exception to `ptp-branch-guard` (it *requires* a
feature branch and refuses `master`) and it is inline skill-driven like `/ptp:review-full`.

## Goals

- A user on a feature branch can run `/ptp:deploy` and have the work committed (with an
  openspec-derived Conventional-Commit message), pushed, opened as a PR, merged (squash) to
  the base branch, the branch deleted, the project's deploy CI/CD run, and the session
  returned to a clean base branch — without leaving ptp.
- When branch protection **requires** an approving review that is not present, `/ptp:deploy`
  STOPs after opening the PR and hands off to `/ptp:deploy-pr-approved`, which resumes at the
  merge step once a *different* collaborator approves.
- Conflicts/failing checks (PR stage) and failed deploy runs (deploy stage) are fixed
  autonomously within a bounded retry budget (`maxFixRounds`, default 3, each loop capped
  independently); on exhaustion the command STOPs and reports.
- Behavior is tuned by an optional `deploy` config block that always falls back to defaults
  (never fails to start over a config typo).

## Non-goals

- **No self-approval and no admin-bypass.** The command never runs `gh pr review --approve`
  and never `--admin`-merges a required approval — those are structurally impossible / a
  deliberate human checkpoint.
- **No `autoApprove` config key and no `--auto` switch** — the approval gate is detected from
  the PR, not configured.
- **No live-deploy test harness.** Validation is structural/cross-reference/version-lockstep
  only; this change does not exercise a real PR/merge/deploy.
- Not a general CI orchestrator — it detects and runs *one* deploy/release/publish workflow
  and degrades gracefully when none exists.
- Does not change any other ptp command's never-auto-commit behavior.

## Alternatives considered

- **`autoApprove` config key + `--auto` switch** (the original design) — *rejected* because
  GitHub forbids a PR author approving their own PR, so the knob modeled a choice that does
  not exist; the merge-gate outcome is fully determined by branch protection, making dynamic
  detection both simpler and correct. (Reversibility: high — but it would bake in a wrong
  mental model; blast radius: config + skill prose.)
- **A `workflows/*.js` orchestration script** (like `ptp-full-run`) — *rejected* because the
  pipeline is strictly sequential, needs live file edits + `gh`/`git` calls + bounded retry
  loops, and workflow scripts cannot do file I/O; parallelism buys nothing here. Inline
  skill-driven (like `/ptp:review-full`) is the right shape. (Effort: higher for no benefit.)
- **Commit deploy-failure fixes directly to the base branch** — *rejected*; it violates the
  never-commit-to-base invariant. Fixes route through `ptp/deploy-fix-*` PR mini-flows.
- **One command with a mode flag** instead of two wrappers — *rejected*; two thin wrappers
  sharing one skill via a start-phase keeps intent legible and matches house style.

## Design

One `ptp-deploy` skill owns all methodology; two thin command wrappers defer to it and pass a
**start phase** (`/ptp:deploy` → `commit`; `/ptp:deploy-pr-approved` → `merge`). Pipeline
phases: `commit` → `pr` → `fix` (PR-stage) → `merge` → `deploy` → `deploy-fix` → `land`.

- **Config:** read+merge `~/.claude/ptp/config.json` then `<repo>/.claude/ptp/config.json`
  (same contract as `codex.mode`); extract `deploy` = `{ mergeMethod: "squash",
  maxFixRounds: 3, workflow: null, inputs: {} }`; any missing file/key/invalid value falls
  back to default.
- **Preconditions (abort before any write):** `gh` present + authenticated; inside a git
  repo; HEAD is a feature branch, **not** `master`/`main`.
- **Approval gate (detected):** read `gh pr view --json reviewDecision,mergeStateStatus`.
  `REVIEW_REQUIRED`/`CHANGES_REQUESTED` → STOP + hand off to `/ptp:deploy-pr-approved`;
  `APPROVED` or empty/null → merge. Never `gh pr review --approve`; never `--admin`.
- **Merge:** `gh pr merge <pr> --<mergeMethod> --delete-branch`.
- **Deploy:** resolve `deploy.workflow` override else auto-detect `deploy`/`release`/`publish`
  under `.github/workflows`; if `workflow_dispatch`, `gh workflow run` with `deploy.inputs`,
  else watch the push-triggered run; `gh run watch` to completion. None found → report + skip.
- **Two bounded fix loops** (PR-stage conflicts/checks; deploy-stage failures), each ≤
  `maxFixRounds`, independently capped, delegate substantial fixes to a subagent; STOP on
  exhaustion — never merge over red checks. Deploy-stage fixes go through `ptp/deploy-fix-*`
  branches + the PR mini-flow.
- **Land:** invoke the `ptp-master` skill (clean-tree gate → `git switch <base>` → `git pull
  --ff-only`).
- **Branch-guard special case:** documented in `ptp-branch-guard` — `/ptp:deploy` is NOT
  read-only and does NOT cut a branch for its own work; it operates on the already-cut
  feature branch and refuses `master` (the inverse of `/ptp:master`).

See `design.md` for the full phase-by-phase drill-down and `tasks.md` for the exact file
contents (transcribed from the approved plan).

## Risks & edge cases

- **Self-approval / admin-bypass leaking in** — the core correction of this revision. Mitigated
  by making `gh pr review --approve` and `--admin` appear **only** in negative ("never")
  context across the skill + commands, verified by grep in the verification task.
- **Version drift** between `plugin.json` and `marketplace.json` — the repo previously shipped
  a fix (commit `13ff499`) for exactly this. Mitigated by a lockstep bump + a grep check that
  both read `0.1.4`.
- **Dangling cross-references** — the skill, branch-guard doc, ptp flow, and README all
  reference the two commands and the skill; an inconsistent name (e.g.
  `ptp-deploy-pr-approved`) would break the single-source-of-truth model. Mitigated by the
  cross-reference consistency task.
- **No deploy workflow present** (e.g. a repo with no `.github/workflows`) — handled by
  graceful "no deploy action detected; skipping deploy" degradation, not an error.
- **Merge blocked by a required approval not caught at the gate** — re-checked at merge; STOP
  and hand off rather than retrying with `--admin`.
- **Unrelated uncommitted work** at deploy time — shipping the *entire* feature branch is the
  **intended** behavior: `git add -A` deliberately commits everything on the branch (the normal
  ptp state is a clean, reviewed feature branch holding only the change's work), and the commit
  *message* is derived from the openspec change(s) on the branch. This is an accepted design
  decision, not an unhandled gap — `/ptp:deploy` does **not** add a clean-tree precondition
  (that would defeat the commit phase, whose job is to commit the applied work). A user with
  unrelated local edits should commit/stash them elsewhere before shipping.

## Impact

- **Affected spec capability:** new capability `deploy` (`openspec/changes/0001_01_ptp-deploy-ship-step/specs/deploy/spec.md`) — there are no pre-existing specs in this repo, so this is a brand-new capability.
- **Backwards compatibility:** N/A — pure addition. Two new commands + one new skill; existing
  commands/skills are only *augmented* with cross-reference documentation. No existing
  behavior changes.
- **Docs / packaging:** README Configuration + command catalog updated; `plugin.json` +
  `marketplace.json` bumped to `0.1.4` in lockstep.
- **Telemetry / migration:** none.

## Success criteria

- `skills/ptp-deploy/SKILL.md`, `commands/deploy.md`, `commands/deploy-pr-approved.md` exist,
  non-empty, and follow house style (frontmatter, thin-wrapper-defers-to-skill, Hard rules).
- `grep -rn "autoApprove\|--auto" commands/ skills/ README.md` → **no matches anywhere**.
- `gh pr review --approve` and `--admin` appear **only** in negative ("never") context in the
  skill + commands.
- `ptp-branch-guard`, the main `ptp` skill, and README all reference the two new commands.
- `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` both read `"version":
  "0.1.4"`.
- `npx -y openspec validate 0001_01_ptp-deploy-ship-step --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0001_01_ptp-deploy-ship-step\brainstorm.md`
- Approved design doc: `E:\git\AlmogMaayan\ptp\docs\plans\2026-06-09-ptp-deploy-design.md`
- Implementation plan (writing-plans output): `E:\git\AlmogMaayan\ptp\docs\plans\2026-06-09-ptp-deploy.md`
