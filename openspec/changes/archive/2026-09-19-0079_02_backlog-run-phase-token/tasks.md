# Tasks — `0079_02_backlog-run-phase-token`

Prose-only edits adding the `phase:{plan,full}` token to `/ptp:backlog-run`. No executable code
changes; every verification is a static `rg`/`openspec`/lint check. Depends on
`0079_01_backlog-planned-status` (`planned` status + `in-progress → planned` row). Absent `phase:` =
`phase:full` = today's default, byte-identical. Do not touch `ptp-backlog`, `ptp-backlog-continue`, or
`ptp-full`.

## 1. Token contract in the runner skill

- [x] 1.1 In `skills/ptp-backlog-run/SKILL.md`, add a *The `phase:{phase}` token* section defining the
      token **by reference** to `ptp-run-at-model`'s `fast:` grammar: enum body `{plan, full}`,
      out-of-enum refuses like `count:0`, non-lowercase prefix falls through to absent, absent → `full`,
      token-only (no config), and **freely combinable** with `count:`/`ticket:` (mutually exclusive with
      neither); verify: `rg -n "phase:\{phase\}|phase:plan|freely combinable" skills/ptp-backlog-run/SKILL.md`.
      `[prose-exempt: ptp-backlog-run token readers]`
- [x] 1.2 In the same file, extend *Residual-argument refusal* and *Preconditions* step 2 so the
      residual pass strips `count:`, `ticket:`, **and** `phase:`, refusing only text matching none of the
      three; verify: `rg -n "none of.*count.*ticket.*phase|phase:" skills/ptp-backlog-run/SKILL.md` shows
      the widened allowlist. `[prose-exempt: ptp-backlog-run residual-argument reader]`

## 2. Per-phase flow, convergence, and write-back

- [x] 2.1 In the same file, make per-epic execution phase-aware: `phase:plan` invokes the
      `/ptp:full-plan` flow inline (not `/ptp:full`), gates on plan-convergence, and WRITE 2 converged
      commits `in-progress → planned`; the non-converged `blocked`/halt branch and the one-nesting-level
      contract are unchanged (see design.md); verify:
      `rg -n "full-plan|in-progress. → .planned" skills/ptp-backlog-run/SKILL.md`.
      `[prose-exempt: ptp-backlog-run convergence/write-back reader]`

## 3. Terminal-report rework

- [x] 3.1 In the same file, rework the terminal report: `processed` entry status is `in-review`
      (`phase:full`) or `planned` (`phase:plan`); name the phase in effect; relabel the "stopped at plan
      convergence" nested shape by phase-and-outcome per design.md; verify:
      `rg -n "planned|phase in effect|failed to converge" skills/ptp-backlog-run/SKILL.md`.
      `[prose-exempt: ptp-backlog-run terminal-report reader]`

## 4. Command file

- [x] 4.1 In `commands/backlog-run.md`, add `[phase:{plan,full}]` to the `argument-hint` and one
      Arguments sentence stating `phase:plan` plans only (lands `planned`), `phase:full`/absent runs fully
      (lands `in-review`), combinable with `count:`/`ticket:`; verify:
      `rg -n "phase:\{plan,full\}|phase:plan" commands/backlog-run.md`.
      `[prose-exempt: /ptp:backlog-run invocation reader]`

## 5. README

- [x] 5.1 In `README.md`, add a `phase:{plan,full}` row to *Per-invocation switches*, update the
      `/ptp:backlog-run` command-catalog entry and Quick-reference line to name the token, and extend the
      one `0.16.1` Changelog row rather than add a second; verify: `rg -n "phase:\{plan,full\}" README.md` hits the switches section,
      catalog, and quick-reference. `[prose-exempt: README reader]`

## 6. Version bump

- [x] 6.1 Set `version` to `0.16.1` in `.claude-plugin/plugin.json` and
      `.claude-plugin/marketplace.json` (idempotent with sibling slices; no other change); verify:
      `rg -n '"version": "0.16.1"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` shows both,
      and `node -e "JSON.parse(require('fs').readFileSync('.claude-plugin/plugin.json'))"` exits 0.
      `[prose-exempt: plugin/marketplace manifest reader]`

## 7. Verification

- [x] 7.1 Verifies the whole change: `npx -y openspec validate 0079_02_backlog-run-phase-token --strict`
      passes; `node scripts/ptp-compact-lint.js --workspace <root> --change
      0079_02_backlog-run-phase-token --assume-contract=ptp-compact` reports no keyed-budget overrun; and
      `rg -n "phase:"` finds the token in `skills/ptp-backlog-run/SKILL.md`, `commands/backlog-run.md`, and
      `README.md`. Verifies files from tasks 1–6.
