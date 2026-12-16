# Proposal — 0009_03_readme-and-registration

## Why

Slices 0009_01 (the `epic:all` selector) and 0009_02 (the `/ptp:archive-and-deploy` command) add real
capability, but a new command and a new selector form are only useful if a human can *find* them.
`README.md` is the single human-facing catalog of ptp commands and selector grammar, and today it does
not mention `/ptp:archive-and-deploy` or `epic:all`. Without this documentation/registration polish the
shipped functionality is effectively hidden. This slice closes that gap without changing any behavior.

## What Changes

- Add an `epic:all` row to the README selector-grammar table under **## Change ids and selectors**,
  with resolution text matching slice 0009_01 ("all active changes across every epic, `(epic, story)`
  ascending, legacy ids appended after").
- Add a `/ptp:archive-and-deploy` entry to the README command catalog under the **### Shipping —
  `/ptp:deploy`** subsection, in the same bold-command + prose format as the neighboring `/ptp:archive`
  and `/ptp:deploy` entries (archive each resolved change through the existing gates in story order,
  then deploy once on the current branch only if every archive succeeded; accepts a selector incl.
  `epic:all`; refuses on `master`/`main`; never self-approves).
- Surface `/ptp:archive-and-deploy` in the README **## Quick-reference card** and ensure `epic:all`
  appears in the card's `Selectors (...)` line, keeping the card consistent with the prose table.
- Verify the `.claude-plugin` manifest needs **no** command entry: `plugin.json` and `marketplace.json`
  contain no command list, so the new command is auto-discovered from `commands/*.md`. This is a
  recorded verify-no-op, not an edit.

## Context

Part of splitting 'add /ptp:archive-and-deploy command with epic:all/XXXX/change-id/story-id selector' into slices 0009_01_epic-all-selector, 0009_02_archive-and-deploy-command, 0009_03_readme-and-registration. This slice depends on 0009_01_epic-all-selector and 0009_02_archive-and-deploy-command.

`README.md` is the single human-facing catalog for ptp. The relevant landmarks (confirmed by reading
the file):

- **## Change ids and selectors** (≈ lines 199-221) holds the selector-grammar table (`epic:0021`,
  `epic:0021 story:01`, `story:01`, bare id, *(omitted)*) — the home for the `epic:all` row.
- **## The step-by-step workflow → ### Step 5 — Archive** (≈ lines 292-296) documents `/ptp:archive`
  and `/ptp:archive-force`; **### Shipping — `/ptp:deploy`** (≈ lines 306-326) documents `/ptp:deploy`,
  `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`. `/ptp:archive-and-deploy` (archive-then-deploy)
  belongs in the Shipping subsection next to its deploy siblings.
- **## Quick-reference card** (≈ lines 350-407) is a code block of grouped one-liners; `epic:all`
  belongs in its `Selectors (...)` line and the command in a ship-related group.

Manifest finding (confirmed by reading both files): `.claude-plugin/plugin.json` and
`.claude-plugin/marketplace.json` contain **no command list**. Claude Code auto-discovers commands from
`commands/*.md`, so the `commands/archive-and-deploy.md` that slice 0009_02 adds needs no manifest
entry. The manifest task here is a **verify-no-op**.

The §5 set-capable-consumer registration of `archive-and-deploy` in `skills/ptp-change-selector/SKILL.md`
is **already owned by slice 0009_02** (its tasks 3.1 / 4.3) and is therefore out of scope for this slice.

## Goals

- README selector-grammar table documents the `epic:all` form, consistent with slice 0009_01 semantics.
- README command catalog documents `/ptp:archive-and-deploy` in the same format as its archive/deploy
  siblings.
- README Quick-reference card surfaces the new command and the `epic:all` selector.
- The `.claude-plugin` manifest is verified to need no command entry (auto-discovery), recorded
  explicitly so a maintainer does not add an unnecessary command list.
- Zero behavior change — documentation/registration only.

## Non-goals

- Editing the command body (`commands/archive-and-deploy.md`) or the `ptp-archive-and-deploy` skill —
  that is slice 0009_02.
- Editing the `epic:all` grammar in `skills/ptp-change-selector/SKILL.md` (§2/§3) — that is slice 0009_01.
- The §5 set-capable-consumer registration in `skills/ptp-change-selector/SKILL.md` — already handled by
  slice 0009_02 (out of scope here; not duplicated).
- Editing `plugin.json`/`marketplace.json` content, or bumping the plugin version.
- Restructuring the README catalog or rewording existing entries.

## Alternatives considered

- **Document in the Shipping subsection + add the `epic:all` row to the existing selector table, and
  verify the manifest is a no-op (CHOSEN).** Mirrors how `/ptp:archive` and `/ptp:deploy` are already
  documented and how the selector table already lists forms. Minimal, additive, matches house style.
- **A dedicated new top-level README section for `/ptp:archive-and-deploy` (REJECTED).** Over-weights a
  single command; its siblings (`/ptp:merge-to-master`, `/ptp:deploy-pr-approved`) live as entries
  inside the Shipping section, not their own sections. Inconsistent; rejected for consistency/YAGNI.
- **Add a command list to `plugin.json`/`marketplace.json` (REJECTED).** The manifest does not enumerate
  commands and Claude Code does not require it to — commands are auto-discovered from `commands/*.md`.
  A list would add maintenance burden for a schema the loader ignores. Correct action is a documented
  verify-no-op.

## Design

Four edits/checks to `README.md` + the manifest, all additive and behavior-neutral:

1. **Selector table (## Change ids and selectors).** Add an `epic:all` row to the markdown table,
   placed naturally with the other `epic:` forms (e.g. directly above `epic:0021`); "Resolves to" =
   "all active changes across every epic, `(epic, story)` ascending (legacy ids appended after)".

2. **Command catalog (### Shipping — `/ptp:deploy`).** Add a ``**`/ptp:archive-and-deploy`**`` entry
   (command wrapped in backticks inside the bold, as the existing ``**`/ptp:deploy`**`` entries are) in the
   neighboring bold-command + prose format: archive each resolved change through the existing archive
   gates in story order, then — only if every archive succeeded — run the deploy pipeline once on the
   current branch; accepts a selector (incl. `epic:all`); refuses on `master`/`main`; never
   self-approves. High-level only; defers detail to the command/skill (the 0009_02 artifacts).

3. **Quick-reference card (## Quick-reference card).** Add a `/ptp:archive-and-deploy` one-liner in a
   ship-related group, and ensure `epic:all` is listed in the card's `Selectors (...)` line.

4. **Manifest verification (no edit).** Confirm `.claude-plugin/plugin.json` and
   `.claude-plugin/marketplace.json` contain no command list and that `commands/archive-and-deploy.md`
   is auto-discovered; record as a verify-no-op.

See `design.md` for the section-by-section drill-down.

## Risks & edge cases

- **Wording drift from the 0009_02 contract.** The README entry stays high-level and must not
  contradict 0009_02 (archive-then-deploy ordering, refuses on master, never self-approves).
  Mitigation: entry mirrors the 0009_02 tasks/spec in meaning, defers detail to the command/skill.
- **Selector-row drift from 0009_01.** The `epic:all` "resolves to" text must mirror 0009_01's canonical
  ordering. Mitigation: copied in meaning from slice 0009_01.
- **Premature merge ahead of the functional slices.** README would reference a command/selector that
  does not yet exist. Mitigation: stated dependency — apply after 0009_01 and 0009_02.
- **Manifest over-reach.** A maintainer might add a command list. Mitigation: explicit verify-no-op task
  + spec scenario documenting auto-discovery.
- **README has no selector-grammar section (does not apply).** The "## Change ids and selectors" table
  exists, so the conditional "no grammar section" branch in the spec is not triggered.

## Impact

- Affected spec capability: new `plugin-docs` capability (spec delta in this slice's
  `specs/plugin-docs/spec.md`). No existing `plugin-docs` spec exists — this is a new capability.
- Affected source (in apply, not this slice): `README.md` only (selector table, Shipping subsection,
  Quick-reference card). The `.claude-plugin` manifest is verified, not edited.
- Backwards compatibility: purely additive documentation; no behavior changes; no existing entry changes.
- Dependencies: depends on 0009_01_epic-all-selector and 0009_02_archive-and-deploy-command (documents
  the artifacts they create). Apply after both.
- Telemetry / migration: none.

## Success criteria

- README "## Change ids and selectors" table includes an `epic:all` row whose resolution text matches
  slice 0009_01 (all active changes across every epic, `(epic, story)` ascending, legacy appended).
- README command catalog (Shipping subsection) lists `/ptp:archive-and-deploy` in the same format as
  `/ptp:archive` and `/ptp:deploy`.
- README Quick-reference card surfaces `/ptp:archive-and-deploy` and includes `epic:all` in the
  `Selectors (...)` line.
- The `.claude-plugin` manifest is verified to require no command entry (auto-discovery), recorded
  explicitly; no manifest edit is made.
- `npx -y openspec validate 0009_03_readme-and-registration --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0009_03_readme-and-registration\brainstorm.md`
- File being changed (in apply): `README.md` (selector table, Shipping subsection, Quick-reference card)
- File verified (not edited): `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`
- Upstream slices: `openspec/changes/0009_01_epic-all-selector/`,
  `openspec/changes/0009_02_archive-and-deploy-command/`
- Pattern reference: `openspec/changes/0008_01_version-command-and-shared-skill/` (artifact shapes)
