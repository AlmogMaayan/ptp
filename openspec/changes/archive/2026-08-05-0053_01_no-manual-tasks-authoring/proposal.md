# 0053_01_no-manual-tasks-authoring

## Why

`/ptp:plan` currently tells authors only that each `tasks.md` task "should be independently
verifiable" — silent about *by whom* — so planning agents emit checkboxes like "manually verify in
the browser" that the apply agent then correctly refuses to tick, stalling the change and forcing it
through the `/ptp:backlog-continue` recovery path. Banning the shape at authoring time is far cheaper
than recovering from it downstream.

## What Changes

- Adds a new `tasks-authoring` OpenSpec capability that states the durable rule: every checkbox in a
  generated `openspec/changes/<id>/tasks.md` SHALL be completable by the implementing agent unaided.
- Names an explicit banned-shape vocabulary (manual QA; manual or exploratory testing; "manually
  verify"; "verify by hand"; "check in the browser"; "have a human confirm"; "ask the user to try")
  plus any paraphrase, so the rule is recognizable rather than merely principled.
- Establishes the substitution rule: manual-verification intent becomes an automated equivalent (a
  test, a script, an assertion, an `openspec validate` run); only when no automation exists does it
  move **out of** `tasks.md` into `proposal.md > Success criteria` as a non-checkbox note. Intent is
  never silently deleted.
- Restates explicitly that the mandated **final verification task is itself subject to the ban** and
  must be automatable.
- Wires all of the above into `commands/plan.md` — step 3's `tasks.md` bullet and the `## Hard
  rules` block — the only ptp surface that authors `tasks.md`.
- Preserves, unchanged, the downstream manual-only recovery path (`/ptp:backlog-continue`, the apply
  agent's refusal to check off unverified boxes) for legacy changes.

## Context

`commands/plan.md` step 3 describes `tasks.md` as *"small, sequential, checkbox-style tasks derived
from the `superpowers:writing-plans` output. Each task should be independently verifiable. Include a
final 'verification' task that maps to the `Success criteria` block in `proposal.md`."* The phrase
"independently verifiable" never says *by the implementing agent*, and in practice planning agents
read it as compatible with a human-in-the-loop checkbox.

The downstream cost is concrete. `commands/apply.md` step 3 requires the checkbox be flipped *"only
after the task has been verified — not just written"*, and its Hard rules repeat *"Do not check off a
task until its acceptance condition has actually been verified."* A correct apply agent therefore
cannot finish a manual-only box. `skills/ptp-backlog-continue/SKILL.md:15` names exactly this state —
*"an apply agent that correctly refused to check off a **manual-only** verification task"* — and its
step-4 fix pass (lines 454–467) is built to leave such boxes unchecked and report the epic as waiting
on a human. `skills/ptp-backlog/SKILL.md:1534` says the same. An entire recovery apparatus exists to
absorb a defect that authoring discipline can prevent.

`commands/plan.md` is the only ptp surface that authors `tasks.md`. Every other file that mentions it
reads it (`apply.md`, the `review*` commands, `status.md`, `archive.md`, `effort.md`,
`workflows/ptp-full-apply.js`), toggles existing boxes without authoring text
(`skills/ptp-backlog-continue/SKILL.md:586` — *"Never invent, remove, reword, or reorder a `tasks.md`
task"*), or explicitly disclaims writing it (`commands/brainstorm.md:94`, `commands/prd.md:50`,
`commands/plan-multiple.md:12`). `/ptp:plan-multiple` and `/ptp:full-plan` reach `tasks.md` only by
delegating to `/ptp:plan`, so one edit covers all three entry points.

## Goals

- A planning agent reading `commands/plan.md` step 3 can tell, without inference, that a checkbox
  requiring a human is forbidden, and can recognize the forbidden shapes by name.
- Manual-verification intent that has no automated equivalent survives the ban as a non-checkbox note
  in `proposal.md > Success criteria`, rather than being dropped.
- The final verification task mandated by step 3 is unambiguously covered by the ban.
- The rule is durable: it lives in an OpenSpec capability (`tasks-authoring`), so it survives a
  rewrite of `commands/plan.md` and can be cited by other surfaces.
- `/ptp:plan-multiple` and `/ptp:full-plan` inherit the rule with no edit of their own.

## Non-goals

- Does **not** change how reviews treat manual findings — `ptp-review-loop`'s (c1) manual-check /
  tests-required drop is untouched here (sibling slice `0053_02`).
- Does **not** add a plan-review rubric item that audits `tasks.md` for the banned shapes (sibling
  slice `0053_03`).
- Does **not** retroactively rewrite existing or archived changes whose `tasks.md` already contains
  manual-only tasks.
- Does **not** remove or weaken `/ptp:backlog-continue`, `skills/ptp-backlog-continue/`, or the apply
  agent's refusal to check off an unverified box.
- Does **not** edit the vendored `openspec-propose` / `opsx:propose` skills; `commands/plan.md`
  already forbids using them to generate ptp artifacts.
- Does **not** add a lexical linter or CI grep over `tasks.md`.
- Does **not** edit `commands/plan-multiple.md` or `commands/full-plan.md`.

## Alternatives considered

**A. Prose-only edit to `commands/plan.md`, no spec capability.** Lowest effort (two edits, one
file), trivially reversible, blast radius of one file — but high durability risk: a rule with no spec
is invisible to `/ptp:review-plan`, survives no future rewrite of the command, and gives the sibling
slices nothing to cite. The user asked for "never", which is a contract, and contracts in this repo
live in `openspec/specs/`. Rejected.

**B. New `tasks-authoring` capability + wire into `commands/plan.md` — chosen.** Low-to-moderate
effort, additive on both sides (a brand-new capability plus two additive prose edits inside sections
that already exist), highly reversible, blast radius of one file reached by three commands. It
matches how every other cross-cutting ptp rule is expressed — a capability spec plus a thin wiring
edit at the consuming surface — and makes the rule checkable rather than dependent on the planning
agent's memory.

**C. New shared skill `ptp-tasks-authoring` referenced from `plan.md`** (the `ptp-branch-guard` /
`ptp-change-selector` pattern). Highest effort: a new skill directory, frontmatter, and registration
in the `plugin-docs` capability's README skills table; moderate reversibility, since retiring it means
unwinding the docs registration. Rejected on YAGNI — the single-source-of-truth skill pattern earns
its keep when *multiple* commands must state the same rule without drifting, and there is exactly one
authoring surface today. If a second appears, extraction is mechanical and the capability written now
is what would define it.

**D. Mechanical enforcement (a regex/linter over generated `tasks.md`).** Moderate effort, high false
positives. Rejected because the ban is semantic, not lexical: `- [ ] Confirm the layout looks right`
contains none of the banned phrases and is banned, while `- [ ] Add a test asserting the manual
fallback logs a warning` contains "manual" and is fine. A regex both misses and misfires, and teaches
authors to evade the string instead of the rule.

## Design

**The capability.** A new `tasks-authoring` capability (no `openspec/specs/tasks-authoring/` exists
today — the 30 current capabilities include none covering task authoring). Its delta lives at
`openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md` under `## ADDED
Requirements`, carrying five requirements: the completability rule; the named banned-shape
vocabulary; substitution-then-relocation; the final-verification restatement; and the
authoring-time-only preservation clause.

**The wiring — `commands/plan.md`, two additive edits.**

1. *Step 3's `tasks.md` bullet* (currently line 85) is extended from "each task should be
   independently verifiable" to state *completable by the implementing agent unaided*, list the
   banned shapes, give the substitute-then-relocate rule, and restate that the final verification
   task is itself bound by it.
2. *The `## Hard rules` block* gains one matching line. Restating the ban within one file is
   deliberate, not redundancy: step 3 is the instruction a planning agent follows while writing, and
   the Hard rules block is what it re-reads when it is about to do something it half-suspects is
   wrong. Both surfaces must carry it.

**Why the relocation target is `proposal.md > Success criteria`.** That section already exists as a
required `proposal.md` heading, and `commands/plan.md` describes it as *"observable conditions that
prove the change worked. Should be checkable during `/ptp:review`"* — a natural home for "a human
should eventually see X". Critically it is **not a checkbox**, so no agent believes it must be
ticked and `commands/apply.md` step 4's "all tasks checked" gate stays satisfiable.

**Inheritance, not duplication.** `commands/plan-multiple.md` and `commands/full-plan.md` are not
edited: they delegate slice artifact generation to `/ptp:plan` and inherit step 3 wholesale, exactly
as they inherit every other artifact requirement.

## Risks & edge cases

- **Over-correction — the intent is dropped instead of relocated.** Mitigated by making relocation an
  explicit, ordered second branch of the rule ("substitute; else relocate; never delete") rather than
  an afterthought, in both the spec and the command text.
- **False positives on the word "manual".** Legitimate tasks concern manual *code paths* — the
  telemetry receiver's manual start/stop lifecycle, `ptp-config`'s "delete that key by hand". The
  rule is phrased around *what the implementing agent is asked to do*, never around banned
  substrings; alternative D is rejected for exactly this reason.
- **A genuinely unautomatable change.** Its verification relocates wholesale, leaving a thin
  `tasks.md`. That is the honest outcome: the boxes then reflect what the agent can actually finish,
  and the human check is recorded where a human will read it.
- **Legacy changes mid-flight.** Untouched by construction — the rule binds authoring only — and the
  recovery path they depend on is preserved by an explicit spec clause rather than by mere omission,
  so a later reader cannot mistake the omission for a deletion.
- **Self-application.** This change's own `tasks.md` must obey the rule it introduces; if it cannot,
  the rule is unwritable-against and the direction is wrong.
- **Sibling collision.** `0053_02` targets `review-loop` and `0053_03` the plan-review rubric; this
  slice creates a capability neither touches, so the three spec deltas cannot conflict.
- **Empty/boundary case.** A change with no verification intent at all is unaffected: the rule adds
  no obligation, it only constrains shapes that would otherwise appear.

## Impact

- **Affected spec capabilities:** adds `tasks-authoring` (new — delta at
  `openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md`). No existing
  capability under `openspec/specs/` is modified. In particular `openspec/specs/plan-multiple/`,
  `openspec/specs/full-plan/`, `openspec/specs/review-loop/`, `openspec/specs/backlog-continue/`, and
  `openspec/specs/backlog/` are untouched.
- **Affected files:** `commands/plan.md` (modified). No skill, agent, or workflow file changes.
- **Backwards compatibility:** N/A — pre-production plugin. The change is authoring-time only;
  already-generated `tasks.md` files and their recovery path continue to work exactly as before.
- **Docs:** no `README.md` change required — no new command and no new skill is introduced, so the
  `plugin-docs` capability's command/skill tables stay accurate.
- **Telemetry / migration:** none.

## Success criteria

- `openspec/changes/0053_01_no-manual-tasks-authoring/specs/tasks-authoring/spec.md` exists with
  `## ADDED Requirements` covering: completability by the implementing agent unaided; the named
  banned-shape vocabulary; substitution-then-relocation into `proposal.md > Success criteria` as a
  non-checkbox note; the final-verification restatement; and the authoring-time-only preservation
  clause.
- `commands/plan.md` step 3's `tasks.md` bullet states the ban, names the banned shapes, gives the
  substitute-then-relocate rule, and binds the final verification task.
- `commands/plan.md`'s `## Hard rules` block carries a matching line that also states the rule is
  authoring-time only and preserves the downstream recovery path.
- `commands/plan-multiple.md` and `commands/full-plan.md` receive no hunk from this change.
- `commands/apply.md`, `skills/ptp-backlog-continue/SKILL.md`, `skills/ptp-backlog/SKILL.md`, and
  `skills/ptp-review-loop/SKILL.md` receive no hunk from this change. Byte-identity is asserted
  **against this change's own edits**, not against the working tree: sibling slices `0053_02` and
  `0053_03` share this feature branch and legitimately modify `skills/ptp-review-loop/SKILL.md`, so
  their hunks satisfy this criterion rather than violating it.
- `npx -y openspec validate 0053_01_no-manual-tasks-authoring --strict` exits 0.
- This change's own `tasks.md` contains no banned shape — the rule is demonstrably writable-against.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0053_01_no-manual-tasks-authoring\brainstorm.md`
- Design drill-down: `E:\git\AlmogMaayan\ptp\openspec\changes\0053_01_no-manual-tasks-authoring\design.md`
- Primary surface under change: `E:\git\AlmogMaayan\ptp\commands\plan.md`
- Downstream path being preserved: `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-continue\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\commands\apply.md`

Part of splitting `tasks.md must never contain manual QA / manual test tasks` into slices
`0053_01_no-manual-tasks-authoring`, `0053_02_manual-finding-filter-carveout`,
`0053_03_plan-review-manual-task-rubric`. This slice has no dependencies.
