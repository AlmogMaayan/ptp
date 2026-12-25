## Decisions

**The table is the source, and the check compares the agent files with it.**  The harness reads tools only from the agent files, so the table repeats them on purpose.  With tools in the files alone, a widened list would pass unseen.

**No fallback to `general-purpose`.**  Claude Code learns a new type only after a restart, which `/ptp:update` already asks for.  A fallback would hide a missing restart and spoil the measurement.

**Agent bodies stay general.**  The prompt carries the work.  A body that repeats the steps of a command would be a second owner of them.

**Each agent description says that `ptp-run-at-model` starts the type.**  Every session sees the descriptions, and could otherwise pick one of these types by itself.

**The check reads front matter with `splitFrontmatter`, which `scripts/check-prompt-budgets.js` already exports.**  A second parser could disagree with the first.

## Interfaces

**Step 5 text.**  The spawn sentence holds this exact phrase, and no `subagent_type:` pair stands beside it:

```
`subagent_type` = the type of the matching row
```

The phrase, the table and the run notes come before the line `The prompt MUST contain`, where the checked region ends.  `SKILL.md` is hard-wrapped, so the check turns each run of whitespace into one space before it looks for the phrase.

After the table, step 5 names the runs that a reader could place wrongly:

- Review type: `/ptp:review-fix`, every `/ptp:codex-review*` command, the recheck pass of `/ptp:full`, and the review run of `/ptp:brainstorm-full`, `/ptp:prompt-full` and `/ptp:prompt-fix-full`.

- Archive type: also the archive runs of a combined flow, but not its deploy or merge run.

- Restate type: the five restatement runs that the *Spawn-site audit* lists.  `/ptp:prompt-write` and `/ptp:prompt-write-to-backlog` write, so they take the default.

**Table cells.**  The type is the first backticked text in the first cell, and `(default)` after it is the mark.  Tools are split on commas and compared as a set.

**Agent front matter.**  `tools:` is one comma-separated line, as in today's agent files.  A YAML list counts as no value.

**Check rules.**

| Rule | Covers |
|---|---|
| `step5-type` | the region, the phrase, and no fixed pair |
| `agent-table` | the five types, the default mark, the `general-purpose` row, and each `ptp:` row against its agent file |
| `agent-tools` | a `tools:` value in every agent file |

**File paths for a type without `Skill`.**  The plugin folder is two folders above the base directory of the `ptp-run-at-model` skill.

| Run | File to read |
|---|---|
| `/ptp:archive` | `commands/archive.md`, step 6 |
| `/ptp:archive-force` | `skills/ptp-archive-force/SKILL.md` |
| restatement runs | `skills/ptp-prompt-draft/SKILL.md` |

Part (b) of step 5 holds the words ``does not hold `Skill` `` in this rule, so a test can find it.

## Agent files

All four files hold the same rules.  Only the front matter and the first line of `## Task`, which names the kind of work, differ.

- `## Inputs`: the work and the skill or file that holds it, the workspace root, the model and effort, the branch-guard note, the skill-set directive, and the optional parts.  The run takes each as given.

- `## Task`: do the work the prompt names.  Read the named file when there is no `Skill` tool.  Start no agent, workflow or further main run.  Use `Bash` where `Write` or `PowerShell` is missing.  When no tool can do a required step, stop and `name the missing tool and the step`, which is fixed text.  Skip an optional step and report it.

- `## Return`: the result the prompt asks for, with its terminal state, as *Result relay* of `ptp-run-at-model` defines it.
