# Brainstorm — 0009_03_readme-and-registration

> Autonomous-mode design doc. No clarifying questions were asked; assumptions are documented in the
> Assumptions subsection below.

## Context

Part of splitting "add /ptp:archive-and-deploy command with epic:all/XXXX/change-id/story-id
selector" into slices 0009_01_epic-all-selector, 0009_02_archive-and-deploy-command,
0009_03_readme-and-registration. This slice (slice 3 of 3) is the documentation/registration polish
that ships *after* the two functional slices and alters no behavior.

- Slice 0009_01 adds the `epic:all` selector form to the shared `ptp-change-selector` grammar.
- Slice 0009_02 adds the `/ptp:archive-and-deploy` command (`commands/archive-and-deploy.md`) and its
  `ptp-archive-and-deploy` orchestration skill, and registers the command as a §5 set-capable
  consumer in `skills/ptp-change-selector/SKILL.md` (task 3.1 of that slice).
- This slice makes those two artifacts *discoverable* to a human reading the repo: it adds the new
  command to `README.md` and the `epic:all` form to the README's selector-grammar table, and verifies
  the `.claude-plugin` manifest needs no edit.

`README.md` is the single human-facing catalog. The relevant landmarks (confirmed by reading the file):

- **"## Change ids and selectors"** (around lines 199-221) — contains the selector table
  (`epic:0021`, `epic:0021 story:01`, `story:01`, bare id, *(omitted)*). This is the README's
  selector-grammar documentation; the `epic:all` row belongs here.
- **"## The step-by-step workflow"** → **"### Step 5 — Archive"** (lines 292-296) documents
  `/ptp:archive` and `/ptp:archive-force`; **"### Shipping — `/ptp:deploy`"** (lines 306-326)
  documents `/ptp:deploy`, `/ptp:deploy-pr-approved`, `/ptp:merge-to-master`. The new
  `/ptp:archive-and-deploy` (archive-then-deploy) sits naturally in the Shipping section since it is a
  ship pipeline that ends in a deploy.
- **"## Quick-reference card"** (lines 350-407) — a code block of one-liners grouped by use case;
  `epic:all` appears in the `Selectors (...)` line and the command appears in a ship-related group.

Manifest finding (confirmed by reading both files): `.claude-plugin/plugin.json` and
`.claude-plugin/marketplace.json` contain **no command list** — neither file enumerates commands.
Claude Code auto-discovers commands from `commands/*.md`. The command `archive-and-deploy.md` that
slice 0009_02 adds is therefore auto-discovered with **no manifest entry required**. The manifest
task in this slice is a **verify-no-op** (assert no command list exists and no edit is needed), not an
edit.

## Goals

- README's selector-grammar table ("## Change ids and selectors") gains an `epic:all` row consistent
  with slice 0009_01's resolution semantics ("all active changes across every epic, in `(epic, story)`
  ascending order with legacy ids appended after").
- README documents `/ptp:archive-and-deploy` in the command catalog (the Shipping subsection of the
  step-by-step workflow) in the same format/voice as `/ptp:archive` and `/ptp:deploy`.
- README's Quick-reference card surfaces `/ptp:archive-and-deploy` and includes `epic:all` in the
  selectors line, so the card stays consistent with the prose catalog.
- The `.claude-plugin` manifest is verified to need no command entry (auto-discovery), recorded
  explicitly so a future maintainer does not "fix" a non-bug.
- No behavior change: README/manifest only.

## Non-goals

- Adding/editing the command body (`commands/archive-and-deploy.md`) or skill — that is slice 0009_02.
- Adding/editing the `epic:all` grammar in `skills/ptp-change-selector/SKILL.md` — that is slice 0009_01.
- The §5 set-capable-consumer registration in `skills/ptp-change-selector/SKILL.md` — already owned by
  slice 0009_02 (its task 3.1). Out of scope here; do not duplicate.
- Editing `plugin.json`/`marketplace.json` content (other than confirming no command list exists).
- A version bump of the plugin — not required for a docs-only slice and out of scope.
- Rewriting unrelated README sections, restructuring the catalog, or changing existing entries' wording.

## Alternatives considered

1. **Document the command in the Shipping subsection + add `epic:all` to the existing selector table,
   and verify the manifest is a no-op (CHOSEN).** Mirrors exactly how `/ptp:archive` and `/ptp:deploy`
   are already documented and how the selector table already lists forms. Minimal, additive, matches
   house style, and the manifest verify-no-op is the truthful representation of an auto-discovery
   plugin. Lowest risk of drift.

2. **Add a brand-new top-level README section for `/ptp:archive-and-deploy` (REJECTED).** A dedicated
   section over-weights a single command relative to siblings (`/ptp:merge-to-master`,
   `/ptp:deploy-pr-approved` live as entries inside the Shipping section, not their own sections).
   Inconsistent with the established catalog structure; rejected for consistency/YAGNI.

3. **Add a command entry to `plugin.json`/`marketplace.json` to "register" the command (REJECTED).**
   The manifest does not (and Claude Code does not require it to) enumerate commands — commands are
   auto-discovered from `commands/*.md`. Adding a list would introduce a maintenance burden and a
   schema the loader ignores. Rejected; the correct action is a documented verify-no-op.

## Design

Three README edits + one manifest verification, all additive:

1. **Selector table (## Change ids and selectors).** Add an `epic:all` row to the markdown table.
   Place it so it reads naturally with the other `epic:` forms (e.g. directly above `epic:0021`),
   "Resolves to" = "all active changes across every epic, `(epic, story)` ascending (legacy ids
   appended after)". Match the existing table's column style and tone.

2. **Command catalog (### Shipping — `/ptp:deploy`).** Add a ``**`/ptp:archive-and-deploy`**`` entry
   (command wrapped in backticks inside the bold, matching the existing ``**`/ptp:deploy`**`` entries) in
   the same bold-command + prose-description format as the neighboring `/ptp:deploy` /
   `/ptp:merge-to-master` entries. Describe it as: archive each resolved change through the existing
   archive gates in story order, then — only if every archive succeeded — run the deploy pipeline once
   on the current branch. Note it accepts a selector (including `epic:all`), refuses on `master`/`main`,
   and never self-approves — consistent with the 0009_02 contract, without restating skill internals.

3. **Quick-reference card.** Add a one-liner for `/ptp:archive-and-deploy` in a ship-related group, and
   ensure `epic:all` appears in the `Selectors (...)` line of the card so the card matches the prose
   table.

4. **Manifest verification (no edit).** Confirm `.claude-plugin/plugin.json` and
   `.claude-plugin/marketplace.json` contain no command list and that the new command is
   auto-discovered from `commands/archive-and-deploy.md`; record this as a verify-no-op task and in the
   spec as a "no manifest edit required" scenario.

## Risks

- **Wording drift from the 0009_02 contract.** Mitigation: the README entry stays high-level
  (selector, archive-then-deploy ordering, refuses on master, never self-approves) and defers detail
  to the command/skill; it must not contradict 0009_02. Reviewed against 0009_02's tasks/spec.
- **Selector-row ordering/semantics drift from 0009_01.** Mitigation: the `epic:all` row's "resolves
  to" text mirrors 0009_01's canonical ordering verbatim in meaning.
- **Premature merge before functional slices land.** This slice documents artifacts that 0009_01/02
  create; if applied/merged first, README would reference a command/selector that does not yet exist.
  Mitigation: stated dependency ordering — apply after 0009_01 and 0009_02.
- **Over-reaching the manifest.** Risk a maintainer adds a command list. Mitigation: explicit
  verify-no-op task + spec scenario documenting auto-discovery.

## Success criteria

- README "## Change ids and selectors" table includes an `epic:all` row whose resolution text matches
  slice 0009_01 (all active changes across every epic, `(epic, story)` ascending, legacy appended).
- README command catalog (Shipping subsection) lists `/ptp:archive-and-deploy` in the same format as
  `/ptp:archive` and `/ptp:deploy`.
- README Quick-reference card surfaces `/ptp:archive-and-deploy` and includes `epic:all` in the
  selectors line.
- `.claude-plugin` manifest is verified to require no command entry (auto-discovery), recorded
  explicitly.
- `npx -y openspec validate 0009_03_readme-and-registration --strict` passes.

## Assumptions

- **A1.** The README's "## Change ids and selectors" section IS the selector-grammar documentation, so
  the `epic:all` form is added there (the spec's conditional "if README has no selector-grammar
  section" branch does not apply — the section exists).
- **A2.** The Shipping subsection (not Step 5 — Archive, nor a new section) is the right home for the
  command, because `/ptp:archive-and-deploy` is an archive-then-*deploy* ship pipeline and its closest
  siblings (`/ptp:deploy`, `/ptp:merge-to-master`, `/ptp:deploy-pr-approved`) all live there.
- **A3.** `epic:all` resolution semantics are exactly as specified by slice 0009_01 (this slice only
  documents them; it does not define them).
- **A4.** No plugin version bump is required for a docs-only slice (out of scope; the maintainer bumps
  versions separately when shipping).
- **A5.** Claude Code auto-discovers `commands/*.md`; the manifest's absence of a command list is by
  design, not an omission — so no manifest edit is correct.
