# TLDR — 0055_01_merge-to-master-dirty-recovery

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** `/ptp:merge-to-master` stops refusing on `master`/`main` just because it is
`master`/`main` — it keeps today's hard STOP when the tree is genuinely clean, and when the tree is
dirty it cuts a feature branch via the existing `ptp-branch-prep` workflow, gates hard on that prep
succeeding, and then runs the unchanged merge-only pipeline.

## What changes

- **The outer session classifies the tree, not the branch.** `git status --porcelain
  --untracked-files=all` — the exact set `git add -A` would stage, so ignored-only dirt still counts as
  clean and still STOPs.
- **Clean base branch ⇒ today's STOP, verbatim** ("nothing to merge from the base branch"). No subagent,
  no workflow, no branch.
- **Dirty base branch ⇒ automatic recovery**: derive a branch name from the pending work → run
  `ptp-workflow-cache-heal` → `Workflow({ name: 'ptp:ptp-branch-prep', args: { branch, base,
  description } })` in the **outer session** (a subagent cannot launch a Workflow) → wait → gate →
  continue into the unchanged pipeline.
- **A four-condition gate is the safety story.** Continue only if the prep returned non-null, no `error`,
  `onBranch === true`, and not (`stashed === true` and `stashRestored !== true`). Anything else is a hard
  STOP — because the pipeline's next action is `git add -A` + `git commit`, which would otherwise commit
  onto `master` or ship stash-pop conflict markers into a PR.
- **`ptp-branch-prep` is reused as-is.** It already stashes with `-u` and pops the stash back onto the new
  branch. No flag, no new capability, no script change.
- **The branch-guard exception paragraph splits in two**: unconditional for `/ptp:deploy` and
  `/ptp:deploy-pr-approved`, conditional for `/ptp:merge-to-master`. A fourth branch-naming case is added
  for a no-argument command deriving from the dirty tree.
- **`ptp-deploy` is scoped by mode, not by command name** — `mode == deploy` stays byte-for-byte
  unchanged, so `/ptp:deploy`, `/ptp:deploy-pr-approved`, and `/ptp:archive-and-deploy` are untouched and
  keep refusing on the base branch unconditionally.

## Surface area

**Files**
- `commands/merge-to-master.md` — modified — step 1 becomes classify-then-recover-then-gate; the branch
  safety section, the hard rule, and the front-matter description are re-scoped to the clean case.
- `skills/ptp-branch-guard/SKILL.md` — modified — ship-exception paragraph split into unconditional vs.
  conditional; branch-naming case 4 added with its path-normalization rules.
- `skills/ptp-deploy/SKILL.md` — modified — precondition 3, the branch-safety section, and the
  "Never run on the base branch" hard rule gain a `merge-only` arm; the `deploy` arm is unchanged.
- `README.md` — modified — the `/ptp:merge-to-master` ship-table row stops importing the refusal via
  "Same as `/ptp:deploy`".
- `openspec/specs/deploy/spec.md` — modified (on archive) — three requirements re-scoped, seven
  scenarios added (four under "Refuses to run on the base branch", two under the merge-to-master ship
  variant, one under the deploy-trio run-at-model requirement).
- `workflows/ptp-branch-prep.js`, `skills/ptp-run-at-model/SKILL.md`,
  `openspec/specs/run-at-model/spec.md`, `skills/ptp-archive-and-deploy/SKILL.md` — deliberately
  **untouched**, asserted by a `git diff --quiet` verification task for the three tracked files plus a
  content-hash comparison for the gitignored `openspec/specs/run-at-model/spec.md`.

**Classes / components**
- None — this repository is a prompt/documentation plugin; no classes or components are added or changed.

**Methods / functions**
- None. `workflows/ptp-branch-prep.js` is reused exactly as written: its existing `git stash push -u`
  (step 1) and `git stash pop` (step 5) are the whole recovery, and its `PREP_SCHEMA` keys are consumed
  as-is.

**Models / data**
- None added. The change **consumes** the existing `ptp-branch-prep` return shape unchanged —
  `{ branch, onBranch, created, stashed, stashRestored, baseUpdated, notes }` with `branch`/`onBranch`
  required, plus the workflow's two off-schema `{ …, error }` forms — and defines no new file, config
  key, or persisted state.
