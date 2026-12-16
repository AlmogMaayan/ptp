# Brainstorm — 0067_06_stale-text-and-version-bump

## Decision

Ship epic 0067 ("Make `roles.main=codex` work end to end") as its final slice: bump the plugin
from `0.7.2` to `0.8.0` in both manifests (`.claude-plugin/plugin.json` `.version` and
`.claude-plugin/marketplace.json` `.plugins[0].version`, in lockstep), add **one** new
top-of-table row to the README `## Changelog` summarizing all five prior slices, and clean up two
now-false claims left in `skills/ptp-agent-roles/SKILL.md` plus the two role-assuming README review
rows. `0.8.0` (minor) is correct: the epic is additive and backward-compatible — every prior
slice's proposal states that at the default `roles.main=claude` its flow stays **byte-identical**
(`0067_01`–`0067_05` proposals, `## What Changes` / `## Build state GREEN`), so a new working
direction is a feature, not a compatibility break.

The two stale-text removals are real corrections, not cosmetic: `skills/ptp-agent-roles/SKILL.md:20`
still says "This slice (0027_01) only defines the contract… No orchestrator, reviewer, implementer,
or apply/effort file references or consumes this skill yet," and `:127` still says "This slice
modifies no orchestrator, reviewer, implementer, `ptp-run-at-model`, `ptp-codex-mode`, or
apply/effort file — it is deliberately inert at the default value." Slices `0067_01`
(`agents/ptp-apply.md`) and `0067_03`/`0067_05` (`skills/ptp-review-loop`, the review commands) wired
real consumers, so both sentences are now false. `README.md:194` and `:206` say the two `-full`
loops run "the main agent to convergence, then Codex to convergence," which assumes `main=claude`;
`0067_02`/`0067_03` generalized both phases to the resolved role pair, so the reviewer phase is "the
resolved reviewer," not always Codex.

## Alternatives

- **One combined changelog row vs. one row per slice.** Chosen: one combined row. Repo convention is
  one row per shipped version (epics 0057/0060/0062/0063/0064/0065/0066 each landed as a single row);
  `0064_05` set the exact precedent for an epic's final version-bump slice.
- **`0.8.0` (minor) vs. `1.0.0` (major) vs. `0.7.3` (patch).** Chosen: `0.8.0`. A new working
  direction (`roles.main=codex` reaching apply, review-loop, and the single-pass commands) is a
  feature — matching how `0.5.0`/`0.6.0`/`0.7.0` marked feature epics. Patch understates it; major
  would falsely imply a compatibility break the byte-identical `claude` default does not carry.
- **Spec delta vs. none.** Chosen: a minimal `plugin-docs` ADDED requirement, matching `0057_12`/
  `0064_05`; `openspec validate --strict` requires at least one delta, and the precedent records the
  lockstep bump + single changelog entry there.

## Exact changelog row to insert (apply pastes this verbatim at the top of the table)

`| **0.8.0** | Make \`roles.main=codex\` work end to end (epic 0067); a minor bump because the epic is additive and backward-compatible — at the default \`roles.main=claude\` every existing flow stays byte-identical per every prior slice's own proposal. (1) The workflow apply agent \`agents/ptp-apply.md\` resolves the \`{main,reviewer}\` role pair via \`ptp-agent-roles\` and branches: at \`main=codex\` it delivers the same apply protocol to a write-capable \`codex exec -s workspace-write\` shell-out (model/effort from \`codex.model\`/\`codex.reasoningEffort\`) instead of implementing in-session, so \`/ptp:full\`, \`/ptp:full-apply\`, and \`/ptp:backlog-run\` honor \`roles.main=codex\` on the apply stage, and a new \`scripts/ptp-resolve-roles.js\` is the resolver's executable embodiment (0067_01). (2) The \`ptp-review-loop\` \`reviewer\` input is redefined to name the review dispatch that runs the pass (\`ptp\` = in-session PTP/Claude dispatch, \`codex\` = read-only \`codex exec\` dispatch), not the main-vs-reviewer phase, resolving the contradiction with what the \`-full\` orchestrators already pass under \`roles.main=codex\` (0067_02). (3) The review-loop \`inline\` fix dispatch becomes role-aware: under \`roles.main=codex\` the fix edits are performed by the Codex main via a write-capable \`codex exec\` shell-out while the Claude reviewer edits nothing (0067_03). (4) Each \`ptp-run-at-model\` caller that wraps Skill-tool or slash-command work now documents its own Codex work-prompt delivery — the PTP-owned files delivered to the \`main=codex\` main run, the \`ptp-skill-contract\` delivery mode, and the transitive closure (0067_04). (5) The single-pass review commands (\`/ptp:review\`, \`/ptp:review-plan\`, \`/ptp:review-brainstorm\`, \`/ptp:review-prd\`, \`/ptp:review-loop\`, \`/ptp:review-plan-loop\`) resolve \`{main,reviewer}\` and run the resolved main agent's read-only pass instead of hardcoding a Claude pass or \`reviewer=ptp\` (0067_05). |`

## Assumptions

- Autonomous run, no clarifying questions. The five prior slices' proposals are the source of truth
  for the changelog wording; the summary claims only what those proposals state.
- The five prior slices are **planned, not applied**, so their own code/skill edits are not on disk
  yet; `skills/ptp-agent-roles/SKILL.md` and the README review rows still carry the pre-epic text
  quoted above (verified against the live files). This slice's own two stale-text removals are
  therefore made against that live pre-epic text.
- Only two stale-text removals are in scope for this slice (SKILL.md:20-22 and :127-129), per the
  fixed inputs. `skills/ptp-agent-roles/SKILL.md:120-121` ("Later slices (0027_02/03/04) consume
  this distinction… this slice only names it") and `:148` ("this skill defines the contract only —
  no consumer wiring in this slice") are also now false but are **out of this slice's scope**.
- The README changelog convention prepends the newest row at the top of the `## Changelog` table;
  the new `0.8.0` row goes above the `**0.7.2**` row, matching that placement.
- Both manifests currently read `0.7.2`; no build step generates either — both are hand-edited JSON
  bumped in lockstep.
- `openspec/` is gitignored, so this change folder's artifacts never appear in `git status`/`git
  diff`; the sibling 0067 slices carry no `.openspec.yaml`, so this slice adds none either and the
  compactness linter is run with `--assume-contract=ptp-compact` if it self-skips as legacy.
