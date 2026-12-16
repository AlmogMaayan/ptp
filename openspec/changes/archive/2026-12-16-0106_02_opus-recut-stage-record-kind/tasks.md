## 1. `/ptp:status` reads the opus re-cut record

Edit `commands/status.md` per `specs/status/spec.md`, keeping its hard-wrapped style.  Commands run from the repo root.

- [x] 1.1 Step A container branch: add `stages/opus-recut.json` to the list of records a container never reads; verify: `grep -c 'stages/apply.json`, `stages/archive.json` or `stages/opus-recut.json`' commands/status.md` prints at least 1. [prose-exempt: /ptp:status readers]
- [x] 1.2 Step D: after the apply-row note rule, add a **Plan-row note rule** paragraph: `opus re-cut: <terminalState>` plus usable `reason`/`opusParent`, and on unknown `opus re-cut: not checked`; it changes no cell or recommendation; verify: `grep -c "Plan-row note rule" commands/status.md` and `grep -c "opus re-cut: not checked" commands/status.md` each print at least 1. [prose-exempt: /ptp:status readers]
- [x] 1.3 Step D-stage: add `opus-recut` to the resolved kinds with its five-value vocabulary, its optional fields to the tolerance list, and it to the enumerated kinds ("plan-row note"); say its unknown renders "not checked", unlike the apply note; verify: `grep -c "not-needed" commands/status.md` prints at least 1. [prose-exempt: /ptp:status readers]
- [x] 1.4 Step F: add the opus re-cut note to the plan row's notes cell, keeping nine rows; Hard rules: change "all five kinds" to "all six kinds" and list `stages/opus-recut.json`; verify: `grep -c "all five kinds" commands/status.md` prints 0 and `grep -c "all six kinds" commands/status.md` prints 1. [prose-exempt: /ptp:status readers]

## 2. Review-loop family text

- [x] 2.1 In `skills/ptp-review-loop/SKILL.md` *Stage-record family*, make it a six-kind family whose three lifecycle kinds add `opus-recut` (`stages/opus-recut.json`, the outcome of `ptp-full`'s opus re-cut pass), and make the non-deciding sentence name `stages/opus-recut.json` too; verify: `grep -c "five-kind" skills/ptp-review-loop/SKILL.md` prints 0 and `grep -c "stages/opus-recut.json" skills/ptp-review-loop/SKILL.md` prints at least 2. [prose-exempt: review-loop readers]

## 3. Release

- [x] 3.1 Set `version` to `0.43.0` in `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`, and add a `**0.43.0**` row at the top of the `README.md` changelog table, ending `(0106_02)`; verify: `node -e` parses both JSON files and prints `0.43.0` twice, and `grep -c "0.43.0" README.md` prints at least 1.

## 4. Verification

- [x] 4.1 Run `node scripts/check-prompt-budgets.js`; verify: no output line names `skills/ptp-review-loop` or `commands/status.md`.
- [x] 4.2 Run `node scripts/ptp-skill-behavior-tests.js` and `node scripts/check-agent-types.js`; verify: each exits 0.
- [x] 4.3 Run `npx -y openspec validate 0106_02_opus-recut-stage-record-kind --strict` and `node scripts/ptp-compact-lint.js --workspace <root> --change 0106_02_opus-recut-stage-record-kind --assume-contract=ptp-compact`; verify: validation passes and the linter reports no high finding.
