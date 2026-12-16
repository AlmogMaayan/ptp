# Tasks — `0049_03_full-apply-review-agent-effort`

Sequential. Each task is independently verifiable. This repo ships **prose contracts** plus one small
JavaScript workflow script, so the test cycle per task is a targeted `rg` assertion (plus
`node --check` for the script), with `npx -y openspec validate --strict` at the end.

**Global constraints, binding on every task:**

- **`design.md` is authoritative.** Where this file disagrees with it, `design.md` wins; where
  `design.md` disagrees with the deltas under `specs/`, the deltas win.
- **`design.md` §7 is the forbidden-moves list.** Read it before task 1 and honor it throughout — in
  particular: no review-loop logic moves into the workflow script, no second effort vocabulary, no
  escalation loop, `FIX_TARGET_ESCALATION` is never gate-success, and `fast`/`telemetry` never become
  per-story.
- **Do not edit `openspec/specs/**`.** `/ptp:archive` writes those from this change's deltas.
- **Do not define or restate `0049_01`'s fix-mode rubric.** Consume it by reference (task 0).
- **Do not edit `agents/ptp-apply.md`, `APPLY_SCHEMA`, or the apply prompt** — the apply side is
  already correct and is this slice's reference point, not its subject.
- **Do not commit.** No task ends in `git commit`.
- **LF only.** `workflows/ptp-full-apply.js` must stay CRLF-free (`ptp-workflow-cache-heal` exists
  precisely because CRLF breaks it).

---

## 0. Gate — read the dependencies' shipped contracts

- [x] Read `openspec/changes/**/0049_01_fix-effort-evaluation/` (active or archived) and record the
      **actual** invocation surface of the fix-scoped `/ptp:effort` mode: how it is invoked from inside
      an agent that has the `Skill` tool, what it takes as the frozen finding set, what artifacts it
      reads, and the exact shape of what it returns. Every "invoke `/ptp:effort` in fix mode" instruction
      written in tasks 3–4 must name that real surface, not the placeholder wording used here.
- [x] **The expected mechanism, so this gate confirms rather than discovers it:** `0049_01` states the
      fix mode is *command-only* and adds **no** skill file. That means no `skills/ptp-effort/SKILL.md`
      — it does **not** mean the mode is unreachable from an agent. Claude Code exposes a plugin's
      commands through the `Skill` tool under their command name, so `agents/ptp-review.md` (whose
      frontmatter grants `Skill`) invokes it as the skill `ptp:effort` with the `mode:fix` token, and
      needs no `Agent` tool and no shell. Confirm that against `0049_01`'s shipped text and
      `commands/effort.md`'s frontmatter; only **STOP** if the shipped surface turns out to be
      genuinely un-invocable from an agent holding `Skill`, and say which of the two it was.
- [x] Confirm the returned pair uses the same closed vocabularies this slice validates against —
      models `haiku` / `sonnet` / `opus`, efforts `low` / `medium` / `high` / `xhigh`, lowercase and
      dot-joined. If it does not, **STOP and report**: this slice's ladder comparison and its strict
      membership checks are built on that vocabulary and must not be silently widened.
- [x] Read `openspec/changes/**/0049_02_review-fix-dispatch-target/` and record how the skill-driven
      call sites consume the fix target, so this slice's agent-side wording is **consistent in
      contract** with it even though the mechanism differs (Workflow `agent()` here; `ptp-run-at-model`
      there). Do **not** import its mechanism, and do **not** edit any file it owns.
- [x] If the fix mode does not exist at all, **STOP and report**. Do not invent a second rubric.
- Verify: the recorded surface is written into the working notes and every later task's `/ptp:effort`
  wording matches it.

---

## 1. Script — resolve the review target from args

File: `workflows/ptp-full-apply.js`

- [x] Directly below the existing `const eff = s.effort || 'high'` / `const mdl = s.model || 'opus'`
      lines, add the two closed vocabularies and the two **strict membership** resolutions from
      `design.md` §1a (`REVIEW_MODELS`, `REVIEW_EFFORTS`, `revMdl`, `revEff`). Use `indexOf(...) >= 0`
      membership, **not** `||` truthiness — an unrecognized supplied value must fall back, not pass
      through.
- [x] Extend the existing per-story `log(...)` line to record the resolved review target alongside the
      apply target, and to say so when a *supplied* value was unrecognized and fell back.
- [x] Do not change `eff` / `mdl` / the apply prompt / the apply spawn.
- Verify: `node --check workflows/ptp-full-apply.js`; `rg -n "REVIEW_MODELS|REVIEW_EFFORTS|revMdl|revEff" workflows/ptp-full-apply.js` shows the four names; `rg -n "s.reviewModel \|\| " workflows/ptp-full-apply.js` returns nothing (no truthiness fallback).

## 2. Script — de-hardcode the review prompt and spawn

File: `workflows/ptp-full-apply.js`

- [x] Replace the literal review-prompt line
      `` `Work at **high** effort. Fix only confirmed findings inline. Do NOT commit. Do NOT archive.` ``
      with the rendered form from `design.md` §1a, reusing the **existing** `effortDirective()` helper:
      `` `Work at **${revEff}** effort: ${effortDirective(revEff)} Fix only confirmed findings inline. Do NOT commit. Do NOT archive.` ``
- [x] Add one prompt line stating the model the agent is running on (`You are running at model
      \`${revMdl}\`.`) — the ladder comparison in task 4 is impossible without it and must never be
      inferred by the agent.
- [x] Change the review spawn's `model: 'opus'` to `model: revMdl`.
- [x] Change the `fastNote()` append condition on the review prompt from unconditional-on-`fast` to
      `fast && revMdl === 'opus'`, matching the apply prompt's existing condition (`fast && mdl === 'opus'`).
- Verify: `node --check workflows/ptp-full-apply.js`; `rg -n "model: 'opus'" workflows/ptp-full-apply.js`
  returns nothing; `rg -n 'Work at \*\*high\*\* effort' workflows/ptp-full-apply.js` returns nothing;
  `rg -n "fast && revMdl === 'opus'" workflows/ptp-full-apply.js` matches once.

## 3. Script — schema, escalation re-spawn, and the gate

File: `workflows/ptp-full-apply.js`

- [x] `REVIEW_SCHEMA`: add `"FIX_TARGET_ESCALATION"` to the `terminalState` enum; add optional
      `fixTarget` (string) and `fixTargetHonored` (boolean). Leave `required: ['terminalState']`,
      the four existing reporting fields, and their comments intact, and add a comment stating that
      `terminalState` remains the only gate key and `BOTH_PHASES_DONE` the only gate-success value.
- [x] After the first review `agent()` returns, implement the dispatch from `design.md` §1c:
      parse `review.fixTarget` into `{model, effort}`; compare the model to `revMdl` over
      `haiku < sonnet < opus`; and **exactly once per story**, when the state is
      `FIX_TARGET_ESCALATION` **and** this was not already the escalated run **and** the target model is
      strictly above `revMdl`, re-spawn `agentType: 'ptp:ptp-review'` at the target model with the
      target effort, label `` `review:${s.id}#esc` ``, and the escalated-run prompt line from
      `design.md` §1c (fresh review pass; must not itself return `FIX_TARGET_ESCALATION`).
- [x] Apply the **same** Opus-only `fastNote()` condition from task 2 to the escalated prompt, tested
      against the **escalated** run's model — `fast && <target model> === 'opus'`, not `revMdl`. The
      `fast-mode` delta requires this explicitly ("including on an escalated re-spawn, whose resolved
      model is evaluated by the same rule") and pins it with the scenario *A sonnet apply agent whose
      review escalates to opus*, in which the first review prompt carries no note and the escalated one
      does. Omitting this bullet is the one way to satisfy task 2 and still violate that scenario.
- [x] Every other arrival of `FIX_TARGET_ESCALATION` — from an already-escalated run, with an absent /
      unparseable / non-escalating `fixTarget`, or from a run whose `revMdl` is already `opus` — SHALL
      set `halted` for that story with a reason naming the unhonorable escalation, and SHALL NOT
      re-spawn.
- [x] The gate keeps its exact existing form (`terminalState !== 'BOTH_PHASES_DONE'` → halt) and reads
      the **escalated** run's result when one ran. Retain the first run's result on the story record as
      `reviewEscalatedFrom`. Do not add `FIX_TARGET_ESCALATION` to any green-state list.
- [x] Telemetry: give the escalated spawn its own `nowIso()` / `mintRunId(...)` / `telemetryNote(...)`
      exactly as the other two spawns do, and push a **third** `timings` entry in call order. All of it
      stays behind the existing `telemetry` boolean — when telemetry is off, no timestamp, no id, no
      note, no `timings` property.
- [x] `{ results, halted, total }` return shape unchanged. `APPLY_SCHEMA` unchanged.
- Verify: `node --check workflows/ptp-full-apply.js`;
  `rg -n 'FIX_TARGET_ESCALATION' workflows/ptp-full-apply.js` shows the enum entry, the dispatch, and
  the violation halt; `rg -n "review:\\$\\{s\\.id\\}#esc" workflows/ptp-full-apply.js` matches once;
  `rg -c 'await agent\(' workflows/ptp-full-apply.js` shows **three** spawn sites (match on
  `await agent(`, **not** on `agent(` — the file's header comments mention `agent()` five times, so a
  bare `agent\(` count is ~8 and proves nothing);
  `rg -n 'BOTH_PHASES_DONE' workflows/ptp-full-apply.js` shows the gate unchanged.

## 4. Agent — replace the hardcoded effort with fix-target evaluation

File: `agents/ptp-review.md`

- [x] Line 9: replace *"Always work at **high** effort."* with the two-part instruction from
      `design.md` §1b.1 (review/confirm work at the prompt's effort; fix work at a separately evaluated
      effort, cross-referencing the new section).
- [x] Fast-mode paragraph (currently line 16): replace *"you still always work at **high** effort"*
      with the wording from `design.md` §1b.2, and state that the note may reach this agent **only when
      it is running on `opus`**.
- [x] Add the new section **Fix-target evaluation**, placed after *Preconditions* and before *Phase 1*,
      with: the freeze point (after the two-part Filter, after Confirm, before the first edit), the
      invocation of `0049_01`'s fix mode using the **real surface recorded in task 0**, the inputs
      (frozen in-scope finding set + `proposal.md` / `design.md` / `tasks.md` / spec deltas), adoption
      of the effort half, the re-evaluate-on-changed-set rule, Phase 2's independence, the
      **no-fix-work-to-size** clause, and the full degradation clause — all from `design.md` §1b.3.
- [x] Keep the two non-target outcomes **distinct**, per `design.md` §1b.3: an empty in-scope set (or
      fix mode's defined no-recommendation result) is **not** degradation — no edit on that account,
      spawned model/effort kept, **both** `fixTarget` and `fixTargetHonored` omitted, no escalation,
      normal terminal state, and no failure/fallback reason in `notes`. Only an unavailable, erroring,
      or genuinely unparseable result takes the degradation path (`fixTargetHonored: false` + a reason).
      Collapsing the two would contradict `0049_01`, which states the empty case "SHALL NOT be treated
      as an error".
- [x] Add the **Model dispatch** subsection: the prompt supplies the running model; compare over
      `haiku < sonnet < opus`; at-or-below → fix inline, set **both** `fixTargetHonored: true` **and**
      `fixTarget` to the pair acted on (not escalation-only — on re-evaluation it holds the most recent
      target, earlier ones going in `notes`), note any
      over-provision, **never** de-escalate; strictly above → make **no edit** for that finding set and
      return `FIX_TARGET_ESCALATION` with `fixTarget` and `fixTargetHonored: false`; an escalated run
      may never return that state.
- [x] Update **Return value**: document `fixTarget`, `fixTargetHonored`, and the new `terminalState`
      member; state that `FIX_TARGET_ESCALATION` may be returned only *before* any edit for the
      triggering finding set. Leave `superpowersFixes` / `codexFixes` / `openFindings` / `minSeverity`
      and the below-threshold `notes` obligation untouched.
- [x] Add a **Hard rules** bullet: never fix at a model your own evaluation judged inadequate; never
      escalate twice; never treat the escalation state as convergence.
- [x] Leave the whole review protocol untouched: two phases, two independent `MAX_ITERATIONS` caps, the
      run-wide `MIN_SEVERITY` floor, carry-over, manual-check drop, severity partition, below-threshold
      listing.
- Verify: `rg -in 'always work at \*\*high\*\*' agents/ptp-review.md` returns nothing;
  `rg -n 'Fix-target evaluation|Model dispatch|fixTargetHonored|FIX_TARGET_ESCALATION' agents/ptp-review.md`
  matches each; `rg -n 'MAX_ITERATIONS|MIN_SEVERITY|Below threshold' agents/ptp-review.md` shows the
  protocol sections still present.

## 5. Command — `commands/full-apply.md`

- [x] Line 6: replace *"review always runs at `opus.high`"* with the resolved review-target rule
      (per-story `reviewModel`/`reviewEffort` derived from `effort.md` with the `sonnet`/`high` floors;
      missing `effort.md` → `opus.high`) plus one sentence that each review's **fix** work runs at a
      freshly evaluated fix target.
- [x] Line 8: replace *"the review agent at `opus`"* with "the review agent at its resolved review
      target".
- [x] Step 2: extend the effort read to also derive `reviewModel` / `reviewEffort` by
      `design.md` §1a's table, keeping the existing missing/unparseable default and its noting rule.
- [x] Step 4 launch snippet and its trailing prose: `stories = [{ id, model, effort, reviewModel,
      reviewEffort }, …]`; `fast` still top-level; mention the escalated re-spawn in the prose that
      describes what the workflow does.
- [x] Line 34 **Preflight-input pin**: remove the *"since the review agent is hardcoded `model:
      'opus'`"* justification and restate the pin per `design.md` §4.1 — the non-opus no-op is decided
      from the **union of resolved apply and review targets**, so an all-`sonnet`/`haiku` set now
      announces the non-opus no-op, while any set containing an `opus` target announces verified-on or
      the advisory. Keep the `main=codex` half exactly as it is.
- [x] **Hard rules**: add one bullet — a story's review may escalate to a more capable model **once**;
      an escalation that cannot be honored halts that story, and `FIX_TARGET_ESCALATION` is never
      gate-success.
- Verify: `rg -in 'review always runs at .opus\.high.|hardcoded .model: .opus' commands/full-apply.md`
  returns nothing; `rg -n 'reviewModel' commands/full-apply.md` matches in step 2 and step 4.

## 6. Command — `commands/full.md`

- [x] Line 29 **Preflight-input pin**: re-base the justification per `design.md` §4.1 — the announced
      outcome is **unchanged** for this command (the plan phase's `opus.high` is always in the union),
      but the reason must no longer be the removed hardcode.
- [x] Line 65 *Model/effort posture*: replace *"review at `opus`"* with the resolved review-target rule
      and the freshly evaluated fix target; keep the "no effort gate" conclusion intact.
- [x] Step 3: build `stories = [{ id, model, effort, reviewModel, reviewEffort }, …]` with the same
      derivation as task 5, and update the launch snippet.
- Verify: `rg -in 'hardcoded .model: .opus|review at .opus.' commands/full.md` returns nothing;
  `rg -n 'reviewModel' commands/full.md` matches in step 3 and the snippet.

## 7. Command — `commands/full-plan.md` (audit; one clarifying sentence)

- [x] Confirm every `opus.high` in this file names a **plan-phase** target (`plan-multiple`,
      `review-plan-full`, the session-model reminder, the preflight pin) and **none** describes a
      code-review target. If any does, treat it as a task-5-style edit and record the discrepancy.
- [x] Add exactly **one** clarifying sentence to *Model/effort posture*: the `opus.high` targets named
      here are plan-phase stages, and this command makes no claim about code-review model/effort, which
      is `/ptp:full-apply`'s. Change nothing else — this command launches no workflow and runs no apply
      stage.
- Verify: `git diff --stat commands/full-plan.md` shows a one-line-scale addition and no other change.

## 8. Skills — `skills/ptp-full-apply/SKILL.md` and `skills/ptp-full/SKILL.md`

- [x] `skills/ptp-full-apply/SKILL.md`: frontmatter `description` (drop "review-full (opus.high)");
      step 2's effort read (add the derivation); the *Command → workflow handoff* section — **both**
      launch snippets (the telemetry-off and telemetry-on forms) and the prose after them, which
      currently says the workflow spawns the review agent "at `opus`" and states the Opus-only note
      condition; the sequencing/gate paragraph (mention the escalated re-spawn and that the gate reads
      the escalated run's state); line 141's resume note (`/ptp:review-full <id>`'s own review target is
      that command's, not this one's hardcode); the terminal-report section (an escalated story reports
      both results); and the hard-rules list.
- [x] `skills/ptp-full/SKILL.md`: line 27's posture paragraph ("reviews at `opus.high`"), line 62's
      Phase-B `stories` build, the launch snippet, **and the prose sentence immediately after the
      snippet** — the one reading "then `agentType:'ptp:ptp-review'` at `opus`". That sentence, not
      lines 27/62, is this file's literal statement of the removed hardcode, so leaving it would fail
      both Goal 5 and the new capability's *No surface still advertises an unconditional opus.high
      review* scenario while every other bullet in this task passed.
- [x] `skills/ptp-full-apply/SKILL.md` — **telemetry outcome mapping** (required by this change's
      `specs/telemetry/spec.md` delta): the launching skill maps each agent enum onto a ledger
      `outcome`, and the enum gained a member. Add `FIX_TARGET_ESCALATION` → `needs-human-action`
      alongside the existing `PHASE1_CAP` / `PHASE2_CAP` mappings, and note that the workflow normally
      consumes that state before its gate so the mapping covers only the rare leak-through. Leave every
      other mapping (`BOTH_PHASES_DONE`→`completed`, `completed`/`blocked`/`failed`, the `null` case)
      exactly as it is. **No** ledger field, CSV column, or record shape changes.
- [x] `skills/ptp-full-apply/SKILL.md` — **halted-story timings**: where the skill describes the halted
      per-story record, state that `timings` holds one entry per `agent()` call that actually ran
      (apply; apply + review; or apply + review + escalated review), not the apply entry alone.
- [x] Both files: `fast` and `telemetry` stay **top-level**; the missing/unparseable `effort.md` →
      `opus.high` default and its noting rule are unchanged.
- Verify: `rg -in 'opus\.high.*review|review.*at .opus.' skills/ptp-full-apply/SKILL.md skills/ptp-full/SKILL.md`
  returns nothing that asserts an unconditional opus review;
  `rg -c 'reviewModel' skills/ptp-full-apply/SKILL.md skills/ptp-full/SKILL.md` is non-zero for both;
  `rg -n 'args: \{ stories' skills/ptp-full-apply/SKILL.md skills/ptp-full/SKILL.md` shows `fast` still
  top-level in every snippet.

## 9. Docs — `README.md`

- [x] Line 763: replace *"review always runs at `opus.high`"* with the resolved review-target sentence,
      matching `commands/full-apply.md` line 6. Touch nothing else in the README; the other `opus.high`
      mentions are about `/ptp:prd`, `/ptp:brainstorm-full`, and the skill table's `ptp-prd` row, none
      of which this slice affects.
- Verify: `rg -n 'review always runs at' README.md` returns nothing.

## 10. Consistency sweep

- [x] `rg -n "model: 'opus'" workflows/` → nothing.
- [x] `rg -in 'always work at \*\*high\*\*' agents/` → nothing.
- [x] `rg -in 'review always runs at' commands/ skills/ README.md` → nothing.
- [x] `rg -in 'hardcoded .model: .opus' commands/ skills/ openspec/changes/` → nothing outside this
      change's own `proposal.md` / `design.md` / `brainstorm.md`, where it is quoted history.
- [x] `rg -n 'reviewModel' commands/full-apply.md commands/full.md skills/ptp-full/SKILL.md skills/ptp-full-apply/SKILL.md`
      → all four files present (the four documented `stories` occurrences).
- [x] `rg -n $'\r' workflows/ptp-full-apply.js` → nothing (no CRLF).
- [x] `node --check workflows/ptp-full-apply.js` → passes.

## 11. Verification — maps to `proposal.md > Success criteria`

- [x] SC1 — no `model: 'opus'` in `workflows/ptp-full-apply.js`; the review prompt's effort clause is
      rendered from `revEff` through `effortDirective()`.
- [x] SC2 — no "always work at **high** effort" in `agents/ptp-review.md`.
- [x] SC3 — no "review always runs at `opus.high`" in `commands/`, `skills/`, or `README.md`.
- [x] SC4 — neither `commands/full-apply.md` nor `commands/full.md` justifies the preflight pin with the
      removed hardcode; both state the union-of-targets rule.
- [x] SC5 — `agents/ptp-review.md` documents the fix-target evaluation, its degradation, the ladder
      comparison, the one-escalation bound, and the three return-contract additions.
- [x] SC6 — all four `stories` occurrences read `{ id, model, effort, reviewModel, reviewEffort }` and
      `fast` remains top-level in every launch snippet.
- [x] SC7 — `node --check workflows/ptp-full-apply.js` passes and the file has no CRLF.
- [x] SC8 — `npx -y openspec validate 0049_03_full-apply-review-agent-effort --strict` passes.
- [x] Re-read `tasks.md` and confirm every box above is `[x]`.
