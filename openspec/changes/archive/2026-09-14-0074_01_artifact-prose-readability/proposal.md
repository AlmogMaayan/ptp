# Artifact prose readability rule

## Why

Change-folder markdown is written to be scanned, but nothing in the contract steers its prose toward
readability.  Long run-on sentences and single-spaced sentence boundaries make the artifacts harder
to read and review.  A stated authoring rule fixes this once, in the contract's single owner.

## What Changes

- **Add a `## 4. Prose readability` section** to the contract owner
  `skills/ptp-artifact-contract/SKILL.md`, renumbering the current `## 4` (version and legacy
  interpretation) to `## 5`.  The section states two rules for every markdown file a ptp writer
  creates or edits under `openspec/changes/<id>/`: short one-point sentences, and two spaces between
  sentences inside prose paragraphs.  It marks the rule as authoring style, not linter-enforced, and
  changing no artifact's meaning or word budget.
- **Add one requirement** to the `compact-artifact-contract` capability spec (delta), parallel to its
  existing current-state-only requirement, so the capability stays in step with the owner.
- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.13.0` →
  `0.13.1`, and add a `0.13.1` changelog row to `README.md`.

## Build state

GREEN
