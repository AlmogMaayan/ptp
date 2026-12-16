sonnet.high

The edits themselves are small and well specified — two prompt parts in one skill file, a short
target-selection subsection, caller wiring in three commands, and a README entry — with no config
key, no gate, no concurrency, and no command decision touched, which keeps this well below the opus
band. What pushes it to `high` rather than `medium` is that two of the tasks are wording problems
where the wrong sentence is actively harmful rather than merely unhelpful. Task 1.2's batching
instruction must be readable only as "batch calls that do not depend on each other" — phrased a
shade loosely it licenses batching a dependent call, a correctness bug injected into every spawn
prompt in the product. Task 2.2's staleness rule has to name both triggers precisely, because the
live case it exists for is `/ptp:plan-multiple` deleting a change folder mid-run, and a rule that
misses it would let a subagent check for id collisions against a listing it has already invalidated.
Task 3.3-3.4 also require the discipline to record a nil audit result rather than manufacture a
model downgrade. Sonnet is ample for prose edits of this size; `high` because these particular
sentences reward careful reading of their failure modes before they are written.
