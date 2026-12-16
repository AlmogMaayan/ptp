# Backlog view shows title and GitHub id

## Why

A user reading `/ptp:backlog` cannot see, per entry, the ticket title and the id they must hand to `/ptp:backlog-edit` or `/ptp:backlog-run` next to each other.  Surfacing both makes the board view a usable index for the other backlog commands.

## Source

Part of splitting 'allow ptp:backlog-run to accept the ticket title as parameter to the ticket to run or the ticket github id. also ptp:backlog status should also display the ticket title and github id. also rename the parameter rounds:{number} to count:{number}' into slices 0078_01_rename-rounds-token-to-count, 0078_02_backlog-run-ticket-selector, 0078_03_backlog-view-title-and-github-id.  This slice has no dependencies.

## What Changes

The changes are captured as spec deltas to two capabilities: `backlog` (the view's per-entry rendering) and `plugin-docs` (README documentation and the version bump).

- **The "GitHub id" is the board item node `id`.**  The read produces only opaque GraphQL node ids, never a human issue/PR number (brainstorm.md).  The view shows the entry's board item node `id` — the value `/ptp:backlog-edit` already takes and slice `0078_02` will teach `/ptp:backlog-run` to take — labeled honestly as the board node id, never as a human issue/PR number.

- **`specs/backlog/spec.md` (MODIFIED)**: the `/ptp:backlog` view requirement gains an obligation that each rendered entry surfaces its ticket **title** and its board item node **`id`** as the GitHub board node id, and that the ready-set rows carry the same title and id, so a user can copy a run selector directly.  A new scenario covers it.

- **`skills/ptp-backlog/SKILL.md`**: the view-rendering prose is updated to require the title and the board node id in the entries table and the ready-set rows, with the honest label.  No contract on identity, the read path, or the write path changes.

- **`commands/backlog.md`**: the `## Report` guidance names the title and GitHub id as part of the rendered view.

- **`README.md`**: the `/ptp:backlog` command-catalog row and Quick-reference line note that the view shows each entry's title and GitHub board node id.

- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.16.0` and record a `0.16.0` changelog row.

This slice touches no read path, no write path, and no token parsing.

## Build state

GREEN
