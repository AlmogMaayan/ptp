# Design — 0057_03_compact-plan-brainstorm-effort-writers

Writer-side only. Six files change: `commands/plan.md`, `commands/brainstorm.md`,
`commands/brainstorm-only.md`, `commands/brainstorm-full.md`, `commands/effort.md`,
`skills/ptp-brainstorm-full/SKILL.md`. No skill under `skills/ptp-agent-roles/`,
`skills/ptp-codex-mode/` or `skills/ptp-run-at-model/` is edited.

## 1. Decisions

- **D1 — Reference, never restate.** The compact shapes, the word budgets and the current-state-only rule
  are owned by `0057_02`'s contract capability. The writer surfaces point at it and add only writer-specific
  rules. The contract document's path and the linter's invocation are **resolved from `0057_02`'s delivered
  artifacts at apply time**, not hardcoded from a guess made while `0057_02` was still being planned.
- **D2 — `TLDR.md`: never create, never read, never delete.** It is not an input to any step and is already
  excluded from the code-review contract set, so a leftover file is inert. Deleting leftovers is migration
  work, which this slice does not own.
- **D3 — `design.md`: conditional, and stale copies are removed.** Asymmetric with D2 on purpose:
  `design.md` *is* an implementation input, so a stale one is obsolete truth standing beside current truth —
  the exact defect the contract bans. When the conditional test fails and a file exists, it is deleted; when
  the test passes, it is rewritten in place to current truth.
- **D4 — `proposal.md > Success criteria` becomes conditional, not removed.** `tasks-authoring` guarantees
  that a manual-verification intent with no automated equivalent is *relocated* into that section and never
  deleted. The compact four-section proposal has no such section, so without this decision the guarantee
  would break. The section therefore exists when a relocation fires (or when an observable outcome would
  otherwise have no owner) and is otherwise absent — never present-and-populated-with-"None".
- **D5 — `effort.md` is exactly one line plus a trailing newline.** No blank second line, no justification,
  no `roles.main=codex` note. `/ptp:effort` therefore no longer resolves `roles.main` in apply mode: with
  nothing persisted and the token vocabulary unchanged, the resolution had no observable effect. One
  sentence in `commands/effort.md` keeps pointing at the three owning skills for the runtime invariant.
- **D6 — fix mode keeps its two-part ephemeral block.** It persists no file, and its justification is the
  caller's only record of why a target was chosen. Because apply mode's block is now one line, fix mode's
  output contract is restated **self-containedly** rather than as "the same block apply mode emits", which
  would otherwise dangle.
- **D7 — the linter reports, never blocks.** It runs after `openspec validate --strict`, its findings go
  into the step-6 report, and an unavailable or self-failing linter is reported in one line and skipped.
  Planning never aborts on it, and it never truncates an artifact.
- **D8 — one capsule shape across all three brainstorm surfaces.** Decision, material alternatives (or a
  one-sentence record that only one direction is viable and why), assumptions. Identical in
  `/ptp:brainstorm`, `/ptp:brainstorm-only` and `ptp-brainstorm-full` Phase A.
- **D9 — delete `commands/plan.md`'s effort-rubric mirror outright.** Shortening it would keep two owners.
  `commands/effort.md` becomes the sole owner, and the `effort-rubric` capability stops mandating a mirror.
- **D10 — no thin-front-door restructuring.** Only contract-driven removals happen here; general prompt-body
  compaction is `0057_06`.

## 2. Step numbering is preserved

`commands/brainstorm.md` (8 steps), `commands/brainstorm-only.md` (7 steps) and `ptp-brainstorm-full`'s
Phase A list (5 items) are all cross-referenced by number from other files ("steps 2–8", "steps 2–7 of
`/ptp:brainstorm`", "steps 1–7"). The capsule rewrite therefore **replaces step bodies in place and adds or
removes no step**: the old "present 2–3 options" slot becomes "compare only material alternatives", the old
"recommend one option" slot becomes "decide", and the persist slot gains the capsule shape. No renumbering,
so no cross-file reference goes stale.

## 3. Replacement text — `commands/plan.md`

**3a. Preconditions block.** In the first bullet, replace
"Reference its absolute path in `proposal.md` and quote alternatives/rationale from it rather than inventing
new ones." with:

> It is the decision source, not a section to copy: the OpenSpec artifacts carry the decision, not the
> deliberation, and the brainstorm's path is deterministic, so `proposal.md` does not record it.

**3b. Step 2(a) skip test.** Replace "Skip only when an existing design doc already covers Context /
Goals / Non-goals / Alternatives considered / Design / Risks / Success criteria with substance." with:

> Skip only when `brainstorm.md` already carries a decision capsule with substance — a stated decision, its
> material alternatives (or the recorded reason only one direction is viable), and its assumptions.

Also delete the trailing sentence "Do NOT skip (a) on the assumption that the request "is simple." The depth
requirement on `proposal.md` (below) cannot be met without it." and replace it with:

> Do NOT skip (a) on the assumption that the request "is simple" — the decision and its assumptions still
> have to come from somewhere.

**3b-bis. Step 2(a)'s autonomous-mode block.** Two clauses inside step 2(a) still instruct the old shape and
survive 3b, so they are replaced too:

- The `MAY still load context` bullet's "propose 2-3 options with tradeoffs, and recommend one" becomes
  "compare the material alternatives and decide" — the `compact-writers` requirement forbids **any** writer
  surface from instructing a fixed number of options, and `commands/plan.md` is a writer surface.
- The same bullet's "all of this goes into the design doc inline", the "document the assumption explicitly in
  an "Assumptions" subsection of the design doc" clause, and "write the full design doc in one pass" all say
  *design doc* where the persisted artifact is now a decision capsule. Replace "the design doc" with
  "`brainstorm.md`" in each, and "write the full design doc in one pass" with "write the whole capsule in one
  pass". The `openspec list` snapshot machinery in that bullet is untouched.

Only those three clauses change. The other "design doc" mentions in `commands/plan.md` (step 1's
"the design doc from `/ptp:brainstorm`", step 2(a)'s "if the design doc was missing or shallow", and the
hard rule "if the design doc is missing, run brainstorming inline") name the `/ptp:brainstorm` **artifact**
rather than instructing a shape, and renaming them is cosmetic prose work that belongs to `0057_06`.

**3c. Step 3.** Replace the whole artifact list with:

> 3. **Populate the OpenSpec change folder** at `openspec/changes/<change-id>/` (already created above,
>    holding `brainstorm.md`). Write each artifact in the shape the **compact artifact contract** defines
>    (owned by the `compact-artifact-contract` capability — do not restate its shapes here):
>
>    - `proposal.md` — the compact proposal shape. Emit OpenSpec's canonical `## Why` and `## What Changes`
>      headers verbatim so `openspec validate` and `archive` recognize the proposal. Omit a section that has
>      nothing to say rather than filling it with "None".
>    - `proposal.md > Success criteria` is **conditional**: write it when a manual-verification intent has
>      been relocated out of `tasks.md` (see the `tasks.md` bullet), or when an observable outcome would
>      otherwise have no owner. Otherwise omit the section.
>    - `design.md` — **conditional**. Create it only when the change has at least one non-obvious decision,
>      invariant, interface, or failure/migration behavior that no other artifact owns. Mechanical changes
>      get no `design.md`. If the folder already holds one and that test now fails, **delete it** — a stale
>      design is obsolete truth standing beside current truth.
>    - `tasks.md` — concise, dependency-ordered, agent-executable checkboxes derived from the writing-plans
>      output. Each checkbox names the edit to make and the automated check that proves it. No rationale
>      essays, no copied requirement or spec text, no review history. Include a final verification task
>      naming the automated checks the implementing agent runs. **Every checkbox MUST be completable by the
>      implementing agent unaided** — it can both perform the task and establish that it succeeded (a test, a
>      script's exit code or output, an assertion over a file it can read, an
>      `npx -y openspec validate <change-id> --strict` run, an automated browser check) with **no human
>      performing, observing, or confirming any step**. Banned shapes — and any paraphrase of them, the list
>      being exemplary rather than exhaustive — are: **manual QA**, **manual or exploratory testing**,
>      **"manually verify"**, **"verify by hand"**, **"check in the browser"**, **"have a human confirm"**,
>      **"ask the user to try"**. Judge the *actor*, not the wording. Manual-verification **intent is never
>      deleted**: **(1) substitute** an automated equivalent the agent can run and read the result of, or —
>      only if none exists — **(2) relocate** the intent into `proposal.md > Success criteria` as a plain
>      **non-checkbox** note, creating that section for the purpose. The final verification task is itself
>      bound by this rule and never pulls a relocated note back into a checkbox. The full contract lives in
>      the `tasks-authoring` capability.
>    - `specs/<capability>/spec.md` — spec deltas, **only if** behavior changes. Follow the format OpenSpec
>      uses elsewhere in the repo (top-level `## ADDED/MODIFIED/REMOVED/RENAMED Requirements`, then
>      `### Requirement: ...` with SHALL/MUST, then `#### Scenario:` blocks). If
>      `openspec/specs/<capability>/` doesn't exist yet, treat this as a new capability.
>    - `effort.md` — written after `tasks.md` exists. See step 5.
>    - Do **not** create `TLDR.md`. If the folder already holds one from before this contract, leave it in
>      place and never read it as an input.

**3d. Step 4.** Replace with:

> 4. **Validate.** Run `npx -y openspec validate <change-id> --strict`. Fix any validation errors
>    **without** changing the agreed direction. If validation forces a real direction change, stop and
>    surface that to the user.

**3e. Step 5.** Replace with:

> 5. **Write `effort.md`, then lint.** Apply the `/ptp:effort` apply rubric — defined once in
>    `commands/effort.md`, which is its **only** owner — to the shape of the `tasks.md` you just wrote, and
>    write `openspec/changes/<change-id>/effort.md` containing **exactly one line**, `{model}.{effort}`
>    (e.g. `opus.high`), lowercase and dot-joined with no decoration, followed by a trailing newline.
>    Persist no justification and no note of any kind.
>
>    Then — with every artifact now on disk — run the **compactness linter** published by the
>    `compact-artifact-contract` capability over `<change-id>`:
>
>    ```
>    <linter-invocation> <change-id>
>    ```
>
>    and carry its findings into the step-6 report. It is a **reporting** check: it never truncates an
>    artifact, never blocks the STOP, and never aborts planning. If it is unavailable or exits non-zero for
>    its own reasons, say so in one line and continue.

`<linter-invocation>` is the literal placeholder task 0.1 substitutes with the runnable command `0057_02`
publishes (and `compact-artifact-contract` with `0057_02`'s resolved capability name). The prose label
"compactness linter" is **not** substituted — it stays as the human-readable name of the check. The command
must land as an actual runnable string, not as the placeholder or as a description of one.

The linter is deliberately the **last** write-path action rather than part of step 4: `effort.md` is one of
the artifacts the contract governs, so linting before step 5 would grade an incomplete set on a new change
and grade the *previous* contract's multi-line `effort.md` on a re-plan. Running it after the write keeps
the `compact-writers` ordering requirement satisfied — it still runs after `openspec validate --strict` —
while giving it the final artifact set.

**3f. Step 6.** Replace with:

> 6. **STOP.** Do not start implementation. Report only: the change id; `effort: <model>.<effort>`; the
>    validation result; the linter findings (or that it was unavailable); and the next command
>    `/ptp:apply <change-id>`. Do not list the created files — the layout is deterministic.

**3g. Delete the entire `## Model + effort rubric for `/ptp:apply`` section**, including its
fix-mode disclaimer paragraph, which exists only to scope the mirror being deleted.

**3h. `## Hard rules`.** Delete the "Do **not** omit any required section in `proposal.md`…" rule and the
"Do **not** use `TLDR.md` as an input…" rule. Keep the remaining rules. Add two:

> - Do **not** create `TLDR.md`, and do **not** read a pre-existing one as an input.
> - Apply the compact artifact contract's **current-state-only** rule to every artifact you write or touch:
>   replace obsolete text in place, delete contradicted text, and never append `Amendment`, `Correction`,
>   `Previously`, `Earlier draft`, `Historical record`, `What changed`, or review-iteration narrative. After
>   any review-fix pass, run a compaction pass over the artifacts you touched — removing stale alternatives,
>   duplicated rationale, resolved open questions and review meta-commentary without changing semantics.

## 4. Replacement text — the brainstorm surfaces

**4a. `commands/brainstorm.md` steps 5–7** (numbering unchanged, step 8 STOP unchanged):

> 5. **Compare only material alternatives.** When a material design choice exists, weigh the real candidates
>    — what each changes, risk / blast radius, effort, reversibility, interaction with existing specs (cite
>    spec files). When only one direction is viable, record that fact and the reason instead; never
>    manufacture an alternative to fill a slot.
> 6. **Decide.** State the chosen direction and why, in 1–3 sentences.
> 7. **Persist the decision capsule** to `openspec/changes/<change-id>/brainstorm.md` (create the directory
>    if it doesn't exist) — the **decision**, the **material alternatives** each with its tradeoff and why it
>    lost (or the single-direction reason), and the **assumptions** made in autonomous mode. Nothing else: no full design document, no
>    implementation plan, no deliberation history. Write **current truth only**: when the file already
>    exists, replace the superseded capsule in place and never append a correction, an earlier draft, or
>    review-iteration narrative. The `superpowers:brainstorming` skill defaults to `docs/plans/` —
>    **override** that path. Surface the absolute path back to the user.

**4b. `commands/brainstorm-only.md` steps 4–6** — the same three bodies, with step 6 persisting to
`openspec/brainstorms/YYYY-MM-DD-<topic>-brainstorm.md` instead. Step 7 (STOP) unchanged.

**4c. `skills/ptp-brainstorm-full/SKILL.md` Phase A items 3–5:**

> 3. Compare only material alternatives (what each changes, risk/blast radius, effort, reversibility,
>    interaction with existing specs); when only one direction is viable, record that fact and the reason
>    rather than manufacturing alternatives.
> 4. Decide: state the chosen direction and why, in 1–3 sentences.
> 5. Persist the decision capsule — decision, material alternatives each with its tradeoff and why it lost
>    (or the single-direction reason), assumptions — to
>    `openspec/changes/<change-id>/brainstorm.md` (create the directory if absent). Nothing
>    else: no full design document, no implementation plan, no deliberation history. Write current truth
>    only: replace a superseded capsule in place rather than appending to it.

**4d. `commands/brainstorm-full.md`** — in the Phase A bullet, replace "present options → recommend" with
"compare material alternatives → decide"; the file carries no artifact shape of its own and changes nowhere
else.

**4e. The two `ptp-run-at-model` orchestration summaries.** `commands/brainstorm.md`'s
"**Run steps 2–8 via `ptp-run-at-model` at the resolved target.**" paragraph and
`commands/brainstorm-only.md`'s "**Run steps 1–7 via `ptp-run-at-model` at `opus.high`.**" paragraph both
summarize the work as "… in autonomous mode, present options, recommend, persist …". Those summaries sit
outside the numbered step bodies, so 4a and 4b leave them stale. In each, replace "present options,
recommend, persist" with "compare material alternatives, decide, persist the decision capsule to". Nothing
else in either paragraph changes, and neither edit alters a step number.

## 5. Replacement text — `commands/effort.md`

**5a.** Delete the whole `## Acknowledge the active main agent` section and put this **single sentence** in
its place — that is, immediately after the file's opening prose line ("Analyze the change artifacts and
recommend the model and effort level to use when running `/ptp:apply`.") and immediately before `## Inputs`.
Not after line 1 of the file, which is the YAML frontmatter's `---` fence: the frontmatter block is not
touched.

> `effort.md` records a complexity recommendation only and never a runtime setting — under
> `roles.main=codex` the runtime model comes from `codex.model` and the reasoning effort **solely** from
> `codex.reasoningEffort`, both resolved by `ptp-agent-roles`, `ptp-codex-mode` and `ptp-run-at-model`, and
> nothing about any of that is persisted in `effort.md`.

One sentence is deliberate: the `effort-rubric` delta requires `commands/effort.md` to state the invariant
"in a single sentence".

**5b.** Two cross-references to the deleted section must be repaired: the `## Inputs` **Mode** paragraph's
"this file's opening line and the `## Acknowledge the active main agent` section above" and the identical
phrase opening `## Fix mode (mode:fix)`. Both become "this file's opening line and the sentence following it".

The `## Inputs` **Mode** paragraph carries a trailing clause that survives the phrase swap but then points at
a section that no longer exists **and** asserts content the replacement sentence deliberately no longer
carries — "— including that section's statement that the `{model}.{effort}` block is *written to
`effort.md`* —". Delete that clause outright, so the sentence reads "…this file's opening line and the
sentence following it are likewise **apply**-scoped statements, so neither reads as a claim about fix mode,
which writes no file and states its own `roles.main=codex` rule in its own section." Nothing is lost: the
apply-mode write is stated by step 6, and the replacement sentence in §5a makes the opposite point about
what `effort.md` records.

**5c. Step 5:**

> 5. **Output** exactly one line: `{model}.{effort}` — lowercase, dot-joined, **no** prefix, suffix, label,
>    or backticks. Persist no justification. The on-screen report is the single line
>    `effort: <model>.<effort>`.

**5d. Step 6:**

> 6. **Write** that one line, plus a trailing newline, to `openspec/changes/<change-id>/effort.md` (create or
>    overwrite). The file contains nothing else — no blank line, no justification, no headers, no prose.

**5e.** `## Hard rules` first bullet keeps "writes exactly one file"; no change.

**5f. `### Output contract`** (fix mode) first paragraph becomes:

> Fix mode emits a **two-part block** to its caller. The **first line** is exactly `{model}.{effort}` —
> lowercase, dot-joined, **no** prefix, suffix, label, or backticks. The **second line** is empty. The
> **remaining lines** are a 1–4 sentence justification naming the signals that decided each dial. Fix mode
> writes no file, so this block is ephemeral and its justification is the caller's only record of the score;
> it is deliberately **not** the one-line shape apply mode persists to `effort.md`.

The example block and the closing "Preserving the shape means a consumer hands **line 1** straight to
`ptp-run-at-model`" sentence stay as they are.

## 6. Interfaces handed to neighbouring slices

- **To `0057_02`:** the compact proposal shape must admit an **optional** `## Success criteria` section
  (D4), and the linter must not flag its presence when a relocation exists, nor its absence when none does.
- **To `0057_04`:** three reader-side rules in `commands/review-plan.md` contradict what this slice writes.
  Two are advisory — step 7's `effort.md` check (second line empty, lines 3+ a justification) and the
  brainstorm rubrics' alternative-count pressure. The third is **blocking-class** and must be relaxed by
  `0057_04`: step 2's `proposal.md` completeness list (`Context`, `Goals`, `Non-goals`,
  `Alternatives considered`, `Design`, and a `Source` that resolves), whose violations the rubric grades
  **High**, together with step 5's assumption that `tasks.md` ends with a verification task mapping to a
  `Success criteria` section that is now conditional. `0057_04`'s `review-loop` delta already covers the
  `Source` half; the section-list and `Success criteria` halves must be covered too, or every change planned
  under the compact contract draws High false positives until it lands.
- **To `0057_05`:** `skills/ptp/SKILL.md`'s `/ptp:plan` output row still lists `TLDR.md` and the eleven
  proposal sections; it is documentation and is deliberately left to that slice.

## 7. Failure and migration behavior

- Writers emit only the new format, and nothing sweeps the repo migrating what is already written. No
  **archived** change is touched at all, and no change is re-validated or re-checked merely because this
  capability landed. An **active** change folder does change when a user deliberately re-invokes a writer
  over it: `/ptp:plan` rewrites the artifacts that run produces (and deletes a stale `design.md` per D3),
  and `/ptp:effort` overwrites `effort.md` to the one-line shape. That is the writer doing its normal job on
  a named target, not a migration.
- Every `effort.md` consumer already parses line 1 only (`ptp-run-at-model`'s read-from-`effort.md` target,
  `full-apply-review-target`'s review-model derivation), so a one-line file is parsed identically.
- A missing `design.md` is the OpenSpec-native conditional case; a missing `TLDR.md` is already how the
  code-review contract set treats it.
- The linter is fail-open by construction (D7), so a `0057_02` regression cannot break planning.
