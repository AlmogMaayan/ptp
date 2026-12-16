# 0092_01 — epic allocation script

## Decision

Add `scripts/ptp-allocate-epic.js` as a standalone tool that nothing calls yet.  It follows the epic container's design (`openspec/changes/0092_00_epic-number-from-remote/brainstorm.md`) for refs, the claim push, retries and remotes.

It takes the resolved workspace root as `--workspace <path>` and prints the epic number as one bare `NNNN` line on stdout.  Every STOP exits non-zero with one message on stderr, so a producer can read the number with no parsing.

The slug comes from `deriveSlug` (`scripts/ptp-resolve-workspace.js:119`), which this slice adds to `module.exports` (`scripts/ptp-resolve-workspace.js:576-580`).  The git root comes from `git rev-parse --show-toplevel`, run in the workspace.

The test is an in-process `--self-test` over temp bare repos, the same shape as `scripts/ptp-resolve-roles.js:136`.  It joins `scripts/ptp-test.js` `buildSteps` (lines 62-100) like the `roles-resolver-self-test` step at line 83.

## Alternatives

- Spawn `scripts/ptp-resolve-workspace.js` for the slug — rejected: it re-runs the walk and override rules on a root the caller already resolved, and the slice scope asks for the export.
- CLI cases in `tests/cli/*.json` — rejected: a case cannot build bare repos or stage a lost race, while an in-process self-test can.
- JSON on stdout — rejected: a bare number is the smallest contract for the producers that slice `0092_02` wires in.

## Assumptions

- Five attempts in total, the container's reading ("five attempts at most") of "retries up to five times".
- A rejected push counts as a lost race only when a fresh `ls-remote` shows that exact ref.  Every other non-`*` result STOPs, including `=` and a pre-push hook refusal.  Hooks are not skipped, matching the repo's never-skip-hooks rule.
- `--seed` with no remote STOPs, since there is nothing to seed.  With no local epic it claims nothing and exits 0.
- Claim commits use a fixed author and committer through the git env vars, and `--no-gpg-sign`.  So a clone with no `user.email` or with forced signing can still claim.  The empty tree is written by `git mktree` on empty input.
- Network git calls get a spawn timeout, because `GIT_TERMINAL_PROMPT=0` does not stop an SSH passphrase prompt.  A timeout STOPs like exit 128.
- The README test-suite paragraph (`README.md:313-315`) gains the new step here.  The version bump and changelog row belong to `0092_02`.
