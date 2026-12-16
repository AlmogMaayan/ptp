# Design — 0009_03_readme-and-registration

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the tasks in
> `tasks.md` task-by-task.

**Goal:** Make `/ptp:archive-and-deploy` and the `epic:all` selector discoverable in `README.md`, and
verify the `.claude-plugin` manifest needs no command entry — a behavior-neutral docs/registration slice.

**Architecture:** Documentation-only. Three additive edits to `README.md` (selector table, Shipping
subsection, Quick-reference card) plus one manifest verification (a no-op). No source code, no command/
skill logic, no tests. The `README.md` and `.claude-plugin` files are touched only in apply, not in this
planning slice.

## Which README sections change, and how

```
README.md
  ## Change ids and selectors   (≈ lines 199-221)
    └── selector table          → ADD row: | epic:all | all active changes across every epic,
        (existing rows:                       (epic, story) ascending (legacy ids appended after) |
         epic:0021 / epic:0021 story:01 /     placed with the other epic: forms (e.g. above epic:0021)
         story:01 / bare id / (omitted))

  ## The step-by-step workflow
    └── ### Shipping — /ptp:deploy   (≈ lines 306-326)
          (existing entries:          → ADD entry **`/ptp:archive-and-deploy`** in the SAME
           /ptp:deploy,                  bold-command + prose format as /ptp:deploy and
           /ptp:deploy-pr-approved,      /ptp:merge-to-master: archive each resolved change
           /ptp:merge-to-master)        through the existing gates in story order, then deploy
                                        once on the current branch only if every archive
                                        succeeded; selector incl. epic:all; refuses on
                                        master/main; never self-approves.

  ## Quick-reference card          (≈ lines 350-407)
    ├── ship-related group          → ADD /ptp:archive-and-deploy one-liner
    └── Selectors (...) line         → ENSURE epic:all is listed (alongside
        (line 402)                     epic:0021 | epic:0021 story:01 | story:01 | <bare-id> | (omit))
```

### Matching the existing `/ptp:archive` and `/ptp:deploy` format

The README catalog entries use a consistent shape: ``**`/ptp:command "<args>"`**`` (or
``**`/ptp:command`**``) — the command name wrapped in backticks *inside* the bold — then an em-dash, then
a prose description in the same voice. The `/ptp:archive` entry (Step 5) and
the `/ptp:deploy` / `/ptp:merge-to-master` entries (Shipping) are the templates. The new
`/ptp:archive-and-deploy` entry MUST follow that shape exactly — bold command, em-dash, prose — so it is
visually and tonally indistinguishable from its siblings. It is placed in the Shipping subsection (not
Step 5 — Archive) because it terminates in a deploy and its closest siblings live there.

### The `epic:all` selector row

The selector table (## Change ids and selectors) lists `epic:0021`, `epic:0021 story:01`, `story:01`,
bare id, and *(omitted)*. The `epic:all` row's "Resolves to" text mirrors slice 0009_01's canonical
resolution: **all active changes across every epic, `(epic, story)` ascending, legacy/unprefixed ids
appended after**. The Quick-reference card's `Selectors (...)` line is a condensed single-line echo of
this table and gains `epic:all` so the two stay consistent.

## Manifest: auto-discovery (verify-no-op), not a manual edit

Finding (confirmed by reading both files):

- `.claude-plugin/plugin.json` — name/description/version/author/homepage/repository/license/keywords.
  **No command list.**
- `.claude-plugin/marketplace.json` — marketplace metadata + a single `plugins[]` entry pointing at
  `"source": "./"`. **No command list.**

Claude Code auto-discovers slash commands from `commands/*.md`. The `commands/archive-and-deploy.md` that
slice 0009_02 creates is therefore registered automatically with no manifest entry. Consequently the
manifest task in this slice is a **verify-no-op**: confirm neither manifest file enumerates commands and
make no edit. The spec encodes this as a scenario so a future maintainer does not add a redundant list.

## Out of scope — already handled by 0009_02

The §5 set-capable-consumer registration (`archive-and-deploy` added to the Role B list in
`skills/ptp-change-selector/SKILL.md`) is owned by slice 0009_02 — confirmed in
`openspec/changes/0009_02_archive-and-deploy-command/tasks.md` task 3.1 ("In
`skills/ptp-change-selector/SKILL.md` §5, add `archive-and-deploy` to the Role B … list") and its
verification task 4.3. This slice does NOT touch §5; doing so would duplicate 0009_02's edit.

## Files

- **Modify (in apply, not this slice):** `README.md` — selector table, Shipping subsection,
  Quick-reference card.
- **Verify only (no edit):** `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`.

## Test plan

Markdown/JSON artifacts — no executable test suite. Verification is contract review of the (planned)
README edits against the spec delta plus an OpenSpec validation:

- Confirm the selector table has an `epic:all` row with the canonical-ordering resolution text.
- Confirm the Shipping subsection has a `/ptp:archive-and-deploy` entry matching the
  `/ptp:archive` / `/ptp:deploy` format.
- Confirm the Quick-reference card surfaces `/ptp:archive-and-deploy` and lists `epic:all` in the
  selectors line.
- Confirm `.claude-plugin/plugin.json` and `marketplace.json` contain no command list and no edit was
  needed.
- `npx -y openspec validate 0009_03_readme-and-registration --strict` passes.

## Rollback

Purely additive and docs-only. Rollback = revert the three `README.md` edits. The manifest is unchanged,
so there is nothing to roll back there. No data or state migration.
