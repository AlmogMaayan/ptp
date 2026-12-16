# Brainstorm — 0064_03_review-tdd-enforcement

## Decision

Make the `tdd` key its first **review-side** consumer. Two enforcement edits, both gated on
`tdd` resolving `mandatory` and both byte-identical to today under `advisory`:

1. **Narrow step `(c1)`'s tests-required drop.** Under `mandatory`, a finding that cites a
   **specific spec requirement** — naming both the requirement's spec file and its requirement
   name/title (e.g. `openspec/specs/foo/spec.md`'s `Requirement: Bar`) — with no test survives
   `(c1)` and is not dropped. A vague `needs more tests` / `should be covered by a test` with no
   requirement pointer is still dropped. Stated in `skills/ptp-review-loop/SKILL.md`, the
   `openspec/specs/review-loop/spec.md` delta, and mirrored into `commands/codex-review.md`'s
   inlined Codex prompt so both reviewers apply identical logic.

2. **Add a prose-exemption-loophole rubric line.** Under `mandatory`, a diff touching any
   `scripts/` or `workflows/` file whose apply stage-record (`stages/apply.json`) or `tasks.md`
   claims `prose-exempt` / `RED: not applicable` for that file is a **High** finding. Added to
   `commands/review.md` and `commands/codex-review.md` (including its inlined Codex prompt). This
   is the first enforcement of the "prose-contract loophole" pressure test in
   `skills/ptp-test-driven-development/behavior-tests.md`.

Plus a runnable `skills/ptp-review-loop/behavior-tests.md` fixture asserting the narrowed `(c1)`
prose names the spec-requirement carve-out and distinguishes it from the still-dropped vague case.

## Material alternatives

1. **Spec encoding: MODIFY the existing `(c1)` carve-out requirement vs ADD a new one.** Chose
   **MODIFY** `Requirement: The manual-check drop carves out findings whose subject is a banned
   manual task in tasks.md`, because it already owns the boundary clause "a missing-test
   suggestion … SHALL still be dropped" that the narrowing must qualify. A separate ADDED
   requirement would contradict that clause; folding the `tdd=mandatory` carve-out into the same
   requirement keeps the `(c1)` boundary stated in one place and cannot drift.

2. **Discriminator for "specific spec requirement": free-form "mentions a spec" vs a structured
   pointer.** Chose the **structured pointer** — the finding text must name the requirement's spec
   file **and** its requirement name/title — so the rule is mechanically applicable by a
   closed-book Codex reviewer that has no live file access: everything the discriminator needs is
   in the finding text itself. A bare "needs a test" with no pointer stays dropped.

3. **Prose-exemption loophole: new reviewer gather pass vs fold into existing context.** Chose to
   **fold in**. Both reviewers already load `tasks.md` as artifact context; the new check adds the
   apply stage-record (`stages/apply.json`) to that same gather **only** when the diff touches
   `scripts/`/`workflows/` and `tdd=mandatory`, so no new gather pass is invented.

4. **Codex closed-book delivery.** Codex opens no file by path; both the narrowed `(c1)` rule and
   the loophole rubric must be **inlined verbatim** into the Codex prompt block. The caller already
   inlines `tasks.md` and the diff; it additionally resolves `tdd` and inlines it as a literal,
   exactly as it already does for `review.minSeverity`. Codex is never asked to read config or run
   a command.

## Assumptions

- **Autonomous, no clarifying questions.** `tdd` is consumed exactly as `0064_01` defined it:
  top-level `["tdd"]`, enum `advisory | mandatory`, default `advisory`, forgiving layered read
  (missing/unparseable/unrecognized ⇒ `advisory`, never an error).
- **No dependency on `0064_02`.** The prose-exemption claim is read from `tasks.md`'s
  `RED: not applicable — prose contract` line (which exists today per
  `ptp-test-driven-development/SKILL.md:57`) and from the apply stage-record when it records one —
  without assuming `0064_02`'s optional `tests`/`exempt` array exists.
- **Advisory = byte-identical.** Under `advisory` (and every degraded value), neither edit adds a
  finding class or changes a drop; only `mandatory` changes behavior.
- **`commands/review.md:47`** ("missing test for a stated behavior" = High) is untouched: `(c1)`
  is a pre-filter that runs before severity rating, so it does not conflict.
- **Fixture shape.** Uses the shared sibling runner (`scripts/ptp-skill-behavior-tests.js`): one
  JSON fence with an `assertions` array plus at least one `## Pressure test:` section carrying the
  four required labels. It must fail against the current unmodified `SKILL.md` and pass after the
  edit. Adding a sibling `behavior-tests.md` does **not** trigger the 500-word budget pass (that
  pass runs only over skills named in a `tests/pressure/*.json` meta), so the large existing
  `SKILL.md` needs no `budget-exception` marker.

## Implementation plan (feeds tasks.md)

**Files touched (4 edits + 1 new fixture + 1 spec delta):**

1. `skills/ptp-review-loop/SKILL.md` — narrow `(c1)` with the `tdd=mandatory` spec-requirement
   carve-out; advisory unchanged.
2. `openspec/changes/0064_03_review-tdd-enforcement/specs/review-loop/spec.md` — `## MODIFIED
   Requirements` restating the `(c1)` carve-out requirement with the `tdd`-gated narrowing + new
   scenarios.
3. `commands/review.md` — add the change-5 prose-exemption-loophole rubric line and fold its
   context-read into the existing gather step.
4. `commands/codex-review.md` — mirror the narrowed `(c1)` rule **and** the loophole rubric into
   the inlined Codex prompt block; caller resolves and inlines `tdd`.
5. `skills/ptp-review-loop/behavior-tests.md` (new) — assertions + pressure test; RED before the
   SKILL edit, GREEN after.

**Test plan:** fixture RED→GREEN via `node scripts/ptp-skill-behavior-tests.js`; grep assertions
per prose edit; `npx -y openspec validate 0064_03_review-tdd-enforcement --strict`;
`node scripts/check-prompt-budgets.js`. No runtime code, so no unit tests beyond the fixture.

**Rollback:** revert the four edits + delete the fixture and change folder; default `advisory`
keeps behavior neutral.
