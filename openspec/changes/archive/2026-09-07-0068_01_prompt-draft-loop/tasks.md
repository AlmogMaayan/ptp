# Tasks

- [x] Create `skills/ptp-prompt-draft/SKILL.md` as the owner of `/ptp:prompt` and `/ptp:prompt-fix`,
      front matter naming both owned commands (mirroring `ptp-full`'s "Owns command:" declaration
      style). State: purely conversational, no `ptp-run-at-model`, no branch guard, no file writes,
      `AskUserQuestion` permitted. Verify: `node scripts/check-prompt-budgets.js` reports no new
      finding beyond the pre-existing baseline. [prose-exempt: `/ptp:prompt`/`/ptp:prompt-fix` main-session readers]
- [x] In that skill, state the `/ptp:prompt` behavior: take the free-text request, restate the
      assistant's understanding as a short structured summary (what it will do, key assumptions),
      and ask the user to confirm or correct it — never write a file. Verify: `grep -c
      "no file" skills/ptp-prompt-draft/SKILL.md` returns at least 1. [prose-exempt: `/ptp:prompt` invokers]
- [x] In that skill, state the `/ptp:prompt-fix` behavior: take a correction, merge it into the held
      understanding from the same conversation, and restate the updated understanding. Verify:
      `grep -c "prompt-fix" skills/ptp-prompt-draft/SKILL.md` returns at least 1. [prose-exempt: `/ptp:prompt-fix` invokers]
- [x] Create `commands/prompt.md` as a thin front door (`## Arguments` / `## Owner` / `## Report`)
      pointing at `skills/ptp-prompt-draft/SKILL.md`, `argument-hint` describing free-text input.
      Verify: `node scripts/check-prompt-budgets.js` reports no `ordinary-command-shape` or
      `command-owner-map` finding for this file. [prose-exempt: `/ptp:prompt` invokers]
- [x] Create `commands/prompt-fix.md` as a thin front door pointing at the same skill,
      `argument-hint` describing correction text. Verify: same check as above. [prose-exempt: `/ptp:prompt-fix` invokers]
- [x] Add both command rows to `skills/ptp/SKILL.md`'s command table in alphabetical position.
      Verify: `node scripts/check-prompt-budgets.js` reports no `router-body` finding. [prose-exempt: `/ptp:ptp` router readers]
- [x] Add `/ptp:prompt` and `/ptp:prompt-fix` to `README.md`'s command catalog and quick-reference
      card. Verify: `grep -c "ptp:prompt" README.md` returns at least 2 (excluding `prompt-fix`/
      `prompt-write` matches counted separately). [prose-exempt: README readers]
- [x] Raise the `prompt-compaction` skill-description-total budget from 800 to 830 in both
      `scripts/check-prompt-budgets.js`'s `SKILL_DESC_TOTAL` and the matching `prompt-compaction`
      spec-delta MODIFIED requirement, for the new `ptp-prompt-draft` description, keeping the
      checker and the spec in sync. Verify: `node scripts/check-prompt-budgets.js` exits 0.
      [prose-exempt: prompt-compaction spec readers]
- [x] Run `npx -y openspec validate 0068_01_prompt-draft-loop --strict` and confirm it exits 0.
- [x] Run `node scripts/ptp-compact-lint.js --workspace . --change 0068_01_prompt-draft-loop
      --assume-contract=ptp-compact` and confirm no `high` findings remain.
