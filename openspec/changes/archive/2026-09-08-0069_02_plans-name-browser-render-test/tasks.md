## 1. Testability-shape extension

- [x] 1.1 In `skills/ptp-writing-plans/SKILL.md`'s testability-shape section, add the
  render-affecting narrowing rule per `design.md > Testability-shape extension`; verify:
  `[prose-exempt: authors of tasks.md checkboxes for a render-affecting task]`
- [x] 1.2 In the same section, state that automated browser tests are a permitted executor and the
  existing "no manual tasks / no 'check in the browser'" ban is unchanged; verify: `[prose-exempt:
  readers distinguishing an automated browser check from a banned manual step]`
- [x] 1.3 State that the RED→GREEN pair must be reflected for a render-affecting checkbox's named
  browser test, mirroring the executable-behavior shape's existing test-case-naming rule; verify:
  `[prose-exempt: authors verifying RED→GREEN is named for a render-affecting checkbox]`

## 2. Spec delta and self-check

- [x] 2.1 Add the `tasks-authoring` requirement "A render-affecting checkbox names its
  browser-engine test" at `specs/tasks-authoring/spec.md`, with its two scenarios; verify: `npx -y
  openspec validate 0069_02_plans-name-browser-render-test --strict` exits 0
- [x] 2.2 Add a `requires` assertion to `skills/ptp-writing-plans/behavior-tests.md` matching the
  browser-engine-naming rule for a render-affecting checkbox; verify: `node
  scripts/ptp-skill-behavior-tests.js` exits 0 and its output includes a `PASS ptp-writing-plans`
  line

## 3. Verification

- [x] 3.1 Run `npx -y openspec validate 0069_02_plans-name-browser-render-test --strict` and `node
  scripts/ptp-skill-behavior-tests.js`; verify: both exit 0 and the latter's output includes a `PASS
  ptp-writing-plans` line
