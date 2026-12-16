## 1. Workspace-init skill

- [x] 1.1 `skills/ptp-workspace-init/behavior-tests.md`: drop Gate 4 from `gates-in-order` and add forbids `no-gate-4`; replace `no-git-root-refuses` with `no-git-root-runs-git-init` (`git init` before step 1); add `gate3-names-git-init`, `git-root-report` (`.git` deletion undoes it; first commit); rename `one-needs-human-action` to `two-needs-human-action` (`Exactly two cases are`); verify: `node scripts/ptp-skill-behavior-tests.js` fails on those five ids.
- [x] 1.2 `skills/ptp-workspace-init/SKILL.md`: add **Step 0** before Step 1 — only on `no-git-root`, run `git init` at the current directory, then check a `.git` entry exists there; no commit, remote, `.gitignore` or branch; cite the exemption's fifth departure; verify: behavior tests pass `no-git-root-runs-git-init`. [prose-exempt: haiku.low workspace-init main run]
- [x] 1.3 Same file: delete Gate 4 (:88-91); gate 3's refusal also names `git init` on `no-git-root`; rename the proceed section to three resolutions and add `no-git-root`, which always yields the git-root workspace; list it in the entry resolution's preflight (:111); verify: behavior tests pass `no-gate-4`, `gates-in-order` and `gate3-names-git-init`. [prose-exempt: haiku.low workspace-init main run]
- [x] 1.4 Same file: "Exactly two cases are `needs-human-action`" (git step failure, follow-up `git init`, CLI not run; then CLI failure); :129 and :165 say two cases; :158: step 0 found or created the git root; report the three git facts only after step 0; verify: behavior tests pass `two-needs-human-action` and `git-root-report`. [prose-exempt: haiku.low workspace-init main run]

## 2. Cross-skill text

- [x] 2.1 `skills/ptp-workspace/behavior-tests.md:47`: rename `init-four-departures` to `init-five-departures` (`covers all five`); add `init-fifth-departure-git-init`; then `skills/ptp-workspace/SKILL.md:209-226`: "all five", append the `no-git-root` continue reaching one `git init` call, "these five departures"; :222 "no other OpenSpec CLI call", updating `init-fourth-departure-cli-cwd`; verify: behavior tests pass all three ids. [prose-exempt: ptp-workspace readers]
- [x] 2.2 `skills/ptp-run-at-model/SKILL.md`: the :132 `haiku` row's reason names `git init` (only on `no-git-root`) before `openspec init`; part (g) (:236-238) names the passed failure code as `no-workspace` or `no-git-root`; verify: `grep -c "no-git-root" skills/ptp-run-at-model/SKILL.md` prints at least 2. [prose-exempt: model-dispatch auditors]
- [x] 2.3 `skills/ptp-branch-guard/SKILL.md:24`: the written items include the `.git` repository step 0 creates; the root that does not exist is on `no-workspace` or `no-git-root`; verify: `grep -c "no-git-root" skills/ptp-branch-guard/SKILL.md` prints at least 1. [prose-exempt: ptp-branch-guard readers]

## 3. Release

- [x] 3.1 `README.md:270`: replace "or no git root is found" with: outside a git repository it runs `git init` first (no commit, remote or branch), and a first commit must come before any write-capable ptp command; verify: `grep -c "no git root is found" README.md` prints 0 and the row contains `git init`. [prose-exempt: README readers]
- [x] 3.2 `.claude-plugin/plugin.json:4` and `.claude-plugin/marketplace.json:11`: `0.31.0` to `0.32.0`; add a `**0.32.0**` changelog row above `0.31.0` (:378), tagged `0100_01`; verify: `node -e` asserts both versions equal `0.32.0`, and `grep -cF "**0.32.0**" README.md` prints 1. [prose-exempt: plugin installer and changelog readers]

## 4. Verification

- [x] 4.1 `npx -y openspec validate 0100_01_workspace-init-non-git-folder --strict` passes; `node scripts/ptp-test.js 0100_01_workspace-init-non-git-folder` fails only on the 8 pre-existing `prompt-budgets` violations; `git diff --quiet -- scripts/ptp-resolve-workspace.js` exits 0.
