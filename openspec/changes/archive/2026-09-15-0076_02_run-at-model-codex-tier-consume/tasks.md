# Tasks — 0076_02_run-at-model-codex-tier-consume

## 1. Rewrite the `main=codex` model/effort sourcing in ptp-run-at-model

- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md` § *The `main=codex` direction* (~lines 630-638),
  replace the flat model/effort sourcing bullets with tier-based sourcing per design.md Decisions §1.
  `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -nE "mechanical tier|judgment tier" skills/ptp-run-at-model/SKILL.md` matches.
- [x] 1.2 In the same section, add the forgiving fallback: a missing/malformed tier key, or a caller
  target that is neither literal, falls back to flat `codex.model` / `codex.reasoningEffort` and never
  STOPs; note the `effort.md` apply arm is out of scope. `[prose-exempt: ptp-run-at-model reader]`;
  verify: `grep -nE "fall back|fallback" skills/ptp-run-at-model/SKILL.md` matches within the
  `main=codex` section.
- [x] 1.3 In `skills/ptp-run-at-model/SKILL.md` step-5 `main == codex` bullet (~lines 288-295), replace
  the flat "come from `codex.model` / `codex.reasoningEffort`" phrase with a pointer to § *The
  `main=codex` direction*. `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -n "main=codex. direction" skills/ptp-run-at-model/SKILL.md` matches near the step-5 bullet.

## 2. Overturn the hard rule and reconcile constraint 4

- [x] 2.1 In `skills/ptp-run-at-model/SKILL.md` § *Hard rules* (~lines 789-792), overturn the "No new
  config keys" rule to sanction per-tier keys as primary with flat keys as fallback, keeping the
  no-bypass clause. `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -c "No new config keys" skills/ptp-run-at-model/SKILL.md` returns `0`.
- [x] 2.2 In `skills/ptp-run-at-model/SKILL.md` § *Four honest constraints* constraint 4 (~lines
  723-727), de-hardcode the effort source: change "for `codex` it is `codex.reasoningEffort` applied
  as…" to "for `codex` it is the resolved reasoning effort applied as…", leaving the soft-hint semantics
  unchanged. `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -n "the resolved reasoning effort applied as" skills/ptp-run-at-model/SKILL.md` matches.
- [x] 2.3 In `skills/ptp-run-at-model/SKILL.md` § *Hard rules*, de-hardcode the parallel effort-source
  phrase in the "Effort is a prompt directive" bullet (~lines 787-788) to match constraint 4: change
  "when `main=codex` it is `codex.reasoningEffort` plus an optional soft prompt hint" to "when
  `main=codex` it is the resolved reasoning effort plus an optional soft prompt hint", leaving the
  soft-hint semantics unchanged so no `codex.reasoningEffort` source phrasing survives constraint 4's
  de-hardcode. `[prose-exempt: ptp-run-at-model reader]`; verify:
  `grep -n "it is the resolved reasoning effort plus an optional soft prompt hint" skills/ptp-run-at-model/SKILL.md`
  matches.

## 3. Confirm the out-of-scope fences stayed untouched

- [x] 3.1 Confirm the sandbox posture, reviewer read-only rule, and no-bypass prohibition are unchanged;
  verify: `grep -nE "workspace-write" skills/ptp-run-at-model/SKILL.md` still matches and
  `grep -nE "dangerously-bypass-approvals-and-sandbox" skills/ptp-run-at-model/SKILL.md` still matches.
- [x] 3.2 Confirm the `effort.md` apply arm ("read line 1 of `effort.md`") is still present and unedited;
  verify: `grep -n "read line 1 of .effort.md.\|read from .effort.md.\|effort.md" skills/ptp-run-at-model/SKILL.md`
  still matches.

## 4. Verification

- [x] 4.1 Validate the change; verify:
  `npx -y openspec validate 0076_02_run-at-model-codex-tier-consume --strict` exits 0.
- [x] 4.2 Run the compactness linter (advisory); verify:
  `node scripts/ptp-compact-lint.js --workspace "E:\git\AlmogMaayan\ptp" --change 0076_02_run-at-model-codex-tier-consume --assume-contract=ptp-compact`
  reports no keyed-budget overrun.
- [x] 4.3 Run the skill-behavior regression guard; verify:
  `node scripts/ptp-skill-behavior-tests.js` exits 0.
