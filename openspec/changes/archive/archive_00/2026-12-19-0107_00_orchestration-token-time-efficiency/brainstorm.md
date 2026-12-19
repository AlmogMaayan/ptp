<!-- budget-exception: this epic capsule settles the slicing, the order and the risky choices for five workstreams, and the planner needs each part -->

## Decision

Epic 0107 builds only the review-loop change and the OpenSpec version check, as the three slices below.

The other three workstreams become follow-up epics, each planned after the one before it ships.  They all rewrite `skills/ptp-review-loop/SKILL.md` and `skills/ptp-run-at-model/SKILL.md`, and `/ptp:full` plans every slice of an epic before it applies any (`skills/ptp-full/SKILL.md:114`).

Slices of 0107, in order:

1. **Fix check.**  `review.maxIterations` keeps counting full review passes.  On the last allowed pass, after the fix and the verify step, the reviewer that raised the findings checks only the fixed findings against the fix diff.  All resolved, with verify green or `N/A`, ends in `DONE`.  Anything else ends in `ITERATION CAP REACHED` with the unresolved findings open.  Earlier passes loop as they do today (`skills/ptp-review-loop/SKILL.md:668-670`).  The new step lives in a new `references/` file, because the skill body is at about 9,400 of its 10,000 words (`scripts/check-prompt-budgets.js:31`).  At the default of 5 this only changes how pass 5 ends.  It alone modifies the requirement at `openspec/specs/review-loop/spec.md:205`, so it also rewords the texts that read the cap as a sign the change is too large (`skills/ptp-review-loop/SKILL.md:735-737`, `:749-751`, `:765`, `:802`): after a single pass that reading is wrong.  It also modifies the requirement at `openspec/specs/review-loop/spec.md:8` (cap sentence `:20-22`, scenario `:57-62`), which rules out `DONE` after a passed check.
2. **Default 1.**  Needs slice 1.  Without the check, a cap of 1 ends every run that fixed something in `ITERATION CAP REACHED` (`skills/ptp-review-loop/SKILL.md:461`, `:561-566`), and that state stops `/ptp:full` and the apply workflow (`skills/ptp-full/SKILL.md:114`, `workflows/ptp-full-apply.js:382-385`).  The slice changes the default at `skills/ptp-review-loop/SKILL.md:72-88`, `:261`, `:802`, `README.md:54`, `:77`, `commands/review-full.md:131`, `commands/review-plan-full.md:129`, `skills/ptp-review-brainstorm-full/SKILL.md:51`, `:239`, `skills/ptp-config/SKILL.md:65`, `:512`, `openspec/specs/review-loop/spec.md:8`, `:1639`, `openspec/specs/run-at-model/spec.md:289` and `openspec/specs/config/spec.md:216`.  Its delta for `openspec/specs/review-loop/spec.md:8` is archived second and replaces the whole requirement, so it also carries slice 1's change.
3. **OpenSpec version check.**  Needs neither slice above.  A `SessionStart` hook in a new `hooks/hooks.json` (matcher `startup`) runs a new Node script that compares `openspec --version` with the latest `@fission-ai/openspec` on the npm registry.  It reports one line with the update command only when the installed version is behind.  On any failure it reports nothing and exits 0, under a short timeout.  The slice also corrects the package name at `README.md:13`.

Every slice bumps the minor version in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` and adds a README changelog row, as 0106 did (`README.md:395-398`).  Slices can be planned at the same time, so each version task says "the next minor above the value on disk".

Follow-up epics, in order:

1. **Load less per spawn.**  Split both skills into on-demand reference files, resume reviewers across repeated calls (`prompt.md:65`) and stop whole-file reads of `stages/code.json`.  It goes first because the next epic adds text to `skills/ptp-run-at-model/SKILL.md`, which is at about 9,200 words.
2. **Effort per spawn.**
3. **OpenSpec wiring.**

## Alternatives

- One epic holding all five workstreams — rejected for the reason in the Decision, and because the epic would ship as one squash PR, as 0106 did (#110), so no workstream could be measured or reverted alone.
- One epic per workstream, the version check included — rejected: the check is one hook and one script, it shares no skill file with the loop slices, and a full epic run would cost more than the change.
- Every pass ends with a fix check, and a passed check always ends the loop (the reading at `prompt.md:89` and `:103`) — rejected: raising `review.maxIterations` would then add a pass only after a failed check, so the option the user asked to keep would do almost nothing.  No config value would bring back today's loop for the comparison run.  Both readings behave the same at 1.
- Let the verify step alone decide the last pass — rejected: `kind=brainstorm` has no verify (`skills/ptp-review-loop/SKILL.md:634`), and `openspec validate` cannot tell whether a finding was resolved.
- Run the version check on the first ptp command of a session — rejected: there is no single entry point.  The `full` family does not go through `ptp-run-at-model` (`skills/ptp-run-at-model/SKILL.md:55-56`), so every command would carry the check and a session marker.

## Assumptions

- Scope: `prompt.md:98` and `:102` already say "several epics", with the review loop and the version check first.
- Fix check scope: one verdict per fixed finding, plus any defect inside the fix's own hunks.  Each unresolved verdict and each new defect counts only after steps (c) to (e) (`skills/ptp-review-loop/SKILL.md:491-559`).  A finding that could not be fixed (`:619`) and a failed verify (`:635`) both count as unresolved.  A failed check removes the key from `fixed_candidates`, as a later pass does today (`:623-626`).  The check is not a review cycle in `reviewTally`.
- Who checks: for `reviewer=ptp` the loop runner is the reviewer, so the check runs in session.  For `reviewer=codex` it is a second read-only `codex exec` call.  Its payload is the confirmed findings and the fix diff, not the required set of `skills/ptp-review-loop/SKILL.md:481-487`.  The fix diff is the fix's own before and after text, not `git diff`: the change is uncommitted and can be untracked.
- More stops at 1: one failed fix check stops `/ptp:full`.  Raising the key is the user's lever.
- The user's global file sets `"maxIterations": 5` (`C:\Users\maaya\.claude\ptp\config.json:8`), which beats any default.  The file is outside the repo, so no task edits it.  Slice 2's report tells the user to set it to 1 after installing the release that carries slice 1.
- Hook layout: a plugin hook lives in `hooks/hooks.json` and uses `${CLAUDE_PLUGIN_ROOT}`, as the installed Superpowers plugin does (`~/.claude/plugins/cache/claude-plugins-official/superpowers/7.0.2/hooks/hooks.json`).  ptp has no hook today: no `hooks` key in `.claude-plugin/plugin.json`, no `hooks/` folder.
- Not verified here: how a `SessionStart` hook line reaches the user and not only the model.  The plan must check the Claude Code hook docs first.
- The hook runs in every session where the plugin is on, so it skips the registry call when the walk of `skills/ptp-workspace/SKILL.md:33-38` (`findWorkspaceRoot` in `scripts/ptp-resolve-workspace.js`) finds no workspace root.
- Package name, measured today: `openspec --version` prints 1.13.0, `npm view @fission-ai/openspec version` prints 2.4.1, and `npm view openspec version` prints 0.0.0.
- For the wiring epic, measured on 1.13.0 in a scratch workspace: a change with no delta fails `validate --strict`, and passes with `skip_specs: true` in its `.openspec.yaml`.  So one `.openspec.yaml` writer in `/ptp:plan` can serve both the linter gate (`scripts/ptp-compact-lint.js:457-462`) and the small-change tier, with no OpenSpec upgrade.
- For the load-less epic: 228 KB of the 252 KB `stages/code.json` in archived change `0106_04` is the `fingerprint.footprint.codeUntracked` list, 2,590 paths.  The skip check needs that list (`skills/ptp-review-loop/references/code-marker-fingerprint.md:129`), so the fix belongs in the readers.
- For the effort epic: `skills/ptp-run-at-model/SKILL.md:542-543` says the Agent tool has no effort knob, but the Agent tool in this session takes an `effort` parameter.
- Slice 2 leaves two "5" sites alone: `skills/ptp-backlog-run/SKILL.md:98` (the `count:` default) and `scripts/ptp-resolve-workspace.js:425` (a test argument to a generic resolver).
