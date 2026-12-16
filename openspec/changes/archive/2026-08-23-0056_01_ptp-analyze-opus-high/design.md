# Design — `/ptp:analyze` at `opus.high` via `ptp-run-at-model`

This document carries the drill-down: the exact execution boundary, the prompt payload, the concrete
replacement text for each edited file, and the reasoning behind the two non-obvious placements
(allocation inside, guard outside).

## 1. Execution boundary

```
/ptp:analyze "<subject>"
│
├─ OUTER SESSION ────────────────────────────────────────────────────────
│    (a) parse-and-strip `fast:` per ptp-run-at-model's generic caller
│        obligation — no command text; binds automatically
│    (b) ptp-branch-guard preamble
│          · branch name ← ≤5-kebab-word summary of the subject
│            (ptp-branch-guard, Branch naming case 3)
│          · on the base branch → Workflow ptp:ptp-branch-prep, wait for
│            onBranch === true; a failed prep STOPs here, spawning nothing
│    (c) invoke ptp-run-at-model  target = opus.high
│                                 work   = "invoke the ptp-analyze skill
│                                           on this subject, to completion"
│                                 + raw subject text
│
├─ MAIN RUN (one foreground run — Claude subagent at opus/high, or the
│            codex exec shell-out when roles.main=codex) ────────────────
│    ptp-analyze skill, unchanged:
│      · Classify the input        (bug / explain / open problem)
│      · Route                     (systematic-debugging inline, or self)
│      · Investigate (read-only)   (hypotheses + file:line evidence)
│      · Resolve or allocate the change folder  ← ptp-change-selector §4
│      · Write openspec/changes/<change-id>/analysis.md
│      · Stop & recommend the next ptp step
│    own branch-guard check = NO-OP; must NOT launch ptp-branch-prep
│
└─ OUTER SESSION ────────────────────────────────────────────────────────
     relay the terminal state verbatim per Result relay
     (completed / refused / needs-human-action), then STOP
```

## 2. Why the guard is outside and allocation is inside

These two placements look inconsistent until the deciding question is named for each.

**The guard is outside because of a mechanical limit, not a judgment one.** Cutting a branch launches
the `ptp-branch-prep` **Workflow**. An Agent-tool subagent cannot launch one (nesting is one level
deep, and `Workflow()` inside a workflow throws); a `codex exec` shell-out runs outside the Agent tree
entirely. `ptp-run-at-model` step 2 therefore mandates the outer position for every write-capable
caller, and `ptp-branch-guard` already lists `analyze` in its write-capable set.

**Allocation is inside because of a judgment limit, not a mechanical one.** §4 allocation is a pure
folder-name scan — no Workflow, no Agent — so it *could* run in either place. Three reasons put it
inside:

1. *It is judgment, and judgment is the thing being routed.* The rule's step 2 is "judge whether any
   active change's scope overlaps the subject," with an explicit ambiguity fallback ("when relevance
   is ambiguous, always allocate a fresh single-story change — never silently file the doc under an
   unrelated change"). Hoisting it outer leaves that judgment at the session model.
2. *It is ordered after the investigation.* `skills/ptp-analyze/SKILL.md` places resolution under
   *Write the analysis doc*, "BEFORE computing the target path" — i.e. once investigation is complete.
   Scope overlap is assessed against what was found, not against the raw subject string.
3. *Precedent with a transferable rationale.* `skills/ptp-prd/SKILL.md` puts §4 allocation, `mkdir`,
   and authoring inside the subagent for its free-text case, because "allocation is a producer write
   concern and MUST NOT create any producer state before the branch is confirmed."

**The apparent asymmetry with `/ptp:plan` is fully explained by branch naming.** `/ptp:plan` names its
branch `ptp/<change-id>`, so the guard *reads* the allocated id and allocation must precede it.
`/ptp:analyze` names its branch from a subject summary (case 3), so the guard needs nothing from
allocation and allocation is free to move where the evidence is.

## 3. Prompt payload handed to `ptp-run-at-model`

| Slot | Value |
|---|---|
| target | `opus.high` (literal; no `effort.md`, no `model:` token) |
| work | "Invoke the `ptp-analyze` skill via the Skill tool on the subject below and run it to completion — classification, routing, read-only investigation, resolving-or-allocating the change folder via `ptp-change-selector` §4, writing the analysis doc, and stopping with a recommended next step." |
| raw subject | `$ARGUMENTS`, verbatim (post-`fast:`-strip) |
| guard note | The main run's own `ptp-branch-guard` check is a **no-op** — HEAD is already on the feature branch — so it must **NOT** attempt to launch `ptp-branch-prep`. |
| relay | Return the terminal result (`completed` / `refused` / `needs-human-action`) as the relay payload. |

Parts (a) the effort directive, (e) the batch-independent-tool-calls instruction, and the telemetry
bracket are supplied by `ptp-run-at-model` itself and are not restated in the command. Optional part
(f) (an inlined `openspec list` snapshot) is **not** used: `/ptp:analyze`'s outer session derives no
listing to hand down, and the skill's own step 1 runs the listings as part of loading project context.

## 4. Concrete edit — `commands/analyze.md`

Keep the frontmatter, the intro, the *Contrast with other commands* block, *Inputs*, *Branch safety
(first step)*, and *Hard rules* **unchanged**. Replace the whole `## Steps` section (currently two
numbered items) with:

```markdown
## Steps

The "Branch safety (first step)" preamble above runs **in the outer session** and is this command's
**only** outer-session precondition. `/ptp:analyze` allocates no change id outer — its branch name comes
from a ≤5-kebab-word summary of the subject (`ptp-branch-guard` *Branch naming* case 3), not from an
id — and it has **no** abort-guaranteeing precondition (the argument is free text with no selector to
fail, and no change folder must pre-exist) and asks the user nothing. The actual analysis work — steps
1–2 below — **runs at a deterministic model** via the **`ptp-run-at-model`** skill at `opus.high`:
root-cause investigation is high-judgment work whose output `/ptp:plan` later consumes without
re-deriving it, so it must not depend on whatever model the session happens to be on.

**Run steps 1–2 via `ptp-run-at-model` at `opus.high`.** Only after the branch guard has run in the
outer session, invoke the **`ptp-run-at-model`** skill with target `opus.high` and the work being
**steps 1–2 below**. It runs one foreground main run (an `opus` subagent with the high effort
directive by default) that performs those steps and returns its terminal result, relayed per
`ptp-run-at-model`'s *Result relay* — an inconclusive analysis is a **completed** run whose content
says "Needs more info", never a refusal, so relay the main run's own terminal state rather than
re-deriving one from the doc. Reference the `ptp-run-at-model` skill for the spawn-and-relay mechanics
rather than restating them.

Two things the prompt MUST carry:

- **The raw subject text** (`$ARGUMENTS`, verbatim). Resolving-or-allocating the change folder,
  deriving `<subject-slug>`, creating the folder, and writing the doc all happen **inside** the main
  run — it cannot do any of that without the raw subject. Allocation stays inside deliberately: judging
  whether an active change's scope overlaps the subject is investigation-informed judgment (the skill
  orders it *after* investigation), and allocation is a producer write concern that must create no
  producer state before the branch is confirmed — the same rule `skills/ptp-prd/SKILL.md` applies to
  its free-text case.
- **The branch-guard no-op note:** the main run's own `ptp-branch-guard` check is a **no-op** (HEAD is
  already on the feature branch from the outer guard), so it must **NOT** attempt to launch the
  `ptp-branch-prep` Workflow.

The analysis work spawns nothing of its own — `ptp-analyze` invokes `superpowers:systematic-debugging`
as an inline **Skill** call, which launches no Agent and no Workflow — so this command wraps cleanly
with no second nesting level. Do not introduce an Agent spawn on that route without revisiting this.

1. **Invoke the `ptp-analyze` skill** via the Skill tool, passing the subject. The skill holds the full
   investigation methodology: input classification, routing, read-only evidence gathering, the
   resolve-or-allocate rule, the analysis-doc schema, hard rules, and the stop-and-recommend protocol.
   Do not duplicate the methodology here.
2. **STOP.** The skill writes the analysis doc and recommends a next step. Do not proceed into
   planning, brainstorming, or implementation.

Once the main run returns, the outer session relays its terminal result and the recommended next step,
then stops. Never report a refusal or a `needs-human-action` state as a success.
```

## 5. Concrete edit — `skills/ptp-analyze/SKILL.md`

The *Branch safety* section today reads:

> This skill is **write-capable** — it writes the analysis document. Before writing any file, run the
> **`ptp-branch-guard`** preamble. The full rule (the guard logic, the `ptp-branch-prep` workflow, the
> hard rules) lives in the `ptp-branch-guard` skill — do not restate it here.

Append one sentence, matching the phrasing already used at `skills/ptp-prd/SKILL.md:132`:

> When this skill runs as the main run spawned by `/ptp:analyze` via `ptp-run-at-model` (the normal
> path), the outer session has **already** run the guard, so this check is a **no-op** (HEAD is already
> on the feature branch) — it MUST NOT launch `ptp-branch-prep`.

Nothing else in the file changes. *Classify the input*, *Route*, *Investigate (read-only)*, *Write the
analysis doc* (including the resolve-or-allocate rule, the target path, the collision rule, and the
schema), *Hard rules*, and *Stop & recommend* are the **work**, and work is exactly what does not
change when only the executing model changes.

## 6. Concrete edit — `skills/ptp-run-at-model/SKILL.md`

In the *Which commands use this skill* table, the `opus.high` row's command list gains `analyze`. The
row currently begins `` `brainstorm`, `brainstorm-only`, `plan`, `plan-multiple`, … `` — insert
`` `analyze` `` at the front so the list stays alphabetically anchored. The table is self-labeled
**representative documentation** and explicitly *not* the resolution mechanism (the caller always
supplies the target), so this is an accuracy edit with no behavioral coupling.

The *Spawn-site audit (`0034_04`)* table below it **is** edited, in exactly one place. Its `opus.high`
row is not a catch-all: it reads "Every `opus.high` site, **named in full**: `commands/` —
`brainstorm`, `brainstorm-full`, `brainstorm-only`, `plan`, … ; `skills/` — …", i.e. a **closed
enumeration**. Because this change makes `/ptp:analyze` an `opus.high` spawn site, leaving that list
untouched would make the row's own "named in full" claim false. Insert `` `analyze` `` at the front of
that row's `commands/` list, matching the placement in the first table.

Nothing else in the audit changes. The row's **Assessment** and **Verdict** cells are unedited —
`/ptp:analyze` produces exactly the judgment those cells describe (an evidence-backed root cause that
`/ptp:plan` consumes without re-deriving it), so it joins the shared verdict rather than needing its
own row. The audit's stated **Result: nil** is likewise unaffected, since this change *adds* a site at
`opus.high` rather than proposing a downgrade of one.

## 7. Verification strategy

There is no runtime code, so verification is (i) OpenSpec strict validation and (ii) mechanical
assertions over the edited markdown that an agent can run and read the result of:

| Check | Command |
|---|---|
| Spec artifacts valid | `npx -y openspec validate 0056_01_ptp-analyze-opus-high --strict` |
| Command names the skill + target | `grep -c 'ptp-run-at-model' commands/analyze.md` ≥ 1 and `grep -c 'opus\.high' commands/analyze.md` ≥ 1 |
| Guard still outer and first | `## Branch safety (first step)` precedes `## Steps` in `commands/analyze.md` |
| No-op note present in both files | `grep -l 'ptp-branch-prep' commands/analyze.md skills/ptp-analyze/SKILL.md` returns both |
| Enrolled in the table | `grep -n 'opus.high' skills/ptp-run-at-model/SKILL.md` shows `analyze` in the command list |
| Methodology untouched | `diff -u <pre-edit baseline copy> skills/ptp-analyze/SKILL.md` touches only the *Branch safety* section. Diff against a **copy captured before the first edit**, never `git diff`: the branch guard may have stashed and restored pre-existing work, so a target file can already be dirty at `HEAD` and `git diff` would mix that work into this change's hunks |
| No **newly touched** path (tracked half) | `git status --porcelain --untracked-files=all` differs from a **pre-edit baseline** by exactly the three edited files. Compared against a baseline, not against "empty", since the tree may legitimately carry restored stashed work. **`/openspec/` is gitignored in this repo**, so git is structurally blind to that whole tree — no git-based assertion can cover it |
| No **newly touched** path (gitignored half) | A `sha256sum` manifest over **all of `openspec/specs/`** is identical to its pre-edit baseline (this change edits no live spec), and `ls openspec/changes/` matches its pre-edit baseline. An end-of-run listing alone proves nothing, so every one of these compares against a before-picture captured in task 1.1 |
| Pre-existing drift left alone | `openspec/specs/analyze/spec.md`'s entry in that manifest is unchanged — the named discharge of the non-goal. A `grep -c` count could not do this: it cannot detect a count-preserving reword |

**Stated residual.** These checks prove that no file outside the three targets and this change folder
was **newly touched**, and that the live spec tree is byte-identical. They do **not** prove that a file
already dirty before the work began, or a file inside some *other* `openspec/changes/` folder, was left
byte-identical — that would need a hash manifest of the whole repository, disproportionate for a
three-file documentation edit. The residual is named here rather than papered over by a broader-sounding
claim than the checks deliver.
