# Tasks — 0031_02_fast-mode-switch-full-family

Depends on slice `0031_01` (the `fast:` switch contract in `skills/ptp-run-at-model/SKILL.md`). **Do not
modify `skills/ptp-run-at-model/SKILL.md`** and **do not restate the token grammar** anywhere — always
reference that skill's `fast:` section.

## 1. commands/full-apply.md — outer-session parse + preflight + workflow arg

- [x] 1.1 In "## Inputs", note that `$ARGUMENTS` may additionally carry an anywhere-in-text `fast:on` /
  `fast:off` switch (default off) that declares this invocation's opus agents should run in Claude Code fast
  mode, and point at the new precondition below. Reference `ptp-run-at-model`'s `fast:` section; do **not**
  restate the grammar.
- [x] 1.2 In "## Preconditions", insert a new precondition **2 — "Parse the `fast:` switch"** (renumbering the
  existing precondition 2, "Each resolved `openspec/changes/<id>/` directory must exist", to 3) that keeps the
  `codex.mode` resolution as precondition **1**. It scans raw `$ARGUMENTS` per `ptp-run-at-model`'s `fast:`
  section (reference only). Outcomes — **both** valid values are stripped, only the on value preflights:
  **absent** → fast off, behavior unchanged, nothing to strip; **`fast:off`** → strip the token, resolve the
  boolean to `false`, run **no** preflight and emit **no** announcement (an unstripped `fast:off` would
  contaminate the selector/request text exactly as `fast:on` would); **`fast:on`** →
  strip the token, set the resolved boolean to `true`, and run the fast-mode preflight **once**, emitting its single
  announcement (one of `ptp-run-at-model`'s outcomes, narrowed by task 1.2a); **invalid** (bad
  value or two or more candidates) → **STOP in the outer session** before selector/id resolution, before
  branch-name derivation and the branch guard, and before launching the workflow, reporting the offending
  candidate(s) and the two valid values (`on`, `off`).
- [x] 1.2a In that same precondition, pin the preflight's two otherwise-ambiguous inputs — this command has no
  single target model and its implementer is never Codex: the **non-opus no-op never fires** (the spawn set
  always contains an opus agent, since the review agent is hardcoded `model: 'opus'`), so the settings read is
  never skipped even when every story's `effort.md` names `sonnet`/`haiku`; and the **`main=codex` no-op never
  fires**, because the workflow always spawns the Claude `ptp:ptp-apply` / `ptp:ptp-review` agents regardless
  of `roles.main`. So the announced outcome here is always **verified-on** or the **non-blocking advisory**.
  Reference `ptp-run-at-model`'s outcome list; do not restate its precedence rules.
- [x] 1.3 Add a one-line ordering note: the `fast:` parse runs before step 1's selector/id resolution (so a
  stripped token is never misclassified as an explicit change id) and before the branch guard (so an invalid
  token aborts before a branch is cut), while `codex.mode` stays the first precondition.
- [x] 1.3a Reconcile the existing "## Branch safety (first step)" section with that ordering, in all three
  command files (do this once per file alongside tasks 1.3 / 2.3 / 3.2): the branch guard is the first
  **write-affecting** step, not the first step of the command, because the abort-guaranteeing preconditions
  (`codex.mode`, then the `fast:` parse) precede it — otherwise the file asserts both "first step" and
  "runs after two preconditions". Retitle to "## Branch safety (first write-affecting step)" and adjust the
  "once up front" / "before either phase writes" wording to "once, after the abort-guaranteeing
  preconditions", mirroring `commands/prd-full.md`'s "## Preconditions (outer session, abort-guaranteeing —
  checked first, in order)" idiom. Change no other behavior in those sections.
- [x] 1.4 In "## What this command does", extend step 4's launch to
  `Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })` — `fast` being the resolved
  invocation-level boolean (top-level, **not** per story; the `stories` shape is unchanged) — and note that an
  omitted `fast` is read as `false` by the script.
- [x] 1.5 In "## Hard rules", add a bullet: the `fast:` switch is parsed once in the outer session and the
  preflight/announcement happens once per invocation that resolves `fast:on` (absent / `fast:off` → no
  preflight, no announcement) — never per story; the switch never enables fast mode and
  never writes any settings file (per `ptp-run-at-model`).

## 2. commands/full.md — outer-session parse + preflight, threaded into both phases

- [x] 2.1 In "## Inputs", add the same `fast:on` / `fast:off` note (default off), referencing
  `ptp-run-at-model`'s `fast:` section, and state that the token is stripped before `$ARGUMENTS` is
  interpreted as an existing change folder or a fresh request.
- [x] 2.2 In "## Preconditions", add a new precondition **2 — "Parse the `fast:` switch"** after the existing
  `codex.mode` precondition **1**, with the same four outcomes (including stripping `fast:off`) and the same
  STOP-before-anything rule as
  task 1.2 — explicitly: before the request-text handoff to `ptp:plan-multiple`, before branch-name
  derivation and the branch guard, before launching the workflow, and before spawning any agent. Include the
  same preflight-input pin as task 1.2a verbatim in substance — `/ptp:full` also launches the workflow, so
  neither the non-opus no-op nor the `main=codex` no-op can fire for it.
- [x] 2.3 Add the ordering note that the parse precedes the `plan-multiple` handoff, so no derived slice
  description, change id, or branch name can contain the token — and apply task 1.3a's branch-safety
  reconciliation to this file's "## Branch safety (first step)" section.
- [x] 2.4 In "## What this command does", state that the resolved `fast` boolean is passed to the `ptp-full`
  skill and applies to **both** phases, and extend step 3's launch to
  `Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })`.
- [x] 2.5 In "## Model/effort posture", add one sentence: fast mode is an orthogonal, session-level posture —
  it changes neither the plan phase's `opus.high` target nor the apply agents' `effort.md` models — and the
  switch is per-invocation with no persisted state.
- [x] 2.6 In "## Hard rules", add the same single-parse / single-preflight / never-enables bullet as task 1.5.

## 3. commands/full-plan.md — outer-session parse + preflight, resolved boolean to sub-steps

- [x] 3.1 In "## Inputs", add the `fast:on` / `fast:off` note (default off) referencing
  `ptp-run-at-model`'s `fast:` section.
- [x] 3.2 In "## Preconditions", add a new precondition **2 — "Parse the `fast:` switch"** after the existing
  `codex.mode` precondition **1**, with the same four outcomes (including stripping `fast:off`) and the same
  STOP-before-anything rule — before the
  `plan-multiple` handoff, before branch-name derivation and the branch guard, and before any subagent spawn.
- [x] 3.2a Add this command's variant of the task-1.2a preflight-input pin: the **non-opus no-op never fires**
  (every stage `full-plan` runs targets `opus.high`), but — unlike `/ptp:full` and `/ptp:full-apply` — this
  command launches **no** workflow and delegates every stage to `ptp-run-at-model` callers, so under
  `roles.main=codex` the **`main=codex` no-op does apply** and is announced exactly as `ptp-run-at-model`
  specifies. Reference that skill's outcome list; do not restate its precedence rules.
- [x] 3.2b Apply task 1.3a's branch-safety reconciliation to this file's "## Branch safety (first step)"
  section, and add the ordering note that the parse precedes the `plan-multiple` handoff.
- [x] 3.3 State that the resolved posture **stays in this command's outer session**: the delegated
  `/ptp:plan-multiple` and `/ptp:review-plan-full` sub-steps are handed only **stripped** argument text and are
  given **no** `fast` input, because stripping plus the outer-session preflight is already sufficient — they
  cannot re-parse a token that is gone and cannot re-run a preflight they never own, so no duplicate advisory
  is possible. Say plainly that this slice edits neither delegated file and therefore does **not** claim the
  informational note reaches those sub-steps' own spawned subagents — that is `0031_01`'s `run-at-model`
  surface, and the note is informational only, so its absence there is a deliberate limitation, not a gap.
- [x] 3.4 Add a hard-rule bullet: one parse per invocation and, when the posture resolves on, one preflight and
  one announcement (absent / `fast:off` → neither); this command
  launches no workflow, so it threads only the boolean.

## 4. skills/ptp-full/SKILL.md — consume the resolved boolean, hold it across both phases

- [x] 4.1 Add a `fast` row to the "## Inputs" table: *"`true` | `false` — the resolved fast-mode posture for
  this invocation (default `false`) | Resolved once by `commands/full.md`'s outer session (token parsed and
  stripped, preflight run once); consumed here without re-parsing"*. Update the "There is no effort/model
  input" sentence so it does not read as "there are no other inputs".
- [x] 4.2 In "## Phase A — plan", state the same thing task 3.3 states for `commands/full-plan.md`: the plan
  phase delegates **stripped** text to `ptp:plan-multiple` / `ptp:review-plan-full` and threads **no** `fast`
  input into them — the posture stays with this skill (which needs it for Phase B's workflow launch) — so
  there is no re-parse and no second preflight, and nothing here claims the informational note reaches those
  sub-steps' own spawned subagents.
- [x] 4.3 In the apply-phase section, state that the workflow launch is
  `Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })` with `fast` top-level (not per story).
- [x] 4.4 Add a hard-rule bullet: this skill never re-parses the `fast:` token, never re-runs the preflight,
  and never enables fast mode; it holds the one resolved boolean across both phases and threads it only into
  the workflow launch — never into the delegated plan sub-steps, which get stripped text and no `fast` input.

## 5. skills/ptp-full-apply/SKILL.md — document the input and the arg shape

- [x] 5.1 Add a `fast` row to the "## Inputs" table (`true` | `false`, default `false`, resolved by the
  command's outer session, consumed without re-parsing), and adjust the "There is no `effort_gate` input"
  paragraph so it stays accurate alongside the new input.
- [x] 5.2 In "## Command → workflow handoff", extend the launch snippet to
  `Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })`, state that `fast` is a top-level
  invocation-level boolean (never per story) and that an omitted `fast` is read as `false` by the script, and
  add one sentence on the Opus-only per-agent note condition (apply agent gets the note only when that story's
  model is `opus`; the review agent, always `opus`, gets it whenever fast is on).
- [x] 5.3 In "## Resume", note that a resume launch which omits `fast` simply drops the informational note
  (`fast` reads as `false`) and never fails — recommend passing `args` including `fast` when resuming a run
  that was launched with it.
- [x] 5.4 Add a hard-rule bullet: when the posture resolves on, the preflight and its announcement happen once
  per invocation in the outer
  session; the workflow and its agents never re-run them, and nothing here enables fast mode.

## 6. workflows/ptp-full-apply.js — read the arg and add the note

- [x] 6.1 Add a `fastNote()` helper immediately after `effortDirective(effort)`, returning **one**
  informational line: fast mode was requested for this run; it is a session-level Claude Code setting this run
  does not control; it changes neither the model nor the effort directive; mention it in `notes` only if
  relevant. Keep the existing comment style.
- [x] 6.2 After `const stories = …`, add `const fast = (parsedArgs && parsedArgs.fast) === true` with a short
  comment that anything other than boolean `true` (including absent) means off, preserving the pre-change
  prompts byte-identically.
- [x] 6.3 Update the per-story `log(...)` line so it records the fast posture once per story (e.g. appending
  ` (fast requested)` when `fast` is true), leaving the existing `Story i/n: id — apply at model.effort` text
  otherwise intact.
- [x] 6.4 In `applyPrompt`, append `fastNote()` as an additional array element **only when**
  `fast && mdl === 'opus'` (e.g. via a conditional spread or a `.filter(Boolean)` on the array) — a story
  whose `effort.md` model is `sonnet`/`haiku` gets no note. Do not change any existing prompt line.
- [x] 6.5 In `reviewPrompt`, append `fastNote()` whenever `fast` is true (that agent is always spawned at
  `model: 'opus'`). Do not change any existing prompt line.
- [x] 6.6 Confirm nothing else changed: `APPLY_SCHEMA`, `REVIEW_SCHEMA`, both `agent()` option objects
  (`agentType` / `model` / `phase` / `label` / `schema`), both gate conditions, and the final
  `return { results, halted, total }` must be untouched.
- [x] 6.7 Run `node --check workflows/ptp-full-apply.js` and confirm the file keeps **LF** line endings (per
  the `workflow-packaging` capability and `.gitattributes`).

## 7. agents/ptp-apply.md + agents/ptp-review.md — document the informational note

- [x] 7.1 In `agents/ptp-apply.md`, add a short subsection right after "## Effort" (e.g. "## Fast mode
  (informational)") stating the prompt MAY carry a fast-mode note, that fast mode is a session-level Claude
  Code setting neither the agent nor the workflow controls, that it does **not** change the effort calibration
  (keep the existing "this is the only effort signal you get" statement true and non-contradictory), and that
  the agent MAY mention the requested posture in its existing `notes` field. State explicitly that no new
  JSON field is added.
- [x] 7.2 Add the equivalent subsection to `agents/ptp-review.md` after its effort statement, with the same
  three points and the same "no new JSON field" note (its `notes` field is the only place to mention it).

## 8. README + version bump

- [x] 8.1 In the per-invocation-switches section added by `0031_01`, remove/replace the "not yet honored by
  `/ptp:full` / `/ptp:full-apply`" caveat and state that the full family now honors the switch: parsed once in
  the outer session, one preflight/announcement per invocation, threaded into the workflow's apply and review
  prompts, Opus-only (so a story whose `effort.md` model is `sonnet`/`haiku` gets no note on its apply agent
  while its review agent still does).
- [x] 8.2 Add a new **top row** to README's "## Version history" table for `**0.2.4**` — the same value task 8.3
  writes to both manifests, which must agree exactly — in the existing style:
  the workflow-backed `full` family (`/ptp:full`, `/ptp:full-apply`, `/ptp:full-plan`) now honors the
  per-invocation `fast:` switch — outer-session parse-and-strip after the `codex.mode` abort and before
  selector/request/branch handling, one preflight+announcement per invocation, resolved boolean handed to the
  `ptp-full` / `ptp-full-apply` skills without re-parsing, new top-level `fast` workflow arg (absent → off, so
  old launches are byte-identical), and an Opus-only informational note on the apply/review prompts with both
  agent JSON schemas unchanged. End the row with `(0031_02)`.
- [x] 8.3 Bump `version` in `.claude-plugin/plugin.json` from `0.2.3` to `0.2.4`. `0031_01` reserves `0.2.3`,
  so there is **no** "bump whatever is current" fallback: if the manifests do not already read `0.2.3` at apply
  time, **STOP** and apply `0031_01` first rather than taking `0.2.3` for this slice (which would collide with
  the version its dependency reserves and leave `0031_01` with a stale bump task and no distinct release).
- [x] 8.4 Bump `version` in `.claude-plugin/marketplace.json` to the **same** value as `plugin.json`.

## 9. Verification

- [x] 9.1 Run `node --check workflows/ptp-full-apply.js`.
- [x] 9.2 Run `npx -y openspec validate 0031_02_fast-mode-switch-full-family --strict` and fix any errors
  without changing the agreed direction.
- [x] 9.3 Consistency read-through against `proposal.md`'s Success criteria: (a) all three commands document
  the parse precondition in the right position and reference — never restate — `ptp-run-at-model`'s `fast:`
  section; (b) each states one preflight/announcement per invocation that resolves `fast:on`, and none for an
  absent / `fast:off` candidate; (c) both skills document the `fast`
  input (default `false`, consumed without re-parsing) and `ptp-full` holds it across both phases; (b2) each
  command's preflight-input pin matches its own shape (tasks 1.2a / 2.2 / 3.2a); (d) all four launch snippets
  read `args: { stories, fast }` — `grep -rn "args: { stories" commands/ skills/` returns exactly four hits
  (`commands/full-apply.md`, `commands/full.md`, `skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`)
  and **none** still reads `args: { stories }`; the prose mentions of `ptp:ptp-full-apply` and the
  `resumeFromRunId` snippet are deliberately outside this grep; (e) the script's note conditions
  are `fast && mdl === 'opus'` for apply and `fast` for review; (f) both agent files document the
  informational note with no schema change; (g) all three command files' branch-safety sections read as the
  first **write-affecting** step (task 1.3a) and none still claims to be the command's first step; (h) neither
  `commands/plan-multiple.md` nor `commands/review-plan-full.md` was edited (they are deliberately untouched —
  stripping, not a new input contract, is what prevents a second parse).
- [x] 9.4 Confirm `git diff --name-only` does **not** list `skills/ptp-run-at-model/SKILL.md`, and that both
  manifests report the same bumped version.
