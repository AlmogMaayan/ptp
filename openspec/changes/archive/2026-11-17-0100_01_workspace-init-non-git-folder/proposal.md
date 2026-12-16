# 0100_01_workspace-init-non-git-folder

## Why

`/ptp:workspace-init` refuses in a folder that is not inside a git repository, so the user has to run `git init` by hand and then run the command again.  The command should make the folder a git repository itself and carry on.

## What Changes

- `skills/ptp-workspace-init/SKILL.md`: gate 4 is removed.  A `no-git-root` entry resolution now lets the run proceed.  A new step 0 runs `git init` in the current directory and checks that a `.git` entry now exists there.  It runs before `openspec init` and only on `no-git-root`.

- Step 0 creates no commit, remote, `.gitignore` or branch.  The new workspace is always the git-root workspace.

- A failed `git init`, or one that leaves no `.git` entry, is a second `needs-human-action` case, with `git init` as the follow-up.

- Gate 3's refusal also names `git init` when the entry resolution reported `no-git-root`.

- The report says a git repository was created, that deleting `.git` undoes it, and that a first commit must come before any write-capable ptp command.

- `skills/ptp-workspace/SKILL.md`: the command-scoped exemption gains a fifth departure, the `no-git-root` continue with its one `git init` call.  The resolver does not change, and every other step still STOPs on `no-git-root`.

- `skills/ptp-run-at-model/SKILL.md` (audit row and part (g)) and `skills/ptp-branch-guard/SKILL.md` (the exemption paragraph) name the new case.

- `README.md` command row, version `0.32.0` in both manifests, and a changelog row.

## Capabilities

### Modified Capabilities

- `workspace-init`: one new requirement for the git step.  Four requirements change: the gates, the exemption, the `needs-human-action` cases, and the guard exemption.

- `plugin-docs`: the README row and the `0.32.0` bump.

## Impact

- `scripts/ptp-resolve-workspace.js` is not edited.

- `scripts/check-prompt-budgets.js` must report no new violation.  Its 8 existing violations stay out of scope.

## Build state

GREEN
