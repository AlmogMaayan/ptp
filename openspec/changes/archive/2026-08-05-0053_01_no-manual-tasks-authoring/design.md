# Design — 0053_01_no-manual-tasks-authoring

`proposal.md > Design` is the summary. This file is the substance: why the rule is shaped the way it
is, where exactly it attaches, and which properties of the surrounding system it must not disturb.

## 1. The problem is a silent pronoun

The existing sentence in `commands/plan.md` step 3 is:

> Each task should be independently verifiable.

Its defect is a missing agent. *Independently* of what — of the other tasks, or of a human? The
sentence is true of `- [ ] Manually verify the board renders in Chrome`: that task **is**
independently verifiable, by a person. Nothing else in `plan.md` closes the gap, so the planning
agent's reading is unconstrained.

The fix is therefore not "add emphasis" but **name the actor**: *completable by the implementing
agent, unaided*. Everything else in this change follows from making that actor explicit.

## 2. Why a named vocabulary, not just a principle

`plan.md` already carries a principle ("independently verifiable") and it did not hold. A second,
better-worded principle would be the same bet. What changes behavior is a list an author can pattern-
match their own draft against:

- manual QA
- manual or exploratory testing
- "manually verify"
- "verify by hand"
- "check in the browser"
- "have a human confirm"
- "ask the user to try"

The list is published as **exemplary, not exhaustive** — the spec says "and any paraphrase" — so it
guides recognition without becoming a loophole catalogue ("my task says *eyeball*, which isn't on the
list"). This is also why the rule is *not* enforced lexically (see §6): the list is a recognition
aid for a human/agent judgment, not a matcher.

## 3. The two-branch substitution rule, and why the order matters

```
manual-verification intent
        │
        ├─ (1) automatable?  ──yes──►  rewrite as an automated task, stays a tasks.md checkbox
        │                                (test | script | assertion | `npx -y openspec validate` |
        │                                 browser automation)
        │
        └─ (2) not automatable ─────►  move OUT of tasks.md
                                        into `proposal.md > Success criteria`
                                        as a plain NON-CHECKBOX note
```

Branch (1) is first because it is almost always available and it *keeps the verification enforceable*.
Branch (2) is the escape hatch, and it is deliberately a **move**, never a delete: the user's
complaint is that manual work blocks the task list, not that observation is worthless.

**Why `proposal.md > Success criteria` is the right destination**, out of the four candidate homes:

| Candidate | Verdict |
| --- | --- |
| `proposal.md > Success criteria` | **Chosen.** Already a required section; `plan.md` describes it as *"observable conditions that prove the change worked. Should be checkable during `/ptp:review`"*. Non-checkbox by construction. |
| `tasks.md` under a "manual" heading | Defeats the purpose — the box still exists, and `apply.md`'s "all tasks checked" gate still snags on it. |
| `design.md` | Wrong altitude — design records *how it works*, not *how you'd know it worked*. |
| A new file | New artifact, new lifecycle, new thing for `/ptp:status` to not know about. Rejected outright. |

The **non-checkbox** property is load-bearing. `commands/apply.md` step 4 requires "All tasks
checked" before a change is complete. A relocated note must therefore be prose or a bullet — never
`- [ ]` — or the relocation would reproduce the original stall in a new file.

## 4. Where the rule attaches, and why in two places in one file

Two additive edits to `commands/plan.md`:

| Anchor | Role |
| --- | --- |
| Step 3, the `tasks.md` bullet | The **instruction**. Read while the agent is composing `tasks.md`. Carries the full rule: actor, vocabulary, both substitution branches, and the final-task restatement. |
| `## Hard rules` | The **guardrail**. Re-read when the agent is about to do something it half-suspects is wrong. Carries the ban in imperative form plus the preservation clause. |

Stating it twice inside one file is intentional. `plan.md` is already built this way — the branch
guard, the "never write a proposal that didn't come from brainstorming" rule, and the "don't start
implementing" rule each appear both in a step and in `## Hard rules`. Following the file's own
convention is cheaper than inventing a new one, and the two statements sit ~60 lines apart in a file
an agent reads top-to-bottom.

**Explicitly not edited:** `commands/plan-multiple.md`, `commands/full-plan.md`. Both delegate slice
artifact generation to `/ptp:plan` (`plan-multiple.md:12` — *"does not itself write `proposal.md` /
`design.md` / `tasks.md` — it only decides the split and then delegates each slice to `/ptp:plan`"*),
so they inherit step 3 wholesale. Editing them would create two more copies of the rule to drift.

## 5. The final-verification restatement is the whole ballgame

`plan.md` step 3 mandates *"a final 'verification' task that maps to the `Success criteria` block in
`proposal.md`."* This is, empirically, where the violation lands: `Success criteria` legitimately
contains human-observable outcomes, and an author mechanically transcribing them into a final
checkbox produces `- [ ] Verify all success criteria are met` — un-tickable the moment any criterion
is visual.

So the ban must be restated **at that sentence**, not merely inferred from the general rule sixty
words earlier. The mapping still holds; what changes is that the final task maps to the *automatable*
criteria, and any criterion that cannot be automated stays a `Success criteria` note without a
corresponding box. The two halves of the rule interlock: branch (2) *writes into* `Success criteria`,
and the final task *reads from* it while skipping the non-automatable notes.

## 6. Why enforcement is judgment, not a matcher

A regex over generated `tasks.md` was considered and rejected (proposal alternative D). The decisive
argument is bidirectional failure:

- **Misses:** `- [ ] Confirm the layout looks right` — banned, matches nothing.
- **Misfires:** `- [ ] Add a test asserting the manual-fallback branch logs a warning` — fine, matches
  `manual`. The repo is full of legitimate "manual" nouns: the telemetry receiver's manual
  start/stop lifecycle (`skills/ptp-telemetry-start/`), `ptp-config`'s *"delete that key by hand"*,
  `ptp-archive-force`'s manual move fallback.

A matcher would train authors to evade the string. Authoring-time judgment (this slice) plus
review-time judgment (sibling `0053_03`, which adds the plan-review rubric item) is the correct
division: one prevents, one catches.

## 7. What must NOT move

The change is authoring-time only, and the spec says so as a requirement rather than leaving it to
inference. Three things stay exactly as they are:

1. **`commands/apply.md`'s refusal.** Step 3's *"Update the checkbox to `[x]` only after the task has
   been verified"* and the Hard rule *"Do not check off a task until its acceptance condition has
   actually been verified."* These are what make a manual-only box *fail loudly* rather than get
   rubber-stamped. Legacy changes still need that.
2. **`/ptp:backlog-continue` and `skills/ptp-backlog-continue/`.** Its entire premise
   (`SKILL.md:15`) is *"an apply agent that correctly refused to check off a **manual-only**
   verification task"*, and its step-4 fix pass (lines 454–467) deliberately leaves such boxes
   unchecked. Legacy and in-flight changes depend on it.
3. **`ptp-review-loop`'s (c1) manual-check / tests-required drop** (`SKILL.md:594` ff.). Sibling
   slice `0053_02` owns any carve-out there; touching it here would collide.

Preserving these as an explicit spec clause — rather than by simply not editing them — means a future
reader cannot mistake "we didn't need it any more" for "we forgot".

## 8. Ordering and blast radius

There is no runtime ordering to get right: both edits are prose in a Markdown command file, and the
spec delta is a new file under a capability nothing else references yet. The change is idempotent and
reversible by reverting two hunks and deleting one file.

The *behavioral* blast radius is nonetheless wide — `commands/plan.md` governs how every future ptp
change is planned, and it is reached by `/ptp:plan`, `/ptp:plan-multiple`, and `/ptp:full-plan`. That
reach, not the size of the diff, is what sets the apply model at `opus`; the effort dial stays at
`medium` because `tasks.md` supplies the replacement text verbatim and leaves no design judgment
open.

## 9. Self-application as the acceptance test

The cheapest real test of a rule about `tasks.md` is whether this change's own `tasks.md` can be
written under it. It can: every task below is an edit-then-assert pair the implementing agent
performs and checks by reading a file or an exit code, and the final verification task runs
`npx -y openspec validate --strict` plus `grep`-based assertions over the spec delta — both
automatable, neither requiring a human. The no-collateral-damage checks (§3 of `tasks.md`) are
likewise a `git diff` over the one file this slice edits plus a `grep` for this slice's own wording
in the six preserved files, rather than an absolute working-tree cleanliness assertion: the sibling
slices `0053_02` and `0053_03` share this feature branch and legitimately modify
`skills/ptp-review-loop/SKILL.md`, so a non-empty tree there is expected and proves nothing about
this slice.
