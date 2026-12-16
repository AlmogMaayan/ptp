# Tasks — 0043_01_opus-medium-effort-rubric

Every edit is prose in two markdown command files. There is no executable code and no test suite in
this slice, so "verification" means re-reading the amended text for internal consistency, grepping for
stale copies of the old shape, and re-running the rubric by hand against two archived real examples.

`design.md` carries the exact before/after text for every edit below; when this file says "per
`design.md` §N", copy that wording rather than paraphrasing it.

**Do not commit.** This slice ends at verification; committing is a separate, explicitly-requested
step.

## 1. Establish the baseline

- [x] 1.1 Read `commands/effort.md` in full and confirm the current shape matches `design.md` §2
      *Before*: step 3's signal table ends with the row
      `| Already has a detailed tasks.md with TDD steps written | effort can be lower |`, and step 4's
      decision table has exactly six rows with no `opus | medium` and no `sonnet | low`. If either
      differs, STOP and report — the file has moved since planning.
- [x] 1.2 Read `commands/plan.md`'s *Model + effort rubric for `/ptp:apply`* section and confirm the
      three edit sites exist: the legal-pairs sentence naming `sonnet · high` and `opus · xhigh`, the
      five-link anchor chain, and the round-up sentence with no round-down counterpart.
- [x] 1.3 Run `git status --porcelain` — not `git diff`, which misses staged and untracked files — and
      confirm every reported path is under `openspec/changes/0043_01_opus-medium-effort-rubric/`, so
      the scope assertion in task 5.8 is meaningful.

## 2. Amend `commands/effort.md` step 4 — the decision table

- [x] 2.1 Extend the step-4 framing sentence with the non-exhaustive-anchors clause, per `design.md`
      §2 *Framing sentence*. Keep the existing "two independent dials" wording verbatim and append the
      new clause after it. Verify: the sentence now says the rows are calibration anchors, that any
      `{model}` × `{effort}` combination is valid when the dials independently point there, **and**
      that when more than one row matches, the row with the more specific condition wins — with the two
      new rows named as the narrower ones. Without that tie-break a detailed >30-task change matches
      both `opus | medium` and `opus | high` and the table returns two answers.
- [x] 2.2 Insert the `sonnet | low` row — `| Mechanical work in a sonnet-scope change whose `tasks.md`
      leaves no design judgment open | sonnet | low |` — immediately **after** the
      `Trivial (1-file, no logic) | haiku | low` row and
      **before** the `Standard feature, clear scope, <15 tasks | sonnet | medium` row. Verify: it is
      row 2 of 8, not appended at the bottom, and its condition uses the **same** "leaves no design
      judgment open" phrasing as the `opus | medium` row and the step-4 trigger — not the looser
      "fully-specified", which would make the most-specific-match and not-applied-twice rules rest on a
      synonym rather than on the same clause.
- [x] 2.3 Insert the `opus | medium` row — `| Broad blast radius / opus-triggering subject *other than*
      concurrency, invariants, security, auth, or migration, but `tasks.md` leaves no design judgment
      open | opus | medium |` — immediately **after** the
      `Standard feature with fiddly bits, 15–30 tasks | sonnet | high` row and **before** the
      `Complex logic / novel pattern / >30 tasks | opus | high` row. Verify: it is row 5 of 8; its
      condition is the **compound** one (an opus trigger fired *and* tasks leave no judgment open), not
      just the second half; and it carries the executional-risk exclusion in the row text itself, so a
      detailed security/concurrency/migration change cannot reach `opus | medium` by row match and
      still lands on the existing `Security / concurrency / migration (any size) | opus | high` row.
- [x] 2.4 Re-read the whole table top to bottom and confirm it still ascends in capability:
      haiku·low → sonnet·low → sonnet·medium → sonnet·high → opus·medium → opus·high → opus·high →
      opus·xhigh. Confirm no pre-existing row's text, model, or effort changed.

## 3. Add the round-down trigger to `commands/effort.md`

- [x] 3.1 Insert the round-down trigger block verbatim per `design.md` §3, positioned immediately
      **after** the existing "Valid effort tokens: `low`, `medium`, `high`, `xhigh`…" paragraph and
      **before** step 5. Verify: it sits below the table (it modifies a table result, it is not an
      input to picking a row) and the "Valid effort tokens" paragraph itself is unchanged.
- [x] 3.2 Confirm the block contains all four bounding bullets, each doing the job `design.md` §3
      *Why each bullet exists* assigns it: (a) **EFFORT dial only** — never lowers the model, opus
      triggers still resolve to opus; (b) **one step, never two** — `xhigh`→`high` only, `low` is the
      floor; (c) **precedence over the round-up rule** — this trigger wins on the EFFORT dial and the
      justification MUST name it, while the round-up rule keeps the MODEL dial and non-task-detail
      effort straddles; (d) **executional-risk carve-out** — concurrency, invariants, security, auth,
      and migration keep `high`/`xhigh` regardless of task detail.
- [x] 3.3 Confirm the trigger states its three-part firing test explicitly: each task names the file to
      touch, the concrete edit to make, and how to verify it — so the implementer is *transcribing*
      decisions rather than *making* them — **and** the clause stating that the verification half may
      be discharged per task or by a verification section mapping back to the same edits, so the test
      is about no decision being left open rather than about a per-task `Verify:` keyword. Verify by
      checking the test against a real archived `tasks.md` with a `## Verification` section but no
      per-task clauses (`archive/2026-07-29-0040_02_review-loop-severity-threshold/tasks.md`): it must
      pass.
- [x] 3.4 Confirm the trigger's opening sentence carries the **not-applied-twice** clause per
      `design.md` §3: when the anchor row is `sonnet | low` or `opus | medium` — the two rows whose own
      conditions already encode this trigger — the row's effort stands as written and is not lowered
      again. Verify by walking the rubric for an opus-triggering change with a fully-specified
      `tasks.md` and confirming the amended prose yields `opus.medium`, not `opus.low`.

## 4. Amend `commands/effort.md` step 3 and mirror into `commands/plan.md`

- [x] 4.1 Replace the step-3 signal row's "points toward" cell — `effort can be lower` becomes
      `Round the EFFORT dial down one step (see the round-down trigger under step 4)`, per `design.md`
      §4. Verify: the signal column is unchanged, and the cell now **points at** the rule rather than
      restating it, so `commands/effort.md` states the rule exactly once.
- [x] 4.2 In `commands/plan.md`, add `opus · medium` to the legal-pairs sentence per `design.md` §5.1,
      so it reads that `sonnet · high`, `opus · medium`, and `opus · xhigh` are all legitimate
      recommendations.
- [x] 4.3 In `commands/plan.md`, insert `opus · medium` (broad reach or contract subtlety, but
      `tasks.md` leaves no design judgment open) into the anchor chain between `sonnet · high` and
      `opus · high`, per `design.md` §5.2. Verify: the chain is still a monotone ladder and the other
      five links keep their existing parenthetical descriptions.
- [x] 4.4 In `commands/plan.md`, keep the round-up sentence **verbatim** and append the **whole** §3
      trigger block immediately after it, per `design.md` §5.3 — its opening rule sentence (three-part
      firing test, the one-step mapping, the justification instruction, and the not-applied-twice
      clause from task 3.4) *and* all four bullets from task 3.2, copied rather than paraphrased.
      Verify: the round-up sentence was not deleted, narrowed, or re-scoped — this change adds a
      bounded exception, it does not repeal the rule — and the mirrored block is missing none of the
      five elements.
- [x] 4.5 Append the authoritative-source pointer to the `commands/plan.md` block: `commands/effort.md`
      step 4 is the authoritative statement of this rubric, and if the mirror ever disagrees,
      `commands/effort.md` wins.

## 5. Verification (maps to `proposal.md > Success criteria`)

- [x] 5.1 **Table reachability.** Re-read the amended step-4 table and confirm it contains a row with
      model `opus` / effort `medium` and a row with model `sonnet` / effort `low`, both positioned in
      capability order. *(Criteria 1–3.)*
- [x] 5.2 **Trigger completeness.** Re-read the trigger block and confirm all four properties are
      present and unambiguous: keyed on `tasks.md` detail, EFFORT-dial-only, one-step cap, executional
      carve-out — plus the not-applied-twice clause from task 3.4. *(Criterion 4.)*
- [x] 5.3 **Framing and pointer.** Confirm step 4 labels the rows non-exhaustive anchors, and step 3's
      signal row points at the trigger instead of saying `effort can be lower`. *(Criteria 5–6.)*
- [x] 5.4 **Mirror consistency.** Read the `commands/effort.md` trigger block and the `commands/plan.md`
      block side by side. Confirm they state the same rule with no contradiction on direction,
      magnitude, dial, or precedence, that `plan.md` names `opus · medium` in both the legal-pairs
      sentence and the anchor chain, and that `plan.md` names `commands/effort.md` as authoritative.
      *(Criteria 7–8.)*
- [x] 5.5 **Regression against the real examples.** Re-run the rubric by hand against
      `openspec/changes/archive/2026-07-29-0040_02_review-loop-severity-threshold/` and
      `openspec/changes/archive/2026-07-29-0040_03_full-apply-review-agent-severity/`, reading each
      one's `tasks.md` and `design.md` as the input. Confirm each now lands on the `opus | medium` row
      **directly from the table** — an opus trigger fires (cross-cutting reach over a shared prose
      contract) and the tasks leave no design judgment open — matching the `opus.medium` their archived
      `effort.md` files reached only by hand-override. Note how each discharges the verification half:
      `0040_02` has **no** per-task `Verify:` clause but names the file, the section, and the exact edit
      in every task and carries a `## 7. Verification` section mapped to its success criteria;
      `0040_03` carries per-task clauses on most tasks plus a final verification task. Both satisfy the
      test as worded in task 3.3 — if either does not, the trigger's wording is too strict and that is
      a planning defect to report, not something to work around. *(Criterion 9.)*
- [x] 5.6 **Counter-example.** Re-run the amended rubric by hand against the named archived change
      `openspec/changes/archive/2026-07-27-0034_02_plan-multiple-fanout/`, reading its `tasks.md` and
      `design.md` as the input — a genuine executional-risk change (its archived `effort.md` cites
      concurrency semantics: join-then-gate, loss of fail-fast, deterministic ordering, partial-failure
      reporting) whose `tasks.md` is as detailed as `0040_02`'s. Confirm the carve-out bullet blocks the
      round-down and the recommendation stays `opus.xhigh`, matching its archived `effort.md` line 1.
      Its `tasks.md` has 31 tasks, 28 of them carrying an explicit **Verify:** clause naming the file
      and the edit, and the three without one (6.4, 6.6, 6.7) are themselves audit tasks that state the
      check they perform — so it passes the firing test and the carve-out, not a failed match, is what
      stops the round-down. That is what makes this a counter-example rather than a non-match. Also confirm it does not reach
      `opus | medium` by row match, because the row text excludes concurrency. *(Criterion 10.)*
- [x] 5.7 **No stale copies, no weakened triggers.** Run
      `grep -rn "Recommended model\|round up to the safer\|effort can be lower\|two independent dials\|xhigh\|round-down"`
      across the repo, excluding `openspec/changes/` and `openspec/specs/effort-rubric/`. The `xhigh`
      term is the load-bearing one: any restatement of the rubric — even one that paraphrases every
      other phrase — must name the effort tokens, so a hit-free `xhigh` sweep outside the two command
      files is what actually substantiates the claim, and the four phrase searches only localize
      known copies. Read every `xhigh` hit and classify it as a *restatement of the decision table*
      (a defect — report it) or a mere *consumer of the token* (fine: `commands/apply.md`,
      `skills/ptp-run-at-model`, the telemetry ledger). Confirm `README.md` and every file under
      `skills/` restate nothing. Then diff-read the opus signal rows in `commands/effort.md` step 3 and the Opus model
      bullet in `commands/plan.md` and confirm both are byte-identical to before. *(Criterion 11.)*
- [x] 5.75 **Spec-delta conformance.** Read `specs/effort-rubric/spec.md` clause by clause against the
      amended `commands/effort.md` and `commands/plan.md`, and confirm every SHALL is satisfied by real
      prose — in particular the compound `opus | medium` condition, the eight-row capability ordering,
      the four bounding conditions of the trigger, and the "`commands/effort.md` wins" pointer. The
      delta is all-ADDED against a capability that does not yet exist in `openspec/specs/`; it is
      created there by `/ptp:archive`, so do not hand-create `openspec/specs/effort-rubric/`.
      *(Criterion 12.)*
- [x] 5.8 **Scope assertion.** Run `git status --porcelain` (which covers staged, unstaged **and**
      untracked paths — `git diff --name-only` would miss the last two) and confirm exactly two files
      outside `openspec/changes/0043_01_opus-medium-effort-rubric/` appear: `commands/effort.md` and
      `commands/plan.md`. Any third path — including a stray new file — is over-reach; revert or
      delete it.
- [x] 5.9 **Validate.** Run `npx -y openspec validate 0043_01_opus-medium-effort-rubric --strict` and
      confirm it passes. *(Criterion 13.)*

Note on scope: tasks 2–4 change only `commands/effort.md` and `commands/plan.md`.
`specs/effort-rubric/spec.md` is a planning artifact already written and validated — it is the
acceptance contract these tasks are checked against, not a file to edit during apply.

## Rollback

Every edit is an insertion or a single-cell replacement in two files, and no other file, spec, or
consumer depends on the change. To roll back completely:

```
git checkout -- commands/effort.md commands/plan.md
```

Partial rollback is also safe in either direction, though not recommended as a resting state: dropping
only the trigger leaves two unreachable-in-practice rows (harmless, equivalent to alternative A1), and
dropping only the rows leaves a trigger with no `opus | medium` destination (this restores the ratchet
and should not be left in place). If a partial revert is ever needed, revert `commands/plan.md` last —
the mirror pointing at an already-reverted `commands/effort.md` is the less confusing intermediate
state.
