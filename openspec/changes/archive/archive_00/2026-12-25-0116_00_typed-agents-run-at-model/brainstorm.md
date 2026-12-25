## Decision

`ptp-run-at-model` step 5 stops spawning `general-purpose` (`skills/ptp-run-at-model/SKILL.md:190`) and picks the agent type by the work of each run, not by the command name.  Four types are new.

| Type | Tools | Work |
|---|---|---|
| `ptp:ptp-work-run` (default) | Read, Write, Edit, Bash, Glob, Grep, Skill | brainstorm, plan, apply, backlog, deploy, everything unlisted |
| `ptp:ptp-review-run` | Read, Edit, Bash, Glob, Grep, Skill | review family and its fixes, and the review run of `prompt-full` |
| `ptp:ptp-archive-run` | Read, Edit, Bash, Grep | `archive`, `archive-force` |
| `ptp:ptp-restate-run` | Read, Bash, Glob, Grep | `prompt*` restatements |
| `general-purpose` | all | `/ptp:analyze` only |

Step 5 holds this table, so no caller changes.

Transcripts of the last 30 days show why this reaches the goal.  `general-purpose` starts at a median of 48.2k tokens, `ptp-apply` at 26.1k, `ptp-review` at 26.4k, and the scout, which has no `Skill` or `Bash`, at 8.4k.

## Alternatives

- Reuse `ptp-apply` and `ptp-review` — rejected: they return workflow JSON (`agents/ptp-apply.md`, `## Return`), not the relay states.
- One type for all work — rejected: archive runs would keep the skill list they never use, and transcripts could not split cost by kind of work.
- One type per command — rejected: about 20 files with nearly equal tool lists.
- Each caller names its type — rejected: it edits every caller, and a new caller can forget it.
- Remove `Skill` from every type — rejected: work and review runs load skills by name, and `tdd-plugin=superpowers` needs that.

## Assumptions

- `/ptp:analyze` is the one exception: 2 of its 7 runs loaded browser or web tools, and a fixed list cannot name each user's MCP tools.
- The other types lose web, browser, other MCP, `Monitor` and `PowerShell` tools.  `Bash` replaces `PowerShell`, which 163 of 1996 other runs used, and holds the deploy waits.
- About 25 of those runs, mostly review, plan and brainstorm, used a web or MCP tool.  That loss is accepted.  If a missing tool blocks required work, the run returns `refused` and names the tool and the step.
- `ptp-review-run` has no `Write`.  211 of 769 review runs used it, mostly for temporary Codex prompt files, which `Bash` writes in `ptp-review`.
- None of 370 archive runs used `Skill`.  The spawn prompt gives a type without `Skill` the absolute path of the file to read.
- Agent bodies hold only inputs, no nested spawn, the missing-tool rule and the relay return.
- `scripts/check-agent-types.js` stops requiring the `general-purpose` literal (`:46`), and its self-test fixtures change too.  It requires that step 5 sets `subagent_type` from its table and holds all five rows above, with one marked default, and that each new type has an agent file whose front-matter `name` equals the unqualified type in its row, with exactly that row's tools.  Only the analyze row may name `general-purpose`.  Every `agents/*.md` needs `tools:` in its front matter, because without it the agent gets every tool.
- The `run-at-model` spec (`openspec/specs/run-at-model/spec.md:41`, `:75`, `:1926`, `:1993`) and the agent section list (`scripts/check-prompt-budgets.js:41`) change with it.
- Out of scope: the `main=codex` branch, `workflows/ptp-branch-prep.js:91`, the vendored archive skill, and epics 2 and 3.
- This epic ships as its own version.  First-turn context per agent type is measured after that release.  26k is a target, not a check.
