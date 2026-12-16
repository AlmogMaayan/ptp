# `/ptp:backlog-run` accepts an optional ticket selector

## Why

Today `/ptp:backlog-run` refuses all free text and always iterates the whole ready set.

A user who wants to run one specific ready epic cannot ask for it.

This slice reverses that stance by adding one token that selects a single ready entry to run.

## Source

Part of splitting 'allow ptp:backlog-run to accept the ticket title as parameter to the ticket to run or the ticket github id. also ptp:backlog status should also display the ticket title and github id. also rename the parameter rounds:{number} to count:{number}' into slices 0078_01_rename-rounds-token-to-count, 0078_02_backlog-run-ticket-selector, 0078_03_backlog-view-title-and-github-id. This slice depends on 0078_01_rename-rounds-token-to-count.

## What Changes

A new per-invocation token, `ticket:<value>`, owned by `ptp-backlog-run`.  `<value>` is the entry's board node `id` or its exact `title` (double-quoted when it contains whitespace).  It selects one **ready** entry to run, then the run stops.

- **`specs/backlog-run/spec.md` (delta)**: the requirement *The runner accepts no selector and no other per-invocation token* is removed and re-added as *The runner accepts an optional ticket selector and the `count:` token*, reversing the stance.  The new requirement defines the grammar, id-first-then-title resolution against the ready set, the ready-only gate, `ticket:`/`count:` mutual exclusion, the single-epic effective-cap-1 run that reuses the existing terminal ladder, and the README documentation obligation.

- **`skills/ptp-backlog-run/SKILL.md`**: the *Residual-argument refusal* section is rewritten so the residual after `count:` strip is matched against the `ticket:` grammar before any refusal; a new section documents the `ticket:` token, its one quoted-body delta from `count:`, resolution precedence, the ready gate, the `count:` mutual exclusion, and selector-mode's effective cap of 1.

- **`commands/backlog-run.md`**: `argument-hint` and `## Arguments` gain the optional `ticket:<value>` token.

- **`README.md`**: the *Per-invocation switches* section, the command-catalog line, and the Quick-reference line note the `ticket:` selector; a `0.16.0` changelog row is added.

- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to `0.16.0` (idempotent with the sibling slices).

No read path, write path, take/write protocol, or existing grammar mechanic changes; a selected epic goes through the same take → inline `ptp-full` → WRITE 2 flow.

## Build state

GREEN
