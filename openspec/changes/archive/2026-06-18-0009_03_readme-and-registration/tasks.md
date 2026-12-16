# Tasks — 0009_03_readme-and-registration

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement task-by-task.
> These are documentation (markdown) + manifest (JSON) artifacts — no executable test suite.
> "Verification" means contract review of the authored edits against the spec delta plus an OpenSpec
> validation. This slice EDITs `README.md` only (selector table, Shipping subsection, Quick-reference
> card) and VERIFIES `.claude-plugin/plugin.json` + `marketplace.json` (no edit). DEPENDS ON
> `0009_01_epic-all-selector` (the `epic:all` grammar it documents) and `0009_02_archive-and-deploy-command`
> (the command it documents); apply after both. The §5 set-capable-consumer registration is OUT OF
> SCOPE here — already owned by 0009_02 (its task 3.1).

## 1. Document the `epic:all` selector in the README selector table

- [x] 1.1 In `README.md` under **## Change ids and selectors**, add an `epic:all` row to the selector
      markdown table (the one listing `epic:0021`, `epic:0021 story:01`, `story:01`, bare id,
      *(omitted)*). Place it naturally with the other `epic:` forms (e.g. directly above the
      `epic:0021` row). Set the "Resolves to" cell to "all active changes across every epic,
      `(epic, story)` ascending (legacy ids appended after)" — matching slice 0009_01's canonical
      resolution. Match the existing table's column style and tone; change no other row.

## 2. Document `/ptp:archive-and-deploy` in the README command catalog

- [x] 2.1 In `README.md` under **## The step-by-step workflow → ### Shipping — `/ptp:deploy`**, add a
      ``**`/ptp:archive-and-deploy`**`` entry (the command wrapped in backticks inside the bold, matching
      the existing entries such as ``**`/ptp:deploy`**``) in the same bold-command + em-dash + prose format
      as the neighboring `/ptp:deploy` and `/ptp:merge-to-master` entries. Describe it as: archive each
      resolved change through the existing archive gates in story order, then — only if every archive
      succeeded — run the deploy pipeline **once** on the current feature branch. State that it accepts
      a selector (including `epic:all`), refuses on `master`/`main`, does not cut a branch, and never
      self-approves a PR. Keep it high-level (defer detail to the command/skill); do not contradict the
      0009_02 contract; do not restate skill internals. Change no existing entry.

## 3. Surface the command and selector in the Quick-reference card

- [x] 3.1 In `README.md` under **## Quick-reference card**, add a one-line `/ptp:archive-and-deploy`
      entry in a ship-related group (near the `/ptp:merge-to-master` / deploy lines), in the card's
      terse one-liner style.
- [x] 3.2 In the same card, ensure the `Selectors (...)` line includes `epic:all` alongside the
      existing `epic:0021 | epic:0021 story:01 | story:01 | <bare-id> | (omit = all active)` forms, so
      the card stays consistent with the prose selector table edited in task 1.1.

## 4. Verify the `.claude-plugin` manifest needs no command entry (verify-no-op)

- [x] 4.1 Read `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` and CONFIRM neither
      file contains a command list / command enumeration. Because Claude Code auto-discovers commands
      from `commands/*.md`, `commands/archive-and-deploy.md` (added by slice 0009_02) is registered
      automatically. Make **NO edit** to either manifest file. Record in the apply notes that this was a
      verified no-op (auto-discovery), not an edit.

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Confirm the `README.md` selector table under **## Change ids and selectors** has an `epic:all`
      row whose resolution text matches slice 0009_01 (all active changes across every epic,
      `(epic, story)` ascending, legacy appended).
- [x] 5.2 Confirm the `README.md` Shipping subsection lists `/ptp:archive-and-deploy` in the same format
      as `/ptp:archive` and `/ptp:deploy`, with the archive-then-deploy ordering, selector support,
      refuses-on-master, and never-self-approve points present and consistent with 0009_02.
- [x] 5.3 Confirm the `README.md` Quick-reference card surfaces `/ptp:archive-and-deploy` and that its
      `Selectors (...)` line includes `epic:all`.
- [x] 5.4 Confirm `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` contain no command
      list and that no manifest edit was made (auto-discovery verify-no-op). VERIFIED NO-OP: both manifests
      contain only metadata fields (name, description, version, author, etc.) — no command list. Auto-discovery
      from commands/*.md handles registration.
- [x] 5.5 Confirm the §5 set-capable-consumer registration in `skills/ptp-change-selector/SKILL.md` was
      NOT touched by this slice (it is owned by 0009_02).
- [x] 5.6 Run `npx -y openspec validate 0009_03_readme-and-registration --strict` and confirm it passes.
