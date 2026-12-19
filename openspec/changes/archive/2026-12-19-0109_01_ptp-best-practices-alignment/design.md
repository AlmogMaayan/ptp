## Decisions

**Workflow effort line.**  `effortDirective(effort)` keeps its name and now returns `Work at **<effort>** effort.` and nothing else, and that line replaces each prompt's own `Work at` prefix.

That line keeps the effort named in both agent prompts, which `agents/ptp-apply.md` and `agents/ptp-review.md` read.

**Workflow apply effort.**  The apply effort is read by strict membership in the same closed list the review effort uses (`low`, `medium`, `high`, `xhigh`), with `high` as the fallback.

Today `s.effort || 'high'` lets any string through, and `agent()` accepts only its own effort values, so an unchecked token could fail the spawn.  A supplied value that is rejected is logged the same way a rejected review value is.

The value passed as `effort` and the value named in the effort line are always the same resolved token.

**ptp-run-at-model spawn.**  The spawn passes `effort` beside `model` and `subagent_type`.  The prompt's part (a) becomes the one effort line.  The scout spawn in `references/scout-prestep.md` passes `effort` the same way.

**In-run table.**  The sentence table moves under the subsection `### Effort as a prompt directive (in-run only)`.  That heading keeps the cross-reference in `skills/ptp-review-loop/SKILL.md:207-209` working with no edit.  The table no longer claims to mirror the workflow.

**CI.**  The workflow uses `actions/checkout@v4` and `actions/setup-node@v4` with `node-version: lts/*`.  It needs no install step, because the suite has no dependencies.  With no change id, the suite skips `compact-lint` by design.

A clean runner has no home-folder config.  The plan checks this by running the suite with `HOME` and `USERPROFILE` set to an empty folder.

## Interfaces

`scripts/check-version-consistency.js` exports `checkVersions({ pluginJson, marketplaceJson, readme })`, where all three are raw file texts.  It returns an array of problem strings, and an empty array means the versions agree.

- The plugin version is the parsed `version` field of `pluginJson`.
- The marketplace version is the `plugins` entry whose `name` is `ptp`.  A missing entry is a problem.
- The README must have a line matching `| **<version>** |` after the `## Changelog` heading.
- Unparseable JSON is a problem, never a crash.

The CLI reads the three files from the repo root found from the script's own folder, prints each problem, and exits 1 when there is any.  `--self-test` runs fixtures for the agreeing case, a manifest mismatch, a missing row, a missing `ptp` entry and bad JSON.
