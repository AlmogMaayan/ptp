# Tasks — `0002_01_merge-to-master-command`

> For Claude: implement task-by-task. This is a docs/skill change — "tests" are
> `openspec validate`, command-flow tracing, and grep/read consistency checks, not unit tests.

## 1. Extend the `ptp-deploy` skill with the `merge-only` mode

- [x] 1.1 In `skills/ptp-deploy/SKILL.md`, update the **frontmatter `description`** to note the skill also drives `/ptp:merge-to-master` (the merge-only variant), alongside `/ptp:deploy` and `/ptp:deploy-pr-approved`.
- [x] 1.2 Add a short **"Mode dial"** subsection (near "The approval reality" / before "The pipeline") documenting the second, independent dial: `mode ∈ { deploy (default), merge-only }`, orthogonal to the existing `start phase` dial. State that `merge-only` skips the `deploy` and `deploy-fix` phases and, after a successful merge, proceeds directly to `land`.
- [x] 1.3 At the transition **out of the `merge` phase** (after step 6, before Phase `deploy`/step 7), add the **gate**: "If `mode == merge-only`, skip phases `deploy` (step 7) and `deploy-fix` (step 8) and go directly to phase `land` (step 9)." Keep the skip strictly conditional on `merge-only` so default `deploy` mode is byte-for-byte unchanged.
- [x] 1.4 Extend the **"Start-phase routing"** table into a command → (start phase, mode) table covering all three commands: `/ptp:deploy` = (`commit`, `deploy`), `/ptp:deploy-pr-approved` = (`merge`, `deploy`), `/ptp:merge-to-master` = (`commit`, `merge-only`).
- [x] 1.5 Add a **Hard rule**: in `merge-only` mode the deploy action is skipped by design (even when a deploy workflow exists) — distinct from the no-workflow graceful-degradation skip; everything up to and including merge + the final `land` is identical to `/ptp:deploy`.
- [x] 1.6 Verify (read-through) that the `/ptp:deploy` and `/ptp:deploy-pr-approved` descriptions, preconditions, phase order, and approval gate remain unchanged except for the additive mode material.

## 2. Add the `/ptp:merge-to-master` command file

- [x] 2.1 Create `commands/merge-to-master.md` with frontmatter (`description`, `argument-hint: "(no arguments — operates on the current feature branch; configure via deploy.* in .claude/ptp/config.json)"`), modeled on `commands/deploy.md`.
- [x] 2.2 Body: explain `/ptp:merge-to-master` = `/ptp:deploy` minus the deploy phase; **Branch safety — special case** paragraph (not read-only, does not run `ptp-branch-guard`, refuses to run on `master`/`main`); **Steps**: invoke the `ptp-deploy` skill with **start phase `commit`** and **mode `merge-only`**, then STOP on terminal state with re-run guidance on an approval-required STOP.
- [x] 2.3 **Hard rules** section mirroring `deploy.md`: commits/pushes/merges by design; squash + delete branch; never self-approves / never `--admin`; bounded PR-stage fix loop (`deploy.maxFixRounds`); **does not run a deploy action**; ends by invoking `ptp-master`; requires `gh` authenticated.

## 3. Update `ptp-branch-guard` exception list

- [x] 3.1 In `skills/ptp-branch-guard/SKILL.md`, add `/ptp:merge-to-master` to the "ship from a feature branch" exception (alongside `/ptp:deploy` and `/ptp:deploy-pr-approved`): not read-only, commits/pushes/merges on the already-cut branch, refuses to run on the base branch, does **not** run the guard to cut a branch. Keep the rationale wording consistent.

## 4. Spec delta

- [x] 4.1 Confirm `specs/deploy/spec.md` (in the change) contains: the MODIFIED `Terminal ship pipeline from a feature branch` requirement (parenthetical now lists `/ptp:merge-to-master` among the commands `ptp-deploy` drives), the MODIFIED `Refuses to run on the base branch` requirement (now enumerating `/ptp:merge-to-master`), and the ADDED `Merge-to-master ship variant without the deploy action` requirement with its scenarios. (Authored during planning — verify it matches the final command/skill behavior.)

## 5. README

- [x] 5.1 In `README.md`, under "Shipping — `/ptp:deploy`", add a `**/ptp:merge-to-master**` entry: same pipeline as `/ptp:deploy` but skips the deploy CI/CD action — commit → push → PR → squash-merge → delete branch → return to a clean `master`; refuses to run on `master`/`main`; never self-approves; requires `gh`.
- [x] 5.2 In the **Quick-reference card**, add `/ptp:merge-to-master` near the `/ptp:master` / shipping entries (e.g. "Merge to master without deploying → /ptp:merge-to-master").

## 6. Validate & verify

- [x] 6.1 Run `npx -y openspec validate 0002_01_merge-to-master-command --strict` and fix any errors without changing the agreed direction.
- [x] 6.2 Command-flow trace: `commands/merge-to-master.md` invokes `ptp-deploy` with start phase `commit` + `merge-only` and STOPs on terminal state.
- [x] 6.3 Regression check: re-read the `ptp-deploy` skill and confirm the deploy-phase skip is gated strictly on `merge-only` and `/ptp:deploy` / `/ptp:deploy-pr-approved` behavior is unchanged.
- [x] 6.4 Consistency: `ptp-branch-guard`, README, and the spec delta all name `/ptp:merge-to-master` and agree on its behavior. (Maps to `proposal.md` → Success criteria.)
