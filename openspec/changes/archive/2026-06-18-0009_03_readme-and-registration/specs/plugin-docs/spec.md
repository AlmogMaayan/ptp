# plugin-docs — spec delta for `0009_03_readme-and-registration`

## ADDED Requirements

### Requirement: README command catalog lists `/ptp:archive-and-deploy`

The README command catalog SHALL list `/ptp:archive-and-deploy` alongside the other ptp commands, in
the same entry format used for the existing `/ptp:archive` and `/ptp:deploy` entries (the command name
wrapped in backticks inside a bold span — e.g. ``**`/ptp:archive-and-deploy`**`` — an em-dash, then a
prose description). The entry SHALL describe the command as: archive each
resolved change through the existing archive gates in story order, then run the deploy pipeline once on
the current branch only if every archive succeeded; it accepts a change selector (including `epic:all`),
refuses to run on `master`/`main`, and never self-approves a PR. The command SHALL also appear in the
README Quick-reference card.

#### Scenario: README documents /ptp:archive-and-deploy in the Shipping subsection

- **WHEN** a reader opens `README.md` at the Shipping subsection of the step-by-step workflow (where
  `/ptp:deploy` and `/ptp:merge-to-master` are documented)
- **THEN** a `/ptp:archive-and-deploy` entry is present in the same bold-command + prose format as its
  archive/deploy siblings, stating it archives each resolved change through the existing gates in story
  order and then deploys once on the current branch only if every archive succeeded, accepts a selector,
  refuses on `master`/`main`, and never self-approves

#### Scenario: Quick-reference card surfaces the command

- **WHEN** a reader scans the README Quick-reference card
- **THEN** a one-line `/ptp:archive-and-deploy` entry is present in a ship-related group, consistent with
  the prose catalog entry

### Requirement: README selector grammar documents the `epic:all` form

The README selector-grammar documentation SHALL include the `epic:all` form. Because `README.md`
contains a selector-grammar table under **## Change ids and selectors**, an `epic:all` row SHALL be
added to that table, with resolution text matching slice 0009_01 — all active changes across every epic,
`(epic, story)` ascending, with legacy/unprefixed ids appended after. The `epic:all` form SHALL also
appear in the Quick-reference card's selectors line so the two representations stay consistent.

#### Scenario: selector table includes an epic:all row matching slice 0009_01 semantics

- **WHEN** a reader opens the README **## Change ids and selectors** selector table
- **THEN** an `epic:all` row is present whose "resolves to" text states all active changes across every
  epic in `(epic, story)` ascending order with legacy ids appended after — the same semantics slice
  0009_01 defines for the `epic:all` selector

#### Scenario: Quick-reference card selectors line includes epic:all

- **WHEN** a reader scans the Quick-reference card's `Selectors (...)` line
- **THEN** `epic:all` is listed alongside the other selector forms (`epic:XXXX`, `epic:XXXX story:NN`,
  `story:NN`, bare id, omit), consistent with the prose selector table

### Requirement: command registration is consistent with the plugin's discovery mechanism

Command registration SHALL be consistent with how the plugin discovers commands. The ptp plugin
auto-discovers slash commands from `commands/*.md`; the `.claude-plugin` manifest files
(`plugin.json`, `marketplace.json`) do not enumerate commands. Therefore the new
`/ptp:archive-and-deploy` command SHALL require no manifest command entry, and this slice SHALL make no
manifest edit — it SHALL verify (as a no-op) that neither manifest file contains a command list.

#### Scenario: manifest needs no command entry (auto-discovery verify-no-op)

- **WHEN** the `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` files are inspected for
  the new `/ptp:archive-and-deploy` command's registration
- **THEN** neither manifest enumerates commands, the command is auto-discovered from
  `commands/archive-and-deploy.md`, and no manifest edit is required or made by this slice
