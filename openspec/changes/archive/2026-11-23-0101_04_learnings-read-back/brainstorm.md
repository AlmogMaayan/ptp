## Decision

Read-back is one new read-only operation of `scripts/ptp-learn.js` that prints a ready-to-inline block, plus one new optional main-run part (j) in `ptp-run-at-model` that carries that block.

The outer session of each listed caller runs the operation right before its `ptp-run-at-model` call and passes the output as part (j) only when it is non-empty.

The script prints nothing under `off` and `learn-only`, and nothing when no insight is stored, so a default-config run gets no part and a byte-identical prompt.

This mirrors part (i), the scout map, which is already an opt-in sibling of part (f) defined in a reference file and carried in both branches (skills/ptp-run-at-model/SKILL.md:253, skills/ptp-run-at-model/references/scout-prestep.md:3-5).

## Alternatives

- **The main run reads the learnings files itself** — rejected: under `main=codex` the run is sandboxed to `workspace-write` (skills/ptp-run-at-model/SKILL.md:577), so it cannot reach `~/.claude/ptp/learnings.md`.

- **Edit `ptp-brainstorming` and `ptp-prompt-draft` to say how to apply insights** — rejected: `ptp-brainstorming` is kept under 500 words (skills/ptp-skill-contract/SKILL.md:106), and two copies of the suggest-or-use rule could drift.  The rule travels inside part (j) instead.

- **Each caller reads both files and builds the list in prose** — rejected: every caller would redo parsing, merging and the conflict rule by hand, and the lesson format would be parsed in six places.

- **The script prints only the list and each caller appends the suggest-or-use rule** — rejected: the rule would be copied into six caller files.  The script prints the whole block, and its self-test checks that the rule text matches the reference file.

## Assumptions

- The lesson format is the one defined by 0101_02.  The parser sits behind one function, so a format difference is a one-place fix. — 0101_02 owns the format (slice list, 0101_02 scope).

- The operation selector form of the CLI is the one 0101_01 defines for `node scripts/ptp-learn.js --workspace <root>`. — 0101_01 owns the CLI (slice list, 0101_01 scope).

- "Project insight wins on conflict" has two parts.  The same lesson id in both files is one lesson, so the project copy is kept and the user copy dropped.  A disagreement between two different lessons is a judgment, so part (j) tells the main run to follow the project insight. — A script cannot detect a semantic conflict.

- All stored insights are passed, with no cap and no relevance filter in the outer session.  The main run uses an insight only at a choice it covers. — The epic prompt says read-back has no cap (prompt.md item 7), and relevance needs judgment the outer session should not spend.

- The callers are `/ptp:prompt`, `/ptp:prompt-fix` (skills/ptp-prompt-draft/SKILL.md:84-89), `/ptp:brainstorm` (commands/brainstorm.md:53-66,88), `/ptp:brainstorm-only` (commands/brainstorm-only.md:28-39,49), Phase A of `ptp-brainstorm-full` (skills/ptp-brainstorm-full/SKILL.md:64-97), which also serves `/ptp:full` Phase 0 (skills/ptp-full/SKILL.md:60), and `/ptp:brainstorm-decompose`'s beat-3 members (commands/brainstorm-decompose.md:175-189). — These are the runs that state assumptions in an autonomous step.

- Excluded: `/ptp:brainstorm-decompose` beat 2 (commands/brainstorm-decompose.md:83-91), `/ptp:plan-multiple`, `/ptp:plan`'s inline brainstorm, and `ptp-brainstorm-full` Phase B. — Slicing and review runs are outside the scope line, and `/ptp:plan` is not in the `brainstorm` family (skills/ptp-config/SKILL.md:692).

- A listing failure never stops a command.  The caller omits part (j) and prints one line, as the scout pre-step does (skills/ptp-run-at-model/references/scout-prestep.md:25). — Learning is opt-in help, never a gate.
