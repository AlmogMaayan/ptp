<!-- budget-exception: the epic adds a skill, a command and a config key, edits all 52 command files and the read-back callers, and must name its slice seams, so the capsule needs more than 400 words -->

## Decision

A new skill `ptp-learn` owns every learning rule, and a new script `scripts/ptp-learn.js` does the mechanical work for it.

The outer session runs that script to resolve the mode, append a lesson to both files, list stored insights, and print the size line.  The model run only returns text.

Every command file carries one fixed sentence that points at the size-line rule, and a check script enforces that sentence.

This gives mode, paths and counts one owner and one code path, on the pattern `ptp-workspace` already uses for its resolver script (skills/ptp-workspace/SKILL.md:419-425).

## Alternatives

- **Print the size line from the `ptp-run-at-model` relay step, with no command edits** — rejected: the `full` family does not use that wrap (skills/ptp-run-at-model/SKILL.md:55-56), so "every command" would not hold.
- **A plugin hook prints the size line** — rejected: the plugin ships no hook today (`.claude-plugin/plugin.json` names none, and there is no `hooks/` folder).  It would add a second kind of mechanism, and the line would sit outside the report.  Hook behavior was not tested.
- **The model run writes the learnings files** — rejected: under `main=codex` the run is sandboxed to `workspace-write` (skills/ptp-run-at-model/SKILL.md:565,577), so it cannot reach `~/.claude/ptp/`.  The prompt-draft main run is also defined as writing no file (skills/ptp-prompt-draft/SKILL.md:88-89).
- **The outer session writes and counts by hand, with no script** — rejected: Reference and Response must match word for word in both copies, and two hand-written copies can drift.  Every command would also redo mode and path resolution in prose.
- **A second model run writes the lesson in `/ptp:prompt-fix`** — rejected: the existing run already holds the earlier understanding and the correction (skills/ptp-prompt-draft/SKILL.md:58-63).  A second run doubles the cost of each correcting turn.
- **One story for the whole change** — rejected: the surfaces in the seams below cannot fit one change's keyed budgets (skills/ptp-artifact-contract/SKILL.md:31-37).  Recommended seams for `/ptp:plan-multiple`, in shipping order:
  1. Skill core: the `ptp-workspace` owner row, the mode and path rules in `ptp-learn`, and the script's mode and path resolution.
  2. `/ptp:prompt-fix` recording: the append, the lesson format, and the conditional no-file wording in `ptp-prompt-draft` and `commands/prompt-fix.md`.
  3. Size line: the rule, the count, the sentence in every command file, and the check script.
  4. Read-back: `learn-and-suggest` and `learn-and-use` in `/ptp:prompt`, `/ptp:prompt-fix` and the brainstorm callers.
  5. Exposure: `learning-mode` in `ptp-config`, and `/ptp:learn` with its command, git report, off message, router row and `prompt` family row (skills/ptp-config/SKILL.md:691).

  Seam 4 builds on seam 2, because both change one `ptp-prompt-draft` requirement (openspec/specs/ptp-prompt-draft/spec.md:32-51).

## Assumptions

- `prompt.md`'s settled decisions and key assumptions are fixed and are not repeated here.
- The fixed sentence states its own two conditions: the user invoked this command, and this is the outer session.  A nested run then skips it without loading `ptp-learn`. — Nested runs read the same command files (commands/brainstorm.md:53-66).
- The fixed sentence stays under 20 words. — The largest passing ordinary command body is 202 words against a limit of 300 (scripts/check-prompt-budgets.js:29).
- In the 34 commands with a `## Report` section, the sentence goes in that section.  In the other 18 it goes in the reporting step (commands/plan.md:159-161). — An ordinary command may hold only `## Arguments`, `## Owner` and `## Report` (scripts/check-prompt-budgets.js:40,486-492).
- The marker check is its own script, run as one more step of `scripts/ptp-test.js`.  It lists `commands/*.md` from disk. — `check-prompt-budgets.js` reports 8 violations on this branch today, so a new rule there gives no clean signal.  The router table also misses two commands (skills/ptp/SKILL.md:17-68).
- `/ptp:learn` is an ordinary command owned by `ptp-learn`. — That needs a router row and the three-section shape (scripts/check-prompt-budgets.js:444-445,486-520).
- Under `off`, a command still makes one read-only script call to learn the mode.  It prints nothing and writes nothing.  "Behaves exactly as today" is read as same output and same files. — The mode is only known by reading the config layers (skills/ptp-workspace/SKILL.md:344-353).
- The script is called as `node scripts/ptp-learn.js --workspace <root>` and reads the key through `resolveConfigKey` (scripts/ptp-resolve-workspace.js:249). — This is the existing convention (skills/ptp-change-selector/SKILL.md:173).
- Read-back insights travel as a caller-supplied optional part of the main-run prompt, like part (f) (skills/ptp-run-at-model/SKILL.md:211-216).  The suggest-or-use instruction travels with them, so `ptp-brainstorming` is not edited. — That skill is held to a 500-word budget (skills/ptp-skill-contract/SKILL.md:106).
- Read-back reaches every run of the `brainstorm` family's assumption step (skills/ptp-config/SKILL.md:692): `/ptp:brainstorm` (commands/brainstorm.md:88), `/ptp:brainstorm-only` (commands/brainstorm-only.md:49), Phase A of `ptp-brainstorm-full`, which serves `/ptp:brainstorm-full` and `/ptp:full` Phase 0 (skills/ptp-full/SKILL.md:60), and `/ptp:brainstorm-decompose`'s beat-3 members, which run `/ptp:brainstorm`'s steps (commands/brainstorm-decompose.md:175-178). — The slicing runs in `/ptp:brainstorm-decompose` beat 2 (:67) and `/ptp:plan-multiple` (commands/plan-multiple.md:152) are outside that family and are left out.
- Seam 2 needs a `MODIFIED` spec delta. — The `ptp-prompt-draft` spec forbids a `/ptp:prompt-fix` file write (openspec/specs/ptp-prompt-draft/spec.md:30,50).  Its `/ptp:prompt` no-file lines (:10,17,53,57) stay true.
- `/ptp:config` offers `learning-mode` only in seam 5.  Before that the key resolves from the config layers but is not registered, so no shipped slice offers a mode it cannot honor. — Slices must be independently shippable (commands/plan-multiple.md:152).
