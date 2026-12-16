opus.high

The file count is small — one new command, one skill section, one spec delta, two README lines — but
the judgment left open per task is not. Task 2 writes a contract with several interacting invariants
that are each easy to state *almost* correctly, and where "almost" is silently wrong. The
`dependencyRejected` check must key on the **write-target** rather than the invocation's subject
(task 2.5a); key it on the subject, which is the intuitive reading, and a rejection the user recorded
on one entry gets resurrected from the other end of the edge — the exact failure the field exists to
prevent, and one no validation catches. The cycle check must be a single evaluation over the complete
candidate set (task 2.6); write it as a per-edge check, which is the obvious implementation, and two
individually-acyclic candidates make the file a function of evaluation order. The atomicity boundary
is likewise a fine distinction: the candidate edge **set** is all-or-nothing, while the entry
creation is a separate write that still proceeds (task 2.6) — collapse the two and a detector
artifact discards the user's request. The additive-only prohibitions (task 2.8) are seven separate
MUST NOTs whose omission would not be visible in any output.

Opus for the density of interacting invariants and because this contract is consumed unchanged by
slice `0036_03`, so an imprecision here propagates rather than staying local; the edge set it
produces is also the sole input to `0036_04`'s run ordering, which then executes `/ptp:full` against
the repository, so a wrong edge rule mis-sequences real code execution. High rather than xhigh
because `design.md` already fixes every rule, the worked examples, and the refusal vocabulary — the
implementation is careful transcription into the repo's prose conventions, not open design work, and
there is no concurrency, migration, or data-integrity path to reason about. High rather than medium
because the transcription must preserve distinctions that a fluent paraphrase would flatten.
