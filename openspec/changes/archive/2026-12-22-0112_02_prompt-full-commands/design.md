## One skill, two commands

`skills/ptp-prompt-full/SKILL.md` declares `Owns command: /ptp:prompt-full` and `Owns command: /ptp:prompt-fix-full`.  `scripts/check-prompt-budgets.js` asks for exactly one declaring skill per command, and `ptp-prompt-draft` and `ptp-review-loop` already own several commands each.  A second skill would duplicate the flow.

## Data flow

The outer session runs these steps in order.

1. Parse and strip the `model:` token.  A bad token STOPs, and so does empty text.

2. Resolve the roles and the `codex.mode` decision once.  A Codex reviewer under `required` with no `codex` on PATH STOPs.

3. Do the outer-session preparation of `ptp-prompt-draft`: the workspace, the read-back listing and, on a correcting turn, `learning-mode`.

4. **Restatement run.**  Run the `/ptp:prompt` or `/ptp:prompt-fix` main run of `ptp-prompt-draft`, with its payload unchanged.  Keep its output and show nothing yet.

5. **Gate.**  Without a restatement, report `failed` and start no review.

6. **Review run.**  Run both phases, as described below, and take back the final text.

7. Relay the final text and the review result, record the lesson, then ask.

Steps 1 and 2 hold the only refusals this skill adds, and both come before any run.  Both runs use the same resolved target.

## Review run

The payload holds the restatement without its `## Lesson insights` section, the request context, the resolved roles and gate decision, the running target and the workspace root.  The request context is the token-stripped request.  On a correcting turn it is the token-stripped correction plus the held understanding from before this turn.  Nothing from a turn outside the held understanding crosses, the Codex prompt included.  It carries no learned insights.

Each phase calls `ptp-review-loop` with `kind=prompt`, `fixDispatch=inline`, `runningTarget` and `deferMarker=true`, so the loop returns its outcome instead of printing a table.  It passes the restatement as `promptText`, the request context as `requestContext` and the rubric below as `reviewRubric`.  Phase 2 starts only after Phase 1 is `DONE`, on the `promptText` Phase 1 returned, with fresh loop state.  The phase order, the gate and the tally merge follow `ptp-review-brainstorm-full` and `ptp-review-loop` and are cited, not restated.  There is no combined marker write, because there is no change folder.  The review run returns the final text, the combined state, the open findings and the merged tally.  If it breaks before a combined state, it returns the latest text, open findings and tally it has.

## Rubric

This section's text is `reviewRubric`, fix rules included.  The closed-book Codex calls see no other definition, so it stands alone.

A finding must name one of these defects.

- The outcome differs from the request, or a requested point is missing.

- On a correcting turn, the correction is not applied, or an earlier point it did not touch was lost or changed.

- Something the user did not say is stated as fact instead of as a key assumption.

- A claim about the repository is contradicted by the code.

- An open question is already answered by the request or the code, or a real ambiguity is not recorded.

- The part on what it will do, or on key assumptions, is missing.  An open questions part is needed only when a question remains.

Not findings: style, missing design or plan detail, and a learned-insight mark (`Assumed from learned insight <id>` or `Suggested by learned insight <id>: ...`).

Fix rules: keep the learned-insight mark of every point that stays, and never answer an open question by guessing.

## States

- `refused`: a STOP of step 1 or 2.  The held understanding is unchanged.

- `failed`: the restatement run returned no restatement.  The turn established nothing.

- The four combined states of `ptp-review-brainstorm-full` that are not budget halts.  A prompt has no size budget.

- `REVIEW FAILED`: the review run ended without a combined state, for example when a Codex review call fails.

In the last two groups the turn relays and holds the latest restatement returned: the Phase 2 text, else the Phase 1 text, else the text of the restatement run.  A non-green state also lists the open findings.  A tally the review run did not return prints `Review tally: unknown`.

## Lesson

The insights come from the restatement run and wait with the relay.  Reference is the last restatement relayed before this turn, so after a `-full` turn it is the reviewed text.  The source stays `prompt-fix`, because `LESSON_SOURCES` in `scripts/ptp-learn.js` is a closed list.  A failed review does not cancel the append.
