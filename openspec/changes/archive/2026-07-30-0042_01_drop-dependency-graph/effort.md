opus.high

44 tasks across two spec deltas and eight files, and the hard part is not the deleting — it is knowing
where to stop. The `ptp-backlog` contract is 1168 lines of tightly interlocked prose in which the
dependency graph is cited by rules that do not belong to it, so the same edit pass has to delete
eleven published requirements, edit twelve more, and leave a third group *byte-unchanged* while
rewriting only the sentence inside them that names an edge. Three rules survive precisely because
their stated rationale is dependency-shaped but their real hazard is not: guards 1 and 2 keep the
unreviewed-code-on-the-branch half of a two-part justification, and the runner's stricter validation
posture survives with its cited input changed from the `dependsOn` graph to `status`. An implementer
who reads "delete the dependency feature" and deletes those too silently removes the acknowledgement
that stops a user abandoning applied-but-unreviewed code — a change nothing in review would flag,
because the resulting text reads perfectly coherently.

The opposite error is just as quiet. Two of `/ptp:backlog-run`'s six terminal states, one of four
guards, an entire `/ptp:backlog-edit` mutation class, and a topological pass all have to go, and the
reasoning that they *must* go is non-local: structural starvation is defined as blocked-predecessor
starvation's exact complement, so keeping it leaves a state defined against something deleted, and
guard 3's whole predicate is `dependsOn` even though its section also carries a permission
(`/ptp:backlog-edit` may target an entry in any status) that must be rescued rather than dropped with
it. Each of these is one paragraph in a 1168-line file, and none announces its coupling.

Add six separate counts that appear in a dozen places — thirteen fields, nine codes, five
writer-eligible structural defects, four guards, eight steps, six terminal states — several of them
inside dense README version-history paragraphs that must *not* be edited because they are history, and
the failure mode is a document that validates cleanly while contradicting itself.

`high` rather than `xhigh` because every judgment call is already settled: `design.md` §2 is a
complete rule-by-rule disposition table, §3–§7 argue each non-obvious survival, and the apply stage is
faithful execution against it with a grep-based sweep at the end. No architectural choice is left
open, and no file is being restructured — only narrowed.
