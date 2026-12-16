# Brainstorm — `/ptp:merge-to-master` (deploy without the deploy phase)

> Autonomous brainstorm (run from `/ptp:plan`). No clarifying questions were asked;
> assumptions are documented inline under **Assumptions**.

## Context / problem

`/ptp:deploy` is the terminal "ship it" step of the ptp pipeline. It runs, in order:

1. `commit` — derive a Conventional-Commit message from the branch's openspec change(s), `git add -A`, commit, push.
2. `pr` — open or reuse a PR.
3. `fix` (PR-stage) — bounded loop: resolve merge conflicts + fix failing required checks (≤ `deploy.maxFixRounds`).
4. `merge` — approval gate (detected, never self-approve), then `gh pr merge --<mergeMethod> --delete-branch`.
5. `deploy` — detect + dispatch + watch the project's deploy CI/CD workflow.
6. `deploy-fix` — bounded loop: on a failed deploy run, fix via a `ptp/deploy-fix-*` PR mini-flow and re-dispatch.
7. `land` — return to a clean base branch via the `ptp-master` skill (`git switch master` + `git pull --ff-only`).

Many repos (libraries, internal tooling, this very plugin repo) have **no deploy/CI-CD action** — for them the `deploy`/`deploy-fix` phases are pure no-ops (deploy already degrades gracefully and skips), but the user still wants the *first half* — get the branch merged to master and locally synced — as a first-class, named command. Today that means running `/ptp:deploy` and relying on graceful degradation, which is semantically wrong (you are not "deploying") and confusing.

The request: a `/ptp:merge-to-master` command that does **exactly** `/ptp:deploy` **minus** the `deploy` and `deploy-fix` phases, ending by switching to master locally and pulling latest — which is already the `land` phase (the `ptp-master` skill). So the new command is the pipeline `commit → pr → fix → merge → land`, skipping `deploy` + `deploy-fix`.

Surface area touched:
- `commands/deploy.md`, `commands/deploy-pr-approved.md`, `commands/master.md` — existing thin command files.
- `skills/ptp-deploy/SKILL.md` — the shared ship-pipeline methodology (already drives two commands via a **start phase** dial).
- `skills/ptp-master/SKILL.md` — the land utility (reused as-is).
- `skills/ptp-branch-guard/SKILL.md` — documents `/ptp:deploy` + `/ptp:deploy-pr-approved` as the "ship from a feature branch" guard exceptions.
- `openspec/specs/deploy/spec.md` — the `deploy` capability spec.
- `README.md` — the command list.

## Goal

Add `/ptp:merge-to-master`: identical to `/ptp:deploy` except it never runs a deploy action, ending on a clean, up-to-date local `master`. It must reuse the `ptp-deploy` methodology rather than fork it.

## Alternatives considered

### Option A — Parameterize the `ptp-deploy` skill with a "deploy-phase toggle" (CHOSEN)

The `ptp-deploy` skill already serves two commands by varying a single dial (**start phase**: `commit` vs `merge`). Add a second, orthogonal dial — a **merge-only mode** — that, when set, skips phases `deploy` (step 7) and `deploy-fix` (step 8) and goes straight from a successful `merge` to `land`. The new `commands/merge-to-master.md` invokes the same skill with start phase `commit` + merge-only mode on.

- **Effort:** low. One new command file (~thin), a documented new mode in one skill, spec + README + branch-guard doc updates. No new skill file.
- **Reuse:** maximal — 100% of `commit → pr → fix → merge → land` is shared; only the two deploy phases are gated off by one conditional.
- **Risk:** low. The change to `ptp-deploy` is additive (a documented mode flag); the default (`/ptp:deploy`) behavior is unchanged. The skill is already multi-command, so adding a third command is idiomatic, not a new pattern.
- **Reversibility:** trivial — the mode is a documented flag; removing the command + the gate reverts cleanly.
- **Blast radius:** the shared skill is edited, so `/ptp:deploy` must be re-read to confirm its behavior is untouched. Mitigated by making the deploy-phase skip *strictly conditional on the new mode*.

### Option B — Dedicated `ptp-merge-to-master` skill that defers to `ptp-deploy`'s documented phases

A new `skills/ptp-merge-to-master/SKILL.md` that re-states the `commit → pr → fix → merge → land` contract and points at `ptp-deploy` for the methodology.

- **Effort:** medium (a whole new skill file).
- **Reuse:** partial — inevitably restates routing/preconditions, which **drifts** from `ptp-deploy` over time (the exact failure mode ptp avoids by having `ptp-deploy` own one methodology for both deploy commands).
- **Rejected:** violates "one methodology, one source of truth." `ptp-deploy` is explicitly built to drive multiple commands; a parallel skill duplicates that machinery.

### Option C — No new skill; the command file alone tells `ptp-deploy` to "skip deploy"

`commands/merge-to-master.md` invokes `ptp-deploy` with an ad-hoc "skip the deploy phases" instruction, with nothing documented in the skill.

- **Rejected:** the mode would be an undocumented, ad-hoc command instruction rather than a real, testable skill contract. ptp's convention is that the *skill* owns behavior and the command file is thin. Option A is Option C done properly (the mode is a first-class, documented dial in the skill).

**Chosen: Option A.** It maximizes reuse, keeps one source of truth, and matches the skill's existing multi-command design.

## Design

### The new dial: "merge-only mode"

`ptp-deploy` gains a second independent dial alongside **start phase**:

| Dial | Values | Meaning |
|------|--------|---------|
| start phase | `commit` \| `merge` | where the pipeline begins (existing) |
| **mode** | `deploy` (default) \| **`merge-only`** | whether the `deploy` + `deploy-fix` phases run (new) |

Command → dial mapping:

| Command | start phase | mode |
|---------|-------------|------|
| `/ptp:deploy` | `commit` | `deploy` |
| `/ptp:deploy-pr-approved` | `merge` | `deploy` |
| **`/ptp:merge-to-master`** | **`commit`** | **`merge-only`** |

In `merge-only` mode, after a successful **merge** (step 6) the skill goes **straight to `land`** (step 9), skipping `deploy` (step 7) and `deploy-fix` (step 8). Everything before merge — preconditions, commit/push, PR create/reuse, the bounded PR-stage fix loop, the approval gate (detected, never self-approve, never `--admin`) — is **identical** to `/ptp:deploy`.

### "Switch to master + pull latest" == the `land` phase

The user's explicit ask — "switch to master on local and pull latest" — is exactly what `ptp-deploy`'s `land` phase already does by invoking the `ptp-master` skill (`git switch master` → `git pull --ff-only`). No new git logic is needed; the design just *preserves* `land` while removing the deploy phases between merge and land. This is called out so a reviewer does not add redundant switch/pull code.

### Approval-required handling (no second command)

Like `/ptp:deploy`, the approval gate can STOP when branch protection *requires* an approving review the author cannot provide. `/ptp:deploy` pairs with `/ptp:deploy-pr-approved` to resume at the `merge` phase. For `merge-to-master` we deliberately **do not** add a paired `*-pr-approved` command (see Assumptions): on an approval-required STOP, the user gets a *different* collaborator to approve, then **re-runs `/ptp:merge-to-master`** — which is idempotent (commit skipped if the tree is clean, the existing PR is reused, the approval gate now passes, merge + land proceed). This keeps the requested surface to exactly one new command. The alternative paired command can be added later if real friction emerges.

### Branch safety

`/ptp:merge-to-master` is, like `/ptp:deploy`, **not** read-only and does **not** run `ptp-branch-guard` to cut a branch: it operates on the already-cut feature branch and **refuses to run on `master`/`main`** (there is nothing to merge from the base branch). It must be added to the `ptp-branch-guard` skill's "ship from a feature branch" exception alongside `/ptp:deploy` and `/ptp:deploy-pr-approved`, so the single-source-of-truth list stays accurate.

### Config

Reuses the existing `deploy` config block: `mergeMethod` and `maxFixRounds` apply (commit/PR/merge/PR-fix). `workflow` and `inputs` are deploy-only and are simply never read in `merge-only` mode. No new config keys.

## Assumptions

1. **One command, not two.** The user asked for `/ptp:merge-to-master` (singular). Because the merge-only flow has no deploy phase, re-running the single command after an approval is idempotent and sufficient, so no `/ptp:merge-to-master-pr-approved` is created. Documented as a considered tradeoff.
2. **Spec home = the `deploy` capability.** `merge-to-master` is the same ship-family methodology (commit/push/merge from a feature branch) and is driven by the same `ptp-deploy` skill, so its requirement belongs in `openspec/specs/deploy/spec.md` rather than a new capability. A new capability would fragment one coherent methodology across two specs.
3. **`merge-only` skips, never errors on, deploy.** Even on a repo *with* a deploy workflow, `merge-to-master` intentionally does not run it (that is the whole point) — it is a skip-by-design, distinct from `/ptp:deploy`'s graceful-degradation skip when no workflow is detected.
4. **No rename of `ptp-deploy`.** The skill stays named `ptp-deploy` (the shared ship pipeline); its description is updated to note it also drives `/ptp:merge-to-master`.
5. **Commands/skills are auto-discovered** from `commands/` and `skills/`; the manifests (`.claude-plugin/*.json`) do not enumerate them, so "adding" the command is purely creating the file. No manifest edit (and no version bump) is required by this change for discovery.

## Risks & edge cases

- **Regressing `/ptp:deploy` while editing the shared skill.** Mitigation: the deploy-phase skip is *strictly gated* on `mode === merge-only`; default `deploy` mode behavior is byte-for-byte unchanged. The review must confirm `/ptp:deploy`'s start-phase routing table and phase order still read identically.
- **Clean tree / nothing to commit.** Same handling as `/ptp:deploy` — commit skipped, branch still ensured pushed before PR.
- **Approval required.** STOP at the gate exactly as `/ptp:deploy` does, with re-run guidance (see Design). Never self-approve, never `--admin`.
- **Run on master/main.** Refuse before any write (same precondition as `/ptp:deploy`).
- **PR-stage fix budget exhausted.** STOP and report; never merge over red checks. Same as `/ptp:deploy`.
- **`land` divergence/offline.** `ptp-master` already handles a non-fast-forwardable or offline pull by reporting without creating a merge commit; inherited unchanged.

## Success criteria

- A `commands/merge-to-master.md` exists; `/ptp:merge-to-master` runs `commit → pr → fix → merge → land`, skipping `deploy` + `deploy-fix`.
- The `ptp-deploy` skill documents the `merge-only` mode and gates the two deploy phases on it; `/ptp:deploy` and `/ptp:deploy-pr-approved` behavior is unchanged.
- `/ptp:merge-to-master` refuses to run on `master`/`main`, never self-approves, lands on a clean up-to-date `master`.
- `ptp-branch-guard` lists `/ptp:merge-to-master` as a feature-branch ship exception.
- The `deploy` spec has a requirement + scenarios for the merge-only command; README lists the command. `openspec validate 0002_01_merge-to-master-command --strict` passes.
