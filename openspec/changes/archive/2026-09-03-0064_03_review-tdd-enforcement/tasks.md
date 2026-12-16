# Tasks — 0064_03_review-tdd-enforcement

## 1. Fixture first (RED)

- [x] 1.1 Create `skills/ptp-review-loop/behavior-tests.md` with `skill: "ptp-review-loop"`, one
      JSON fence carrying a `requires` assertion that the `(c1)` prose names the spec-requirement
      carve-out and a second `requires` that it names the still-dropped vague case, plus one
      `## Pressure test:` section with the four required labels; verify:
      `node scripts/ptp-skill-behavior-tests.js` reports this skill FAIL against the unmodified
      `SKILL.md` (the RED state).

## 2. Narrow `(c1)` in the skill (GREEN)

- [x] 2.1 In `skills/ptp-review-loop/SKILL.md`'s `(c1)` section, add the `tdd=mandatory`
      spec-requirement carve-out (finding naming a `…/spec.md` file and a `Requirement: <name>`
      pointer with no test survives; vague `needs a test` with no pointer still dropped; advisory
      byte-identical; `tdd` read once per pass, forgiving, degrading to `advisory`); verify:
      `node scripts/ptp-skill-behavior-tests.js` reports this skill PASS.
- [x] 2.2 Confirm the skill still fits its budget; verify:
      `node scripts/check-prompt-budgets.js` exits 0.

## 3. Spec delta

- [x] 3.1 Write `specs/review-loop/spec.md` as `## MODIFIED Requirements` restating
      `### Requirement: The manual-check drop carves out findings whose subject is a banned manual
      task in tasks.md` with the `tdd=mandatory` narrowing folded in and three new scenarios
      (mandatory survives, mandatory vague still dropped, advisory byte-identical); verify:
      `npx -y openspec validate 0064_03_review-tdd-enforcement --strict` passes.

## 4. Mirror into the code-review commands

- [x] 4.1 In `commands/review.md`, add the change-5 rubric line (under `mandatory`, a diff touching
      `scripts/`/`workflows/` **while** the change's `tasks.md` or `stages/apply.json` carries a
      `prose-exempt` / `RED: not applicable` claim is High — deterministic two-signal match, no
      file-name association needed, since the prose exemption is void once executable code is
      touched) and fold its artifact read into step 1's gather;
      verify: `grep -c 'prose-exempt\|RED: not applicable' commands/review.md` returns at least 1.
- [x] 4.2 In `commands/codex-review.md`, mirror **both** the narrowed `(c1)` rule and the
      prose-exemption rubric into the inlined Codex prompt block, and state the caller resolves and
      inlines `tdd` as a literal (like `review.minSeverity`); verify:
      `grep -c 'Requirement:' commands/codex-review.md` returns at least 1 and
      `grep -c 'prose-exempt\|RED: not applicable' commands/codex-review.md` returns at least 1.

## 5. Verification

- [x] 5.1 Confirm the whole slice is consistent and green; verify:
      `npx -y openspec validate 0064_03_review-tdd-enforcement --strict` passes,
      `node scripts/ptp-skill-behavior-tests.js` reports `ptp-review-loop` PASS, and
      `node scripts/check-prompt-budgets.js` exits 0.
