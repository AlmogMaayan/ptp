# Tasks — analyze writes to change folder

> Markdown-only repo. "Verification" means grep-based internal consistency, not unit tests.

## 1. Skill — frontmatter + Purpose

- [ ] 1.1 In `skills/ptp-analyze/SKILL.md`, update the frontmatter `description` so it states the
  analysis doc is written into the appropriate `openspec/changes/<change-id>/` folder (allocating a
  minimal change if none is relevant), replacing the "openspec/analysis/" wording. Keep the
  "never produces a change proposal / never writes proposal/design/tasks/spec-delta" intent.
- [ ] 1.2 Update the `## Purpose` paragraph's sentence that says the doc is written to
  `openspec/analysis/` to the new change-folder location, preserving the contrast with
  `/ptp:brainstorm-only` and `/ptp:plan`.
- [ ] 1.3 Reconcile the Purpose paragraph's "It is **not a change-producer**: … **never allocates
  an epic** …" clause with the new behavior: analyze MAY now allocate a minimal change folder, so
  the clause must be narrowed (e.g. it never writes proposal/design/tasks/spec-delta and never
  applies a fix, but may allocate a doc-only change folder when no relevant change exists) rather
  than stating it never allocates an epic. Keep the "never produces a change *proposal*" intent.

## 2. Skill — "Write the analysis doc" target path + resolve/allocate logic

- [ ] 2.1 In the `## Write the analysis doc` section, replace the target path with
  `openspec/changes/<change-id>/YYYY-MM-DD-<subject>-analysis.md`.
- [ ] 2.2 Add a resolve-or-allocate step that runs BEFORE path computation: (a) judge whether any
  active change under `openspec/changes/` (excluding `archive`) has scope overlapping the subject —
  if so, use that change's folder; (b) otherwise allocate a fresh epic via `ptp-change-selector` §4
  and create a minimal `XXXX_01_<subject-slug>` folder. State the safe default: when relevance is
  ambiguous, allocate a fresh single-story change (never silently file under an unrelated change).
- [ ] 2.3 Preserve the runtime date computation, the kebab-slug rule, and the numeric-suffix
  filename-collision rule (now applied within the change folder).
- [ ] 2.4 Replace "Create `openspec/analysis/` if it does not exist" with creating the change folder
  when allocating; clarify only the analysis doc is written into it.

## 3. Skill — relax hard rules

- [ ] 3.1 Narrow the "No `openspec/changes/` artifacts" hard rule: only the analysis doc may be
  written under the change folder; still never a proposal, design doc, tasks file, spec delta, or any
  other change-managed artifact.
- [ ] 3.2 Replace the "No epic allocation" hard rule with: allocate an epic only via
  `ptp-change-selector` §4, and only to house an analysis doc when no relevant active change exists.
- [ ] 3.3 Confirm the remaining hard rules are intact: read-only on source, no `openspec validate`,
  no fix, write exactly one file (the analysis doc), STOP after writing, uncertainty is first-class.
- [ ] 3.4 Update the rationale of the "No `openspec validate`" hard rule: its current justification
  ("Running validate implies a change exists; this skill produces no change") is now false, because
  analyze may create/occupy a change folder. Rewrite the rationale so the rule still holds (a
  doc-only change folder is not a validatable change) without claiming the skill produces no change.

## 4. Command — frontmatter + intro

- [ ] 4.1 In `commands/analyze.md`, update the frontmatter `description` to reference the
  `openspec/changes/<change-id>/` location instead of `openspec/analysis/`.
- [ ] 4.2 Update the intro sentence referencing
  `openspec/analysis/YYYY-MM-DD-<subject>-analysis.md` to the new change-folder path.

## 5. Command — mirror relaxed hard rules

- [ ] 5.1 Replace "Do not create any file under `openspec/changes/`" with the narrowed rule (only the
  analysis doc; no proposal/design/tasks/spec-delta) — wording consistent with skill task 3.1.
- [ ] 5.2 Replace "Do not allocate an epic" with allocation-via-`ptp-change-selector`-§4-when-no-relevant-change,
  consistent with skill task 3.2.
- [ ] 5.3 Confirm the read-only-on-source, no-fix, and recommend-don't-perform bullets are unchanged.

## 6. Change-selector — add analyze as producer

- [ ] 6.1 In `skills/ptp-change-selector/SKILL.md` §4 "Per-producer usage", add a `/ptp:analyze`
  bullet: allocates `XXXX_01_<subject>` only to house an analysis doc (no proposal/design/tasks),
  and only when no relevant active change exists.
- [ ] 6.2 In §5 "Role A — Producers", add `/ptp:analyze` with a one-line note that it is a limited
  producer (analysis-doc-only; allocates only when no relevant active change exists). Update any
  enumerations of producers (e.g. the §4 opening "Producers (...)" list) to include it.

## 7. Verification

- [ ] 7.1 Grep `commands/analyze.md` and `skills/ptp-analyze/SKILL.md` for `openspec/analysis` —
  confirm no residual target-path or hard-rule references (document any intentional historical
  mention if one is deliberately kept).
- [ ] 7.2 Diff-read the two files' hard-rule sections side by side and confirm they are mutually
  consistent: both permit the doc-only change-folder write and §4 allocation, both forbid
  proposal/design/tasks/spec-delta and any source fix.
- [ ] 7.3 Grep `skills/ptp-change-selector/SKILL.md` for `analyze` — confirm it appears in §4 and §5
  Role A as a producer.
- [ ] 7.4 Confirm the change satisfies every bullet in `proposal.md` `## Success criteria`.
