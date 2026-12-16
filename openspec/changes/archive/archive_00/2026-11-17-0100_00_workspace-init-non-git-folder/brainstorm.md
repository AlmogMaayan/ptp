## Decision

When the entry resolution reports `no-git-root`, `/ptp:workspace-init` no longer refuses.

Gates 1–3 still run first and still write nothing. Once they pass, the spawned `haiku.low` run runs `git init` in the current directory, checks that a `.git` entry now exists there, and then runs the unchanged creation flow.

The resolver only needs a `.git` entry at or above the working directory (`scripts/ptp-resolve-workspace.js:79`, `:502-505`), so it does not change.

## Alternatives

- Outer session runs `git init` before spawning — rejected: the outer session would do write work, and every write of this command belongs to the pinned main run (`skills/ptp-run-at-model/SKILL.md:83-96`, `:132`). Nothing needs asking first, so nothing must stay outer.
- Ask the user to confirm `git init` — rejected: the command is non-interactive (`skills/ptp-workspace-init/SKILL.md:11`), the user asked for it to be handled without them, and deleting `.git` undoes it.
- Let the resolver accept a folder with no git root — rejected: `no-git-root` is a STOP for every ptp step (`skills/ptp-workspace/SKILL.md:51`, `:158`) and the branch guard and deploy need git, so the blast radius is the whole plugin.
- Keep the refusal and print `git init` as the remedy — rejected: the user still has to do it by hand, which is the complaint.
- `git init` plus an initial empty commit — rejected: ptp commits only in deploy, and a commit needs `user.name`/`user.email`, a second way to fail; the report names the first commit instead.
- Full bootstrap with a GitHub remote and `gh repo create` — rejected: not asked for, needs questions and network, and is hard to undo.

## Assumptions

- The pasted error is the gate 4 refusal — the error text was not available; gate 4 is the only `no-git-root` outcome (`skills/ptp-workspace-init/SKILL.md:88-91`).
- `git init` runs before `openspec init` — a failure then leaves no workspace that gate 3 would block on a re-run (`skills/ptp-workspace-init/SKILL.md:81-86`).
- A failed `git init`, or one leaving no `.git` entry, is `needs-human-action` with `git init` as the follow-up — this widens "exactly one case" (`skills/ptp-workspace-init/SKILL.md:144`) and its behavior test `one-needs-human-action` (`skills/ptp-workspace-init/behavior-tests.md:214`).
- The new workspace is always the git-root workspace on this path — `.git` and `openspec/` share one directory, so `isRoot` is true, the slug is empty, the `/ptp:config` target is Project (`skills/ptp-workspace-init/SKILL.md:184`), and no ancestor warning can occur (`scripts/ptp-resolve-workspace.js:502-505`).
- The report says a git repository was created, that deleting `.git` undoes it, and that a first commit must precede any write-capable ptp command.
- No commit, remote, `.gitignore` or branch is created, so HEAD is unborn. Checked on a fresh `git init`: `git rev-parse --abbrev-ref HEAD` exits 128 printing `HEAD`, so the guard would take its no-op path and write onto the base branch (`skills/ptp-branch-guard/SKILL.md:93-94`), and the prep's stash and base checkout fail (`workflows/ptp-branch-prep.js:80-81`). The first commit removes all three.
- Text to update: gate 4 and the "cannot fail" argument (`skills/ptp-workspace-init/SKILL.md:88`, `:158`); the exemption, which gains a fifth departure (`skills/ptp-workspace/SKILL.md:209-226`, test `init-four-departures` at `skills/ptp-workspace/behavior-tests.md:47`); the `no-git-root-refuses` and `gates-in-order` tests (`skills/ptp-workspace-init/behavior-tests.md:93`, `:146`); part (g) and the audit row (`skills/ptp-run-at-model/SKILL.md:132`, `:233`); `skills/ptp-branch-guard/SKILL.md:24`; `README.md:270` plus a changelog row; the spec at `openspec/specs/workspace-init/spec.md:53`, `:80`.
- Spec and code already disagree: the spec says three departures (`openspec/specs/workspace-init/spec.md:91`), the skill says four (`skills/ptp-workspace/SKILL.md:210`). The decision follows the skill.
- Version goes 0.31.0 to 0.32.0 in `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`.
- This epic is independent of epic 0099 (`ptp/workspace-init-git-bootstrap`) — its folder is not on disk now and that branch has no commits beyond master. It edits the same files, so a later merge may conflict.
