# Tasks

- [x] Create `skills/ptp-prompt-write/SKILL.md`, owner of `/ptp:prompt-write`: hybrid
      producer/consumer per `ptp-change-selector` §5 (cite, don't restate), the `prompt.md` shape
      (Understanding/Assumptions/Source), the no-accumulated-understanding STOP, and the
      `ptp-branch-guard` write-capable preamble. Verify: `node scripts/check-prompt-budgets.js`
      reports no new finding beyond baseline. [prose-exempt: `/ptp:prompt-write` invokers]
- [x] In that skill, state argument resolution: an existing change-id resolving to exactly one
      change → write there; no id/no match → allocate `XXXX_01_<desc>` per `ptp-change-selector`
      §4; a multi-change selector → STOP, ask for a bare id or `epic:XXXX story:NN`. Verify:
      `grep -c "ptp-change-selector" skills/ptp-prompt-write/SKILL.md` returns at least 1.
      [prose-exempt: `/ptp:prompt-write` invokers]
- [x] State that this command never auto-invokes `/ptp:plan`, `/ptp:brainstorm`,
      `/ptp:plan-multiple`, or `/ptp:full` — it only writes `prompt.md` and reports the change id
      plus a next-command suggestion. Verify: `grep -c "does not auto-invoke\|never auto-invoke"
      skills/ptp-prompt-write/SKILL.md` returns at least 1. [prose-exempt: `/ptp:prompt-write` invokers]
- [x] Create `commands/prompt-write.md` as a thin front door (`## Arguments` / `## Owner` /
      `## Report`) pointing at `skills/ptp-prompt-write/SKILL.md`, `argument-hint` describing the
      optional change-id/selector argument. Verify: `node scripts/check-prompt-budgets.js` reports
      no `ordinary-command-shape` or `command-owner-map` finding for this file. [prose-exempt: `/ptp:prompt-write` invokers]
- [x] Add the `/ptp:prompt-write` row to `skills/ptp/SKILL.md`'s command table in alphabetical
      position. Verify: `node scripts/check-prompt-budgets.js` reports no `router-body` finding. [prose-exempt: `/ptp:ptp` router readers]
- [x] Add `/ptp:prompt-write` to `README.md`'s command catalog and quick-reference card. Verify:
      `grep -c "ptp:prompt-write" README.md` returns at least 2. [prose-exempt: README readers]
- [x] Run `npx -y openspec validate 0068_02_prompt-write-command --strict` and confirm it exits 0.
- [x] Run `node scripts/ptp-compact-lint.js --workspace . --change 0068_02_prompt-write-command
      --assume-contract=ptp-compact` and confirm no `high` findings remain.
