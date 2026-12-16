opus.high

Ten tasks across three prose contracts (`ptp-backlog`, `ptp-backlog-run`, `ptp-backlog-continue`), four
command files, and three spec-delta capabilities. **Opus** on blast radius and contract subtlety: this
is a state-machine change to the backlog's status lifecycle — it splits one transition row into two,
widens a guard over a second source status, removes a value (`done`) from a writer's vocabulary
entirely, and re-decides a command's target-selection rule so that one status keeps a refusal while
another gets a deterministic head-of-order pick. Every one of those edits lands in a contract whose
whole style is *state the rule once, cite it everywhere*, so a restatement that drifts, a bound dropped
from the widened guard, or a "stays `blocked`" left un-generalized becomes a real inconsistency between
files rather than a typo.

**high**, not `medium`: the **round-down trigger does not fire**, on two independent grounds. First,
`design.md` deliberately cannot supply exact replacement text for several edits — this slice is applied
on top of `0046_01` and `0046_02`, which were planned concurrently and which rewrite the very
paragraphs being amended (the transition table's numbering and intro, the runner's transition-scope
bullets, the view's ready-set sentence). §§4.2, 5.5, and 7.2 therefore instruct the implementer to
*reproduce whatever the sibling left and change only the named clause*, which is judgment exercised at
apply time, not transcription. Task 9 is judgment in the open: read the post-sibling requirement, decide
whether the superseded row survives in it, and — only if so — author the change's single permitted
`MODIFIED` block as a merge against real text. Second, the rubric's own carve-out applies: the risk here
is **invariant** risk (`done` must mean *archived* everywhere, and `blocked` must keep exactly one
meaning), which detail in `tasks.md` does not remove.

`xhigh` is not warranted: there is no concurrency, no security surface, and no data migration — nothing
stored changes shape, no field is added, the version marker and its gate are untouched, and entries
already carrying `done` are left exactly as they are. The one breaking edge (a converged epic lands on
`in-review` where it used to land on `done`) is narrow, deliberate, and documented, and the migration
note itself belongs to `0046_04`.
