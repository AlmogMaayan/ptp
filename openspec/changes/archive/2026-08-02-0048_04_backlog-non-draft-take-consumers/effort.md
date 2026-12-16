opus.medium

**Opus, on contract subtlety rather than volume.** The change is six prose files and three spec deltas,
but the deletion it performs sits one word away from deletions that would break the runner's report. The
retired requirement borrows its machinery from three neighbours it does not own — the `take-failed`
bucket, the `store-write halt` rung, and the halt-without-re-dispatch rule — and every one of those reads,
in isolation, as though it existed only for the content-type case. The fastest wrong implementation is a
sweep that takes the bucket with the cause, and it produces a runner that silently continues past a failed
take. A second trap is directional: this slice **deletes** a limitation while **strengthening** a
disclosure, so a model that reads "retire the refusal" off the title will also delete blast-radius item 6
— the single place in the plugin that tells a user a backlog write can edit a real issue's body. A third
is boundary discipline: two adjacent `backlog-github-projects` requirements look interchangeable, and only
one of them is this slice's.

**medium, not high, because the round-down trigger fires.** Every judgment call is already made and
written down. `design.md` §1 is a complete statement-by-statement keep/delete table with a STOP rule for
anything it does not cover; §2 fixes how item 6 is reconciled and why it is promoted rather than rewritten;
§3 fixes the delta shape per capability and names the one requirement deliberately left to the sibling
slices; §4 names, per command file, the exact span to excise and the exact anchors to preserve; §5 supplies
the README rewrite's content; §6 lists seven forbidden moves. `tasks.md` gives each task a file, a section,
a concrete edit and an `rg` verification, and opens with a gate that STOPs if `0048_03` did not land as
contracted. The three spec deltas are already authored, so the largest body of exacting text in the change
is not the implementer's to write at all — it is transcription, which is precisely the condition the
round-down trigger describes.

`high` is one step above where the trigger lands: there is no concurrency, no security surface, no data
migration, no new rule, no new refusal, and the store itself is never touched. The residual risk is
executional — an over-wide cut, a renumbered anchor, a preserved falsehood in the README — and the
per-task greps plus task 8's consistency sweep are built to catch each one.
