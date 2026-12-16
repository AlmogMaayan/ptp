# Tasks — 0009_02_archive-and-deploy-command

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement task-by-task.
> These are markdown artifacts (no executable test suite); "verification" means contract review of the
> authored files against the spec delta plus an OpenSpec validation. The slice ADDs two files
> (`commands/archive-and-deploy.md`, `skills/ptp-archive-and-deploy/SKILL.md`) and EDITs one
> (`skills/ptp-change-selector/SKILL.md` §5). Depends on `0009_01_epic-all-selector` (the `epic:all`
> grammar form this command consumes).

## 1. Create the `ptp-archive-and-deploy` orchestration skill

- [x] 1.1 Create `skills/ptp-archive-and-deploy/SKILL.md` with frontmatter (`name`, `description`)
      mirroring `skills/ptp-full/SKILL.md`'s shape: a `## Purpose` stating it is the orchestration
      contract behind `/ptp:archive-and-deploy`, chaining two phases (archive each resolved change →
      archive-convergence gate → single deploy) and reusing the existing `/ptp:archive` flow and
      `ptp-deploy` skill as-is rather than restating their methodology.
- [x] 1.2 Add an `## Inputs` section: the selector, resolved via `ptp-change-selector` (`epic:all` |
      `epic:XXXX` | bare id | `story:NN` | empty). State that resolution uses the **resolved id(s)**,
      never the raw selector string (§3 output rule), and that empty defers to **archive's existing
      default / disambiguation** (no silent archive-all).
- [x] 1.3 Add an `## Outer preconditions (once, up front)` section: in the outer session before any
      spawn, STOP if HEAD is `master`/`main` (`git rev-parse --abbrev-ref HEAD` — nothing to deploy
      from the base branch), and STOP with `gh auth login` guidance if `gh` is not authenticated. A
      guaranteed abort never spawns a subagent. Note the branch guard does **not** run (documented `ptp-branch-guard` deploy
      exemption; defer the run/skip decision to `ptp-branch-guard`).
- [x] 1.4 Add a `## Phase A — archive (the /ptp:archive flow), per resolved change in story order`
      section: for each resolved change in `(epic, story)` ascending order, drive the existing
      `/ptp:archive` flow **unweakened** — the **outer session** performs the interactive review-clean
      and confirm-action confirmations (the subagent is non-interactive, per `ptp-run-at-model`), then
      one foreground `sonnet` subagent via `ptp-run-at-model` at `sonnet.medium` runs the
      non-interactive archive and re-enforces tasks-complete + validation as hard refusals. One
      blocking `ptp-run-at-model` invocation **per change in sequence** — never a parallel fan-out.
- [x] 1.5 Add an `## Archive-convergence gate` section: deploy runs **only if every** resolved change
      archived (`completed`). A change fails to converge in either of two ways, and **both** STOP the
      whole command **before** Phase B (no partial deploy): (a) the **outer** review-clean or
      confirm-action confirmation is **not given** — STOP before that change's archive subagent is even
      spawned; or (b) the archive subagent returns `refused`. The first such failure STOPs the command
      and the report names the blocking change and the gate/confirmation it failed. Reference
      `/ptp:full`'s plan-convergence gate as the precedent.
- [x] 1.6 Add a `## Phase B — deploy (the ptp-deploy flow), exactly once, only on convergence` section:
      after full convergence, deploy **exactly once** on the current feature branch (deploy operates on
      the branch, not per change), reusing `ptp-deploy` via `ptp-run-at-model` at `sonnet.medium`
      (start phase `commit`, mode `deploy`). State the deploy runs **inline at one nesting level**:
      because nesting is one level only, the wrapped `ptp-deploy` resolves its fix loops inline and
      never spawns a nested fix subagent (`ptp-run-at-model` nesting caveat). Relay terminal state
      verbatim in meaning: `completed` / `refused` /
      `needs-human-action` (with `/ptp:deploy-pr-approved`); never self-approve.
- [x] 1.7 Add a `## Terminal report` section (ship summary on deploy completion | blocking-change STOP
      if an archive refused **or** an outer review-clean/confirm-action confirmation was not given,
      naming the change and the gate/confirmation it failed | deploy `refused` relayed as a
      gate/precondition failure, **not** success | reason + PR URL + `/ptp:deploy-pr-approved` on
      deploy needs-human-action) and a
      `## Hard rules` section covering: branch-guard deploy exemption (refuses on `master`/`main`, does
      NOT cut a branch); archive gates reused unweakened; interactive confirmations stay outer; the
      archive-convergence gate (no partial deploy); deploy runs exactly once; deploy inline at one
      nesting level; never self-approve / never `--admin`-bypass.

## 2. Create the `/ptp:archive-and-deploy` thin command

- [x] 2.1 Create `commands/archive-and-deploy.md` with frontmatter `description` + `argument-hint`
      (`"<change-selector> — id, epic:all, epic:XXXX, story:NN, or epic:XXXX story:NN"`), mirroring
      `commands/full.md`'s thin shape.
- [x] 2.2 Add `## Inputs`: `$ARGUMENTS` resolved via `ptp-change-selector` as a **set-capable consumer**
      (Role B); state empty defers to archive's existing default (no silent archive-all).
- [x] 2.3 Add a `## Branch safety — special case` section mirroring `commands/deploy.md`: it operates on
      the current feature branch, **refuses on `master`/`main`**, and does **not** cut a branch
      (documented `ptp-branch-guard` deploy exemption) — reference the `ptp-branch-guard` skill as the
      single source of truth; do not restate it.
- [x] 2.4 Add `## Steps`: defer to the `ptp-archive-and-deploy` skill (two phases + the
      archive-convergence gate), then relay the terminal state verbatim in meaning and STOP — never
      report a refusal or needs-human-action as success. Do not restate the skill's methodology.
- [x] 2.5 Add `## Hard rules` consistent with the skill: archives each resolved change through the
      existing gates in story order; deploy runs exactly once and only if all archives succeeded;
      refuses on `master`/`main`; does not cut a branch; never self-approves a PR.

## 3. Register the command as a set-capable consumer (§5)

- [x] 3.1 In `skills/ptp-change-selector/SKILL.md` §5, add `archive-and-deploy` to the **Role B —
      Set-capable consumers** command list. Make no other change to §5 or any other section.

## 4. Verification (maps to proposal Success criteria)

- [x] 4.1 Confirm `commands/archive-and-deploy.md` is thin, defers to the `ptp-archive-and-deploy`
      skill, declares the selector input (Role B, consuming `epic:all`/`epic:XXXX`/bare id/`story:NN`),
      and carries the deploy-exemption branch-safety special case (refuses on `master`/`main`, does not
      cut a branch).
- [x] 4.2 Confirm `skills/ptp-archive-and-deploy/SKILL.md` specifies the two phases, the
      archive-convergence gate (deploy only if all archived; the first failure — either a declined
      outer review-clean/confirm-action confirmation or an archive-subagent `refused` — STOPs and names
      the blocker, no partial deploy), the single deploy at the end on the current branch, the
      outer-session interactive confirmations, the deploy inline/one-nesting-level caveat, the
      branch-guard exemption, and the never-self-approve posture — and reuses `/ptp:archive` and
      `ptp-deploy` rather than restating their methodology.
- [x] 4.3 Confirm `skills/ptp-change-selector/SKILL.md` §5 Role B list now includes
      `archive-and-deploy`.
- [x] 4.4 Run `npx -y openspec validate 0009_02_archive-and-deploy-command --strict` and confirm it
      passes.
