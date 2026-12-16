# Add /ptp:backlog-add-multiple

## Why

Adding several epics to the backlog today means invoking `/ptp:backlog-add` once per epic, each with
its own free-text request.  A single command that splits one request into N deliverable epics and
creates them all removes that repetition, reusing the exact create path `/ptp:backlog-add` already
persists.

## What Changes

- **Add `commands/backlog-add-multiple.md`** — a new `/ptp:backlog-add-multiple` command that takes
  one free-text request, segments it into N deliverable-epic descriptions, and persists each as its
  own operation of the ordered write sequence (create carrying title and body, then `status: backlog`
  as the single commit), reusing `/ptp:backlog-add`'s create path with no new transport surface.  It
  mirrors `/ptp:backlog-add`'s outer-session flow (strip `model:` token, require a non-empty request
  or STOP, run the branch guard, start one `opus.high`-default `ptp-run-at-model` main run) and is
  autonomous.
- **Declare ownership** of the command on the `ptp-backlog` skill, beside `/ptp:backlog-add` and
  `/ptp:backlog-edit`; no new skill directory is created.
- **Add spec deltas** to the `backlog` capability: one requirement for the command's behavior and one
  for its README documentation, parallel to the existing `/ptp:backlog-add` requirements.
- **Document** `/ptp:backlog-add-multiple` in `README.md`'s command catalog and Quick-reference card.
- **Version**: bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` `0.14.4` →
  `0.15.0`, and add a `0.15.0` changelog row to `README.md`.

## Context

Part of splitting 'add ptp:backlog-add-multiple, ptp:backlog-draft-to-ready, and a markdown
readability/plain-English rule with blank lines excluded from the line budget' into slices
0077_01_backlog-add-multiple, 0077_02_backlog-draft-to-ready,
0077_03_markdown-readability-and-plain-english.  This slice has no dependencies.

## Build state

GREEN
