## Decision

A `size` operation in `scripts/ptp-learn.js` counts both learnings files read-only and prints the size line, or prints nothing when `learning-mode` is `off`.

A new `## Size line` section in `skills/ptp-learn/SKILL.md` owns the rule: who prints it, where it goes, and when it stays silent.

All 52 `commands/*.md` files carry one fixed sentence that points at that section and states its own two conditions.

A new check script, `scripts/check-learnings-size-line.js`, lists `commands/*.md` from disk and fails when any file lacks the sentence, in the style of `scripts/check-agent-types.js`.

## Alternatives

- Name the script call directly in each command's sentence — rejected: it copies the CLI into 52 files, and it cannot carry the placement rules (after the `/ptp:prompt` question, after a relayed main-run result).

- Add the marker rule to `scripts/check-prompt-budgets.js` — rejected: that script already fails `scripts/ptp-test.js` with 8 violations on this branch, so a new rule there gives no clean signal.

- Cut the sweep by command group — rejected: the check enforces every command at once, so a partial sweep ships red.

- Print the line from the `ptp-run-at-model` relay step — rejected by the epic brainstorm: the `full` family does not use that wrap.

## Assumptions

- `commands/` holds 52 files today.  34 have a `## Report` section and 18 do not. — Counted with `ls commands/*.md` and `grep -L '^## Report' commands/*.md`.

- The 18 files without `## Report` are exactly the owner commands on the `ordinary-command-body` exemption list. — scripts/check-prompt-budgets.js:90-107.

- Each of the 18 has a `## Hard rules` heading, and its last step before that heading is its reporting step, except `commands/effort.md`, `commands/review-full.md` and `commands/review-plan-full.md`. — commands/effort.md:87,133; commands/review-full.md:80,99,116; commands/review-plan-full.md:80,101,113.

- The sentence adds 19 words.  The largest ordinary command body is 202 words against a limit of 300. — scripts/check-prompt-budgets.js:29.

- The two backlog commands already over budget stay over budget, so the `prompt-budgets` violation set does not change. — `node scripts/check-prompt-budgets.js` on this branch reports `commands/backlog-add-multiple.md` at 355 words and `commands/backlog-draft-to-ready.md` at 410.

- Several specs fix a command's report shape, such as the `/ptp:effort` single line. — openspec/specs/effort-rubric/spec.md:55.  The size line is defined as a trailer after the report, so those requirements stay true and are not modified.

- The lesson heading line is the one defined by 0101_02.  The count reuses 0101_02's heading pattern from the script rather than writing a second one.
