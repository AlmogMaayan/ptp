## 1. Widen ptp-skill-contract § Agent neutrality to the Superpowers root

- [x] 1.1 In `skills/ptp-skill-contract/SKILL.md` § *Agent neutrality*, widen mode 2's "plugin root"
  (`:70-74`) to also name the Superpowers install root from `installed_plugins.json`'s `installPath` for
  `superpowers@claude-plugins-official`. `[prose-exempt: ptp-skill-contract reader]`; verify:
  `grep -nE "installed_plugins.json|Superpowers install root" skills/ptp-skill-contract/SKILL.md` matches.
- [x] 1.2 In the same section, state the two modes + closure rule (`:76-79`) also govern delivering
  Superpowers skill text to a Codex role under `tdd-plugin=superpowers` (mode 1 default), with the same
  non-silent hard stop when neither delivers. `[prose-exempt: ptp-skill-contract reader]`; verify:
  `grep -nE "tdd-plugin=superpowers|verbatim inline|verified readable" skills/ptp-skill-contract/SKILL.md`
  matches.

## 2. Codex-direction delivery + hard stop in ptp-run-at-model

- [x] 2.1 In `skills/ptp-run-at-model/SKILL.md` § *The `main=codex` direction*, add that under
  `tdd-plugin=superpowers` the outer session delivers the command's applicable Superpowers closure into
  `$WORK_PROMPT` (mode 1) or verified paths (mode 2), accompanied by the 0073_03 directive and 0073_05 ptp
  target. `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -nE "tdd-plugin=superpowers|Superpowers skill|Agent neutrality" skills/ptp-run-at-model/SKILL.md`
  matches.
- [x] 2.2 In the same section, add the delivery-failure hard stop: present-and-enabled but closure
  undeliverable → `refused`/`needs-human-action` naming the file + "set `tdd-plugin=ptp`", no reduced
  run, no `ptp-*` degrade; state it is distinct from 0073_02's presence stop. `[prose-exempt:
  ptp-run-at-model reader]`; verify:
  `grep -nE "delivery|undeliver|distinct|needs-human-action|tdd-plugin=ptp" skills/ptp-run-at-model/SKILL.md`
  matches.

## 3. Spec deltas

- [x] 3.1 Confirm `specs/skill-contract/spec.md` carries the MODIFIED *PTP-owned skills are agent-neutral
  with two admissible delivery modes* requirement (Superpowers root + delivery + hard-stop scenarios).
  `[prose-exempt: openspec validate]`; verify: `## MODIFIED Requirements` header and the exact base
  requirement name present.
- [x] 3.2 Confirm `specs/run-at-model/spec.md` carries the ADDED codex-direction Superpowers delivery +
  hard-stop requirement, referencing (not restating) the modes. `[prose-exempt: openspec validate]`;
  verify: `npx -y openspec validate 0073_06_codex-main-superpowers-support --strict` exits 0.

## 4. Stubbed delivery test

- [x] 4.1 Add `scripts/ptp-superpowers-delivery-tests.js` (zero-dependency Node): over a synthetic
  temp-dir `skills/<skill>/` tree assert (a) mode-1 closure = `SKILL.md` + same-dir `.md`; (b) mode-2 path
  = `<root>/skills/<skill>/SKILL.md`; (c) missing file → `refused`/`needs-human-action` naming it + "set
  `tdd-plugin=ptp`", no `ptp-*` fallback. verify: `node scripts/ptp-superpowers-delivery-tests.js` exits 0.

## 5. Whole-change verification

- [x] 5.1 Confirm green: `npx -y openspec validate 0073_06_codex-main-superpowers-support --strict`
  (exit 0); `node scripts/ptp-superpowers-delivery-tests.js` (exit 0);
  `node scripts/ptp-skill-behavior-tests.js` (no regression); grep-confirm both skill files carry the
  root widening, the two-mode delivery under `tdd-plugin=superpowers`, and the distinct delivery hard stop.
- [x] 5.2 Confirm `main=claude` and `tdd-plugin=ptp` unaffected and no seven-replacement-skill file
  touched. `[prose-exempt: regression guard]`; verify: `node scripts/ptp-skill-behavior-tests.js` passes.
