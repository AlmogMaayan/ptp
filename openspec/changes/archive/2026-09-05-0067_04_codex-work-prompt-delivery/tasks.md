# Tasks — 0067_04_codex-work-prompt-delivery

`CID = 0067_04_codex-work-prompt-delivery`. Paths are repo-relative. `openspec/` is gitignored, so
this change folder never appears in `git status`. Documentation-only: each note **references**
`ptp-run-at-model`'s *The `main=codex` direction* and `ptp-skill-contract` § *Agent neutrality* —
restate neither the two delivery modes nor the closure rule. Every note carries the literal label
`Codex work-prompt delivery` for verification.

## 1. Command callers

- [x] 1.1 In `commands/plan.md`, add a `Codex work-prompt delivery` note naming `ptp-brainstorming` +
  `ptp-writing-plans` + the `/ptp:effort` rubric (`commands/effort.md`) plan step 5 applies, plus
  closure, delivered by the two Agent-neutrality modes.
  verify: `grep -n "Codex work-prompt delivery" commands/plan.md` matches and the note names
  `ptp-writing-plans`, `commands/effort.md`, and `Agent neutrality`. [prose-exempt: /ptp:plan main=codex run]

- [x] 1.2 In `commands/plan-multiple.md`, add the note covering beat 2 (`ptp-brainstorming`) and beat-3
  members (each runs `/ptp:plan` steps 2–6, carrying `plan.md`'s closure), with the two delivery modes.
  verify: `grep -n "Codex work-prompt delivery" commands/plan-multiple.md` matches and the note names
  both beats and `Agent neutrality`. [prose-exempt: /ptp:plan-multiple main=codex runs]

- [x] 1.3 In `commands/brainstorm.md`, add the note naming `ptp-brainstorming` + closure and the two
  delivery modes at the `main=codex` main run.
  verify: `grep -n "Codex work-prompt delivery" commands/brainstorm.md` matches and the note names
  `ptp-brainstorming` and `Agent neutrality`. [prose-exempt: /ptp:brainstorm main=codex run]

- [x] 1.4 In `commands/brainstorm-only.md`, add the note naming `ptp-brainstorming` + closure and the
  two delivery modes.
  verify: `grep -n "Codex work-prompt delivery" commands/brainstorm-only.md` matches and the note names
  `ptp-brainstorming` and `Agent neutrality`. [prose-exempt: /ptp:brainstorm-only main=codex run]

- [x] 1.5 In `commands/apply.md`, add the note naming `ptp-test-driven-development` +
  `ptp-verification-before-completion` + closure, delivered by the two Agent-neutrality modes to the
  write-capable Codex main run.
  verify: `grep -n "Codex work-prompt delivery" commands/apply.md` matches and the note names
  `ptp-test-driven-development` and `Agent neutrality`. [prose-exempt: /ptp:apply main=codex run]

## 2. Owning-skill callers (thin-front-door commands)

- [x] 2.1 In `skills/ptp-prd/SKILL.md` `## Run at model`, add the note naming the `ptp-prd` protocol +
  `ptp-change-selector` + closure and the two delivery modes; state the external `prd:generate` is not
  PTP-owned and out of this contract.
  verify: `grep -n "Codex work-prompt delivery" skills/ptp-prd/SKILL.md` matches and the note names
  `ptp-change-selector` and `Agent neutrality`. [prose-exempt: /ptp:prd main=codex run]

- [x] 2.2 In `skills/ptp-analyze/SKILL.md` `## Run at model`, add the note naming
  `ptp-systematic-debugging` (bug route) + the `ptp-analyze` protocol + `ptp-change-selector` + closure
  and the two delivery modes.
  verify: `grep -n "Codex work-prompt delivery" skills/ptp-analyze/SKILL.md` matches and the note names
  `ptp-systematic-debugging` and `Agent neutrality`. [prose-exempt: /ptp:analyze main=codex run]

- [x] 2.3 In `skills/ptp-brainstorm-full/SKILL.md`, add the note covering Phase A (`ptp-brainstorming`)
  and Phase B (`ptp-review-brainstorm-full` + closure), with the two delivery modes.
  verify: `grep -n "Codex work-prompt delivery" skills/ptp-brainstorm-full/SKILL.md` matches and the
  note names both phases and `Agent neutrality`. [prose-exempt: /ptp:brainstorm-full main=codex runs]

- [x] 2.4 In `skills/ptp-prd-full/SKILL.md`, add the note covering Phase A (`ptp-prd` closure) and
  Phase B (`ptp-review-prd-full` + closure), with the two delivery modes.
  verify: `grep -n "Codex work-prompt delivery" skills/ptp-prd-full/SKILL.md` matches and the note
  names both phases and `Agent neutrality`. [prose-exempt: /ptp:prd-full main=codex runs]

## 3. Verification

- [x] 3.1 Confirm all nine notes exist and none restates delivery-mode grammar, and validate the change.
  verify: `grep -rl "Codex work-prompt delivery" commands/plan.md commands/plan-multiple.md
  commands/brainstorm.md commands/brainstorm-only.md commands/apply.md skills/ptp-prd/SKILL.md
  skills/ptp-analyze/SKILL.md skills/ptp-brainstorm-full/SKILL.md skills/ptp-prd-full/SKILL.md` lists
  all 9 files, and `npx -y openspec validate 0067_04_codex-work-prompt-delivery --strict` exits 0.
