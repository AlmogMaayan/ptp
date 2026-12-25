---
description: Translate a chosen plan into proposal, design, tasks, and spec deltas, then validate them
argument-hint: "[change-id] [--workspace <path>] (optional — XXXX_NN_<kebab-description> per ptp-change-selector; derived from the request if omitted)"
---

You are running **step 2** of the ptp flow. The chosen direction came from `/ptp:brainstorm`. Your job now is to:

1. **Verify the brainstorming artifact exists** (the design doc from `/ptp:brainstorm`).
2. **Invoke the PTP planning skills** (`ptp-brainstorming` first if missing, then `ptp-writing-plans`) via the Skill tool. Never write OpenSpec artifacts from raw user input.
   - When the spawn-prompt skill-set directive names `tdd-plugin=superpowers`, invoke `superpowers:writing-plans` in place of `ptp-writing-plans`.
3. **Translate that combined output into OpenSpec artifacts** under `openspec/changes/<change-id>/`.
4. **Validate**.

## Inputs

Change id (if provided): $ARGUMENTS

**Open review findings input.** An orchestrating caller MAY supply an explicit list of open review findings beside the request. It is optional and caller-supplied: never parse it from request text, scan it for tokens, score it or save it. An empty list means absent, and without one this command's prompts, artifacts and report carry nothing about findings.

## Branch safety (first step)

Before creating or updating **any** file (and after step 1's id and the *Plan target* resolution under *Steps*), run the **`ptp-branch-guard`** preamble: check `git rev-parse --abbrev-ref HEAD`; if it is the base branch (`master`/`main`), derive a feature-branch name from the change id you allocate in step 1 (leaf: the change id; shape per `ptp-workspace`) and launch the minimal `ptp-branch-prep` workflow (stash → checkout the base branch → pull → cut the branch) **before** writing anything; if you are already on a feature branch it is a **no-op** — proceed as-is. The full rule (branch naming, the workflow contract, the hard rules) lives in the **`ptp-branch-guard`** skill — do not restate it here.

## Preconditions

Before proceeding, look for a brainstorming doc in these locations (in order):

1. `openspec/changes/<change-id>/brainstorm.md` — preferred, co-located with the change (written by `/ptp:brainstorm`).
2. The epic container's `openspec/changes/XXXX_00_*/brainstorm.md` — `ptp-change-selector` §4c's epic-level file lookup, story first, then container. Its `prompt.md` and `analysis.md` are found the same way and read as request context.
3. `openspec/brainstorms/*-brainstorm.md` — a general, change-agnostic brainstorm from `/ptp:brainstorm-only`.

**Ordering invariant:** the change folder is *born holding `brainstorm.md`* — that is the first file written into `openspec/changes/<change-id>/`. The OpenSpec artifacts (`proposal.md` / `design.md` / `tasks.md` / spec deltas) are layered on top afterward (step 3). Concretely:

- **If `openspec/changes/<change-id>/brainstorm.md` already exists** (the `/ptp:brainstorm` path), read it. It is the source-of-truth input for the OpenSpec artifacts you are about to write. It is the decision source, not a section to copy: the OpenSpec artifacts carry the decision, not the deliberation, and the brainstorm's path is deterministic, so `proposal.md` does not record it.
- **No-copy exception — planning from an epic container** (step 1 was handed `XXXX_00_<slug>`). The container's `brainstorm.md`, when present, is the decision source, read **in place** and never copied, so the story folder is born holding its first OpenSpec artifact instead. With no container `brainstorm.md`, brainstorm inline from the container's `prompt.md` and `analysis.md` and write the story's own `brainstorm.md` first, per the invariant. Nothing is ever written into the epic container, and the `ptp-change-selector` §5 epic container guard does not apply to this producer path.
- **Full story id: the container brainstorm is context only.** When a full story id was provided, its folder holds no `brainstorm.md`, and its epic container's does, treat the container file as context, never as this story's decision (it may describe the whole epic): brainstorm inline for this story and write the story's own `brainstorm.md`, per the invariant. No general brainstorm is copied in this case.
- **If only a general `openspec/brainstorms/*-brainstorm.md` exists** (the `/ptp:brainstorm-only` path), create the change folder and **copy that file into `openspec/changes/<change-id>/brainstorm.md` first**, then read it and proceed as above. A copied `brainstorm.md` gets no `brainstorm-run` record.
- **If none exists**, DO NOT stop. Auto-run brainstorming inline (see step 2 below) and save its output to `openspec/changes/<change-id>/brainstorm.md` — again, before writing any OpenSpec artifacts. The `/ptp:plan` command is autonomous end-to-end: from a raw request, it produces both the brainstorm decision capsule AND the OpenSpec artifacts without prompting the user mid-flow.

**Never** write a `proposal.md` whose content was not first produced by the brainstorming skill — but you no longer stop and ask the user; you just run brainstorming inline.

## Steps

Steps **2–6 run at a deterministic model** via the **`ptp-run-at-model`** skill, on the *plan target* — the
planning work is high-judgment and must not depend on the session model. Everything that needs the
outer session (step 1's change-id allocation, the plan-target resolution, the branch guard, and the scout gate) runs **first,
in the outer session**; then a single foreground plan-target subagent performs steps 2–6 and reports.

**Plan target (outer session).** After step 1 settles the change id and **before** the branch guard, resolve the plan target per `skills/ptp-run-at-model/references/family-default-target.md` § *Plan target*. Without a valid `models.plan` entry, score the run here, per that file's § *Scored target* at the plan stage: the guard can stash the `brainstorm.md` to score. A supplied change id is not request text. Under `main=codex` score nothing and pass the literal `opus.high`. A `/ptp:plan-multiple` member does none of this: its outer session already did.

1. **Pick the change id** (outer session). **If a bare epic container id `XXXX_00_<slug>` is provided**, it is this command's input, not its output: plan the epic's next story `XXXX_NN_<slug>` per `ptp-change-selector` §4c (`NN` one above the epic's highest story segment, active and archived; `<slug>` the container's), allocating no epic, and hand the steps 2–6 run both the story id and the container id; when that container id names no folder under `openspec/changes/`, **STOP** — "no epic container `<id>`" — before the branch guard and before any write. **If a fully-formed `XXXX_NN_` id is provided, `NN` not `00`** (the `/ptp:plan-multiple` → `/ptp:plan` delegation path), preserve it verbatim and do NOT allocate a new epic — do not "normalize" it. **Otherwise** — whether no id was provided or only a partial id/description was — allocate a single-story epic `XXXX_01_<desc>` via the `ptp-change-selector` skill (§4, epic allocation), where `<desc>` is ≤ 5 kebab-case words derived from the provided text or the request. **Never produce a legacy/plain id (`NN_…` or bare kebab) going forward** — a non-full provided id is treated as a `<desc>` source, not preserved as-is. Do NOT pause to confirm — pick a reasonable description and proceed. This stays in the outer session: it is cheap, and the branch guard above may already have read it to name the feature branch. Its one STOP — a container id that names no folder — fires here, before any write; a missing brainstorm doc auto-runs inline and never STOPs (see *Preconditions*), so only the scout gate also stays outer.

**Run steps 2–6 via `ptp-run-at-model` on the plan target.** After step-1 id allocation, the plan-target
resolution and the branch guard, print the target line and invoke the **`ptp-run-at-model`** skill, passing the
target as § *Plan target* states, with the work being
**steps 2–6 below**; it spawns one foreground subagent at that model and effort that performs
those steps and returns its terminal result (relayed per `ptp-run-at-model`'s *Result relay* — a
validation failure that forces a direction change surfaces as a refusal, never as success). The
subagent's own `ptp-branch-guard` check is a **no-op** (HEAD is already on the feature branch from the
outer guard), so it must **NOT** attempt to launch the `ptp-branch-prep` Workflow. With a supplied list of open review findings, the run's prompt carries the whole list unchanged, under `main=claude` and `main=codex` alike. `/ptp:plan` spawns
nothing of its own — it only invokes Skills (`ptp-brainstorming`, `ptp-writing-plans`,
`ptp:effort`) inline in the subagent's own context — so it wraps cleanly with no second nesting level.
When the skill-set directive names `tdd-plugin=superpowers`, the second skill is `superpowers:writing-plans` rather than `ptp-writing-plans`.

**Scout gate (outer session; parse and strip before the branch guard and step 1).** Parse and strip `scout:on|off` and resolve the gate per `ptp-run-at-model`'s `references/scout-prestep.md` § *The scout gate*; request the *Brainstorm scout pre-step* only when the gate resolves on **and** *Preconditions* leaves step (a) to brainstorm inline, judged by file presence only (no source; a full story id with only a container `brainstorm.md`; a container input without one); a shallow source requests none. A `/ptp:plan-multiple` member, which runs only steps 2–6, runs no scout. Gate off adds nothing.

**Codex work-prompt delivery.** Under `main=codex`, the PTP-owned files this run invokes —
`ptp-brainstorming`, `ptp-writing-plans`, and the `/ptp:effort` rubric (`commands/effort.md`) that
step 4 applies — plus their transitive closure must reach the Codex main run, per
`ptp-run-at-model`'s *The `main=codex` direction* and `ptp-skill-contract` § *Agent neutrality*, by
one of that section's two delivery modes. The work prompt also names
`skills/ptp-run-at-model/references/authoring-run-records.md`, which steps 2 and 6 apply.

2. **Run the PTP planning skills in this order** — both MUST be invoked via the Skill tool:
   - **(a) `ptp-brainstorming`** — required first if the design doc was missing or shallow. Produces the rationale, alternatives, and design depth that feeds `proposal.md`. Skip only when `brainstorm.md` already carries a decision capsule with substance — a stated decision, its material alternatives (or the recorded reason only one direction is viable), and its assumptions.

     **Autonomous mode when invoked from `/ptp:plan`.** The brainstorming skill is normally interactive (asks clarifying questions one at a time, waits for user approval after each design section). When invoked from inside `/ptp:plan`, run it autonomously:
       - Do **not** ask the user clarifying questions. If an ambiguity exists, pick the most reasonable interpretation given the codebase you just explored, and **document the assumption explicitly** in an "Assumptions" subsection of `brainstorm.md`.
       - Do **not** pause to get user approval between design sections — write the whole capsule in one pass.
       - Do **not** use AskUserQuestion. The user already opted into autonomous end-to-end execution by calling `/ptp:plan`.
       - You MAY still load context (read files, run `npx -y openspec list` and `npx -y openspec list --specs`), compare the material alternatives and decide — all of this goes into `brainstorm.md` inline rather than as conversation turns. **If `ptp-run-at-model`'s optional part (f) supplied an inlined `openspec list` / `openspec list --specs` snapshot** (today, only when this run was started as a `/ptp:plan-multiple` per-slice member), use that snapshot in place of running either command **on the occasions you would have loaded that context** — this stays discretionary, exactly as the `MAY` above; the snapshot never obliges you to load context you would otherwise have skipped, and a supplied-but-empty snapshot is honored as a real "no active changes" answer, not treated as missing. **Re-run the listing anyway** if you have yourself created, moved, or deleted anything under `openspec/changes/` during this run, or if you need information the snapshot does not carry (e.g. `--specs` when only the plain listing was inlined). **If no snapshot was supplied** — a standalone `/ptp:plan` invocation, or a `/ptp:plan-multiple` member that its outer session deliberately supplied none because a sibling member had already written — this is unchanged — run the commands yourself when and if you choose to load that context, exactly as before.
       - You MUST still write the brainstorm doc to `openspec/changes/<change-id>/brainstorm.md`. Write it directly into the change folder, at `openspec/changes/<change-id>/brainstorm.md`. That file is the durable handoff to the rest of this command. Right after writing your own text there, save `stages/brainstorm-run.json` per `skills/ptp-run-at-model/references/authoring-run-records.md`.

   - **Supplied open review findings** (only with a non-empty list; settle them before (b)). Check every finding that touches this change or that its scope names, then either reject it, keeping the check you ran and what it showed, or fix it in the story's `brainstorm.md` when present, in (b)'s plan and in step 3's artifacts; step 5's trim keeps every such fix. A finding outside both is out of scope.
     - A confirmed finding about an epic container's `brainstorm.md` is resolved in the story's own artifacts; the container stays read-only.
     - A fix in the story's existing `brainstorm.md` is a review fix: its `brainstorm-run` record stays as it was.
     - No planning artifact mentions the list or its findings; the results live only in the step-6 report.

   - **(b) `ptp-writing-plans`** — produces the step-by-step implementation plan that feeds `tasks.md`. Must cover: files to add/modify, data/contract changes, migration concerns, test plan, rollback plan. Same autonomous-mode rule: no clarifying questions, no mid-flow approval gates. When the skill-set directive names `tdd-plugin=superpowers`, invoke `superpowers:writing-plans` here instead. If it returns **`NEEDS SPLIT`** (its terminal state — the change does not fit the artifact contract's keyed budgets), do not continue to step 3: carry that state and its proposed division straight to step 6.

     **`superpowers-output-override`** (path-override): when the `tdd-plugin=superpowers` arm ran and Superpowers produced the implementation plan, override Superpowers' default output path — that plan output is consumed into `<workspace root>/openspec/changes/<change-id>/tasks.md`, never written to `docs/superpowers/specs/...` or `docs/plans/` (workspace root carried verbatim via `ptp-run-at-model` part (g); never re-derive it); do not `git commit`/`git add` and do not stop at a human approval gate — this runs autonomously and ptp reviews afterward.

   Do NOT skip (a) on the assumption that the request "is simple" — the decision and its assumptions still have to come from somewhere.

3. **Populate the OpenSpec change folder** at `openspec/changes/<change-id>/` (already created above,
   holding `brainstorm.md` unless planned from an epic container brainstorm per *Preconditions*). Write each artifact in the shape the **compact artifact contract** defines
   (owned by the `compact-artifact-contract` capability — do not restate its shapes here):

   Prose in every markdown artifact this step writes follows skills/ptp-artifact-contract/SKILL.md §4 "Prose readability".

   - `proposal.md` — the compact proposal shape. Emit OpenSpec's canonical `## Why` and `## What Changes`
     headers verbatim so `openspec validate` and `archive` recognize the proposal. Omit a section that has
     nothing to say rather than filling it with "None".
   - `proposal.md > Success criteria` is **conditional**: write it when a manual-verification intent has
     been relocated out of `tasks.md` (see the `tasks.md` bullet), or when an observable outcome would
     otherwise have no owner. Otherwise omit the section.
   - `tldr.md` — written right after `proposal.md` and derived from it, in the plain-language shape the
     compact artifact contract gives it. If the folder already holds a `tldr.md` or a legacy `TLDR.md`,
     rewrite that file in place to match the current `proposal.md`, so no second summary file appears.
     Never write one into an epic container.
   - `design.md` — **conditional**. Create it only when the change has at least one non-obvious decision,
     invariant, interface, or failure/migration behavior that no other artifact owns. Mechanical changes
     get no `design.md`. If the folder already holds one and that test now fails, **delete it** — a stale
     design is obsolete truth standing beside current truth.
   - `tasks.md` — concise, dependency-ordered, agent-executable checkboxes derived from the writing-plans
     output. Each checkbox names the edit to make and the automated check that proves it. No rationale
     essays, no copied requirement or spec text, no review history. Include a final verification task
     naming the automated checks the implementing agent runs. **Every checkbox MUST be completable by the
     implementing agent unaided** — it can both perform the task and establish that it succeeded (a test, a
     script's exit code or output, an assertion over a file it can read, an
     `npx -y openspec validate <change-id> --strict` run, an automated browser check) with **no human
     performing, observing, or confirming any step**. Banned shapes — and any paraphrase of them, the list
     being exemplary rather than exhaustive — are: **manual QA**, **manual or exploratory testing**,
     **"manually verify"**, **"verify by hand"**, **"check in the browser"**, **"have a human confirm"**,
     **"ask the user to try"**. Judge the *actor*, not the wording. Manual-verification **intent is never
     deleted**: **(1) substitute** an automated equivalent the agent can run and read the result of, or —
     only if none exists — **(2) relocate** the intent into `proposal.md > Success criteria` as a plain
     **non-checkbox** note, creating that section for the purpose. The final verification task is itself
     bound by this rule and never pulls a relocated note back into a checkbox. Further shapes with no
     agent executor, in the same spirit: an **operator database backup or restore**, a **service host the
     repo has no test infrastructure for**, a **deploy sign-off**. Relocation moves the **full gate** to
     `proposal.md > Success criteria`, preserving every substantive assertion; a short **pointer** naming
     where the gate went may remain in `tasks.md` as a non-checkbox line. The pointer is not the
     relocation — a note that still carries the gate's substance inside `tasks.md` is not a fix. The full
     contract lives in the `tasks-authoring` capability.
   - `specs/<capability>/spec.md` — spec deltas, **only if** behavior changes. Follow the format OpenSpec
     uses elsewhere in the repo (top-level `## ADDED/MODIFIED/REMOVED/RENAMED Requirements`, then
     `### Requirement: ...` with SHALL/MUST, then `#### Scenario:` blocks). If
     `openspec/specs/<capability>/` doesn't exist yet, treat this as a new capability. Keep each requirement description within the length rule in
     `skills/ptp-artifact-contract/SKILL.md` §2.
   - `effort.md` — written after `tasks.md` exists. See step 4.

4. **Write `effort.md`.** Apply the `/ptp:effort` apply rubric — defined once in
   `commands/effort.md`, which is its **only** owner — to the shape of the `tasks.md` you just wrote, and
   write `openspec/changes/<change-id>/effort.md` containing **exactly one line**, `{model}.{effort}`
   (e.g. `opus.high`), lowercase and dot-joined with no decoration, followed by a trailing newline.
   Persist no justification and no note of any kind.

5. **Check.** With every artifact now on disk, run validation, the **compactness linter** published by
   the `compact-artifact-contract` capability, and the word counts in one call:

   ```
   node scripts/ptp-check.js --workspace <resolved workspace root> --change <change-id>
   ```

   The root is the one resolved at this command's entry (`ptp-workspace`), passed as an argument and
   never as a working-directory change, because the script is named relative to the ptp checkout. Read
   the printed lines, not the exit code:

   - **Validation failed.** Fix the errors **without** changing the agreed direction. If validation
     forces a real direction change, stop and surface that to the user.
   - **A keyed budget overrun the linter reports** is the one lint finding that is not advisory: resolve
     it by **removing text**. If removal cannot resolve it, **re-invoke `ptp-writing-plans` for its
     `NEEDS SPLIT` division** and take that terminal state at step 6 — the division is the planner's to
     produce, so never fabricate child ids here, and never report `NEEDS SPLIT` without the payload that
     skill returned.
   - **Every other linter finding** goes into the step-6 report only. It never truncates an artifact,
     never blocks the STOP, and never aborts planning.
   - **A word-count row** binds nothing by itself, even one that shows an overrun.

   After each validation fix or trim, run this step again. When that edit changed `tasks.md` or the set
   of spec files, run step 4 first.

   **Fallbacks.** A `validate:` or `lint:` line that says `could not run` is a missing result, and so is
   an absent line; `lint: skipped` is a result. With no validation result, run
   `npx -y openspec validate <change-id> --strict` directly, from the workspace root, and handle a failure
   as above; if that cannot run either, validation has not passed. With no lint result, say so in one line
   of the report and continue.

6. **STOP.** Do not start implementation. When every planning artifact is written and
   validation passed on the final text (step 5), save `stages/plan-run.json` per
   `skills/ptp-run-at-model/references/authoring-run-records.md` as the last write, before the report. A
   refused or failed run, or `NEEDS SPLIT`, writes none and leaves an earlier one as it is.

   Report only: the change id; `effort: <model>.<effort>`; the
   validation result; the linter findings (or that it was unavailable); and the next command
   `/ptp:apply <change-id>`; and any record notice. Do not list the created files — the layout is deterministic.

   **Finding lines** (only with a supplied list). The report also carries one line per finding, in list order, `<n>` being its position in the list, each in one of these forms:

   ```
   finding <n>: resolved in <artifact>
   finding <n>: rejected: <the check it ran and what it showed>
   finding <n>: out of scope
   finding <n>: open
   ```

   `open` is only for a run that ends in `NEEDS SPLIT`: its report marks each finding in its scope open and gives any other finding as out of scope.

   **`NEEDS SPLIT` is this command's other terminal state**, and it is a **success**, not a failure.
   It is reached in exactly two ways, both of which end with `ptp-writing-plans` having returned the
   division: the planner returned it at step 2(b), or step 5's unresolvable budget overrun sent the
   planner back for it. Report the state, the child ids **that skill returned** with a one-line scope
   for each, and the next command
   `/ptp:plan-multiple <change-id>` — which re-cuts **this** change into those children per
   `ptp-change-selector` §4b. Report any record notice too. Offer no `/ptp:apply` command. Leave the change folder exactly as it
   stands — **delete nothing and move nothing**: the re-cut owns the parent's replacement, and a
   `/ptp:plan` that tore the folder down would destroy the brainstorm
   the re-cut needs. The state and its payload are `ptp-writing-plans`' — do not restate them here.

   **This report carries no review tally.** `/ptp:plan` wraps no review orchestrator, so there is no
   tally to relay: print no tally table and no `unknown` placeholder in its place. `unknown` is
   reserved for a report whose wrapped review step returned nothing — it is not a stand-in for "no
   review ran". The plan-stage tally appears in `/ptp:review-plan-full`, which is where the artifact
   review actually happens.

If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report.

## Hard rules

- Do **not** call `/opsx:propose` (nor the vendored `ptp:openspec-propose` skill) to generate proposal/design text. The PTP planning skills produced the thinking; you are just transcribing it into OpenSpec's file format.
- Do **not** edit any OpenSpec managed/regenerated instruction blocks.
- Do **not** start implementing. That is `/ptp:apply`.
- Do **not** write a `proposal.md` whose content was not first produced by `ptp-brainstorming` (or pulled from an existing brainstorming design doc). If you skipped brainstorming, you are violating the spirit of ptp — go back and invoke it.
- Do **not** write a `tasks.md` checkbox the implementing agent cannot complete unaided — no manual QA, no manual or exploratory testing, no "manually verify" / "verify by hand" / "check in the browser" / "have a human confirm" / "ask the user to try", and no paraphrase of those. Substitute an automated equivalent; if none exists, move the intent into `proposal.md > Success criteria` as a **non-checkbox** note rather than deleting it. This binds the final verification task too. The ban is **authoring-time only**: it does not retroactively rewrite existing changes, and it removes nothing from the downstream manual-only recovery path — `/ptp:apply` still refuses to check off a box whose acceptance condition was not verified, and `/ptp:backlog-continue` remains the recovery route for an epic halted that way.
- Do **not** stop the flow and ask the user to run `/ptp:brainstorm` first. `/ptp:plan` is autonomous: if the design doc is missing, run brainstorming inline (autonomous mode — no clarifying questions, document assumptions instead) and continue all the way through validation.
- Do **not** ask clarifying questions mid-flow. The autonomous contract is: take the request, make reasonable assumptions when ambiguous, document them clearly in `brainstorm.md`'s decision capsule, and produce validated artifacts. The user reviews the artifacts at the end; corrections happen during `/ptp:apply` or via a follow-up edit.
- Never read `tldr.md` (in any letter case) as an input to any other artifact; it is written from `proposal.md`, never the other way round.
- Apply the compact artifact contract's **current-state-only** rule to every artifact you write or touch:
  replace obsolete text in place, delete contradicted text, and never append `Amendment`, `Correction`,
  `Previously`, `Earlier draft`, `Historical record`, `What changed`, or review-iteration narrative. After
  any review-fix pass, run a compaction pass over the artifacts you touched — removing stale alternatives,
  duplicated rationale, resolved open questions and review meta-commentary without changing semantics.
