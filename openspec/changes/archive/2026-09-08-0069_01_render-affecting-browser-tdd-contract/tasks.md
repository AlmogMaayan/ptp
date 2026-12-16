## 1. Render-affecting clause

- [x] 1.1 Add `## Render-affecting change` to `skills/ptp-test-driven-development/SKILL.md` (after
  `## Prose-contract exemption`, before `## Evidence`) per `design.md > Render-affecting clause
  content`; verify: `[prose-exempt: readers of ptp-test-driven-development's RED/GREEN cycle
  authoring a render-affecting task]`

## 2. Evidence record extension

- [x] 2.1 Extend `## Evidence` in `skills/ptp-test-driven-development/SKILL.md` per `design.md >
  Evidence extension`; verify: `[prose-exempt: implementing agents recording tests evidence for a
  render-affecting task]`

## 3. Environment-gating subsection

- [x] 3.1 Add `### Local-only browser lane` to `skills/ptp-test-driven-development/SKILL.md` per
  `design.md > Local-only browser lane`; verify: `[prose-exempt: readers of
  ptp-test-driven-development configuring the browser lane]`

## 4. Self-checks

- [x] 4.1 Add the five `requires` assertions listed in `design.md > Self-check assertions` to
  `skills/ptp-test-driven-development/behavior-tests.md`; verify: `node
  scripts/ptp-skill-behavior-tests.js` exits 0 and its output includes a `PASS
  ptp-test-driven-development` line
- [x] 4.2 Add the "jsdom false-green" pressure test from `design.md > Self-check assertions` to
  `skills/ptp-test-driven-development/behavior-tests.md`; verify: `[prose-exempt: maintainers of
  ptp-test-driven-development's pressure-test fixtures]`

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0069_01_render-affecting-browser-tdd-contract --strict` and
  `node scripts/ptp-skill-behavior-tests.js`; verify: both exit 0 and the latter's output includes a
  `PASS ptp-test-driven-development` line
