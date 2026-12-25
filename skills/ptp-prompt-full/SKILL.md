---
name: ptp-prompt-full
description: Own the restate-then-review prompt flow, checking and fixing a restatement with both reviewers before the user reads it
---

Owns command: /ptp:prompt-full
Owns command: /ptp:prompt-fix-full

# ptp-prompt-full — restate, review, then show

## Purpose

`/ptp:prompt` and `/ptp:prompt-fix` show a restatement nobody checked. `/ptp:prompt-full "<free text>"`
and `/ptp:prompt-fix-full "<correction>"` produce the same restatement, then let the main agent and the
reviewer agent check and fix it, and show the user only the result.

Four owners are cited here and not restated:

- **`ptp-prompt-draft`** (`skills/ptp-prompt-draft/SKILL.md`): the restatement run, *Held
  understanding*, *Lesson recording* and the read-back.
- **`ptp-review-loop`** (`skills/ptp-review-loop/SKILL.md`, with `references/prompt-kind.md`): the
  review loop and the tally.
- **`ptp-codex-mode`** (`skills/ptp-codex-mode/SKILL.md`): the reviewer gate and the skip line.
- **`ptp-run-at-model`** (`skills/ptp-run-at-model/SKILL.md`): the `model:` token, the target and the
  main runs.

A **correcting turn** is a `/ptp:prompt-fix-full` turn that starts with a held understanding. With
nothing held, `/ptp:prompt-fix-full` treats its text as a first request and records no lesson, as
`/ptp:prompt-fix` does.

## Data flow

The outer session runs these steps in order.

1. **Parse.** Parse and strip the optional `model:<model>.<effort>` token, per `ptp-run-at-model`'s
   *Optional caller-side `model:` override token* section. An invalid or duplicate token STOPs with
   state `refused`. So does text that is empty or whitespace only after the strip.
2. **Resolve the reviewer.** Resolve `{ main, reviewer }` per `ptp-agent-roles` and the `codex.mode`
   decision per `ptp-codex-mode`, once. When the reviewer is Codex, the mode is `required` and `codex`
   is not on PATH, STOP with state `refused`.
3. **Prepare.** Do `ptp-prompt-draft`'s outer-session preparation: resolve the workspace, run the
   read-back listing and, on a correcting turn, resolve `learning-mode`. Resolve two targets by
   `skills/ptp-run-at-model/references/family-default-target.md`: the restatement target, which is
   scored per its *Scored target* section, and the review target, which is the unscored `prompt` family
   default target. A valid `model:` override sets both.
4. **Restatement run.** Print the target line for the restatement target, by *Scored target*'s
   *Printing the target* rule. Then, at that target, run the `/ptp:prompt` main run, or for `/ptp:prompt-fix-full` the
   `/ptp:prompt-fix` main run, of `ptp-prompt-draft`, with its payload unchanged: part (j) and the
   lesson-insights request included when that skill calls for them. Keep the output. Show nothing yet,
   append no lesson yet and ask nothing yet.
5. **Gate.** When the run returned no restatement, report state `failed` and start no review run.
6. **Review run.** Print the target line for the review target, by the same rule. Then start the second
   main run at that target, per *Review run* below, and take back the final text.
7. **Finish.** Relay the final text with the state, the open findings and the tally. Then record the
   lesson, per *Lesson*. Then ask the user to confirm, or to correct via `/ptp:prompt-fix-full`.

Steps 1 and 2 hold the only refusals this skill adds, and both come before any main run.

## Review run

The review run is one foreground `ptp-run-at-model` main run. It starts only after step 5 passed.

**Payload.** Its prompt carries:

- the restatement, without its `## Lesson insights` section;
- the request context: the token-stripped request, or on a correcting turn the token-stripped
  correction plus the understanding held before this turn;
- the resolved roles and the resolved `codex.mode` decision, to apply directly and not re-resolve;
- the running target, which under `main=claude` is the review target, and the workspace root;
- the notes that the branch guard is a no-op, and that the run writes no file and asks nothing.

It carries no part of any turn outside the held understanding, and that holds for every Codex prompt
the run builds. It carries no learned insights, so no part (j).

**Phases.** Each phase calls `ptp-review-loop` with:

- `kind = prompt`, `fixDispatch = inline` and `deferMarker = true`;
- `reviewer` = the dispatch of the agent playing that phase's role;
- `runningTarget`, derived by that skill's rule;
- `promptText` = the restatement, `requestContext` = the request context, and `reviewRubric` = the
  whole text of *Rubric* below.

Phase 1 runs the main agent. Phase 2 runs the reviewer agent, only when Phase 1 ended `DONE` and the
gate decision permits it. It takes the `promptText` Phase 1 returned and fresh loop state. The phase
order, the gate and the combined states follow `skills/ptp-review-brainstorm-full/SKILL.md`. The two
tallies are merged through the `tally` call, per `ptp-review-loop`'s *Combined review tally*. There is no combined marker write, because
there is no change folder.

**Return.** The run returns the final text, the combined state, the open findings, the merged tally
and the skip line when Codex was skipped. A phase that breaks before it returns `DONE` or
`ITERATION CAP REACHED` gives no combined state, never a cap state. The run then returns the latest
text, open findings and tally it has.

**Codex work-prompt delivery (review run).** Under `main=codex`, the PTP-owned `ptp-prompt-full` skill
plus its closure must reach this Codex main run, per `ptp-run-at-model`'s *The `main=codex` direction*
and `ptp-skill-contract` § *Agent neutrality*, by one of that section's two delivery modes.

## Rubric

A finding must name one of these defects:

- The outcome differs from the request, or a requested point is missing.
- When the request context holds a correction and an earlier understanding: the correction is not
  applied, or an earlier point it did not touch was lost or changed.
- Something the user did not say is stated as fact instead of as a key assumption.
- A claim about the repository is contradicted by the code.
- An open question is already answered by the request or the code, or a real ambiguity is not recorded.
- The part on what it will do, or the part on key assumptions, is missing. An open questions part is
  needed only when a question remains.

These are not findings: style, missing design or plan detail, and a learned-insight mark
(`Assumed from learned insight <id>` or `Suggested by learned insight <id>: ...`).

Fix rules: keep the learned-insight mark of every point that stays, and never answer an open question
by guessing.

## States

| State | When | Held understanding after the turn |
|---|---|---|
| `refused` | step 1 or 2 STOPped | unchanged |
| `failed` | the restatement run returned no restatement | unchanged; the turn established nothing |
| `BOTH PHASES DONE`, `PHASE 1 DONE — CODEX SKIPPED (mode=…)`, `PHASE 2 ITERATION CAP REACHED`, `ITERATION CAP REACHED` | the review run returned a combined state, as `ptp-review-brainstorm-full` defines it | the relayed text |
| `REVIEW FAILED` | the review run ended without a combined state, for example when a Codex review call fails | the relayed text |

A prompt has no size budget, so the budget-halt states never occur.

The relayed text is the latest restatement returned: the Phase 2 text, else the Phase 1 text, else the
text of the restatement run without its `## Lesson insights` section. A capped or failed review still
relays it. The first two combined states are green. Every other state in the last two rows also lists
the open findings.

The table comes from the `tally` call (`skills/ptp-review-loop/references/review-tally-table.md`), with
`change` set to `prompt` and the state above as `terminalState`. When the review run returned no tally, print `Review tally: unknown`.

## Lesson

Only a correcting `/ptp:prompt-fix-full` turn records a lesson, by `ptp-prompt-draft`'s *Lesson
recording* rules, once, after the relay and before the ask.

- The insights come from the restatement run and wait until the relay.
- Reference is the last restatement relayed before this turn, so after a `-full` turn it is the
  reviewed text.
- The source stays `prompt-fix`, because `LESSON_SOURCES` in `scripts/ptp-learn.js` is a closed list.
- A capped or failed review does not cancel the append.

## Report

Report the state, any failures, the tally, the skip line when Codex was skipped, and the lesson line
when one was recorded. There is no change id, since nothing is persisted. The next command is
`/ptp:prompt-fix-full` to correct the text, or `/ptp:prompt-write`, `/ptp:brainstorm` or `/ptp:plan`
once it is confirmed. After `refused` or `failed`, it is the same command again.

## Hard rules

- **No file.** Neither command writes a file, except the lesson append and its input file.
- **No branch guard.** Nothing written is a tracked artifact, so the guard step is a no-op. Neither
  command allocates an epic.
- **No chaining.** Neither command starts another command. It reports and stops.
- **`AskUserQuestion` is not used inside a main run.** The outer session asks, after the relay.
- **Never show the draft first.** The only restatement text the user sees is what step 7 relays. The
  target lines of steps 4 and 6 are allowed before it.
