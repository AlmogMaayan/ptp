Line numbers are as of HEAD before 0085_01..05; locate each site by its quoted anchor.

## 1. README telemetry removal

- [x] 1.1 `README.md` Prerequisites (line 17): delete the line "**Node** is needed only for the bundled telemetry receiver." and one of the two blank lines around it; verify: `grep -c 'telemetry receiver' README.md` prints 0. [prose-exempt: README readers]
- [x] 1.2 `README.md` configuration example (line 57): delete the line starting `  "telemetry": { "mode"`; verify: `grep -c '"telemetry"' README.md` prints 0 and `grep -c '"parallel":  { "mode"' README.md` still prints 1. [prose-exempt: README readers]
- [x] 1.3 `README.md` Key reference (lines 96-99): delete the four rows starting ``| `telemetry.``; verify: ``grep -c '^| `telemetry\.' README.md`` prints 0. [prose-exempt: README readers]
- [x] 1.4 `README.md`: delete from `## Telemetry` (line 311) through the blank line after its closing `---` rule (line 339), so one `---` separates `## Epic backlog` from `## Skills`; verify: `grep -c '^## Telemetry' README.md` prints 0 and `sed -n '/^## Epic backlog/,/^## Skills/p' README.md | grep -c '^---$'` prints 1. [prose-exempt: README readers]
- [x] 1.5 `README.md` Skills list (line 342, anchor "Claude invokes these automatically"): delete the eight names `ptp-telemetry` through `ptp-telemetry-export`; verify: `grep 'Claude invokes these' README.md | grep -c telemetry` prints 0. [prose-exempt: README readers]
- [x] 1.6 `README.md` Quick-reference card (lines 396-397): delete the `Telemetry (telemetry.mode = on)` line, its `/ptp:telemetry` line, and the blank line after them; verify: `sed -n '1,/^## Changelog/p' README.md | grep -c 'ptp:telemetry'` prints 0 and `grep -B1 '^Where am I' README.md | head -1 | grep -c .` prints 0. [prose-exempt: README readers]
- [x] 1.7 Whole-file check for the "no telemetry surface" requirement, which also retires the Codex telemetry shape documentation; verify: `sed -n '1,/^## Changelog/p' README.md | grep -ciE 'telemetry|otelcol|spans\.csv'` prints 0 and `grep -c '^| \*\*0\.2\.5\*\*' README.md` prints 1. [prose-exempt: README readers]

## 2. Release

- [x] 2.1 `.claude-plugin/plugin.json` line 4 and `.claude-plugin/marketplace.json` line 11: `"version": "0.20.0"` becomes `"0.21.0"`, nothing else changes; verify: `grep -c '"0.21.0"'` prints 1 in each, `grep -rn '0\.20\.0' .claude-plugin` prints nothing, and `node -e` `JSON.parse` of both files exits 0. [prose-exempt: plugin loader]
- [x] 2.2 `README.md` changelog: insert one `| **0.21.0** | ... |` row directly above the row anchored "| **0.20.0** |", naming the telemetry removal per the `plugin-docs` delta, tagged 0085_01 to 0085_06; verify: `grep -c '^| \*\*0\.21\.0\*\*' README.md` prints 1 and `grep -A1 '^| \*\*0\.21\.0' README.md | tail -1 | grep -c '0\.20\.0'` prints 1. [prose-exempt: README readers]

## 3. Verification

- [x] 3.1 Run `npx -y openspec validate 0085_06_docs-and-version-0-21-0 --strict` and `node scripts/ptp-test.js 0085_06_docs-and-version-0-21-0`; verify: validate exits 0, and every suite step prints `PASS` except `prompt-budgets`, whose violations may name only the pre-existing `commands/backlog-add-multiple.md` and `commands/backlog-draft-to-ready.md`.
- [x] 3.2 Epic closure sweep; verify: `git grep -n -i -E "ptp-telemetry|ptp-otel-sink|telemetry-analyze|/ptp:telemetry|commands/telemetry" -- . ":!README.md" ":!baselines" ":!openspec"` prints nothing.
