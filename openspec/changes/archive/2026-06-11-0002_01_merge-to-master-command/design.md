# Design — `/ptp:merge-to-master`

## Architecture

`/ptp:merge-to-master` adds **no new pipeline** — it reuses the `ptp-deploy` skill's existing `commit → pr → fix → merge → land` machinery and gates off the two deploy phases via a new, documented **`merge-only` mode** dial. This mirrors how the skill already drives `/ptp:deploy` and `/ptp:deploy-pr-approved` from one methodology via the **start phase** dial.

## The two dials in `ptp-deploy`

```
start phase ∈ { commit, merge }     # WHERE the pipeline begins (existing)
mode        ∈ { deploy, merge-only } # WHETHER deploy + deploy-fix run (new)
```

Pipeline phases (unchanged order):

```
commit → pr → fix → merge → deploy → deploy-fix → land
                              └── skipped when mode == merge-only ──┘
```

- `mode == deploy` (default): all phases run. Identical to today. Drives `/ptp:deploy` (start `commit`) and `/ptp:deploy-pr-approved` (start `merge`).
- `mode == merge-only`: after **merge** (step 6) succeeds, jump straight to **land** (step 9); `deploy` (step 7) and `deploy-fix` (step 8) are not executed. Drives `/ptp:merge-to-master` (start `commit`).

The mode is consulted at exactly one branch point in the skill — the transition out of the `merge` phase — so the default path is provably unaffected.

## Component interactions / data flow

```
/ptp:merge-to-master  (commands/merge-to-master.md, thin)
        │  invoke Skill: ptp-deploy  { startPhase: commit, mode: merge-only }
        ▼
ptp-deploy skill
  preconditions (gh auth, in repo, NOT on base branch)   ── shared, unchanged
  commit → push                                          ── shared, unchanged
  pr (create/reuse)                                      ── shared, unchanged
  fix (PR-stage, ≤ deploy.maxFixRounds)                  ── shared, unchanged
  merge (approval gate detected; never self-approve)     ── shared, unchanged
  ── mode gate ──> merge-only ? skip : run
  deploy / deploy-fix                                    ── SKIPPED in merge-only
        │
        ▼  invoke Skill: ptp-master
  land (git switch master; git pull --ff-only)           ── shared, unchanged
```

`ptp-master` is reused verbatim — it *is* the user's "switch to master on local and pull latest." No new switch/pull logic is added anywhere.

## Non-obvious wiring

- **Skip is strictly conditional.** The deploy/deploy-fix skip is gated on `mode == merge-only` only. In default `deploy` mode the skill must read byte-for-byte as before — this is the primary regression-safety invariant.
- **Approval gate is shared.** `merge-only` does **not** weaken the approval gate. On a required-but-unmet approval it STOPs exactly like `/ptp:deploy`, but instead of handing off to a `*-pr-approved` command it instructs the user to obtain a collaborator approval and **re-run `/ptp:merge-to-master`**. Re-running is idempotent: commit is skipped on a clean tree, the existing PR is reused, the gate now passes, and merge → land proceed.
- **Config reuse.** `deploy.mergeMethod` and `deploy.maxFixRounds` apply unchanged. `deploy.workflow` / `deploy.inputs` are never read in `merge-only` mode (no deploy phase), so a repo with deploy config set is unaffected.
- **Start-phase routing table** in `ptp-deploy` must be extended to a command→(start phase, mode) table so all three commands are documented in one place.

## Branch-guard placement

`skills/ptp-branch-guard/SKILL.md` enumerates the ship-from-feature-branch exceptions (`/ptp:deploy`, `/ptp:deploy-pr-approved`) that do **not** run the guard because they commit/push/merge on the already-cut branch and refuse to run on the base branch. `/ptp:merge-to-master` has the same posture and must be added to that list (and to the "Run the guard — write-capable" vs exception accounting) so the single source of truth stays accurate. It does **not** belong in the read-only list (it changes git state) nor the `/ptp:master` land-exception (it authors a merge, not just a switch).

## Spec delta shape

`openspec/specs/deploy/spec.md` delta (`specs/deploy/spec.md` under the change):

- **MODIFIED** `Terminal ship pipeline from a feature branch` — restated so the parenthetical listing the commands the `ptp-deploy` skill drives includes `/ptp:merge-to-master` (the "only path permitted to commit/push/merge" claim stays accurate because merge-to-master is that same skill path). Scenarios unchanged.
- **MODIFIED** `Refuses to run on the base branch` — restated to enumerate `/ptp:merge-to-master` alongside the two deploy commands.
- **ADDED** `Merge-to-master ship variant without the deploy action` — the merge-only pipeline, the deploy-phase skip by design, approval-required re-run, and landing on a clean master, with scenarios.

## Testing / verification strategy

This is a docs/skill change with no executable unit tests. Verification is:

1. `npx -y openspec validate 0002_01_merge-to-master-command --strict` passes.
2. **Command-flow trace** — read `commands/merge-to-master.md` and confirm it invokes `ptp-deploy` with start phase `commit` + `merge-only`, and STOPs on terminal state.
3. **Regression grep/read** — confirm `/ptp:deploy` and `/ptp:deploy-pr-approved` sections of `ptp-deploy` are unchanged except for the additive mode dial; the deploy-phase skip is gated on `merge-only`.
4. **Consistency** — `ptp-branch-guard` lists the new command; README lists it; spec delta matches the command/skill behavior.

## Rollback

Fully additive and reversible: delete `commands/merge-to-master.md`, remove the `merge-only` mode paragraph + gate from `ptp-deploy`, revert the branch-guard/spec/README edits. No data or state migration.
