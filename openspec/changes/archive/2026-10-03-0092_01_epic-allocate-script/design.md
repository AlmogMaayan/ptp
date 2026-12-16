# Design: 0092_01_epic-allocate-script

## Interfaces

`node scripts/ptp-allocate-epic.js --workspace <root> [--seed]` and `node scripts/ptp-allocate-epic.js --self-test`.

- Exit 0: stdout is one line, the 4-digit epic number.  stderr is empty, except that the no-remote fallback writes exactly one line, `ptp-allocate-epic: no git remote; allocated from the local scan only`.  In `--seed` mode the line is the namespace's highest claim after the run, `0000` when there is none.
- Exit 1: a STOP.  stdout is empty and stderr holds one message.
- Exit 2: a usage error, including a missing `--workspace`.
- `<root>` is taken verbatim.  A root with no `openspec/` directory STOPs.

The module exports `allocate(options)` for the self-test.  Its options add `beforePush(ref)`, a test-only seam that the CLI cannot reach.

## Decisions

- The slug comes from `deriveSlug(relative, isRoot)`.  `relative` is the realpath of `<root>` taken relative to the realpath of `git rev-parse --show-toplevel`, with `/` separators.  `isRoot` is `relative === ""`, decided from the paths as `scripts/ptp-resolve-workspace.js:555-558` does.  Outside a git repository the script STOPs.
- The namespace is `refs/ptp/epics/` at the root and `refs/ptp/<slug>/epics/` elsewhere.  `ls-remote` gets the glob `<namespace>*`, and each returned ref must then match `^<namespace>(\d{4})$` exactly.
- The local scan is §4's: directory names under `openspec/changes/` (minus `archive`) as is, plus `archive/` and `epics_00/` names with a leading `YYYY-MM-DD-` stripped, and the `^\d{4}_` group kept.  Files are ignored and a missing directory adds nothing.
- `next = max(remote, local) + 1`.  A `next` above 9999 STOPs.
- The claim commit is `git commit-tree <empty tree> --no-gpg-sign -m <message>`.  The empty tree hash comes from `git mktree` with empty input, which also writes the object.  The author and committer are fixed (`ptp-allocate-epic <ptp-allocate-epic@invalid>`) through the `GIT_AUTHOR_*` and `GIT_COMMITTER_*` env vars.  The message is `ptp epic claim <ref>`, a blank line, then `branch: <git rev-parse --abbrev-ref HEAD, or "unknown">` and `nonce: <16 random hex chars>`.
- The push is `git push --porcelain --force-with-lease=<ref>: <remote> <sha>:<ref>`.  The result is the porcelain line whose destination is `<ref>`.  Its flag `*` is the only win.  Hooks are not skipped.
- A push that exits 128 or times out STOPs as unreachable, with no re-read.  Any other non-win re-runs `ls-remote`.  If `<ref>` is now listed, the race was lost.  A normal run then starts the next attempt from a fresh read, five attempts in total, then STOPs.  A `--seed` run treats a taken ref as done.  If `<ref>` is not listed, the script STOPs with git's own reason.
- `--seed` claims `localMax` itself only when `localMax > remoteMax` and `localMax > 0`.  Otherwise it claims nothing.  With no remote it STOPs.
- Remote choice: `origin` if `git remote` lists it, else the only remote.  Several remotes without `origin` STOP.  No remote returns the local `max + 1` and pushes nothing.

## Failure behavior

Every git spawn goes through one wrapper.  It adds `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never` to the env and ignores stdin.  The wrapper gives `ls-remote` and `push` a 60-second spawn timeout.

`classifyGitFailure(result)` names exit 128 and a timeout as unreachable.  Every STOP after the remote is chosen names `git remote get-url <remote>` (with `--push` for a push).  An unreachable STOP also suggests an SSH host alias whose key has write access.

## Self-test

Fixtures are temp bare repos plus clones, removed afterwards.  For its whole run, the self-test sets `GIT_CONFIG_NOSYSTEM=1` and points `GIT_CONFIG_GLOBAL` at an empty fixture file, so the user's own git config never leaks in.  It restores both after.

The wrapper records each spawn's env, so a case can assert the two variables.  Four concurrent claimants run as CLI child processes against one bare repo.  The self-test is async, and `main` awaits it.
