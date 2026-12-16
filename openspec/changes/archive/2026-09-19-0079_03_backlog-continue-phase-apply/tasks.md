# Tasks — `0079_03_backlog-continue-phase-apply`

Prose-only edits adding the `phase:apply` mode to `/ptp:backlog-continue`. No executable code changes;
every verification is a static `rg`/`openspec`/`node` check. Depends on `0079_01_backlog-planned-status`.
Do not touch `ptp-backlog`, `ptp-backlog-run`, or `ptp-full-apply`.

## 1. Mode selector and invocation classification

- [x] 1.1 In `skills/ptp-backlog-continue/SKILL.md`, add a *The `phase:apply` mode selector* section
      defining the token **by reference** to `ptp-run-at-model`'s `fast:` grammar (enum body `{apply}`,
      out-of-enum refuses like `count:0`, recognized not token-only-refused, persists nothing); verify:
      `rg -n "phase:apply|recognized-but-invalid|count:0" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue invocation reader]`
- [x] 1.2 In the same file's *Invocation shape* and *Precondition order* step 1, make classification
      three-way — detecting/stripping `phase:apply` first, then classifying the residue for its brief
      (empty → none; prose → verbatim; solely token-shaped → token-only refusal); apply-mode is a mode
      token, not a target selector; verify:
      `rg -n "apply-mode|three-way|stripped" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue classification reader]`

## 2. Candidate class and the apply flow

- [x] 2.1 In the same file's *Target selection*, scope the `blocked`/`in-review` set to bare/issue-text
      and add the apply-mode `planned` class (non-empty `changeEpics`, canonical-order head, no
      multiplicity refusal, zero-candidate refusal pointing at `/ptp:backlog-edit` and
      `/ptp:backlog-run phase:plan`); verify:
      `rg -n "planned.*candidate|canonical-order head|phase:plan" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue target-selection reader]`
- [x] 2.2 In the same file, add a *The apply flow* section: per `changeEpics` prefix (array order), each
      folder in ascending story order under the bound root, drive `/ptp:full-apply` (owns per-slice
      apply/review-full/`codex.mode`); command invokes `/ptp:review-full` nowhere directly; unwrapped so
      Workflow is level 1; brief passed verbatim; verify:
      `rg -n "apply flow|full-apply|level 1" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue apply-flow reader]`
- [x] 2.3 In the same file, add the apply-mode settle: all-or-nothing convergence → one write group
      `planned → in-review` (no `notes`); halt → `planned → blocked` (terminal-state `notes`); pre-write
      re-confirm still `planned`; partial/`unresolved-commit` reuses the existing partial-resume
      contract; verify:
      `rg -n "planned. → .in-review|planned. → .blocked|all-or-nothing" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue settle-write reader]`

## 3. Contract cross-references and report

- [x] 3.1 In the same file, scope the *Codex mode*, "never invokes `/ptp:review-full`", and "never
      wrapped" statements so apply-mode's `/ptp:full-apply` drive is consistent, add an apply-mode report
      shape, and add a `ptp-full-apply` row to *Delegated methodology*; verify:
      `rg -n "apply-mode|ptp-full-apply" skills/ptp-backlog-continue/SKILL.md`.
      `[prose-exempt: ptp-backlog-continue report/hard-rules reader]`

## 4. Command file

- [x] 4.1 In `commands/backlog-continue.md`, add `[phase:apply]` to the `argument-hint` and one
      Arguments sentence stating `phase:apply` applies a `planned` epic's slices via `/ptp:full-apply`
      (settling `in-review` on convergence, `blocked` on halt) and accepts accompanying brief text;
      verify: `rg -n "phase:apply" commands/backlog-continue.md`.
      `[prose-exempt: /ptp:backlog-continue invocation reader]`

## 5. README

- [x] 5.1 In `README.md`, add a `phase:apply` row to *Per-invocation switches*, name `phase:apply` in
      the `/ptp:backlog-continue` command-catalog entry and Quick-reference line, and extend the one
      `0.16.1` Changelog row rather than add a second; verify: `rg -n "phase:apply" README.md` hits the switches section, catalog, quick-reference,
      and changelog. `[prose-exempt: README reader]`

## 6. Version bump

- [x] 6.1 Set `version` to `0.16.1` in `.claude-plugin/plugin.json` and
      `.claude-plugin/marketplace.json` (idempotent with sibling slices); verify:
      `rg -n '"version": "0.16.1"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` shows both
      and `node -e "JSON.parse(require('fs').readFileSync('.claude-plugin/plugin.json'))"` exits 0.
      `[prose-exempt: plugin/marketplace manifest reader]`

## 7. Verification

- [x] 7.1 Verifies the whole change: `npx -y openspec validate 0079_03_backlog-continue-phase-apply --strict`
      passes; `node scripts/ptp-compact-lint.js --workspace <root> --change
      0079_03_backlog-continue-phase-apply --assume-contract=ptp-compact` reports no keyed-budget
      overrun; and `rg -n "phase:apply"` finds the mode in `skills/ptp-backlog-continue/SKILL.md`,
      `commands/backlog-continue.md`, and `README.md`. Verifies files from tasks 1-6.
