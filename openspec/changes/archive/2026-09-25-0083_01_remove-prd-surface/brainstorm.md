<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

Original request (verbatim):

> "every generated epic has files that are common to the entire epic, and not per story, like prompt.md, brainstorm.md, usually analyze.md. for these, create a openspec/change called epic_00 - this will not be a plannable and applied change, but only container for these files. impletation wise changes will still be epic_01 to epic_XX. on archive, move this folder to openspec/epics_00 (if not exist create it). ALSO, the ptp:prd* is not in use. remove it completely from ptp"

Confirmed understanding (all defaults accepted):

- **Ordering:** part (b) goes first as story 1. Part (a) is story 2. Both stories are in one epic.

### Story 1 (b): remove ptp:prd* completely

- **Commands to remove:** prd, prd-full, review-prd, review-prd-full, codex-review-prd, codex-review-prd-loop.
- **Skills to remove:** ptp-prd, ptp-prd-full, ptp-review-prd, ptp-review-prd-full.
- **References to remove:**
  - Routing rows in skills/ptp/SKILL.md.
  - PRD mentions in these skills:
    - ptp-change-selector (allocation, and re-cut prd.md anchoring).
    - ptp-artifact-contract (prd.md budget rows).
    - ptp-branch-guard (command lists).
    - ptp-codex-mode.
    - ptp-review-loop and its references.
    - ptp-run-at-model and its references.
    - ptp-full, ptp-brainstorm-full, ptp-prompt-write, ptp-skill-contract.
    - ptp-telemetry and its reference, and ptp-telemetry-report.
  - commands/plan.md and commands/plan-multiple.md.
  - Scripts: ptp-single-pass-role-tests.js, ptp-compact-lint.js, check-prompt-budgets.js.
  - README: the prd-taskmaster prerequisite mention, the model:/codex-model: table rows, the command rows, the skills list, and the routing diagram.
- **Kept as history:** old README changelog rows and baselines/*.json.
- **External plugin untouched:** the prd-taskmaster plugin (prd:* skills and MCP) is not changed. ptp just stops mentioning it.
- **Specs retired by hand:** prd-authoring, prd-location, review-prd. This avoids the known openspec-archive bug, where a REMOVED delta that empties a spec aborts the CLI.
- **Version bump:** 0.18.0 -> 0.19.0 (minor) in .claude-plugin/plugin.json and marketplace.json, plus a README changelog row, per the repo CLAUDE.md.

### Story 2 (a): per-epic container change `_00`

#### What the container is

- **Name:** each epic gets a container change named `XXXX_00_<slug>`. The user wrote 'epic_00'. The slug keeps the name matching the id regex in skills/ptp-change-selector/SKILL.md:111, so epic:/story: selectors can address it.
- **Contents:**
  - It holds the epic-level files: prompt.md, brainstorm.md, and analysis.md. analysis.md is the existing name; the user wrote analyze.md.
  - It may hold stages/ review markers.
  - It never holds proposal/design/tasks/specs/effort.
- **Never processed as a change:** the container is never planned, applied, reviewed, or validated.
  - epic:/story:/all selectors skip it for apply, review, effort, full-apply, backlog-run, and backlog-continue.
  - openspec validate and the compact linter skip it.
  - /ptp:status shows it as a 'container, not plannable' row.
  - It can be read by exact id.
- **Story changes:** these stay `_01.._XX`.

#### Who writes into `_00`

- **Writers:** /ptp:prompt-write, /ptp:analyze, /ptp:brainstorm, brainstorm-full, brainstorm-decompose, plan-multiple, and full write epic-level files into `_00`.
  - /ptp:analyze always writes into `_00`.
  - For a one-story epic, `_00` is created only when an epic-level file exists.
- **Story-level brainstorms** stay in their story.
- **ptp-full:** its prompt.md -> brainstorm.md step reads and writes in `_00`, and so do the planners.
- **Epic-number allocation** still counts `_00` folders, including those in openspec/epics_00.
- **No migration** of existing archived epics. Readers still accept epic-level files in `_01`.

#### Archive

- **Stories first:** /ptp:archive archives stories one at a time, in story order. `_00` is never a story target.
- **Closing step:** at the end of the run, a closing step checks two groups of epics:
  1. epics whose stories the run archived;
  2. every epic the selector covers that has a `_00` but no stories.
- **When `_00` moves:** only when no active `XXXX_01..XX` remains. Zero stories counts as none remaining.
  - It moves as-is: no spec sync, no `openspec archive` CLI, no stages/archive.json, and no rewriting inside it.
  - The target is openspec/epics_00/<YYYY-MM-DD>-XXXX_00_<slug>. The directory is created if missing.
  - The move fails clearly if the target already exists.
- **When `_00` stays:** if a story was refused or is still active, `_00` stays for a later /ptp:archive run.
- **Selectors that reach a lone-`_00` epic:**
  - `epic:XXXX` counts an epic with a `_00` as matched for archive. The stop happens only when neither stories nor a `_00` exist.
  - `epic:all` covers all epics, including lone-`_00` ones. So it also moves an unplanned /ptp:analyze `_00`.
  - A bare `XXXX_00` id behaves like `epic:XXXX` for archive.
  - `story:NN` selectors only close epics they touch.
- **Empty-selector disambiguation** never offers `_00` as a choice. The default way to reach a lone `_00` is `epic:XXXX` or `epic:all`.
- **Other selector consumers** keep skipping `_00`.
- **archive-force** runs the same closing step. Lone-`_00` epics are included in its one-time confirmation.
- **archive-and-deploy and archive-and-merge-to-master** inherit the closing step at the end of Phase A, before the convergence gate.
- **Failed `_00` move:** it is reported or refused. It does not undo archived stories and does not block the deploy gate.
- **Archive report:** one line per epic for its `_00` move, giving the target or why it was skipped or failed.
- **Re-cut:** re-cutting a story never moves `_00`.

## Assumptions

- The folder name is `XXXX_00_<slug>`, not a literal `epic_00`.
- "analyze.md" means the existing `analysis.md`.
- openspec/ is gitignored, so spec changes and openspec/epics_00 are untracked.
- The version bump is minor (0.18.0 -> 0.19.0).
- Existing epics are not migrated.
- The prd removal leaves untouched the external prd-taskmaster plugin, old README changelog rows, and baselines/*.json.
- A failed `_00` move never blocks deploy.
- `epic:all` moving an unplanned, analyze-only `_00` is intended ("not a special case").

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-25.
