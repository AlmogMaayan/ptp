# Brainstorm — 0053_01_no-manual-tasks-authoring

> Autonomous brainstorm run inline from `/ptp:plan` (as a `/ptp:plan-multiple` per-slice member).
> No clarifying questions were asked; every ambiguity is resolved below under **Assumptions**.

## Context

The user's request: *"the tasks.md in the changes should never contain any manual QA or manual tests
or such required as tasks."*

Today nothing in ptp forbids it. `commands/plan.md` step 3 describes `tasks.md` as:

> `tasks.md` — small, sequential, checkbox-style tasks derived from the `superpowers:writing-plans`
> output. Each task should be independently verifiable. Include a final "verification" task that maps
> to the `Success criteria` block in `proposal.md`.

"Independently verifiable" is silent about *by whom*. A planning agent reading that sentence can — and
demonstrably does — emit boxes like `- [ ] Manually verify the board renders in the browser`. The
resulting change is then structurally unfinishable by the very agent that is supposed to finish it:
`commands/apply.md` step 3 says *"Update the checkbox in `tasks.md` to `[x]` only after the task has
been verified — not just written"*, and its Hard rules repeat *"Do not check off a task until its
acceptance condition has actually been verified."* A correct apply agent therefore **refuses** the
box, and the change stalls with an unchecked task.

That stall is a real, named state elsewhere in the repo. `skills/ptp-backlog-continue/SKILL.md:15`
describes the halted-epic case as *"an apply agent that correctly refused to check off a
**manual-only** verification task"*, and its step-4 fix pass at lines 454–467 explicitly leaves such
boxes unchecked and reports that the epic is *"waiting on another manual check."*
`skills/ptp-backlog/SKILL.md:1534` says the same. So the whole `/ptp:backlog-continue` recovery
apparatus exists to **recover from** manual-only tasks. The cheapest fix is to stop authoring them.

Reading the repo, `commands/plan.md` is the **only** ptp surface that authors `tasks.md`. Verified by
`grep -rln "tasks\.md" commands/ skills/ agents/ workflows/`: every other hit either *reads* it
(`apply`, `review*`, `status`, `archive`, `effort`, `ptp-full-apply`), *toggles existing boxes without
authoring text* (`skills/ptp-backlog-continue/SKILL.md:586` — *"Never invent, remove, reword, or
reorder a `tasks.md` task"*), or explicitly disclaims writing it (`commands/brainstorm.md:94`,
`commands/prd.md:50`, `commands/plan-multiple.md:12`). `/ptp:plan-multiple` and `/ptp:full-plan` reach
`tasks.md` only by delegating to `/ptp:plan`, so fixing `plan.md` fixes all three entry points with no
edit to either delegating command.

## Assumptions

1. **The vendored `openspec-propose` / `opsx:propose` skills stay untouched.** They can author a
   `tasks.md`, but `commands/plan.md`'s Hard rules already forbid using them for ptp artifacts
   (*"Do not call `/opsx:propose` (nor the vendored `ptp:openspec-propose` skill) to generate
   proposal/design text"*). Vendored upstream files are not ptp's to edit.
2. **The rule is authoring-time only, and never retroactive.** Existing/legacy changes that already
   carry manual-only boxes keep them, and the whole downstream recovery path
   (`/ptp:backlog-continue`, the apply agent's refusal to check unverified boxes) is preserved
   verbatim. Deleting that path would strand every legacy change mid-flight.
3. **The ban targets the task *text*, not human involvement generally.** A human may still look at
   the result; what is banned is encoding that look as a checkbox the implementing agent must tick.
4. **"Automatable" means automatable by the implementing agent in its own environment** — a test, a
   script, a command whose exit code or output it can read, or an assertion it can make by reading a
   file it just wrote. Browser automation (Playwright) counts as automated; "open it and look"
   does not.
5. **Sibling slices own the review-side surfaces.** `0053_02` handles the review-loop manual-finding
   filter carve-out, `0053_03` the plan-review rubric. This slice deliberately touches neither, so
   the three can be reviewed independently.

## Options considered

### Option A — Prose-only edit to `commands/plan.md`, no spec capability

Add the ban to step 3's `tasks.md` bullet and the Hard rules; write no spec delta.

- **Effort:** lowest — two edits to one file.
- **Risk:** high *durability* risk. ptp's whole convention is that behavior lives in
  `openspec/specs/<capability>/`; a rule with no spec is invisible to `/ptp:review-plan`, survives no
  future rewrite of `plan.md`, and cannot be cited by the sibling slices.
- **Reversibility:** trivially reversible.
- **Blast radius:** one file.
- **Rejected:** a durable authoring ban that exists only as a bullet is exactly the kind of rule that
  silently evaporates on the next command rewrite. The user asked for "never", which is a contract.

### Option B — New `tasks-authoring` capability + wire into `commands/plan.md` **(chosen)**

Create `specs/tasks-authoring/spec.md` in the change folder (a brand-new capability — no
`openspec/specs/tasks-authoring/` exists today; `npx -y openspec list --specs` confirms the 30
existing capabilities do not include one covering task authoring). Then wire the rule into the single
authoring surface: step 3's `tasks.md` bullet gains the ban, the named banned-shape vocabulary, the
substitution rule, and the relocation rule; the Hard rules gain a matching non-negotiable line.

- **Effort:** low-to-moderate — one new spec file plus two edits to one command file.
- **Risk:** low. The spec is additive; the command edits are additive prose within sections that
  already exist.
- **Reversibility:** high — the capability can be retired and the two bullets reverted.
- **Blast radius:** one command file, reached by three commands (`/ptp:plan`,
  `/ptp:plan-multiple`, `/ptp:full-plan`) with no edit to the latter two.
- **Why it won:** it matches how every other cross-cutting ptp rule is expressed (a capability spec
  plus a thin wiring edit at the consuming surface), it gives the sibling slices something concrete to
  cite, and it makes the rule checkable by `/ptp:review-plan` rather than depending on the planning
  agent's memory.

### Option C — New shared skill `ptp-tasks-authoring`, referenced from `plan.md`

Put the vocabulary and substitution rule in a skill, and have `plan.md` reference it the way it
references `ptp-branch-guard` and `ptp-change-selector`.

- **Effort:** highest — a new skill directory, frontmatter, README/plugin-docs registration
  (`openspec/specs/plugin-docs/`), plus the same command edits.
- **Risk:** moderate — a new skill is another thing to keep in sync, and skills in this repo carry a
  documentation obligation (the `plugin-docs` capability requires the skills table in `README.md` to
  list them).
- **Reversibility:** moderate — retiring a skill means unwinding its docs registration too.
- **Blast radius:** wider than the problem.
- **Rejected on YAGNI:** the single-source-of-truth skill pattern earns its keep when **multiple**
  commands must state the same rule without drifting. Here there is exactly **one** authoring surface,
  and the rule is a short paragraph. A skill would be ceremony around a paragraph. If a second
  authoring surface ever appears, extracting the skill then is a mechanical refactor, and the
  capability spec written now is what would define it.

### Option D — Enforce mechanically (a linter/regex over `tasks.md` in validation)

Add a script that greps generated `tasks.md` for the banned phrases and fails.

- **Effort:** moderate; **risk:** high false-positive rate.
- **Rejected:** the ban is semantic, not lexical. A task reading `- [ ] Confirm the layout looks
  right` contains none of the banned phrases and is still banned; `- [ ] Add a test asserting the
  manual-fallback branch logs a warning` contains the word *manual* and is perfectly fine. A regex
  would both miss and misfire, and would teach authors to evade the string rather than the rule.
  Judgment at authoring time (Option B) plus review-time judgment (sibling `0053_03`) is the right
  shape.

## Chosen design

### 1. New capability: `tasks-authoring`

A change-folder delta at `specs/tasks-authoring/spec.md` with `## ADDED Requirements`, establishing:

- **The completability requirement.** Every checkbox in a generated
  `openspec/changes/<id>/tasks.md` SHALL be completable by the implementing agent unaided.
- **The named banned-shape vocabulary.** Naming the shapes matters more than a general principle,
  because a general principle is what `plan.md` already has ("independently verifiable") and it did
  not work. The vocabulary: *manual QA*, *manual or exploratory testing*, *"manually verify"*,
  *"verify by hand"*, *"check in the browser"*, *"have a human confirm"*, *"ask the user to try"* —
  and any paraphrase of them, so the list reads as exemplary, not exhaustive.
- **The substitution rule.** Manual-verification intent is not deleted; it is *converted*. First
  preference: an automated equivalent — a test, a script, an assertion, or an `openspec validate`
  run. Only when no automation exists does the intent **move out of `tasks.md`** into
  `proposal.md > Success criteria` as a **non-checkbox note**.
- **The final-verification restatement.** `plan.md` step 3 already mandates a final verification
  task; the spec restates explicitly that this task is itself subject to the ban. This is the single
  most common place the violation appears, so leaving it implicit would leave the main hole open.
- **The preservation clause.** The ban is authoring-time only. It does not retroactively rewrite
  existing changes, and it removes nothing from `/ptp:backlog-continue` or the apply agent's refusal
  to check unverified boxes.

### 2. Wiring: `commands/plan.md`

Two edits, both additive:

- **Step 3's `tasks.md` bullet** — extend it from "each task should be independently verifiable" to
  spell out *by the implementing agent, unaided*, carry the banned vocabulary, state the
  substitution-then-relocation rule, and restate that the final verification task is itself
  automatable.
- **Hard rules** — add one non-negotiable line. The Hard rules block is what a planning agent
  re-reads when it is about to do something it half-suspects is wrong, so the ban needs to appear
  there as well as in the step. Restating it in two places within one file is deliberate: the step is
  the instruction, the Hard rule is the guardrail.

`/ptp:plan-multiple` and `/ptp:full-plan` are **not edited** — they inherit the rule by delegating to
`/ptp:plan`, exactly as they inherit everything else in step 3.

### 3. The relocation target, in detail

Moving unautomatable intent into `proposal.md > Success criteria` (rather than dropping it) matters
for three reasons:

1. `## Success criteria` already exists as a required `proposal.md` section, and `plan.md` describes
   it as *"observable conditions that prove the change worked. Should be checkable during
   `/ptp:review`"* — a natural home for "a human should eventually see X."
2. It is **not a checkbox**, so no agent believes it must be ticked, and `apply.md` step 4's "all
   tasks checked" gate stays satisfiable.
3. The information survives. The user's complaint is that manual work blocks the *task list*, not
   that manual observation is worthless.

## Risks & edge cases

- **Over-correction — the agent drops the verification intent entirely** instead of relocating it.
  Mitigated by making relocation an explicit, named step of the rule rather than an afterthought:
  substitute, else relocate; never delete.
- **False positives on the word "manual".** A task about implementing a *manual* code path (e.g.
  `/ptp:telemetry-start`'s manual receiver lifecycle, or `config`'s "delete that key by hand") is
  legitimate. The spec is phrased around *what the implementing agent is asked to do*, not around
  banned substrings — see Option D's rejection.
- **Genuinely unautomatable changes.** A change whose *entire* value is visual could relocate all its
  verification and leave a thin `tasks.md`. That is the honest outcome: the boxes then reflect what
  the agent really can finish, and the human check is recorded where a human will read it.
- **Legacy changes mid-flight.** Untouched by construction (authoring-time only), and the recovery
  path they depend on is preserved by an explicit spec clause rather than by omission.
- **Self-application.** This change's own `tasks.md` must obey the rule it introduces — a useful
  first test of whether the rule is writable-against.
- **Spec-delta collision with siblings.** `0053_02` and `0053_03` target `review-loop` and the
  plan-review rubric respectively; this slice creates a capability neither touches, so the three
  deltas cannot conflict.

## Success criteria

- `openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md` exists with
  `## ADDED Requirements` covering completability, the banned vocabulary, substitution + relocation,
  the final-verification restatement, and the preservation clause.
- `commands/plan.md` step 3's `tasks.md` bullet states the ban, names the banned shapes, and gives
  the substitution-then-relocation rule.
- `commands/plan.md` Hard rules carry a matching line.
- `/ptp:plan-multiple` and `/ptp:full-plan` are unmodified.
- `skills/ptp-backlog-continue/`, `skills/ptp-backlog/`, and `commands/apply.md` are unmodified.
- `npx -y openspec validate 0053_01_no-manual-tasks-authoring --strict` passes.
