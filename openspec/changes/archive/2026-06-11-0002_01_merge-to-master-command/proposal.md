# Proposal — `/ptp:merge-to-master`

## Why

Many repos have no deploy/CI-CD action, yet still want the *first half* of `/ptp:deploy` — get the feature branch merged to `master` and the local clone synced — as a first-class, correctly-named command instead of leaning on `/ptp:deploy`'s graceful-degradation skip (which reads as "deploying" when nothing deploys).

## What Changes

- Add a new command **`/ptp:merge-to-master`**: the `/ptp:deploy` pipeline **minus** the `deploy` and `deploy-fix` phases — `commit → pr → fix → merge → land`.
- Add a documented **`merge-only` mode** dial to the shared `ptp-deploy` skill (orthogonal to its existing `start phase` dial); in `merge-only` mode a successful merge goes straight to `land`, skipping the two deploy phases.
- `/ptp:deploy` and `/ptp:deploy-pr-approved` behavior is **unchanged** (they run in the default `deploy` mode).
- Add `/ptp:merge-to-master` to the `ptp-branch-guard` skill's "ship from a feature branch" exception list (commits/pushes/merges; refuses to run on `master`/`main`; does **not** cut a branch).
- Update the `deploy` capability spec and the `README.md` command list.

## Context

`/ptp:deploy` is the terminal ship step. Its methodology lives entirely in `skills/ptp-deploy/SKILL.md`, which already drives **two** commands (`/ptp:deploy`, `/ptp:deploy-pr-approved`) by varying a single **start phase** dial (`commit` vs `merge`). The pipeline phases are `commit → pr → fix → merge → deploy → deploy-fix → land`, where `land` returns to a clean base branch via the `ptp-master` skill (`git switch master` + `git pull --ff-only`).

The user's request — "do `/ptp:deploy` without the deployment part, and switch to master + pull latest" — is the pipeline `commit → pr → fix → merge → land` with `deploy`/`deploy-fix` removed. The "switch to master + pull latest" half is already the `land` phase; no new git logic is needed (see `skills/ptp-master/SKILL.md`). The surface area is the command file (`commands/`), the shared skill (`skills/ptp-deploy/SKILL.md`), the branch-guard doc (`skills/ptp-branch-guard/SKILL.md`), the `deploy` spec (`openspec/specs/deploy/spec.md`), and `README.md`. Commands/skills are auto-discovered from `commands/` and `skills/` — no manifest enumeration, so no `.claude-plugin/*.json` edit is needed.

## Goals

- A `/ptp:merge-to-master` command runs `commit → pr → fix → merge → land` and **skips** `deploy` + `deploy-fix`, ending on a clean, up-to-date local `master`.
- The deploy-phase skip is a **documented, gated mode** in `ptp-deploy` (not an ad-hoc command instruction), so it is a real, testable contract.
- `/ptp:deploy` and `/ptp:deploy-pr-approved` are provably unchanged.
- `/ptp:merge-to-master` refuses to run on `master`/`main`, never self-approves, never `--admin`-bypasses, and bounds its PR-stage fix loop by `deploy.maxFixRounds`.

## Non-goals

- **No deploy action** is ever run by this command — by design, even on a repo that *has* a deploy workflow (distinct from `/ptp:deploy`'s graceful skip when none is detected).
- **No paired `*-pr-approved` command.** On an approval-required STOP, the user re-runs the idempotent `/ptp:merge-to-master` after a collaborator approves (commit skipped if clean, PR reused, gate now passes). See *Alternatives considered*.
- **No new config keys.** Reuses the existing `deploy` block (`mergeMethod`, `maxFixRounds`); `workflow`/`inputs` are simply not read in `merge-only` mode.
- **No rename** of the `ptp-deploy` skill.

## Alternatives considered

1. **Parameterize `ptp-deploy` with a `merge-only` mode (CHOSEN).** Low effort, maximal reuse (100% of `commit → pr → fix → merge → land` shared), additive/gated change keeps `/ptp:deploy` untouched, idiomatic for a skill already built to drive multiple commands. Blast radius (editing a shared skill) is mitigated by gating the skip strictly on the new mode.
2. **A dedicated `ptp-merge-to-master` skill that defers to `ptp-deploy`.** Rejected — a parallel skill inevitably restates routing/preconditions and **drifts**, violating ptp's "one methodology, one source of truth" (the exact reason `ptp-deploy` drives both deploy commands today).
3. **Command file alone tells `ptp-deploy` to "skip deploy", nothing documented in the skill.** Rejected — an undocumented, ad-hoc command instruction is not a testable skill contract; Option 1 is this done properly.

(Full rationale in `openspec/changes/0002_01_merge-to-master-command/brainstorm.md`.)

## Design

`ptp-deploy` gains a second independent dial alongside **start phase**:

| Command | start phase | mode |
|---------|-------------|------|
| `/ptp:deploy` | `commit` | `deploy` (default) |
| `/ptp:deploy-pr-approved` | `merge` | `deploy` (default) |
| **`/ptp:merge-to-master`** | **`commit`** | **`merge-only`** |

In `merge-only` mode, after a successful **merge** (step 6) the skill goes **straight to `land`** (step 9), skipping `deploy` (step 7) and `deploy-fix` (step 8). Everything up to and including merge — preconditions (`gh` auth, in a repo, not on base branch), commit/push, PR create/reuse, the bounded PR-stage fix loop, and the detected approval gate (never self-approve, never `--admin`) — is identical to `/ptp:deploy`. The `land` phase (`ptp-master`) is preserved verbatim and is exactly the user's "switch to master + pull latest."

Branch safety: like `/ptp:deploy`, `/ptp:merge-to-master` is not read-only and does **not** run `ptp-branch-guard` to cut a branch; it operates on the already-cut feature branch and refuses to run on `master`/`main`. It is added to the guard skill's ship-exception list as a third member.

The command file `commands/merge-to-master.md` is thin: it invokes the `ptp-deploy` skill with **start phase `commit`** and **mode `merge-only`**, and STOPs on the skill's terminal state (with re-run guidance on an approval-required STOP).

## Risks & edge cases

- **Regressing `/ptp:deploy` via the shared-skill edit** — mitigated by gating the deploy-phase skip strictly on `mode === merge-only`; default `deploy` mode is byte-for-byte unchanged. Review must confirm `/ptp:deploy`'s routing table and phase order read identically.
- **Approval required** — STOP at the gate exactly as `/ptp:deploy`; re-run guidance instead of a second command. Never self-approve, never `--admin`.
- **Clean tree / nothing to commit** — commit skipped, branch still ensured pushed (inherited).
- **Run on master/main** — refuse before any write (inherited precondition).
- **PR-stage fix budget exhausted** — STOP, never merge over red checks (inherited).
- **`land` divergence/offline** — `ptp-master` reports without creating a merge commit (inherited).

## Impact

- **Spec capability:** `deploy` (`openspec/specs/deploy/spec.md`) — two MODIFIED requirements (the terminal-ship-pipeline requirement now lists `/ptp:merge-to-master` among the commands the `ptp-deploy` skill drives; base-branch refusal now enumerates `/ptp:merge-to-master`) and one ADDED requirement (the merge-only ship variant).
- **Docs:** `README.md` command list gains `/ptp:merge-to-master`.
- **Backwards-compatibility:** N/A — pre-production; the change is additive and `/ptp:deploy`/`/ptp:deploy-pr-approved` are unchanged.
- **Discovery:** no manifest/version edit required (commands and skills are folder-auto-discovered).

## Success criteria

- `commands/merge-to-master.md` exists and invokes `ptp-deploy` with start phase `commit` + `merge-only` mode.
- `skills/ptp-deploy/SKILL.md` documents the `merge-only` mode, gates the `deploy`/`deploy-fix` phases on it, and maps the three commands to their dials; its `/ptp:deploy` and `/ptp:deploy-pr-approved` flows are unchanged.
- `skills/ptp-branch-guard/SKILL.md` lists `/ptp:merge-to-master` as a ship-from-feature-branch exception.
- `openspec/specs/deploy/spec.md` delta + `README.md` updated.
- `npx -y openspec validate 0002_01_merge-to-master-command --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0002_01_merge-to-master-command\brainstorm.md`
- Reference: `skills/ptp-deploy/SKILL.md`, `skills/ptp-master/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`, `openspec/specs/deploy/spec.md`, `commands/deploy.md`, `commands/master.md`.
