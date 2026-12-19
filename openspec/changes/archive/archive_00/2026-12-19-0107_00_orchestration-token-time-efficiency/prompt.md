# Prompt

## Understanding

### Background

This request came at the end of a research conversation.

The research asked whether ptp should replace the superpowers and OpenSpec frameworks to save tokens and time.

The answer was no.

The two frameworks are about 4% of ptp's prompt text.  The cost sits in ptp's own orchestration: review rounds, what each spawned agent loads, the model and effort per step, and the volume of artifacts.

The full report is at `reports/Replacing superpowers and openspec in ptp.md` in the repo (untracked).

The research notes are under `research_notes/Replacing superpowers and openspec in ptp/`.

The research produced ten recommendations:

1. Don't replace either framework with another one.
2. Turn on per-step measurement first (Claude Code's `/usage` breaks usage down by skill, subagent and plugin). Pick three to five real changes as a fixed test set.
3. Run a four-arm comparison on that set: ptp as run today, ptp with `tdd-plugin=ptp`, ptp with shorter review loops and a small-change tier, and plain Claude Code with the same brief. Judge on cost per accepted change.
4. Drop superpowers: set `tdd-plugin` to `ptp` and disable the plugin for ptp work. If the comparison shows no quality loss, delete the optional branch from the roughly 15 files that carry it.
5. Shorten the review loops: one pass per reviewer, then a check limited to the fix. Keep the Claude plus Codex pairing.
6. Set effort explicitly on every spawned agent: low or medium for apply steps, escalating when tests fail. Leave review effort alone.
7. Load less into each spawned agent: split `ptp-run-at-model` and `ptp-review-loop` (about 16.5k tokens each), resume reviewers instead of respawning them, set the subagent cache TTL to one hour, and stop agents reading the oversized `stages/code.json`.
8. Fix how ptp is wired to OpenSpec: make the compact linter actually run, add one validation wrapper script, and add a small-change tier that skips spec deltas.
9. Upgrade OpenSpec from 1.13.0 to 2.x after a scratch-copy test.
10. Skip the rest (Agent OS v3, Spec Kit, Superspec, superpowers-bridge, RTK, Context Mode, Caveman).

The user's request, verbatim, was:

```
the above.
as for  5   │ Shorter review loops │ Existing key: review.maxIterations 5 → 2      │ ptp-review-loop: one pass, then a fix-only check - i want to keep the option to raise the number of itterations. so maxiIterations should become 5 -> 1 and this, and config to 1 . ALSO make ptp check latest openspec version and recommend update on first load in session.
```

### What it will do

Carry out the ptp-side parts of the recommendation list, with the user's two changes applied.

The user's two changes are a different default for the review loop and a new OpenSpec version check.

### In scope as ptp changes

- Review loops (recommendation 5), as the user corrected it:
  - The built-in default of `review.maxIterations` goes from 5 to 1 (not 2).
  - The key stays as it is (integer of 1 or more, no upper bound), so the user can still raise the number.
  - `ptp-review-loop` is refactored: one full review pass, fix what it confirmed, then a check limited to that fix instead of another full review.
  - The user's own config value goes from 5 to 1 (`C:\Users\maaya\.claude\ptp\config.json:8`).
  - The Claude plus Codex pairing stays.
- OpenSpec version check (the user's "ALSO"):
  - Once per session, ptp compares the installed OpenSpec CLI version with the latest published one.
  - If the installed version is behind, ptp prints a short recommendation to update, with the command.
  - It never updates anything itself and never blocks.
- Explicit effort per spawned agent (recommendation 6):
  - Every spawned agent gets an explicit effort.
  - A new config key sets the apply starting effort, with escalation on test failure.
  - Review effort is untouched.
  - Context: nothing in config controls apply today. Its target is read from line 1 of `effort.md` (`skills/ptp-run-at-model/SKILL.md:38`). The `models.*` keys cover only analyze, prompt, brainstorm, plan-review, apply-review and the scout (`README.md:82-87`).
  - The refactor touches `/ptp:effort`, the apply agent, the `ptp-full-apply` workflow and `ptp-run-at-model`.
- Load less per spawned agent (recommendation 7, ptp parts only):
  - Split `ptp-run-at-model` and `ptp-review-loop` into on-demand reference files.
  - Resume reviewers instead of respawning them.
  - Stop agents reading the oversized `stages/code.json`.
- OpenSpec wiring (recommendation 8):
  - Make the compact linter actually run.
  - Add one `openspec validate` wrapper script.
  - Add a small-change tier that skips spec deltas, with a new config key.
  - Context for the linter: it reads only the change's own `.openspec.yaml` (`scripts/ptp-compact-lint.js:434-446`). It skips a change that has none or says `spec-driven` (`scripts/ptp-compact-lint.js:460-479`).
  - The linter fix is one of two options: pass `--assume-contract=ptp-compact` at the three call sites (`commands/plan.md:145`, `commands/review-plan.md:93`, `commands/codex-review-plan.md:68`), or have `/ptp:plan` write `.openspec.yaml`.
  - Context for the wrapper: `openspec validate` appears 94 times in 35 files under commands, skills, agents and scripts.
  - The small-change tier needs support in plan, plan review, the artifact contract, the linter and archive.

### Not ptp changes

- Recommendations 1 and 10: decisions only, nothing to build.
- Recommendations 2 and 3: measurement with Claude Code's `/usage` and the four-arm comparison. The user runs both by hand.
- Recommendation 4: flipping `tdd-plugin` to `ptp` and disabling the plugin are edits to the user's own setup. Deleting the superpowers branch from about 15 files would be a ptp change, but the list gates it on the comparison result.
- Recommendation 7, cache TTL: a Claude Code setting.
- Recommendation 9: upgrading the installed OpenSpec (currently `@fission-ai/openspec@1.13.0`) is done by hand after the scratch-copy test. The new version check is what will prompt for it.

## Assumptions

Key assumptions:

- "The above" means "build the ptp-side recommendations", not "write up the report".
- What the number counts: `maxIterations` counts full rounds. One round is a review pass, a fix, and a fix-only check. At 1 there is one round. Raising it to N allows up to N rounds.
- Why the refactor and the 1 go together: today the loop converges only on a pass that finds nothing (`skills/ptp-review-loop/SKILL.md:561-566`). It stops when the iteration counter passes the cap (`skills/ptp-review-loop/SKILL.md:461`). So a cap of 1 with today's loop would end every run that fixed something as `ITERATION CAP REACHED`. The fix-only check is what lets a one-round run end as converged.
- No review-loop mode key: the optional "loop-until-clean mode" key is dropped. Raising `maxIterations` is the option the user asked to keep.
- "Config to 1" means both the plugin default and the user's global config file. The global file is outside the repo, so it is set with `/ptp:config` or a hand edit, not shipped in a PR. The project config (`E:/git/AlmogMaayan/ptp/.claude/ptp/config.json`) does not set the key.
- Reach of the change: it applies to all three loop kinds (code, artifact, brainstorm) and both reviewers. Each `-full` phase keeps its own cap.
- The default of 5 is restated in several places that would all change: `skills/ptp-review-loop/SKILL.md:72-88`, `skills/ptp-review-loop/SKILL.md:261`, `skills/ptp-review-loop/SKILL.md:802`, `README.md:54`, `README.md:77`, `commands/review-full.md:131`, `commands/review-plan-full.md:129`, `skills/ptp-review-brainstorm-full/SKILL.md:239`, `skills/ptp-config/SKILL.md:512`.
- "First load in session" means a `SessionStart` hook shipped by the plugin. This would be ptp's first hook: `.claude-plugin/plugin.json` declares none and there is no `hooks/` folder.
- Where "latest" comes from: the npm registry, for the package actually installed (`@fission-ai/openspec`). `README.md:13` says `npm install -g openspec`, which is a different name, so the README line would be corrected too.
- "Recommend" means report only. If the check cannot run (offline, no npm, OpenSpec not installed), it says nothing and does not fail the session.
- Several epics, not one: review loop, OpenSpec version check, effort per spawn, load less per spawn, OpenSpec wiring. Each one bumps the plugin and marketplace versions and the README, per the project rule.

Open questions the user never answered. Each one runs with the stated assumption:

1. Question: is the whole list in scope now, or only row 5 and the OpenSpec check? Assumption: all ptp-side items (5, 6, 7, 8 and the check) are in scope, as separate epics, with the review loop and the version check first.
2. Question: when `maxIterations` is raised, what repeats? Assumption: the whole round (review, fix, fix-only check) repeats, not extra fix-only checks.
3. Question: at 1, what happens when the fix-only check says the fix did not hold? Assumption: the run ends as `ITERATION CAP REACHED` and reports the remaining finding, with no extra fix attempt.
4. Question: should the version check fire at session start or on the first ptp command of the session? A `SessionStart` hook runs in every session where the plugin is enabled, including ones that never use ptp. Assumption: the session-start hook, printing only when an update exists.
5. Question: is deleting the superpowers branch (recommendation 4) part of this? Assumption: no. It waits for the comparison in recommendation 3.

## Source

Captured via /ptp:prompt-write on 2026-12-19.
