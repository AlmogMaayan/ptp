# Bump the ptp plugin version from 0.2.38 to 1.0.0

## Why

The user explicitly asked for the plugin's **major** semver component to be bumped, and this slice
does exactly that: `0.2.38` → `1.0.0` in both `.claude-plugin/plugin.json` and
`.claude-plugin/marketplace.json`, plus the README version-history entry the repo has recorded for
every prior bump.

This is a **deliberate, instruction-driven milestone bump, not a semver-compatibility-break bump.**
The repo publishes no documented API-compatibility contract tied to its version number — the plugin
is a bundle of slash commands, skills, and workflows discovered by name, and this slice changes no
command, no skill, no workflow, and no behavior. Nothing a consumer depends on breaks. The `1.0.0`
value marks the token-reduction program (epic 0057) as a major milestone in the project's own
history; readers must not infer a breaking change from the major digit alone, which is why the
version-history entry says so in as many words. Under a strict semver reading a bump this size would
normally follow a breaking public-API change; the deviation is recorded here rather than left to be
rediscovered, and the README entry carries the same disclaimer forward for readers.

The version number is also *load-bearing* in one narrow place: `/ptp:version` and `/ptp:update`
compare the installed version against `.plugins[0].version` of the published `marketplace.json`. If
the two manifests drift, the comparison can report an incorrect verdict — most visibly, an
installation carrying the higher of the two values is reported as installed-ahead when it is not.
So the bump must land in lockstep in both files, in one change, with no stale occurrence left
anywhere in the repo.

## What Changes

- `.claude-plugin/plugin.json` — `"version"` becomes `"1.0.0"`. No other key changes.
- `.claude-plugin/marketplace.json` — `plugins[0].version` becomes `"1.0.0"`, byte-identical to the
  string in `plugin.json`. No other key changes.
- `README.md` — a new top row in the `## Changelog` table for `**1.0.0**`, following the existing
  `| **version** | prose |` shape and the table's descending order, stating that the bump is a
  milestone marker rather than a compatibility break.
- No command, skill, agent, workflow, script, or spec behavior changes. `/ptp:version` keeps reading
  the same two fields by the same method; only the value it reads is different.

## Context

Part of the same /ptp:full invocation that planned the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) as slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure — but this slice, 0057_12_bump-plugin-major-version, is independent: a standalone major version bump unrelated to the token-reduction content, with no dependency on and no dependent among the other eleven slices.

### Repository facts established by inspection

- Current version, both manifests: `0.2.38`.
- The self-hosted marketplace manifest lives at `.claude-plugin/marketplace.json` (the repo root has
  no second copy). Its `plugins[0].source` is `"./"` — the marketplace points at this same repo.
- A repository-wide search for `0.2.38` (excluding `.git`) returns exactly **three** occurrences:
  `.claude-plugin/plugin.json:4`, `.claude-plugin/marketplace.json:11`, and the README changelog row
  at `README.md:339`. That README row is **history** for the version that shipped 0056_01 and MUST
  NOT be rewritten — history rows are append-only.
- `commands/version.md`, `skills/ptp-version/SKILL.md`, and `openspec/specs/version-command/spec.md`
  hardcode **no** version number; they describe the resolution *method* only. There are no fixture
  or test files carrying a version literal — the repo has no test suite that pins one.
- The repo convention, encoded in `openspec/specs/plugin-docs/spec.md` (e.g. its telemetry-command
  requirement), is: *both manifests bumped in lockstep + one README version-history entry.* This
  slice follows it exactly.

### Cross-slice relationship (informational, not a dependency)

Three sibling slices already name this one as the owner of the epic's single bump: `0057_07`'s
`plugin-docs` delta requires its own manifests to stay byte-identical, "the epic's single version
bump being owned by its version-bump slice"; `0057_10`'s brainstorm and spec delta say the same.
Those are one-way references *to* this slice, and they hold whichever order the two are applied in:
`0057_07` task 1.1 captures its manifest baseline at its own apply time, so a bump that already
landed is simply part of that baseline. Nothing here waits on them and nothing there waits on this.
**depends: -**

## Goals

- Both manifests declare `1.0.0`, and declare the *same string*.
- Every in-repo occurrence of the version is accounted for: the two manifests updated, the one
  historical README row left intact, one new README row added.
- No behavioral, command, skill, or manifest-field change beyond the version value.

## Non-goals

- Any change to `/ptp:version` / `/ptp:update` behavior, or to the `version-command` spec. The
  resolution method is untouched; only the value it reads moves.
- Publishing, tagging, releasing, committing, or deploying. This slice edits files; shipping is
  `/ptp:deploy`'s job.
- Rewriting historical README changelog rows, or introducing a `CHANGELOG.md` (the repo has none;
  the README table is the version history).
- Any token-reduction work. This slice is content-independent of epic 0057's other eleven slices.

## Alternatives considered

1. **Bump to `0.3.0` (minor) instead.** Semver-honest for a release with no breaking change, and it
   would avoid the "1.0 means frozen API" reading. Rejected: the user asked for a *major* bump, and
   the repo's version carries no compatibility contract to be honest about in the first place. The
   disclaimer in the README row addresses the misreading risk directly instead.
2. **Fold the bump into another 0057 slice.** Rejected: three siblings already assert their manifests
   are byte-identical after their own change, so folding would contradict planned spec deltas, and a
   version bump has no natural home in a token-reduction slice.
3. **Keep the version in one file and generate the other.** A build step would make lockstep drift
   structurally impossible. Rejected as out of scope: the plugin ships as plain checked-in JSON with
   no build pipeline, and introducing one for two lines is a far larger change than was asked for.

## Design

Mechanical; no `design.md` is warranted. Three targeted text edits, each verified by grep, plus one
negative verification that no non-historical `0.2.38` remains.

## Risks & edge cases

- **Manifest drift.** If only one manifest is edited, `/ptp:version` can emit an incorrect verdict.
  Mitigated by task 3.1, which compares the two extracted strings and fails unless they are equal.
- **Clobbering the historical README row.** A naive repo-wide `sed s/0.2.38/1.0.0/` would rewrite the
  `**0.2.38**` history entry, destroying the record of what actually shipped in that version. The
  tasks are written as per-file targeted edits, and task 3.2 asserts that row still reads `0.2.38`.
- **JSON validity.** Both manifests are hand-edited JSON; a broken file makes the plugin unloadable
  and the marketplace unresolvable. Task 3.1 parses both with `node -e` before the change is done.
- **"1.0.0 implies a frozen API".** Readers may infer a compatibility guarantee. Mitigated by the
  README entry stating in line that the bump is a milestone marker, not a compatibility break, and
  that no command, skill, or behavior changed.
- **Installed-ahead illusion.** No *published* version is ahead of 1.0.0 (the highest released is
  0.2.38, and 0.2.38 < 1.0.0 numerically), so any installation on a released version gets
  update-available from `ptp-version`'s semver-aware `MAJOR.MINOR.PATCH` comparison. An installation
  already at 1.0.0 (e.g. a local dev install off this branch) reports up-to-date, and one above it
  still reports installed-ahead — both by the unchanged comparison rules. The major-digit change
  needs no skill change.
- **A sibling slice bumping too.** Would produce a double bump. The three siblings that touch the
  subject explicitly forbid themselves from bumping, and nothing else in the epic touches
  `.claude-plugin`.

## Impact

- Affected files: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `README.md`.
- Affected spec: `plugin-docs` (one ADDED requirement recording the bump, matching the per-slice
  pattern already in that spec). `version-command` is **not** modified — it hardcodes no version.
- Affected users: on the next deploy, every installation still on a released version (0.2.38 or
  earlier) sees `update-available` from `/ptp:version`; one already at 1.0.0 sees up-to-date.

## Success criteria

- `.claude-plugin/plugin.json` `.version` === `.claude-plugin/marketplace.json` `.plugins[0].version`
  === `"1.0.0"`.
- Both manifests parse as JSON and differ from their previous content in exactly one line each.
- `README.md` has a new `**1.0.0**` changelog row at the top of the table, and the historical
  `**0.2.38**` row is unchanged.
- No occurrence of `0.2.38` remains anywhere in the repo outside the README changelog history and
  this change folder's own artifacts.
- `npx -y openspec validate 0057_12_bump-plugin-major-version --strict` passes.

## Source

Part of the same /ptp:full invocation that planned the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) as slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure — but this slice, 0057_12_bump-plugin-major-version, is independent: a standalone major version bump unrelated to the token-reduction content, with no dependency on and no dependent among the other eleven slices.
