# Rename the `rounds:` per-invocation token to `count:`

## Why

The `/ptp:backlog-run` per-invocation token is being renamed from `rounds:{count}` to `count:{count}`.  This is a vocabulary rename with no behavior change: same grammar, same default of 5, same refusal rules.

## Source

Part of splitting 'allow ptp:backlog-run to accept the ticket title as parameter to the ticket to run or the ticket github id. also ptp:backlog status should also display the ticket title and github id. also rename the parameter rounds:{number} to count:{number}' into slices 0078_01_rename-rounds-token-to-count, 0078_02_backlog-run-ticket-selector, 0078_03_backlog-view-title-and-github-id.  This slice has no dependencies.

## What Changes

A hard rename of the literal token spelling only — no `rounds:` alias, per this repo's no-back-compat rule for internal tooling (brainstorm.md).  A residual `rounds:…` argument then refuses under the existing residual-argument rule.

- **`specs/backlog-run/spec.md` (delta)**: the requirement whose header names the token is removed and re-added as `The count:{count} per-invocation token`; every other requirement that names the token is reproduced in full with `rounds:` substituted to `count:`.  The behavioral nouns `round`, `round cap`, and the `rounds exhausted` terminal-state literal are left unchanged — they are not the token.

- **`skills/ptp-backlog-run/SKILL.md`**: every `rounds:` occurrence renamed to `count:`, including the worked-recognition table, the `backlog.rounds` config-key reference (`backlog.count`), the "read `rounds:` for `fast:`" pointer, the capitalized non-candidate example (`Rounds:3` → `Count:3`), and the substring non-candidate example (`backgrounds:3` → `account:3`).

- **`commands/backlog-run.md`**: `argument-hint` and the `## Arguments` line renamed to `count:{count}`.

- **`README.md`**: the *Per-invocation switches* row, the command-catalog line, the Quick-reference lines, and the switches summary renamed to `count:`; a changelog row added.

- **Cross-references renamed**: `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog/references/read-protocol.md`, `skills/ptp-backlog/references/slice-0036_01-scope-note.md`, and `commands/effort.md` (whose `mode:`-stripping example names the `rounds:{count}` token), so no artifact names a token that no longer exists.

- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.16.0` and add the changelog row.

No read path, write path, grammar mechanic, or terminal-state literal changes.

## Build state

GREEN
