opus.xhigh

The implementation is a new ~700-line dependency-free Node reader plus a precision edit to a
2759-line normative skill, and its hardest tasks are invariant work rather than mechanical work.
Tasks 4–7 each carry a rule that is easy to get subtly wrong and impossible to notice when it is:
the wrapper predicate MUST key on `tool_name` / `raw_span_name` and MUST NOT key on `tool_class`
(the `agent` bucket also holds `Skill`, so the obvious implementation silently deletes real leaf
work); `duration_ms` and `start_ts` are empty-never-zero, so an arithmetic shortcut turns a known
unknown into a measurement; the overlap figure must come from an interval **intersection** while
`idle` may come from a union subtraction and `wall − Σllm − Σtool` must appear nowhere — three
similar-looking subtractions of which exactly one is banned; and the containment classifier must
union wrapper windows per session before testing, or an `Agent` row and its `subagent_completed`
twin double-attribute every row they both contain. Plan review added two more of the same kind: the
Bash grouping key must split on §10.6's segment separators and skip a navigation head, because the
obvious whitespace-token-0 implementation files 54% of measured rows under `cd` while still looking
plausible; and the `raw_span_name` wrapper disjunct is redundant for leaf exclusion but load-bearing
for the wrapper window, so the obvious simplification silently breaks the split and no total moves.

Task 11 raises the same bar in prose: the acceptance test on the §16–§21 reconciling edits is that
every existing `report` sentence remains **literally** true word for word after the edit, which is a
judgment call on each one rather than a transcription.

The blast radius is cross-cutting — one new executable, one normative skill that four other shipped
files reference, and nine spec requirements — and the repository has **no test framework**
(no `package.json`, no `tests/`), so nothing catches a wrong figure automatically; verification is by
hand-built fixture stores with known answers. Model is `opus` for the cross-cutting judgment; effort
rounds up from `high` to `xhigh` because the change is both subtle and consequential — its whole
purpose is to stop a confidently wrong number being printed, and a subtly wrong implementation
reproduces exactly that failure in a form no reviewer can spot by reading the output.
