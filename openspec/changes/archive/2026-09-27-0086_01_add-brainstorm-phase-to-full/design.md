# Design — 0086_01_add-brainstorm-phase-to-full

## Decisions

### D1. `ptp-full` acts as brainstorm-full's command

Phase 0 runs the `ptp-brainstorm-full` skill inline.  `ptp-full`'s outer session plays the role `commands/brainstorm-full.md` plays today.  That skill already expects a pre-resolved `codex.mode`, change id, target and `scout` (`skills/ptp-brainstorm-full/SKILL.md:18-32`).

Rejected: invoking `/ptp:brainstorm-full` as a nested command.  It would re-run the branch guard, the `codex.mode` check and id allocation that `ptp-full` already ran.

Inputs handed down:

- `request` — the stripped free text.  It is empty when the argument is an id.  In that case the brainstorm reads `prompt.md` and `analysis.md` as context (`skills/ptp-brainstorm-full/SKILL.md:73-76`).
- `change-id` — the given id, or a fresh container id, both per `ptp-change-selector` *Container writers*, including its second-container STOP.
- `codex.mode` — the one up-front resolution.  No second resolution happens.
- `target` — the `brainstorm` family default target (`skills/ptp-run-at-model/references/family-default-target.md`).  `/ptp:full` parses no `model:` token.
- `scout` — see D4.

`fast` is not threaded into Phase 0, matching Phase A.  `parallel` does not apply, because Phase 0 is one change.

### D2. Outer-session order

1. Token parse: `fast:`, `parallel:`, `scout:`.
2. `codex.mode`, then `review.autoRecutOnBudgetExceeded`.
3. Phase 0 skip check.
4. Fresh-request id allocation.
5. Branch guard.
6. Phase 0, then the gate, then Phase A.

Allocation comes before the guard, so the guard's leaf is `epic-XXXX` (`skills/ptp-branch-guard/SKILL.md:115`).  This is the same order `/ptp:brainstorm-full` uses.

### D3. Phase A handoff id

After Phase 0 runs, Phase A step 1 passes Phase 0's change id to `plan-multiple`.  For a fresh request that is the container id, so `plan-multiple` runs in container mode.

Rejected: passing the free text again.  `plan-multiple` would allocate a second epic (`commands/plan-multiple.md:38-40`) and orphan the reviewed brainstorm.

### D4. `scout:` threading

`commands/full.md` strips the token.  Without it, `plan-multiple` would lose the token it parses today (`commands/plan-multiple.md:34`).  So a given token is re-appended to the Phase A handoff text.  `plan-multiple` already uses this re-append pattern for its fallback `/ptp:plan` (`commands/plan-multiple.md:116`).

Rejected: threading a resolved posture into `plan-multiple`.  That would edit `plan-multiple`, which is out of scope.

An inline caller that supplies no `scout` input, such as `ptp-backlog-run`, gets the layered `brainstorm.scout` value.  The default is `off`, and a config typo never STOPs.

### D5. Skip rule is presence-only

The check reads the resolved folder, then its epic container, per `ptp-change-selector` §4c.  It does not read `stages/brainstorm.json`.

Tradeoff: after a non-green Phase 0, `brainstorm.md` exists.  A plain re-run would then skip Phase 0.  So the STOP report tells the user to converge first with `/ptp:review-brainstorm-full <id>`.

### D6. Gate literals

The gate keys on the two green states, like the plan-convergence gate.  `review-brainstorm-full` also emits both budget states (`skills/ptp-review-brainstorm-full/SKILL.md:140-141`), though brainstorm-full's own table omits them.  Keying on green covers them.  It also covers the brainstorm-gate STOP and any refused or failed run.

### D7. Phase A step 0 stays

Along `/ptp:full`, step 0 almost never fires.  Phase 0 either wrote `brainstorm.md`, or it skipped because one of the planning files exists.  The one remaining case is a story folder holding only `prompt.md` while its container holds `brainstorm.md`.

Step 0 stays load-bearing for `/ptp:full-plan`, which has no Phase 0.  So it is kept byte-for-byte.

### D8. Nesting and backlog-run

Phase 0's spawns (scout and the two `ptp-run-at-model` runs) sit at level 1 under an inline `ptp-full`.  That is the same level as Phase A members, so `ptp-backlog-run`'s nesting rule holds.

A Phase 0 STOP reports no slices.  The runner's existing "reported no slices" halt shape covers it.  No runner logic changes.
