## Decision

`/ptp:prompt-fix` records a lesson on a correcting turn when `learning-mode` is not `off`.  The existing main run returns two insights after its restatement, and the outer session appends the lesson through a new `--append` operation of `scripts/ptp-learn.js` (0101_01).

The outer session supplies Reference and Response itself.  It already holds the prior restatement and the correction word for word (skills/ptp-prompt-draft/SKILL.md:58-63,96-98), so no model can paraphrase them.

The script writes both copies from one input, so the two copies cannot drift.

## Alternatives

- The main run echoes Reference and Response back with its insights — rejected: a model echo can drift from the verbatim text, and the outer session already holds both.
- Fence Reference and Response in code blocks — rejected: a counter must then track fences to skip a pasted `## Lesson` line.  A `> ` prefix on every content line keeps every column-0 heading script-written, so 0101_03 and 0101_04 can count and parse line by line.
- Pass the lesson text as command-line arguments — rejected: multi-line verbatim text breaks shell quoting on Windows.  A JSON file the outer session writes with its file tool carries it exactly.
- The script stays silent about git — rejected: the user decided the project copy is committed only if not ignored (`prompt.md` decisions), so the report must say which case applies.

## Assumptions

- 0101_01 delivers `node scripts/ptp-learn.js --workspace <root>` with mode, both paths, the named fallback and same-file detection.  This slice adds only the append operation and builds on those. — slice list scope of 0101_01.
- The origin tag is the repo folder name, then `/<slug>` when the workspace slug is not empty. — the slug is empty for a git-root workspace (scripts/ptp-resolve-workspace.js:119-120).
- The lesson capability is named `ptp-learn`, after the skill, as `ptp-prompt-draft` is. — openspec/specs/ptp-prompt-draft/spec.md:1.
- A recording failure never hides the restatement.  The restatement is relayed first and the failure is one report line. — the restatement is the command's purpose (commands/prompt-fix.md:17).
- `/ptp:prompt-fix` is guard-exempt for the same reason as `config`: its only write is tool state under `.claude/ptp/`. — skills/ptp-branch-guard/SKILL.md:22.
- The skill description drops "no-file" without adding words, because the description total is budgeted. — scripts/check-prompt-budgets.js:27.
