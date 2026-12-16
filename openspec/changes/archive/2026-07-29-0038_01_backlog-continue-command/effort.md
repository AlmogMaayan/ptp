opus.high

17 total tasks (medium band by count alone), but several signals push this to Opus/high rather than
Sonnet/medium:

- **Complex state-machine change**: adds a new row to `ptp-backlog`'s status transition table
  (`blocked → done`) with a guard whose entire purpose is to prevent a false "done" from ever being
  written — this is exactly the kind of decision-matrix, invariant-sensitive edit the rubric flags
  toward Opus.
- **Cross-cutting orchestration**: the new command invokes two existing orchestrators
  (`/ptp:review-full`, `/ptp:archive`) and must correctly sequence re-verification, per-prefix
  iteration over `changeEpics`, and partial-failure handling (some prefixes archive, others don't)
  without ever reaching the `done` write on a partial result — non-obvious wiring, not a mechanical
  edit.
- **Data-integrity sensitivity**: an incorrect implementation could mark a backlog epic `done` while
  leaving unverified or unreviewed work behind, which is the precise failure mode `ptp-apply`'s own
  "never fabricate verification" rule exists to prevent. Getting the guard's ordering and conditions
  exactly right (guard 4 in `design.md`) needs careful, explicit reasoning rather than fast pattern-
  matching.
- **3 spec delta files** (a MODIFIED `backlog` requirement plus an ADDED `backlog-continue`
  capability) is at the rubric's "+1 complexity tier" threshold.

No concurrency/security/migration signal beyond the above, and the new skill/command files themselves
are prose contracts following this repo's existing, well-established shape (many precedents to match
against) — so `xhigh` is not warranted. `opus.high` is the right anchor.
