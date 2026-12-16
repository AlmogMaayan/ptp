opus.high

Judged from `tasks.md`, on implementation complexity rather than on planning complexity.

**Model — `opus`.** Ten tasks re-key the **single ordering rule** of the backlog contract — the rule that
decides which epic `/ptp:backlog-run` executes next — inside the densest single-source-of-truth document in
the repository, and they do it by **reversing an explicitly argued prohibition** (*"SHALL NOT be board
order, column order, or any view's position"*) rather than by filling a gap. The old key is not stated once:
it is woven through the skill's frontmatter description, the `epics` schema comment, the top-level key
paragraph, a paragraph arguing why the key is compared as an instant, the Timestamps churn argument, the
join's fail-closed argument, and the ready-set order section — each of which carries a *reason* that has to
be replaced, not merely a phrase. The change also spans **three** capability specs, one of which needs a
`REMOVED` + `ADDED` pair because the requirement's own header names the retired key, and another of which
needs a seventy-line requirement restated with two phrases changed and everything else byte-identical.
Broad blast radius over an argued contract with open cross-file consistency judgment is the rubric's `opus`
column.

**Effort — `high`.** The failure mode is **silent**. Every stale `createdAt`-as-order sentence left standing
does not error — it leaves the contract asserting two different ordering keys, and the next reader resolves
the contradiction whichever way they read first, in a skill four other skills cite as authoritative. The
constraints interact rather than compose: the rank must be **explicit** (an argued parallel to the
explicit-limit doctrine) but must come from the **roster** alias and not the porcelain or the archived
alias; it must stay **outside** the entry objects so no field count, carrier table, or write path moves; the
no-position case must land in the **existing** orders-last slot so the key stays total without a new problem
code; the join's fail-closed argument must be re-grounded so the head of the ready set is still protected;
and the degraded-scope section must be re-read and deliberately **not** edited. Task 3 is the sharp one: it
inserts prose into an indentation-sensitive ASCII protocol block whose neighbouring paragraph already argues
at length about which selections that alias may and may not carry, and adding an argument there without
disturbing that argument is exactly *non-obvious wiring*.

**The round-down trigger does not fire, and the reason is the one the rubric names.** `design.md` supplies
the replacement prose verbatim, anchor by anchor, so very little design judgment is left open — under the
trigger's first limb that would round `high` down to `medium`. It does not, because the residual risk is
**executional, not design-shaped**: landing a correctly-decided edit on the wrong anchor in a file being
concurrently edited in the working tree, missing one of the seven citation sites, reverting a co-resident
uncommitted cleanup while restating a bullet list it also rewrites, or discharging the final sweep by
assertion instead of by running it. The rubric excludes exactly that case from the round-down.

**A live-tree hazard adds to the executional load rather than to the design load.** Two of the four edited
files carry unplanned uncommitted edits — the legacy `openspec/backlog.json` removal touches the very bullet
list and the very README section this change edits — so every anchor must be a sentence rather than a line
number, and the `backlog-github-projects` view requirement is deliberately restated with the legacy clause
**left as the current spec has it**, a decision the implementer must preserve rather than tidy.

**Calibration against siblings.** `0050_02_pre-dispatch-body-presence-guard` — a cross-cutting fail-closed
obligation added to one contract's obligation set, with its prose supplied — is `opus.high`, and this slice
is comparable in kind and slightly broader in reach (four files and three capabilities against two and two)
while being **narrower in consequence**: nothing here can wipe a live issue; the worst outcome is epics
executed in an unintended order, visible on the first run and repaired by dragging a card.
`0048_03_backlog-write-non-draft-body`, which let the write path out of the board onto live repository
objects, is `opus.xhigh`, and this change is plainly below it: it removes no fail-closed ground, adds no
route, changes no enumeration count, and touches no writer. `high` is the honest reading.
