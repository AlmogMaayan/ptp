## ADDED Requirements

### Requirement: README shows the scored default of models.brainstorm

The `models.brainstorm` row of `README.md`'s *Key reference* table SHALL show the default `scored per task` and say that brainstorm reviews default to `opus.high`.  Both manifests SHALL move to 0.55.0, with one changelog row tagged `0113_02` above the previous top row.

#### Scenario: Versions and changelog agree

- **WHEN** `node scripts/check-version-consistency.js` runs
- **THEN** it exits 0
