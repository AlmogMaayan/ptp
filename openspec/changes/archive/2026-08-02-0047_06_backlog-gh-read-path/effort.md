sonnet.high

Judged from `tasks.md`, not from the analysis behind it.

**Model — `sonnet` (standard).** Eleven anchored edits across three prose contracts, plus one
verification task. Every replacement text is written out **verbatim** in `design.md` §13.1–§13.10, so the
implementer transcribes rather than composes: the four `gh` invocations, the collision table, the
100-field ceiling's problem code, the `content: null` binding, the handle table's new shape, the
degraded-scope conditional, and the runner's amended paragraph are all already decided and already
worded. That rules out `opus` — no design judgment is left open and no alternative is left to weigh at
apply time. It also rules out `haiku`: the target is a 1448-line single-source-of-truth contract that four
commands cite, several edits are *insertions at a named neighbour* rather than whole-section rewrites, and
three of them introduce **fatal** problem classifications whose wording a careless paraphrase would
weaken. Placing text correctly inside that file without disturbing the rules around it is editorial work,
not mechanical substitution.

**Effort — `high` (interacting constraints and non-obvious wiring).** Four constraints interact across the
task list and none is local to a single task:

1. **A concurrency boundary runs through the same files.** `0047_05_backlog-gh-cli-transport` is planning
   against `skills/ptp-backlog/SKILL.md` at the same time and owns every sentence naming
   `ptp-github-projects-mcp`, `backlog.mcpServer`, the eight MCP tool names, and the preflight's
   stages/verdicts/record. Tasks 4 and 8 sit **adjacent to** those sentences — task 8 appends immediately
   after a paragraph that names the transport skill and must not edit it, and task 4 is the single
   deliberate exception, worded transport-neutrally so it cannot collide. Getting this wrong is not a
   test failure; it is a merge conflict in a contract.
2. **Two negative constraints must hold across the whole repository, not per file.** No fifth problem code
   may appear (task 3's check), and the superseded `body-unreachable` mask cause must appear **nowhere**
   (tasks 5 and 12) — a rule about text the implementer must *not* write, which no single task's diff
   demonstrates.
3. **The step labels must not be renumbered** while the execution order changes, because `2b` and `3` are
   cited by name from three other files. Task 1 changes what the steps do and leaves what they are called
   alone, which is exactly the edit a tidy-minded implementer would "fix".
4. **The verification greps must match the transcribed prose.** Each task's `rg` pattern is written against
   `design.md` §13's exact wording, so a paraphrase that reads identically fails the check — which is the
   intended behaviour, and which means the transcription has to be literal.

**The round-down trigger was evaluated and does not fire.** `tasks.md` does leave no design judgment open —
each task names its file, its anchor, its verbatim source section, and its verification. But the trigger
explicitly does not apply where the residual risk is **executional rather than design**, and every risk
enumerated above is executional: correct anchor placement in a long prose file, literal transcription,
avoidance of a sibling slice's sentences, and repository-wide negative assertions. Effort therefore stays
at `high` rather than rounding to `medium`.

No straddle upward to `xhigh`: nothing here is deep or subtly wrong-able in the way a state machine or a
concurrency protocol is. The difficulty is breadth and adjacency, which is what `high` names.
