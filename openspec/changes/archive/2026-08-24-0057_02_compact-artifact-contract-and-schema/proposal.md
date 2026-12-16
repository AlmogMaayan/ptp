# 0057_02_compact-artifact-contract-and-schema

## Why

PTP's planning artifacts duplicate the same facts across `brainstorm.md`, `proposal.md`, `design.md`
and `tasks.md` because nothing in the repository states which artifact owns which fact. Word limits
alone cannot fix that — the reviewers and writers would regenerate the prose — so the ownership rule,
its version, and a deterministic way to detect violations must exist before any writer or rubric is
touched.

## What Changes

- Add `skills/ptp-artifact-contract/SKILL.md`: the single normative, versioned owner-of-facts document
  — the nine-artifact ownership table (owns / must not contain / soft word budget), the no-TLDR rule,
  the exactly-one-line `effort.md` format, conditional `design.md`, and the current-state-only update
  policy including the obsolete-plus-correction defect rule.
- Add the contract **version** rule: the contract is identified by the pair (OpenSpec schema name,
  schema `version` integer), recorded per change in OpenSpec's own `.openspec.yaml`, so an active
  change can be interpreted under the version it was created with.
- Add `schemas/ptp-compact/` — a tracked fork of OpenSpec's `spec-driven` schema (`schema.yaml` plus
  four templates) carrying compact instructions, and install a copy at the project-local resolution
  path `openspec/schemas/ptp-compact/`. OpenSpec's required artifact graph, canonical proposal
  headings and capability mapping, spec-delta grammar, and checkbox syntax are preserved unchanged.
- Add `scripts/ptp-compact-lint.js` — a standalone, reporting-only compactness linter with nine fixed
  finding codes (TLDR presence, `effort.md` format, empty design, history/amendment sections,
  duplicated section ownership, rationale-heavy tasks, manual-task phrase signal, missing
  requirement-to-task coverage, word-budget overrun with an explicit complexity exception).
- No writer, reader, or rubric behavior changes: `openspec/config.yaml` keeps `schema: spec-driven`,
  the linter is wired into no command or skill, and no existing command, skill, or spec is edited.

## Context

`openspec/analysis/ptp-token-reduction.md` measures roughly 1.42M words across PTP's recurring
planning artifacts and shows the excess is structural rather than verbose-by-accident: the same
decision is explained in three artifacts, `TLDR.md` is explicitly not an implementation input,
`effort.md` consumers parse line 1 while the file carries hundreds of words of justification,
`design.md` is unconditional where OpenSpec makes it conditional, and review fixes append
`Amendment` / `CORRECTED` sections instead of replacing obsolete text. The analysis's epic ordering
puts "define the compact artifact ownership table and project-local OpenSpec schema" first inside
epic B1, before any writer, reader, or rubric moves.

The surfaces this slice must fit are already fixed. OpenSpec 1.3.1 resolves a project-local schema
from `<repo>/openspec/schemas/<name>/schema.yaml` ahead of the user and package directories
(`dist/core/artifact-graph/resolver.js`), and records a change's schema in `.openspec.yaml`
(`dist/utils/change-metadata.js`). But `/openspec/` is gitignored in this repository (`.gitignore`),
so nothing under it is committed, reviewed, or shipped to a consumer repo that installs the ptp
plugin — the normative contract therefore cannot live there. `scripts/ptp-telemetry-analyze.js`
already establishes the repository's answer to that shape: a skill owns the methodology and the
script is "its one executable copy," changed together as one change.

Two existing capabilities constrain the wording. `openspec/specs/effort-rubric/spec.md` requires
`effort.md` to be line 1 `{model}.{effort}`, line 2 empty, lines 3+ justification — the opposite of
the compact one-line rule. `openspec/specs/tasks-authoring/spec.md` and
`openspec/specs/manual-task-rubric/spec.md` own the banned-manual-task vocabulary and require the
check to be an executor test, explicitly "never a match against banned substrings."

## Goals

- One file in the repository states the artifact ownership table; the schema fork and the linter
  contain no *compact-contract* rule that file does not state (ownership, must-not-contain, budgets,
  shapes, current-state policy, version). OpenSpec's own artifact grammar, preserved from
  `spec-driven`, and the linter's operational protocol — CLI, exit codes, finding codes and
  severities, emission order, detection heuristics — are owned upstream and by `compactness-linter`
  respectively, and are deliberately not in the owner document.
- A change created under the compact contract carries a machine-readable record of the contract
  version it was created with, and a change created before it is still interpretable.
- `npx -y openspec schema validate ptp-compact` passes, and the fork's artifact ids, `requires`
  edges, and `apply` block are byte-identical in meaning to `spec-driven`'s.
- `node scripts/ptp-compact-lint.js --change <id> --format=json` emits every one of the nine finding
  codes on a non-compliant fixture and none on a compliant one, always exiting 0 when it produced a
  report.
- `git diff` for this change touches no file under `commands/`, no writer/reader/rubric skill, and no
  existing spec capability.

## Non-goals

- Changing what `/ptp:plan`, `/ptp:brainstorm`, `/ptp:effort`, or any review command writes or reads
  (slices `0057_03` and `0057_04`).
- Activating the schema: `openspec/config.yaml` keeps `schema: spec-driven` in this slice.
- Wiring the linter into any command, skill, workflow, or review loop.
- Amending `effort-rubric`, `tasks-authoring`, `manual-task-rubric`, or any other existing spec.
- Rewriting archived changes, or emitting telemetry (that is `0057_01`).
- Removing or replacing any `superpowers:*` invocation (epic B2, slices `0057_07`–`0057_11`).

## Alternatives considered

1. **Put the contract only in the forked OpenSpec schema.** Lowest friction, and the schema is where
   OpenSpec presents instructions to a writing agent. Rejected: `/openspec/` is gitignored, so the
   contract would never be committed, reviewed, shipped with the plugin, or present in a consumer
   repo, and `commands/`/`skills/` could not cite it. Blast radius of the mistake is large and only
   discovered at install time in someone else's repository.
2. **Make the contract a new per-change prose artifact.** Rejected on the analysis's own instruction
   ("Prefer a schema name/version over another prose artifact"): it adds words to every change to
   save words, and it re-creates the duplication the epic exists to remove.
3. **Ship the compactness rules as prose inside the review rubrics instead of a script.** Rejected:
   the rules chosen here (one-line regex, word budgets, banned history headings, checkbox counts) are
   exactly the deterministic class the analysis wants moved out of prose, and a prose copy in each
   rubric is the duplication being removed. Reversibility is also worse — prose rules cannot be
   re-run over a corpus to measure the epic's effect.
4. **Chosen: one shipped skill is normative, the schema fork is its OpenSpec-facing projection, the
   linter is its one executable copy.** Highest up-front effort of the four, but it is the only
   option that ships, is reviewable, is measurable, and follows the `ptp-telemetry` /
   `ptp-telemetry-analyze` precedent already in the repository. Reversible: all three files are new
   and dormant, so reverting is a delete.

## Design

`skills/ptp-artifact-contract/SKILL.md` is normative. It carries the ownership table for nine
artifacts, the three shape rules, the current-state-only policy, and the contract version. It is a
reference skill: no command invokes it in this slice.

`schemas/ptp-compact/` is the tracked canonical schema source (`schema.yaml` and
`templates/{proposal,spec,design,tasks}.md`), forked from the package's `spec-driven` schema. Its
artifact ids (`proposal`, `specs`, `design`, `tasks`), their `requires` edges, and its `apply` block
(`requires: [tasks]`, `tracks: tasks.md`) are unchanged from `spec-driven`; only `name`, `version`,
`description`, the `instruction` bodies, and the templates differ. The templates keep OpenSpec's
canonical `## Why` / `## What Changes` / `## Capabilities` / `## Impact` proposal headings with the
New/Modified capability sub-lists, the delta grammar (`## ADDED|MODIFIED|REMOVED|RENAMED
Requirements`, `### Requirement:` with SHALL/MUST, `#### Scenario:` with WHEN/THEN), and the
`- [ ] N.M` checkbox form. A copy is installed at `openspec/schemas/ptp-compact/`, where OpenSpec
resolves it, but `openspec/config.yaml` is untouched, so no command's behavior changes.

The contract version is the pair (schema name, schema `version`). A breaking contract change takes a
new schema **name**; a compatible one bumps the integer. A change records its creating contract in
`.openspec.yaml` (`schema: ptp-compact`), which OpenSpec already writes and reads. A change with no
`.openspec.yaml`, or with `schema: spec-driven`, is legacy and is read under the pre-existing rules —
which is what keeps the one-line `effort.md` rule from contradicting `effort-rubric` today.

`scripts/ptp-compact-lint.js` takes `--repo` (default cwd) and `--change <id>` (or `--path <dir>`),
`--format=text|json`, and `--assume-contract=ptp-compact` to lint a change that carries no
`.openspec.yaml`. It emits findings with a fixed code, severity, artifact, optional line, and message;
it writes no file and mutates nothing. Word counts strip fenced code blocks and HTML comments before
counting whitespace-separated tokens, and a `<!-- budget-exception: <reason> -->` marker with a
non-empty reason suppresses that artifact's overrun and is recorded in a separate `notes` array
carrying no code and no severity, so each of the nine codes keeps exactly one severity. The
manual-task check is a phrase signal at severity `low` that carries `tasks-authoring`'s seven
published shapes as literal substrings, adding none and dropping none, and names the executor test in
its message — deliberately narrow, so it cannot be mistaken for a second competing rule.

## Risks & edge cases

- **Contradiction with `effort-rubric`.** The compact one-line rule and the live multi-line rule are
  genuinely incompatible. Handled by version gating: the compact rule binds only changes recorded as
  `ptp-compact`, no writer emits it in this slice, and amending `effort-rubric` is `0057_03`'s job.
  The contract states this boundary explicitly so the two specs cannot be read as conflicting for the
  same change.
- **Competing with `manual-task-rubric`.** A substring linter is exactly what `tasks-authoring`
  forbids as the *rule*. Handled by scoping it as a low-severity signal, reusing the published
  vocabulary rather than inventing one, and stating that a clean run is not evidence of compliance.
- **Duplication between the skill, the schema instructions and the script.** Three surfaces state the
  same budgets. Handled by declaring the skill normative and the other two derived, editing all three
  in one change, and asserting numeric agreement mechanically in the task list.
- **Accidental activation.** Installing `openspec/schemas/ptp-compact/` while `config.yaml` still
  names `spec-driven` is inert — OpenSpec resolves per change from `.openspec.yaml` then config. A
  task asserts `openspec/config.yaml` is unchanged and that no change directory gained an
  `.openspec.yaml`.
- **Empty / boundary inputs to the linter.** A change directory with no `tasks.md`, no `specs/`, an
  empty `effort.md`, a zero-byte artifact, a `tasks.md` with zero checkboxes, or a requirement with no
  tasks at all must each produce a finding or a clean skip — never a crash. Missing directory and
  unreadable file are usage/IO errors (exit 2), distinct from "findings exist" (exit 0).
- **CRLF and non-ASCII.** The repository is LF-pinned via `.gitattributes` (`scripts/*.js` included),
  but a checked-out change may hold CRLF artifacts; the linter normalizes line endings before
  matching so `^…$` anchors and heading regexes behave identically on both.
- **Coverage heuristic false positives.** `REQUIREMENT_UNCOVERED` uses token overlap and will
  sometimes be wrong. Because the linter reports and never blocks, and because it is wired into
  nothing here, the cost is bounded to a reader's glance; `0057_04` decides its review weight.

## Impact

- **New spec capabilities:** `compact-artifact-contract` and `compactness-linter` (both new; deltas
  under `specs/` in this change).
- **Existing specs:** none modified. `effort-rubric`, `tasks-authoring`, `manual-task-rubric`,
  `plugin-docs`, and `workflow-packaging` are all left untouched — `workflow-packaging` already pins
  `scripts/*.js` to `eol=lf` and already covers cached `scripts/*.js` in the self-heal glob, so the
  new script inherits both protections with no delta.
- **New tracked surfaces:** `skills/ptp-artifact-contract/`, `schemas/ptp-compact/`,
  `scripts/ptp-compact-lint.js`. `schemas/` is a new top-level directory in the plugin.
- **Backwards compatibility:** total — every runtime surface is dormant. Legacy changes keep their
  `TLDR.md`, multi-line `effort.md`, and mandatory `design.md`, and no reader is changed to reject
  them.
- **Docs / telemetry / migration:** README and `/ptp:status` documentation updates are `0057_05`;
  telemetry attribution is `0057_01`; no migration of existing changes is performed or required.

## Success criteria

- `skills/ptp-artifact-contract/SKILL.md` exists and states, in one place, the nine-artifact ownership
  table with soft word budgets, the no-TLDR rule, the `effort.md` one-line regex, the conditional
  `design.md` rule, the current-state-only policy with the obsolete-plus-correction defect rule, and
  the contract version identity plus its legacy-interpretation rule.
- `npx -y openspec schema validate ptp-compact` passes; the fork's artifact ids, `requires` edges, and
  `apply` block match `spec-driven`'s; the proposal template still carries the four canonical
  headings; the spec template still carries an operation header, a SHALL requirement, and a
  `#### Scenario:` with WHEN/THEN; the tasks template still carries `- [ ] N.M` checkboxes.
- `openspec/config.yaml` still reads `schema: spec-driven`, and no change directory holds an
  `.openspec.yaml`.
- The linter emits each of the nine finding codes on a non-compliant fixture, emits none on a
  compliant fixture, exits 0 in both cases, and exits 2 for a missing change directory.
- The linter's budget numbers, the schema instructions' budget numbers, and the skill's table agree.
- No file under `commands/`, and no skill other than the new `ptp-artifact-contract`, is modified.
- `npx -y openspec validate 0057_02_compact-artifact-contract-and-schema --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0057_02_compact-artifact-contract-and-schema\brainstorm.md`
- Analysis: `E:\git\AlmogMaayan\ptp\openspec\analysis\ptp-token-reduction.md`

Part of splitting the PTP token-reduction program (openspec/analysis/ptp-token-reduction.md) into slices 0057_01_telemetry-attribution-and-baseline, 0057_02_compact-artifact-contract-and-schema, 0057_03_compact-plan-brainstorm-effort-writers, 0057_04_compact-readers-and-review-rubrics, 0057_05_compact-status-archive-docs-and-openspec-copies, 0057_06_prompt-and-codex-payload-compaction, 0057_07_superpowers-migration-and-ptp-skill-contract, 0057_08_ptp-brainstorming-and-writing-plans-skills, 0057_09_ptp-tdd-and-systematic-debugging-skills, 0057_10_ptp-code-review-and-verification-skills, 0057_11_remove-superpowers-invocations-and-measure, 0057_12_bump-plugin-major-version. This slice depends on 0057_01_telemetry-attribution-and-baseline.
