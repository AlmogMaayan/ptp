# Tasks

- [x] In `skills/ptp-full/SKILL.md` Phase A, before step 1's `plan-multiple` invocation, add the
      `prompt.md` check: existing folder holding `prompt.md` but neither `brainstorm.md` nor
      `proposal.md` → materialize `prompt.md` verbatim into `brainstorm.md` (one-line provenance
      comment), then invoke `plan-multiple` with the same id as today. Verify: `grep -c "prompt.md"
      skills/ptp-full/SKILL.md` returns at least 1. [prose-exempt: `/ptp:full` invokers]
- [x] State the precedence rule: an existing `brainstorm.md`/`proposal.md` wins outright and
      `prompt.md` is left unread, which is what makes the check safe to run unconditionally. Verify:
      `grep -c "Precedence" skills/ptp-full/SKILL.md` returns at least 1. [prose-exempt: `/ptp:full` invokers]
- [x] State the non-goal: this slice touches only `/ptp:full`/`ptp-full`; `/ptp:plan`,
      `/ptp:brainstorm`, `/ptp:plan-multiple`, `/ptp:analyze` are unchanged, widening them is a
      follow-up. Verify: `grep -c "non-goal" skills/ptp-full/SKILL.md` returns at least 1.
      [prose-exempt: `/ptp:full` invokers]
- [x] Add one sentence to `commands/full.md`'s `## Arguments` noting the `prompt.md` check lives
      inside `ptp-full`; no argument-hint or token-stripping change. Verify: `grep -c "prompt.md"
      commands/full.md` returns at least 1. [prose-exempt: `/ptp:full` invokers]
- [x] Run `npx -y openspec validate 0068_03_full-consumes-prompt-md --strict` and confirm it exits 0.
- [x] Run `node scripts/ptp-compact-lint.js --workspace . --change 0068_03_full-consumes-prompt-md
      --assume-contract=ptp-compact` and confirm no `high` findings remain.
