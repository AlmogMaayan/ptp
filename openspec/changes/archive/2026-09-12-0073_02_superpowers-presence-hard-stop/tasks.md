## 1. Hard-stop rule in ptp-run-at-model

- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md` step 4, immediately after 0073_01's `tdd-plugin`
  resolution paragraph, add a **Superpowers presence hard stop** paragraph: when `tdd-plugin=superpowers`,
  detect present via `~/.claude/plugins/installed_plugins.json`
  (`superpowers@claude-plugins-official` → `installPath`) and enabled via `~/.claude/settings.json`
  `enabledPlugins[...] === true`, before the step-5 spawn. `[prose-exempt: outer-session ptp-run-at-model
  reader]`; verify: `grep -n "installed_plugins.json" skills/ptp-run-at-model/SKILL.md` and
  `grep -n "enabledPlugins" skills/ptp-run-at-model/SKILL.md` both match.

- [x] 1.2 In the same paragraph, state the terminal state and fixes: return a `refused` /
  `needs-human-action` state (per *Result relay*) naming **absent → install**, **present-but-disabled →
  enable**, each also offering **set `tdd-plugin=ptp`**; fail-closed on an unreadable registry.
  `[prose-exempt: outer-session ptp-run-at-model reader]`; verify:
  `grep -nE "install Superpowers|enable Superpowers|tdd-plugin=ptp|needs-human-action" skills/ptp-run-at-model/SKILL.md`
  returns all four.

- [x] 1.3 In the same paragraph, state the guardrails: **no `ptp-*` fallback, no spawn, no file write**;
  runs **once regardless of `roles.main`**; no-op when `tdd-plugin=ptp`/unset. `[prose-exempt:
  outer-session ptp-run-at-model reader]`; verify: `grep -nE "regardless of .roles.main|no-op|does not fall back|fail-closed"
  skills/ptp-run-at-model/SKILL.md` returns the new clauses.

## 2. Spec delta

- [x] 2.1 Confirm `openspec/changes/0073_02_superpowers-presence-hard-stop/specs/run-at-model/spec.md`
  carries the ADDED *Selecting tdd-plugin=superpowers without Superpowers present and enabled is a hard
  stop* requirement with all six scenarios. `[prose-exempt: openspec validate + run-at-model reader]`;
  verify: `npx -y openspec validate 0073_02_superpowers-presence-hard-stop --strict` exits 0.

## 3. Verification

- [x] 3.1 Verifies every file above: `npx -y openspec validate 0073_02_superpowers-presence-hard-stop
  --strict` (exit 0), `node scripts/ptp-skill-behavior-tests.js` (passes — no regression), and grep-confirm
  in `skills/ptp-run-at-model/SKILL.md` the two registry paths, the present-vs-disabled fixes, the
  `tdd-plugin=ptp` alternative, `refused`/`needs-human-action`, fail-closed, once-regardless-of-`roles.main`,
  and the no-fallback/no-spawn/no-write clauses.
