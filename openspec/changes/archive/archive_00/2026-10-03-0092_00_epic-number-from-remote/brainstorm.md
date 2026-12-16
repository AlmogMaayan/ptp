# 0092 — next epic number from the git remote

## Decision

Add `scripts/ptp-allocate-epic.js` and make `skills/ptp-change-selector/SKILL.md` §4 (lines 170-191) run it in place of the local-only scan, so all seven producers get it.

The script reads the highest claim under `refs/ptp/[<slug>/]epics/NNNN` on `origin` with `git ls-remote`, takes the max against the local §4 scan (`openspec/changes/`, `archive/`, `epics_00/`), and reserves `max + 1` by pushing a fresh `git commit-tree` commit over the empty tree to that ref with `--force-with-lease=<ref>:`.

A `[new reference]` push wins.  A rejected push re-reads the remote: if the ref is now taken the race was lost and it retries, five attempts at most; any other rejection STOPs.  Every git call runs with `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, so a missing credential, a refused login or an unreachable host exits 128 and STOPs, naming the remote URL and suggesting an SSH host alias.  The remote is `origin`, else the repository's only remote; several remotes without `origin` STOP, and no remote falls back to today's local scan.

This is the only direction that spans branches, worktrees and separate clones with no account choice: the remote URL already picks the identity, so the single-identity rule at `skills/ptp-github-projects-gh/SKILL.md:347-350` is untouched.

## Alternatives

- Counter file in the shared git dir (`$GIT_COMMON_DIR/ptp/`) — rejected: linked worktrees share it, but a second clone or another machine does not, so parallel branches still collide.
- `gh` API object as the counter — rejected: each call needs an active `gh` account, which conflicts with the single-identity rule and fails on non-GitHub remotes.
- Tags `refs/tags/ptp-epic-NNNN` — rejected: the default refspec fetches tags into every clone and GitHub lists them; `refs/ptp/*` is never fetched by default and stays invisible.
- Un-ignore `openspec/` so the branch carries the folder — rejected: a branch reaches the remote only at deploy, so two local branches still collide, and it reverses a deliberate gitignore.

## Assumptions

- The claim push keeps ptp's never-push posture intact (`skills/ptp-writing-plans/SKILL.md:79`, `workflows/ptp-branch-prep.js:87`, `skills/ptp-branch-guard/SKILL.md:145`): those rules guard the user's branch commits, while the claim commit sits on the empty tree (`4b825dc…`), so it uploads no file content, moves no branch, and lives only under a non-branch ref.  §4 and the spec record it as the one push outside `ptp-deploy`.
- The claim message carries the branch name plus a random nonce, and only a porcelain `*` (new reference) result counts as a win, because the same commit pushed twice reports `[up to date]` exit 0.
- Counters stay per-workspace: the slug segment, from `deriveSlug` in `scripts/ptp-resolve-workspace.js:119`, keeps workspaces apart.  Lines 188-191 now say one workspace's number is unique across its branches, worktrees and clones, while two workspaces may still share a number.
- Refs are matched exactly — `^refs/ptp/epics/\d{4}$` at the root, `^refs/ptp/<slug>/epics/\d{4}$` elsewhere — so no workspace reads another's namespace.  Two paths that slug alike (`skills/ptp-workspace/SKILL.md:80-83`) share one counter, which only skips numbers.
- `openspec/` is gitignored (`.gitignore:24`), so a clone with no local history under-allocates until a claim exists; each workspace seeds once from the clone holding its `openspec/` history with `--seed`, which claims that clone's local max itself (no `+1`) when the remote holds nothing higher.  For ptp the apply step runs it from this clone.
- Spec owner: `openspec/specs/change-selector/spec.md:213-226`; the "this is intended" sentence at 224-226 is replaced, not appended.
- The check script joins `scripts/ptp-test.js` `buildSteps` (lines 62-100) and uses local bare repos only.
- The bump is minor, 0.25.1 → 0.26.0, as a new script and a changed allocation rule.
