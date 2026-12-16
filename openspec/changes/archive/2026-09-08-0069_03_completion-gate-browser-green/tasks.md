## 1. VBC-9 rule

- [x] 1.1 Add `VBC-9` to `skills/ptp-verification-before-completion/SKILL.md`'s `## Rules` list per
  `design.md > VBC-9`; verify: `[prose-exempt: agents claiming completion of render-affecting work]`

## 2. Spec delta and self-check

- [x] 2.1 Add the MODIFIED delta to `specs/code-review-skills/spec.md` extending "A completion claim
  requires fresh, risk-proportional evidence" per `design.md > Spec delta`, with a new scenario;
  verify: `npx -y openspec validate 0069_03_completion-gate-browser-green --strict` exits 0
- [x] 2.2 If `skills/ptp-verification-before-completion/` holds a `behavior-tests.md` or pressure-test
  file, add a matching assertion/pressure test for VBC-9; otherwise record in the apply stage record
  that none exists and none was required; verify: `[prose-exempt: maintainers of
  ptp-verification-before-completion's self-checks]`

## 3. Cross-check

- [x] 3.1 Confirm no other rule id in `## Rules` collides with `VBC-9` and that VBC-1..VBC-8 remain
  unchanged; verify: `grep -c '^- VBC-9 ' skills/ptp-verification-before-completion/SKILL.md` reports
  exactly `1` (no duplicate `VBC-9` id), `grep -c '^- VBC-' skills/ptp-verification-before-completion/SKILL.md`
  reports `9` total, and `git diff --unified=0 skills/ptp-verification-before-completion/SKILL.md`
  shows no removed (`-`) line whose text begins `- VBC-` for `VBC-1` through `VBC-8` (only added `+`
  lines for `VBC-9`)

## 4. Verification

- [x] 4.1 Run `npx -y openspec validate 0069_03_completion-gate-browser-green --strict`; verify:
  exits 0
