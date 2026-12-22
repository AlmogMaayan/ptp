## ADDED Requirements

### Requirement: README documents the prompt-full commands and their release

`README.md` SHALL list both commands in the Prompt table after `/ptp:prompt-new`, the quick-reference card, the `model:` and `codex-model:` switch rows and the read-back paragraph.  Its Skills list SHALL name `ptp-prompt-full`.

Both manifests SHALL move to the next minor version, with one changelog row tagged `0112_02` above the previous top row.

#### Scenario: Versions and changelog agree

- **WHEN** `node scripts/check-version-consistency.js` runs
- **THEN** it exits 0, and the older rows are unchanged
