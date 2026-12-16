opus.xhigh

**Model — `opus`.** Three of the rubric's opus triggers fire independently. *Blast radius:* the change
rewrites 723 lines of `skills/ptp-telemetry/SKILL.md`, the single source of truth every telemetry
write point references, while eight sibling slices edit the same two shared files concurrently — the
implementer must hold the whole editing discipline (renumber nothing, touch no sibling's arm, leave
the frontmatter `description` alone) across every edit or silently create a nine-way merge problem.
*Invariants:* the moved material carries the telemetry contract's one banned arithmetic form, its one
irreversible deletion, and its one forbidden adjective. *Cross-cutting reach:* ~40 outbound
references must each be retargeted to a section **title** rather than a number, because the sections
they name are being re-homed right now by other slices — each retarget is a small judgment about
which substrate rule is actually being invoked, and a wrong one produces a reference that reads fine
and points nowhere.

**Effort — `xhigh`, and the round-down trigger was evaluated and does NOT fire.** `tasks.md` is
detailed enough to trigger it on its face — ~70 checkboxes, each naming the file, the concrete edit,
and its verification — but the trigger's own exclusion applies verbatim: *"Does not fire when the risk
is executional rather than design… Concurrency, **invariants**, security, auth, and data migration
keep their `high` / `xhigh` effort no matter how precisely the tasks are written."* That is exactly
this change. No design decision is left open — `design.md` settles the pointer-stub mapping, the
by-title reference rule, the five permitted edit classes, and the ADDED-only spec strategy. What
remains is the risk of getting a correctly-decided edit **subtly wrong**, which detail in `tasks.md`
does not remove.

Two rows of the decision table match — *">30 tasks → opus.high"* and *"deep / easy-to-get-subtly-wrong
(invariants) → opus.xhigh"* — and the more specific condition wins. The straddle also rounds up, for
the same reason.

**Why the residual risk is genuinely `xhigh`-shaped.** In this repo the prose **is** the behavior: a
model reading a paraphrased sentence performs a different action, and there is **no test framework at
all**, so no compiler, linter, or test can catch a fidelity failure. Every check is a grep or a
side-by-side read the implementer must actually perform against `git show HEAD:`. Four specific
failure modes are silent and each reads plausibly:

1. **Task 6.3's pruning candidate rule.** Softening *"strictly earlier than the cutoff"* to "older
   than", or dropping the *"a name that does not parse is never deleted, whatever its modification
   time"* condition, converts a bounded prune into user **data loss** on a default invocation — the
   most destructive possible outcome in the whole telemetry contract, and one no reader would notice
   until data was already gone.
2. **Task 5.2's posture.** Writing "read-only" into a fresh skill or command frontmatter is the single
   most natural thing to type about a command that mostly prints — and it is the exact adjective the
   moved text spends a paragraph forbidding, *including* in its qualified form.
3. **Task 4.5's `§3.2` collision.** The substrate's `§3.2` is the `phase` enumeration; the new skill's
   `§3.2` is the `tool_class` sub-table. A mechanical `n − 15` pass silently turns one into the other,
   producing a reference that resolves to the wrong section — the worst kind, because it does resolve.
4. **Task 3.4's wall-time union.** Dropping interval set (b) — every closed ledger run's window —
   understates elapsed time and **inflates `concurrency_factor`**, which is the banned subtraction's
   own failure mode arrived at by a different route, in the headline number this whole layer exists to
   get right.

**Not `opus.high`.** `high` funds careful reasoning per task; it does not reliably fund the
line-by-line comparison against the pre-split text that tasks 10.2–10.5 require, and the four failure
modes above are all caught by comparison rather than by reasoning. Given that one of them is
irreversible data loss and none is catchable by any automated check, the extra deliberation is bought
cheaply relative to what it prevents.

**Not `sonnet.*`.** The volume alone (723 lines moved, ~40 judged retargets, three shared files under
concurrent edit) exceeds what a sonnet run holds coherently, and the retarget judgments require
knowing which substrate rule each reference actually invokes — a semantic call, not a lookup.
