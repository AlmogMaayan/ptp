## Decisions

**Order at step (h).**  A document is breaching when it meets either halt condition.  The first matching row wins:

| Breach | Result |
|---|---|
| on the extra review | halt, no trim |
| a breaching document is named in the input `trimmedDocuments` | halt, no trim, even when others are not named |
| any other | one size repair covering every breaching document |

Names are `brainstorm.md`, `proposal.md`, `design.md`, `tasks.md` and `specs`, which is all spec deltas as one document.  An unknown name is ignored.

**The repair.**

1. The loop copies the full text of every document the kind owns, with specs kept file by file.  This is the undo copy.
2. The party that fixes at step (g2) trims each breaching document once, under the same `fixDispatch` and `fixTarget`.  Step (g1) does not run again.  The rules in `bounded-review.md` "Fixing" apply: cut repeats and rationale, never a required fact, and keep each `MODIFIED` spec block complete.
3. The loop checks the trim record against the undo copy and the current text.
4. The loop measures again and reads the result table.

The trim is one more fixing call, and so is an undo.  "Once per fix pass" in the `dispatched` row therefore gets this exception.  Under `roles.main = codex` the Claude reviewer still edits nothing.

**The trim record** has the form of "The fix diff" in `final-pass-fix-check.md`, one entry per changed passage, never a whole document.  It is complete when its edits turn the undo copy into the current text.  An empty record over unchanged text is complete.  An edit to a document that did not breach is a failed trim.

**Result table.**  The first matching row wins:

| After the trim | Result |
|---|---|
| a trimmed document is over its keyed budget, the trim failed, or the record is incomplete | undo, then `ARTIFACT BUDGET EXCEEDED` with no extra review |
| otherwise | the extra review runs, also when nothing was cut |

The extra review runs only if the trim passes the budget and record checks.  The growth rule is not applied to the trimmed sizes.

**Undo.**  The undo copy goes back into every document, including one that met its budget.  The loop names any that still differ.  The halt is the same when the undo fails.

**The extra review** gets the trim record, and the instruction that a required fact removed by the trim is a finding.  The undo copy never enters a prompt to the reviewer.

The trimmed sizes are reported but do not become an `artifact_sizes` entry.  Growth on the extra review's fixes is therefore compared with pre-trim sizes.  A later halt keeps the trimmed text.

**Outcome.**  `trimmedDocuments` holds each document of this run's repair that was not restored, even if nothing was cut, or an empty list.  It is returned at every terminal state of kinds `artifact` and `brainstorm`, in both `deferMarker` modes, and never written to the marker.

**Report.**  After a repair, each document shows its word counts before and after, or `restored` or `not restored`.  Every extra review now follows a trim, so its `DONE` line becomes `Converged on the extra review after a size trim`.

**Text placement.**  All of this lives in `size-repair.md`.  `SKILL.md` gains at most 80 words net, as links.
