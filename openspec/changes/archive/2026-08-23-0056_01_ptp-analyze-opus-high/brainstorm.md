# Brainstorm — route `/ptp:analyze` through `ptp-run-at-model` at `opus.high`

> Autonomous brainstorm (invoked from `/ptp:plan`). No clarifying questions were asked; every choice
> that would otherwise have been a question is recorded under **Assumptions**.

## Problem

`/ptp:analyze` is the **only** write-capable ptp command that does not route its real work through
`ptp-run-at-model`. Every other write-capable step — `plan`, `plan-multiple`, `brainstorm`,
`brainstorm-only`, `prd`, `apply`, the review family, `archive`, the deploy family — names a
deterministic `{model}.{effort}` target and hands its work to one foreground main run. `/ptp:analyze`
instead runs its investigation and its analysis-doc write **inline, at whatever model and effort the
session happens to be set to**.

Concretely, in `commands/analyze.md` the whole command is:

1. `ptp-branch-guard` preamble (outer session), then
2. step 1: *"Invoke the `ptp-analyze` skill via the Skill tool, passing the subject"*, then
3. step 2: STOP.

So the root-cause investigation (`skills/ptp-analyze/SKILL.md` → *Classify the input* / *Route* /
*Investigate (read-only)*), the change-folder resolution-or-allocation, and the analysis-doc write all
execute in the session's own context.

**Why that is wrong under ptp's own stated rule.** `skills/ptp-run-at-model/SKILL.md` (*Choosing a
target*) says a step may sit at a cheaper target only when it is **fully specified**, **leaves no
design judgment**, and has a **single verifiable correct outcome** — and it forbids downgrading "any
step whose output another step trusts without re-checking." An analysis doc is precisely such an
output: `/ptp:plan` consumes `analysis.md` as an evidence base and does not re-derive the root cause.
The doc's own schema demands hypothesis formation, `file:line` evidence weighing, and a calibrated
confidence statement — irreducibly judgment-carrying work. The existing spawn-site audit table in that
skill already classifies every comparable site (`brainstorm`, `plan`, the review family, `prd`) as
judgment-carrying and pins them at `opus.high`; `/ptp:analyze` simply was never enrolled.

The practical failure mode: a user on `sonnet.medium` runs `/ptp:analyze "why does X hang"` and gets a
shallower root cause than the same command would produce for a user on opus — and nothing in the
output records which happened.

## Assumptions (recorded in lieu of clarifying questions)

1. **Target is `opus.high`**, not a per-invocation or config-derived value. Rationale: it matches every
   other judgment-carrying stage in the `opus.high` row of *Which commands use this skill*, and
   `/ptp:analyze` has no `effort.md` to read from (it never plans a change).
2. **No `model:` override token is added.** That token has a deliberately *enumerated* opt-in list
   (`brainstorm`, `prd`, `brainstorm-full`, `prd-full`). Adding `/ptp:analyze` to it is a separable
   feature, not part of "route the work at a deterministic model."
3. **The `fast:` switch needs no command text.** `ptp-run-at-model`'s *Caller obligation (generic)*
   binds **every** caller that accepts free-text arguments, automatically and without the command file
   restating the grammar — and its *Strip-before-use ordering* already places the parse-and-strip
   before the caller's own branch-name derivation. `/ptp:analyze` therefore inherits it on the day it
   becomes a caller. Matching precedent: neither `commands/plan.md` nor `commands/brainstorm-only.md`
   mentions `fast:`.
4. **The `analysis.md` filename drift in `openspec/specs/analyze/spec.md` is out of scope.** That spec
   still says `YYYY-MM-DD-<subject>-analysis.md` while the skill (and `openspec/specs/status/spec.md`)
   say `analysis.md`. Real, pre-existing, and unrelated to model routing — fixing it here would smuggle
   an unreviewed behavior question into a mechanism change.
5. **`main=codex` needs no special text.** `ptp-run-at-model` owns both directions behind one
   caller-facing contract; no other caller distinguishes them, and neither should this one.

## Prior art read before deciding

- `commands/plan.md` — outer session keeps the branch guard **and** step 1's change-id allocation,
  because the guard derives the branch name (`ptp/<change-id>`) from that id; steps 2–6 go to one
  `opus.high` subagent.
- `commands/brainstorm-only.md` — epic-less; the branch guard is the **only** outer precondition (the
  branch name comes from a ≤5-kebab-word summary of the topic), and steps 1–7 go to one `opus.high`
  subagent.
- `skills/ptp-prd/SKILL.md` (*Run at model*) — the decisive precedent: for the free-text case the outer
  session performs only **read-only classification** (enough to derive the branch name), while **§4
  epic allocation, `mkdir`, and authoring all happen inside the subagent**, on the stated ground that
  *"allocation is a producer write concern and MUST NOT create any producer state before the branch is
  confirmed."*
- `commands/apply.md` — the two-outer-precondition shape (selector resolve + branch guard), plus the
  relay-verbatim closing report.

## Design question (a) — does the outer session run the branch guard, then hand off the work?

**Yes.** This is not really open: `ptp-run-at-model` step 2 makes it mandatory for a write-capable
command, and `ptp-branch-guard` lists `analyze` in its write-capable set, so the guard already runs
today. The only structural reason it *must* stay outer is mechanical: cutting a branch launches the
`ptp-branch-prep` **Workflow**, and neither an Agent-tool subagent (one-level nesting) nor a `codex
exec` shell-out (outside the Agent tree) can launch one.

`/ptp:analyze` derives its branch name from a **≤5-kebab-word summary of the subject** (`ptp-branch-guard`
*Branch naming* case 3) — from the raw argument, not from any change id. So the guard needs nothing
from the investigation and nothing from the change-folder decision. The outer session's total
responsibility is therefore: parse-and-strip `fast:` (generic obligation), run the guard, invoke
`ptp-run-at-model`, relay.

**Is anything else forced outer?** `ptp-run-at-model` step 1 keeps *abort-guaranteeing preconditions*
and *interactive confirmations known before the work starts* in the outer session. `/ptp:analyze` has
**neither**: its argument is free text with no selector to fail, no change folder is required to
pre-exist, and it asks the user nothing. Exactly the `/ptp:brainstorm-only` shape — the branch guard is
the sole outer precondition.

## Design question (b) — where does change-folder resolution/allocation happen?

**Inside the spawned main run**, not in the outer session. Three independent reasons, any one
sufficient:

1. **It is judgment work, and judgment is the thing being routed.** The resolution rule's step 2 is
   *"judge whether any active change's scope overlaps the subject"* — with an explicit ambiguity
   fallback (*"when relevance is ambiguous, always allocate a fresh single-story change"*). Hoisting it
   outer would leave that judgment running at the session model, defeating the change's entire point
   for one of the decisions most likely to misfile a doc.
2. **It is ordered after the investigation.** The skill places resolution under *Write the analysis
   doc*, "BEFORE computing the target path" — i.e. after investigation has completed. Scope overlap is
   assessed against what the investigation actually found, not against the raw subject string. Hoisting
   it outer would force the judgment to be made on strictly less evidence.
3. **`/ptp:prd` already settled the precedent, with a rationale that transfers verbatim.** Allocation
   is a producer write concern; no producer state may be created before the branch is confirmed. The
   asymmetry with `/ptp:plan` is fully explained by *what the branch name is derived from*: `/ptp:plan`
   names its branch `ptp/<change-id>`, so it must allocate outer; `/ptp:analyze` names its branch from
   the subject summary, so it must not.

The subagent prompt therefore carries the **raw subject text** (as `/ptp:prd`'s free-text case carries
raw `$ARGUMENTS`), since resolution, allocation, `<subject-slug>` derivation, folder creation, and the
doc write all run inside.

## Design question (c) — what exactly changes?

Three markdown source files, plus one spec delta.

**`commands/analyze.md`** — keep the *Branch safety (first step)* section verbatim, then replace the
two-step *Steps* body with the `/ptp:brainstorm-only` idiom:

- A short lead-in stating that the analyze work runs at a deterministic model via `ptp-run-at-model` at
  `opus.high` because investigation is high-judgment and must not depend on the session model; that the
  branch guard is this command's **only** outer-session precondition (no id allocation — the branch name
  comes from the subject summary, and change-folder resolution/allocation is investigation-informed
  judgment that stays inside); and that the *work* handed over is "invoke the `ptp-analyze` skill with
  the subject and run it to completion, including resolving-or-allocating the change folder and writing
  the analysis doc."
- Three notes the prompt must carry, each already mandated by `ptp-run-at-model`: the branch-guard
  check is a **no-op** and the main run must **NOT** launch `ptp-branch-prep`; the raw subject text is
  passed through; and the terminal result comes back per *Result relay*.
- A nesting note: `ptp-analyze` invokes `superpowers:systematic-debugging` as an **inline Skill call**
  (verified — that skill spawns no Agent and launches no Workflow), so the command wraps cleanly with
  no second nesting level.
- STOP + relay stays in the outer session: surface the main run's terminal state verbatim and the
  recommended next step, never downgrading a refusal to success.
- *Hard rules* are unchanged.

**`skills/ptp-analyze/SKILL.md`** — one surgical edit to *Branch safety*, adding the standard sentence
already used in `skills/ptp-prd/SKILL.md:132`: on the normal `/ptp:analyze` path the outer session has
already run the guard, so this skill's own check is a **no-op** and it MUST NOT launch
`ptp-branch-prep`. Everything else — classification, routing, investigation, the doc schema, the
resolve-or-allocate rule, hard rules, stop-and-recommend — is the *work*, and work is exactly what does
not change when only the executing model changes.

**`skills/ptp-run-at-model/SKILL.md`** — add `analyze` to the `opus.high` row of the representative
*Which commands use this skill* table. That table is explicitly labeled representative documentation
rather than a resolution mechanism, so this is a documentation-accuracy edit, not a wiring edit.

**Spec delta** — `specs/analyze/spec.md`, an **ADDED** requirement on the existing `analyze` capability
(see *Where the spec delta belongs* below).

## Options considered

### Option A — wrap the whole skill invocation; outer = branch guard only *(recommended, chosen)*

The command becomes: guard (outer) → `ptp-run-at-model` at `opus.high` with work = "invoke the
`ptp-analyze` skill on this subject and run it to completion" → relay. Resolution/allocation and the
doc write live inside.

- *Changes:* `commands/analyze.md` *Steps*; one sentence in `skills/ptp-analyze/SKILL.md`; two
  table-row cells in `skills/ptp-run-at-model/SKILL.md` (the representative command table **and** the
  *Spawn-site audit* row, whose command list is a closed "named in full" enumeration).
- *Risk:* very low — the investigation methodology is untouched; only its executing context moves.
- *Blast radius:* one command, no other caller.
- *Reversibility:* trivial — revert two markdown hunks.
- *Fit:* byte-for-byte the `/ptp:brainstorm-only` shape, with `/ptp:prd`'s allocation-inside rationale.

### Option B — split: outer session resolves/allocates the change folder, subagent investigates and writes

Mirror `/ptp:plan` literally, hoisting the resolve-or-allocate step outer.

- *Rejected.* It hoists judgment out of the routed context (defeating the purpose), forces the
  relevance decision to be made **before** the investigation that informs it, creates producer state
  ahead of the work that justifies it, and buys nothing — unlike `/ptp:plan`, the branch name does not
  depend on the id. It would also fracture one coherent rule in `skills/ptp-analyze/SKILL.md` across
  two execution contexts and require the skill to accept an externally-supplied folder.
- *Effort:* strictly higher than A. *Reversibility:* worse (the skill's contract changes shape).

### Option C — put the `ptp-run-at-model` call inside `skills/ptp-analyze/SKILL.md`

Have the skill wrap itself, so any entry point gets the routing.

- *Rejected.* It inverts ptp's layering: in every existing case the **command** is the
  `ptp-run-at-model` caller and the **skill** is the work handed to the main run. A self-wrapping skill
  recurses — the spawned main run invokes the same skill, which wraps again — and the outer branch
  guard could not be run from inside the skill anyway (it cannot launch `ptp-branch-prep` once it is
  already the main run). Structurally wrong, not merely more expensive.

## Where the spec delta belongs

An `analyze` capability spec exists (`openspec/specs/analyze/spec.md`, 3 requirements). This **is** a
documented behavior change: the observable contract of `/ptp:analyze` gains "the investigation and the
doc write run at `opus.high` in one foreground main run, the branch guard is the only outer
precondition, and the change-folder resolution/allocation happens inside the main run." That is exactly
the class of statement `openspec/specs/run-at-model/spec.md` already carries per-command ("Adopt
run-at-model in the `opus.high` brainstorm commands", "…in the `opus.high` plan commands", "…in
`/ptp:apply`…").

**Chosen placement: an ADDED requirement in the `analyze` capability**, mirroring the shape of the
run-at-model adoption requirements but living where a reader of `/ptp:analyze`'s contract will find it.
No existing `analyze` requirement is contradicted — the three current ones govern *where the doc is
written*, *what the hard rules permit*, and *analyze's producer status*, all of which survive unchanged
— so MODIFIED is not warranted; the routing is genuinely new surface.

*Alternative considered:* add it to the `run-at-model` capability instead, alongside the sibling
adoption requirements. Rejected as the primary home because the requirement's subject is `/ptp:analyze`'s
behavior, and `run-at-model`'s adoption requirements are already numerous enough that the capability
reads as a mechanism spec; a reader auditing analyze would not find it there. (ADDED to `analyze`
is a superset-safe choice: it cannot invalidate the run-at-model spec, which hardcodes no complete
caller list — its own table is self-labeled *representative*.)

## Risks and edge cases

1. **Skill auto-trigger bypasses the routing.** `ptp-analyze`'s frontmatter description lists trigger
   phrases ("analyze", "root cause", "why is X happening"), so a user typing prose — rather than
   `/ptp:analyze` — can auto-invoke the skill directly, which then runs inline at the session model.
   *Accepted, not fixed:* the command is the documented entry point, this is exactly how every other
   work-skill in ptp behaves (`ptp-master`, `ptp-prd`, …), and the skill's own branch guard still
   protects the write. Fixing it would require a refusal gate inside the skill, which would break the
   legitimate spawned-by-the-command path — the one that reaches the skill *through* `ptp-run-at-model`.
   Recorded as a known limitation.
2. **Nesting.** `ptp-analyze` routes bug/failure subjects to `superpowers:systematic-debugging`. Verified
   against the installed skill: it is a pure inline methodology (no Agent spawn, no `Workflow()`), so no
   second nesting level is reached. Explicitly noted in the command so a future editor does not add a
   spawn there unexamined.
3. **Latency and cost.** Every `/ptp:analyze` now pays an opus round trip, including trivial "how does X
   work" questions. *Accepted:* identical to the tradeoff `/ptp:brainstorm-only` already makes, and
   `ptp-run-at-model` forbids downgrading a judgment-carrying step to save latency.
4. **A leftover `fast:` token contaminating the subject.** Prevented by the generic caller obligation and
   its strip-before-use ordering, both of which bind automatically. Explicitly *not* restated in the
   command file, per that section's "no command file restates the grammar."
5. **Relay fidelity.** `/ptp:analyze` can legitimately end in a low-confidence or "Needs more info"
   analysis. That is a **completed** run whose *content* is inconclusive — not a `refused` state. The
   command must relay the main run's own terminal state rather than re-deriving one from the doc's
   confidence section.
6. **Drift between the two edited files.** The command and the skill must not both claim to own the
   branch guard. Handled by keeping ownership exactly where it is (the command's *Branch safety*
   section) and having the skill state only that its own check no-ops on that path.

## Success criteria

- `commands/analyze.md` invokes `ptp-run-at-model` at `opus.high` with the analyze work, after the
  branch guard, and relays the terminal result.
- The branch guard is the command's only outer-session precondition; no change id is allocated outer.
- Change-folder resolution/allocation and the analysis-doc write execute inside the main run.
- `skills/ptp-analyze/SKILL.md` states its own guard check is a no-op on that path and must not launch
  `ptp-branch-prep`.
- `analyze` appears in the `opus.high` row of `ptp-run-at-model`'s command table.
- The investigation methodology, doc schema, hard rules, and STOP semantics are unchanged.
- `npx -y openspec validate 0056_01_ptp-analyze-opus-high --strict` passes.
