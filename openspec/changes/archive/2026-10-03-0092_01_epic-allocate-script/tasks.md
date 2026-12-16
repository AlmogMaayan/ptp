## 1. Slug export

- [x] 1.1 `scripts/ptp-resolve-workspace.js` (epic-allocation): add `deriveSlug` to `module.exports` at lines 576-580, nothing else; verify: a `node -e` require asserts `deriveSlug("products/foo", false) === "products-foo"` and `deriveSlug("", true) === ""`, and `node scripts/ptp-resolve-workspace.js --self-test` exits 0.

## 2. Allocation script

Write each group's self-test cases first and watch them fail, then implement per `design.md`.

- [x] 2.1 Create `scripts/ptp-allocate-epic.js`: header, CLI, exit codes, the git spawn wrapper, `classifyGitFailure`, and the async `--self-test` harness with bare-repo fixtures under isolated git config; verify: no arguments exits 2, a `--workspace` with no `openspec/` exits 1, and `node scripts/ptp-allocate-epic.js --self-test` exits 0.
- [x] 2.2 Read side: cases for the date-stripped `archive/` and `epics_00/` scan, ignored files, a missing `epics_00/`, ignored near-miss and other-namespace refs, a nested slug equal to `scripts/ptp-resolve-workspace.js` output, no remote (stdout the local `max + 1`, stderr exactly the fallback notice), a lone non-`origin` remote, and two remotes without `origin`; verify: `--self-test` passes them.
- [x] 2.3 Claim push: cases for claiming `0006` over local `0005`, the next run claiming `0007`, an empty-tree commit whose message has `branch:` and `nonce:`, a clone with `commit.gpgsign=true` and no identity still claiming, and a `=` porcelain line parsed as no win; verify: `--self-test` passes them.
- [x] 2.4 Retry and STOP: a `beforePush` seam taking the ref once (claims the next number) and always (STOPs after five attempts), a refusing `pre-receive` hook (STOP naming the URL, no retry), a missing remote path (STOP naming the URL and an SSH host alias), and four concurrent CLI claimants (distinct numbers); verify: `--self-test` passes them.
- [x] 2.5 `--seed`: cases for an empty remote with local `0091` (claims `0091`, then a normal run prints `0092`), a remote holding `0095` (no ref, prints `0095`), no local epic (no ref), and no remote (STOP); verify: `--self-test` passes them.
- [x] 2.6 Non-interactive env: a case asserting every recorded spawn carried `GIT_TERMINAL_PROMPT=0` and `GCM_INTERACTIVE=never`, and `classifyGitFailure` cases naming exit 128 and an `ETIMEDOUT` error unreachable; verify: `--self-test` passes them.

## 3. Suite wiring

- [x] 3.1 `scripts/ptp-test.js`: add step `allocate-epic-self-test` (`node scripts/ptp-allocate-epic.js --self-test`) after `roles-resolver-self-test` in `buildSteps`, the `printUsage` run order, `printList` and the header list; verify: `node scripts/ptp-test.js --list` prints it between `roles-resolver-self-test` and `apply-role-tests`.
- [x] 3.2 `README.md:313-315`: name the epic-allocation self-test among the suite's steps, with no version or changelog edit; verify: `grep -c "epic-allocation self-test" README.md` prints 1.

## 4. Verification

- [x] 4.1 Run `npx -y openspec validate 0092_01_epic-allocate-script --strict` and `node scripts/ptp-test.js 0092_01_epic-allocate-script`; verify: validation passes, every step passes except the pre-existing `prompt-budgets` violations, `grep -rn "ptp-allocate-epic" skills commands workflows agents` prints nothing, and `git status --porcelain` lists only the four planned paths.
