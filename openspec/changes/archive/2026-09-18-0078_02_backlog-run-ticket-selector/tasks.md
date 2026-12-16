# Tasks — 0078_02_backlog-run-ticket-selector

> Applied after `0078_01_rename-rounds-token-to-count`, whose `count:` rename this slice's prose
> references.  All edits are prose-only.  Do NOT edit `openspec/specs/*/spec.md` directly — the
> canonical spec is synced from this change's delta at archive time.

## 1. Skill — the `ticket:` token section
- [x] 1.1 In `skills/ptp-backlog-run/SKILL.md` add a `ticket:` section: owned here, recognition by reference to `ptp-run-at-model`, the quoted-body delta from `count:`, id-first-then-title resolution against the recomputed ready set, the ready-only gate, the not-ready and ambiguous-title refusals, and selector-mode's effective cap of 1; verify: `rg -n 'ticket:' skills/ptp-backlog-run/SKILL.md` matches the new section. [prose-exempt: ptp-backlog-run readers]

## 2. Skill — residual-argument refusal and count exclusion
- [x] 2.1 In `skills/ptp-backlog-run/SKILL.md` rewrite the *Residual-argument refusal* section so the residual after `count:` strip is matched against the `ticket:` grammar first and refused only if it matches neither, state that a quoted `ticket:` body is recognized as a single unit before either token's candidacy runs so a `count:`/`ticket:` substring inside it is not a candidate and does not trip the mutual exclusion, and state that `ticket:` and `count:` are mutually exclusive and supplying both refuses; verify: `rg -n 'mutually exclusive|neither' skills/ptp-backlog-run/SKILL.md` matches. [prose-exempt: ptp-backlog-run readers]

## 3. Skill — announcement and one-epic invariant
- [x] 3.1 In `skills/ptp-backlog-run/SKILL.md` state that in selector mode the blast-radius announcement's projected list is the one selected epic and its cap source is the selector, that a selected run trivially satisfies the one-epic-at-a-time and no-fan-out invariants, and that the terminal report states that a selector was in effect; verify: `rg -n 'selected epic' skills/ptp-backlog-run/SKILL.md` matches and `rg -n 'selector was in effect' skills/ptp-backlog-run/SKILL.md` matches. [prose-exempt: ptp-backlog-run readers]

## 4. Command file
- [x] 4.1 In `commands/backlog-run.md` add the optional `ticket:<value>` token to `argument-hint` and to the `## Arguments` line, noting it selects one ready entry by board node id or exact title and is mutually exclusive with `count:`; verify: `rg -n 'ticket:' commands/backlog-run.md` matches both the frontmatter and the Arguments line. [prose-exempt: users invoking /ptp:backlog-run]

## 5. README
- [x] 5.1 In `README.md` document the `ticket:<value>` selector in the *Per-invocation switches* section, the `/ptp:backlog-run` command-catalog entry, and its Quick-reference line, naming `ptp-backlog-run` as the owning skill; verify: `rg -n 'ticket:' README.md` matches all three locations. [prose-exempt: README readers]
- [x] 5.2 Add a `0.16.0` changelog row describing the `ticket:` selector and citing (0078_02); verify: `rg -n 'ticket:' README.md` matches the changelog row and `rg -n '0.16.0' README.md` matches. [prose-exempt: README changelog readers]

## 6. Version bump
- [x] 6.1 Set `.claude-plugin/plugin.json` `version` and `.claude-plugin/marketplace.json` `plugins[0].version` to `0.16.0` (idempotent with sibling slices), with no other manifest change; verify: `rg -n '"version": "0.16.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` matches both. [prose-exempt: plugin manifest readers]

## 7. Verification
- [x] 7.1 Confirm no artifact still asserts the runner accepts no selector: `rg -n 'accepts no selector|no selector and no' skills/ptp-backlog-run/SKILL.md commands/backlog-run.md` prints nothing; verify: that command's output is empty. [prose-exempt: stance-reversal check]
- [x] 7.2 Validate the change: `npx -y openspec validate 0078_02_backlog-run-ticket-selector --strict`; verify: the command exits 0 and reports the change valid. [prose-exempt: openspec strict validator]
