## 1. Failing checks first

- [x] 1.1 In `scripts/ptp-apply-role-tests.js`, add the five assertions below under the comment `// --- review.autoRecutOnBudgetExceeded defaults to true (0114_05)`, each with a one-line `why`; verify: `node scripts/ptp-apply-role-tests.js` fails on exactly these five.

```js
// skills/ptp-config/SKILL.md, requires
"\"autoRecutOnBudgetExceeded\"\\],\\s+kind:\\s+\"boolean\",\\s+default:\\s+true"
// skills/ptp-config/SKILL.md, forbids
"Stop the run and report, exactly as today \\(default\\)"
// skills/ptp-full/SKILL.md, requires
"resolved value is a JSON boolean, default `true`"
// skills/ptp-full/SKILL.md, requires
"the default `true` applies only when no\\s+layer supplies a valid boolean"
// README.md, requires
"\\| `review\\.autoRecutOnBudgetExceeded` \\| boolean \\| `true` \\|"
```

## 2. New default

- [x] 2.1 In `skills/ptp-config/SKILL.md`, set `default: true` in the `review.autoRecutOnBudgetExceeded` registry entry; verify: `node scripts/ptp-apply-role-tests.js` no longer reports the registry assertion.
- [x] 2.2 In that key's `kind = boolean` menu section, end the `on (true)` option with `(default)` and make the `off (false)` text "Stop the run and report"; verify: the role tests no longer report the menu assertion, and `grep -c "run (default)" skills/ptp-config/SKILL.md` prints 1.
- [x] 2.3 In the `review.autoRecutOnBudgetExceeded` paragraph of *Precondition* in `skills/ptp-full/SKILL.md`, change both default statements from `false` to `true` and nothing else; verify: the role tests report no `skills/ptp-full/SKILL.md` failure.

## 3. README and release

- [x] 3.1 In the `README.md` *Key reference* row, set the default to `true` and add that `false` stops the run and reports; verify: `node scripts/ptp-apply-role-tests.js` exits 0.
- [x] 3.2 Bump the patch version from its current value in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.  Add a top changelog row tagged `(0114_05)` saying the key's default changed from `false` to `true`, and how to keep the stop; verify: `node scripts/check-version-consistency.js` exits 0.

## 4. Verification

- [x] 4.1 Run `node scripts/ptp-test.js 0114_05_auto-recut-default-true`; verify: it exits 0.
- [x] 4.2 Run `npx -y openspec validate 0114_05_auto-recut-default-true --strict`; verify: it exits 0.
