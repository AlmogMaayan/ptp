# Tasks — 0078_01_rename-rounds-token-to-count

> Vocabulary-only rename of the literal token `rounds:` → `count:`.  Substitute ONLY the token
> string and its worked-example bodies.  Do NOT touch the behavioral nouns `round` / `round cap` or
> the `rounds exhausted` terminal-state literal.  Do NOT edit `openspec/specs/*/spec.md` directly —
> the canonical spec is updated at archive time from this change's delta.  The delta under
> `specs/backlog-run/spec.md` is already authored; these tasks rename the source files it describes.

## 1. Skill body
- [x] 1.1 In `skills/ptp-backlog-run/SKILL.md` rename every `rounds:` token to `count:` (including `backlog.rounds` → `backlog.count`, the "read `rounds:` for `fast:`" pointer, and the two non-candidate examples `Rounds:3` → `Count:3` and `backgrounds:3` → `account:3`); verify: `rg -n '\brounds:|backlog\.rounds' skills/ptp-backlog-run/SKILL.md` prints nothing (the word-boundary `\b` excludes the ordinary English word `grounds:`, present in this file, which is not the token). [prose-exempt: ptp-backlog-run readers]

## 2. Command file
- [x] 2.1 In `commands/backlog-run.md` rename `argument-hint: "[rounds:{count}]"` → `"[count:{count}]"` and the `## Arguments` line's `rounds:{count}` → `count:{count}`; verify: `rg -n 'rounds:' commands/backlog-run.md` prints nothing and `rg -n 'count:\{count\}' commands/backlog-run.md` matches both lines. [prose-exempt: users invoking /ptp:backlog-run]

## 3. README
- [x] 3.1 In `README.md` rename the *Per-invocation switches* row, the command-catalog line, both Quick-reference lines, and the switches summary from `rounds:` to `count:` (keeping each line's existing placeholder, `{count}` or `{n}`); verify: `rg -n 'rounds:' README.md` prints nothing. [prose-exempt: README readers]
- [x] 3.2 Add a `## Changelog` row for `0.16.0` recording that the `/ptp:backlog-run` per-invocation token was renamed to `count:{count}` (citing 0078_01). The row MUST NOT write the retired `rounds:` token verbatim — README.md is inside task 6.1's whole-tree check, so describe the old spelling colon-free (e.g. "the former `rounds` prefix") to keep 6.1 clean; verify: `rg -n '0.16.0' README.md` matches the new row and `rg -n '\brounds:' README.md` still prints nothing. [prose-exempt: README changelog readers]

## 4. Cross-reference files
- [x] 4.1 Rename the token `rounds:` → `count:` in `skills/ptp-backlog/SKILL.md`, `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog/references/read-protocol.md`, `skills/ptp-backlog/references/slice-0036_01-scope-note.md`, and `commands/effort.md` (its `mode:`-stripping example names the `rounds:{count}` token → `count:{count}`); verify: `rg -n '\brounds:' skills/ptp-backlog skills/ptp-backlog-continue commands/effort.md` prints nothing (the word-boundary `\b` excludes the ordinary English word `grounds:`, present in these paths, which is not the token). [prose-exempt: readers of ptp-backlog, ptp-backlog-continue, and effort.md]

## 5. Version bump
- [x] 5.1 Set `.claude-plugin/plugin.json` `version` and `.claude-plugin/marketplace.json` `plugins[0].version` from `0.15.1` to `0.16.0`, with no other manifest change; verify: `rg -n '"version": "0.16.0"' .claude-plugin/plugin.json .claude-plugin/marketplace.json` matches both. [prose-exempt: plugin manifest + changelog readers]

## 6. Verification
- [x] 6.1 Confirm no source file still names the old token: `rg -n '\brounds:|backlog\.rounds' -- skills commands README.md .claude-plugin` prints nothing (the word-boundary `\b` excludes the ordinary English word `grounds:`, which recurs across these paths and is not the token; the `rounds exhausted` / `round cap` concept words carry no colon and are intentionally kept); verify: that command's output is empty. [prose-exempt: whole-tree rename check]
- [x] 6.2 Validate the change: `npx -y openspec validate 0078_01_rename-rounds-token-to-count --strict`; verify: the command exits 0 and reports the change valid. [prose-exempt: openspec strict validator]
