# Tasks

- [x] Create `commands/brainstorm-decompose.md` as a self-owning command mirroring
      `commands/plan-multiple.md`: the three beats, the `BRAINSTORM-DECOMPOSE-SLICES` /
      `BRAINSTORM-DECOMPOSE-FALLBACK` return grammar (cite plan-multiple, don't restate), the
      per-slice `/ptp:brainstorm` member contract, and the no-re-cut / read-only-input / no-`model:`
      simplifications. Verify: `grep -c "BRAINSTORM-DECOMPOSE-SLICES" commands/brainstorm-decompose.md`
      returns at least 1. [prose-exempt: `/ptp:brainstorm-decompose` invokers]
- [x] Add `{ file: 'commands/brainstorm-decompose.md', rule: 'ordinary-command-body', reason: 'owner
      command: owns the brainstorm-decompose protocol, no owning skill' }` to the `EXEMPTIONS` array
      in `scripts/check-prompt-budgets.js`. Verify: `node scripts/check-prompt-budgets.js` prints no
      `owner-command-unlisted` or `ordinary-command-body` finding for that file.
      [prose-exempt: `scripts/check-prompt-budgets.js` budget checker]
- [x] Add the `commands/brainstorm-decompose.md | commands/brainstorm-decompose.md` self-owning row
      to `skills/ptp/SKILL.md`'s command table, alphabetically before the `brainstorm-full.md` row.
      Verify: `node scripts/check-prompt-budgets.js` prints no `command-owner-map` or `router-body`
      finding. [prose-exempt: `ptp` router readers]
- [x] Add `/ptp:brainstorm-decompose` to `README.md`'s Plan command catalog and the quick-reference
      card. Verify: `grep -c "ptp:brainstorm-decompose" README.md` returns at least 2.
      [prose-exempt: README readers]
- [x] Add a `**0.11.0**` changelog row to `README.md` describing the new command (epic 0070). Verify:
      `grep -c "0.11.0" README.md` returns at least 1. [prose-exempt: README readers]
- [x] Bump `version` to `0.11.0` in `.claude-plugin/plugin.json` and in `.claude-plugin/marketplace.json`
      (the nested `plugins[0].version`). Verify: `grep -c '"version": "0.11.0"'
      .claude-plugin/plugin.json .claude-plugin/marketplace.json` reports each file matches once.
      [prose-exempt: plugin loader and `/ptp:version`]
- [x] Final verification: run `npx -y openspec validate 0070_01_brainstorm-decompose-command --strict`
      (exits 0), `node scripts/ptp-compact-lint.js --workspace . --change
      0070_01_brainstorm-decompose-command --assume-contract=ptp-compact` (no high findings), and
      `node scripts/ptp-test.js 0070_01_brainstorm-decompose-command` (exits 0). Verifies:
      `commands/brainstorm-decompose.md`, `skills/ptp/SKILL.md`, `scripts/check-prompt-budgets.js`,
      `README.md`, and the change's spec deltas.
