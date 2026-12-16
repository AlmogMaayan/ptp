## 1. Command and ownership

- [x] 1.1 Create `commands/backlog-draft-to-ready.md` mirroring `commands/backlog-add.md`'s
  outer-session shape (frontmatter `description` + `argument-hint`, `## Arguments` with no positional
  argument, `## Owner` invoking `ptp-backlog`, `## Report`); its body SHALL author the bulk-promotion
  behavior `specs/backlog/spec.md` specifies, which the command carries directly.
  verify: `grep -q "ptp-backlog" commands/backlog-draft-to-ready.md && grep -q "argument-hint" commands/backlog-draft-to-ready.md`.
  [prose-exempt: users and the ptp-backlog skill]

- [x] 1.2 In `skills/ptp-backlog/SKILL.md`, add an `Owns command: /ptp:backlog-draft-to-ready` line in
  the Owned-commands block beside the existing `backlog-add` / `backlog-edit` lines.
  verify: `grep -c "Owns command: /ptp:backlog-draft-to-ready" skills/ptp-backlog/SKILL.md` prints 1.
  [prose-exempt: ptp command-ownership resolver]

## 2. Transition table performer

- [x] 2.1 In `skills/ptp-backlog/references/status-transitions.md`, add
  `/ptp:backlog-draft-to-ready` as a second performer on the `backlog` → `ready` row, and update the
  opening prose that names three performing commands to count this one.
  verify: `grep -c "backlog-draft-to-ready" skills/ptp-backlog/references/status-transitions.md` prints at least 1, and the `backlog` → `ready` row names both performers.
  [prose-exempt: readers of the backlog status-transition table]

## 3. README documentation

- [x] 3.1 Add a `/ptp:backlog-draft-to-ready` entry to `README.md`'s backlog command catalog and a
  line to its Quick-reference card, in each location's existing format, per proposal.md.
  verify: `grep -c "backlog-draft-to-ready" README.md` prints at least 2.
  [prose-exempt: README readers]

## 4. Version and changelog

- [x] 4.1 Set `.claude-plugin/plugin.json` `"version"` to `"0.15.0"`.
  verify: `node -e "if(require('./.claude-plugin/plugin.json').version!=='0.15.0')process.exit(1)"`.

- [x] 4.2 Set `.claude-plugin/marketplace.json` `plugins[0].version` to `"0.15.0"`.
  verify: `node -e "const a=require('./.claude-plugin/plugin.json').version,b=require('./.claude-plugin/marketplace.json').plugins[0].version;if(a!==b||a!=='0.15.0')process.exit(1)"`.

- [x] 4.3 Insert one `**0.15.0**` row atop `README.md`'s `## Changelog` table, above the current top
  row, naming the new `/ptp:backlog-draft-to-ready` command (0077_02).
  verify: `grep -c "^| \*\*0\.15\.0\*\* |" README.md` prints 1.
  [prose-exempt: README changelog readers]

## 5. Final verification

- [x] 5.1 Verify the whole change: both spec deltas validate and the compact lint reports no
  keyed-budget overrun (verifies `specs/backlog/spec.md`, `specs/plugin-docs/spec.md`,
  `commands/backlog-draft-to-ready.md`, `skills/ptp-backlog/SKILL.md`,
  `skills/ptp-backlog/references/status-transitions.md`, the manifests, and `README.md`).
  verify: `npx -y openspec validate 0077_02_backlog-draft-to-ready --strict` exits 0, and
  `node scripts/ptp-compact-lint.js --assume-contract=ptp-compact --change 0077_02_backlog-draft-to-ready`
  reports no keyed-budget overrun.
