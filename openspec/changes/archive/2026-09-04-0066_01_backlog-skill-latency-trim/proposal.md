# Trim the always-loaded cost of the backlog skill contract

## Why

Every `/ptp:backlog*` invocation loads `skills/ptp-backlog/SKILL.md` (4849 words) and
`skills/ptp-github-projects-gh/SKILL.md` (9120 words) whole before any operation runs, even a
read-only `/ptp:backlog` that never touches the write path or the historical scope note carried in
those files. Two sizeable operation-scoped sections sit in that always-loaded path with no read-time
reader, adding avoidable latency to every backlog command.

## What Changes

- **`skills/ptp-github-projects-gh/SKILL.md` §*The content-body mutation route*** (~103 lines,
  write-path-only) moves **byte-identically** to a new
  `skills/ptp-github-projects-gh/references/content-body-mutation-route.md`, loaded only when writing
  a non-draft item's content title/body through the GraphQL passthrough.
- **`skills/ptp-backlog/SKILL.md` §*What `0036_01` did not ship*** (~28 lines, an explicitly
  historical scope note) moves **byte-identically** to a new
  `skills/ptp-backlog/references/slice-0036_01-scope-note.md`, loaded only when auditing that slice.
- Each main file's `## Section index` gains one entry for its new reference; each reference gains a
  `> Loaded … when:` loader line matching the existing references.
- The three active-surface citations that pointed **into** the moved mutation section
  (`skills/ptp-github-projects-gh/SKILL.md:416`, `:891`, and
  `skills/ptp-github-projects-gh/references/the-shell-invocation-contract.md:200`) are re-pointed to
  the new reference file. No other prose is reworded; no consumer-visible behavior changes.
- **`README.md`** gains a changelog row; **`.claude-plugin/plugin.json`** and
  **`.claude-plugin/marketplace.json`** are version-bumped in lockstep.

## Capabilities

### New Capabilities

<!-- none -->

### Modified Capabilities

- `prompt-compaction`: the sectioning contract is extended so operation-scoped or historical prose
  needed only on a specific trigger SHALL be moved to a trigger-scoped reference to bound read-time
  entry-point load **even when its `SKILL.md` is under the 10,000-word ceiling**, under the same
  byte-identical manner the ceiling rule already fixes, with anchor citations into moved text
  re-pointed.

## Impact

- Documentation-surface only: two `skills/**/SKILL.md` files shrink, two `references/*.md` files are
  added, three citations re-point. No command, script, workflow, or runtime code changes.
- `/ptp:backlog` and the other backlog commands load ~1250 fewer words up front; the moved prose loads
  only on its own operation's trigger. Every schema, verdict, refusal ground, and cite-not-restate
  relationship resolves identically.

## Build state

GREEN
