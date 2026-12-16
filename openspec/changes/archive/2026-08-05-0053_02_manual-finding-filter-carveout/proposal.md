# 0053_02_manual-finding-filter-carveout

## Why

Epic 0053 bans manual-QA / manual-test tasks from a change's `tasks.md`, but a finding reporting such
a task reads — literally — like the "manually verify / needs manual QA" suggestions the review loop's
step (c1) is built to drop. Unless (c1) is sharpened, the new rule is silently unenforceable at the
exact moment it fires.

## What Changes

- `skills/ptp-review-loop/SKILL.md` step **(c1) Manual-check / tests-required drop** gains an explicit
  carve-out: a finding whose *subject* is a banned manual-task line inside the change's own `tasks.md`
  is NOT dropped, because its remedy is a concrete artifact edit rather than a request that a human go
  check something.
- The `review-loop` capability gains a requirement stating that carve-out, its two conjunctive
  conditions, and the fact that the pre-existing drops are untouched.
- `agents/ptp-review.md` carries the carve-out in both restatements of the two-part Filter: Phase 1's
  `Manual-check drop` bullet states it, and Phase 2's "same two-part Filter" sentence carries it by
  reference rather than re-enumerating it.
- No change to the drop of pure "verify by hand" / "add a test" suggestions with no defect pointer —
  that behavior is textually preserved.

## Context

The review loop's out-of-scope filter lives in exactly one authoritative place:
`E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md`, per-iteration step **(c1)**. It drops a
finding when the finding's *suggested fix* consists only of a manual-check phrase (`manually verify`,
`needs manual QA`, `manual check required`, `verify by hand`) or a tests-required phrase (`should be
covered by a test`, `add a regression test`, `test required`, `needs a test`). The rule is echoed as a
spec obligation inside `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md` (the
`Review-loop convergence threshold resolved from review.minSeverity` requirement orders (c1) before
the severity partition and declares the filter otherwise unchanged by *that* requirement), and is
restated for the code-review agent twice in `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` — the
Phase 1 `Filter (two parts, applied in this order)` bullet and the Phase 2 "same two-part Filter"
sentence.

Slice `0053_01_no-manual-tasks-authoring` bans manual-QA / manual-test checkboxes from a change's
`tasks.md` and establishes the `tasks-authoring` capability that enumerates the banned shapes. A
review finding against that ban necessarily *quotes* the offending task text — "task 4 reads
`- [ ] Manually verify the receiver comes up`" — so its text is saturated with (c1)'s first
vocabulary. (c1)'s only existing carve-out ("a finding that names a concrete code or artifact defect
**AND** additionally mentions a missing test stays in scope") is scoped to the *tests-required*
vocabulary and to findings that *additionally* mention a test; it does not clearly reach this case,
where the manual-check phrase is the finding's **subject**, not its remedy.

The gap is therefore a boundary defect in an already-shipped filter: (c1) has always meant to key on
what a finding asks *you* to do, but its text can be read as keying on which words appear in it. This
slice states the intended reading explicitly so the epic's rule becomes enforceable.

## Goals

- A reviewer applying (c1) to a finding whose subject is a banned manual-task line in the change's
  `tasks.md`, and whose remedy is replacing that task (or relocating its intent per `tasks-authoring`,
  never bare deletion), does not drop it at (c1): it flows on to the severity
  partition (c2) and, if in scope there, is confirmed, fixed, and counted toward convergence like any
  other artifact defect. Surviving (c1) is not an exemption from (c2) — a carved-out finding ranked
  below `MIN_SEVERITY` still lands in the below-threshold bucket.
- A reviewer applying (c1) to a pure "verify this by hand" suggestion with no defect pointer still
  drops it, and to a pure "add a regression test" suggestion with no defect pointer still drops it —
  identical behavior to today.
- The carve-out's test is stated identically wherever the filter is restated: the skill's (c1), the
  `review-loop` spec, and `agents/ptp-review.md` (Phase 1 explicitly, Phase 2 by reference).
- The banned task shapes are referenced from the `tasks-authoring` capability rather than re-listed,
  so this slice and `0053_01` cannot drift on the enumeration.

## Non-goals

- **Does not author the ban.** The rule that `tasks.md` must contain no manual-QA / manual-test tasks,
  and the enumeration of banned shapes, belong to `0053_01_no-manual-tasks-authoring`.
- **Does not make any reviewer emit the finding.** Teaching the plan-review rubric to detect a banned
  task line is `0053_03_plan-review-manual-task-rubric`. This slice is correct with zero emitters.
- **Does not widen or narrow the drop for any other finding shape.** The two vocabularies, the
  ordering of (c1) before (c2), the below-threshold bucket, carry-over, the stable-key schema, and the
  fix-pass rules are untouched.
- **Does not edit the per-command one-line restatements.** Nine `commands/*.md` files carry a
  one-line "do not count findings whose only suggested remediation is a manual check or a missing test
  against convergence" summary (`review-loop`, `review-full`, `review-plan-loop`, `review-plan-full`,
  `review-brainstorm-full`, `review-prd-full`, `codex-review-loop`, `codex-review-plan-loop`,
  `codex-review-prd-loop`). Each remains true under the carve-out — a banned-manual-task finding's
  remediation is an artifact edit, not a manual check — so none is touched.
- **Does not introduce a per-`kind` branch in (c1).** The carve-out is stated once in the shared step
  and applies to all four kinds.

## Alternatives considered

**A. Subject-vs-remedy carve-out written into (c1), the spec, and both agent restatements
(chosen).** Risk low — narrowing a drop can only *keep* findings, and a wrongly-kept finding is
caught downstream by the Confirm step, which reads the cited location before any edit. Effort low —
three prose files plus one spec delta. Reversibility high — deleting the added paragraphs restores
today's text verbatim. Blast radius is one shared step read by every `/ptp:*-loop` and both `-full`
orchestrators, but contained because the change is purely subtractive on the drop set.

**B. Do nothing; rely on the existing "defect + missing test" sentence.** Zero effort and zero drift
risk, but the sentence does not actually reach the case: it is scoped to the tests-required
vocabulary and to findings that *additionally* mention a test, whereas the banned-manual-task finding
is a manual-check-vocabulary finding whose manual-check phrase is quoted evidence. Rejected because a
rule the epic introduces must be enforceable by construction, not by a favorable reading.

**C. Key the drop on location: (c1) never applies to any finding whose cited location is `tasks.md`.**
Simplest possible predicate — a single path test, no judgment. Rejected as over-broad: a legitimate
"add a task that writes a regression test" suggestion against `tasks.md` is exactly the pure
test-suggestion (c1) exists to drop, and it would start blocking convergence. It would also change
behavior for artifact reviews unrelated to epic 0053. It buys mechanical simplicity by breaking the
filter's stated purpose.

## Design

**The predicate.** Two conjunctive conditions, both required:

1. The finding's **subject** is a task line inside the change's own `tasks.md` — the banned shape is
   *what the finding is about*, quoted as evidence.
2. The finding's **remedy** is a concrete edit to that same file: replace the offending task with one
   the implementing agent can perform or, where no automated equivalent exists, relocate its intent
   per the `tasks-authoring` capability's substitute-then-relocate rule. Never bare deletion —
   `tasks-authoring` forbids silently dropping the verification intent.

When both hold, (c1) does not drop the finding; it flows on to (c2) and the rest of the loop
unchanged. When either fails — most importantly, when the finding merely *asks a human to go check
something* — today's drop applies verbatim.

**The framing.** The carve-out is stated as a subject-vs-remedy test, not as an exception list: (c1)
drops a finding for what it asks *you* to do, never for which words appear in it. That framing is a
correct statement of the filter's pre-existing intent, which is why it can be added without
renegotiating any other finding shape.

**Edit sites.**

- `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` — a paragraph appended inside `#### (c1)
  Manual-check / tests-required drop`, after the existing "defect + missing test" sentence and before
  the "Filtered findings do NOT count against convergence" line. The step letter, the sub-numbering,
  and the two vocabularies are untouched, preserving every in-skill cross-reference to `(c1)`/`(c2)`.
- `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md` — an ADDED requirement (via this
  change's delta at `specs/review-loop/spec.md`). It also reconciles itself with the standing
  "the manual-check / tests-required filter … SHALL otherwise be unchanged" clause inside the
  `review.minSeverity` requirement by naming that clause as scoped to *that* requirement's own change,
  so the two requirements read as sequenced amendments rather than as a contradiction.
- `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` — Phase 1's `Manual-check drop` sub-bullet states the
  carve-out; Phase 2's `Apply the **same two-part Filter**` sentence names the carve-out and carries
  it **by reference** to Phase 1 rather than re-enumerating it, which is the anti-drift wiring.

**Non-obvious wiring.** The carve-out sits in (c1), which runs *before* the severity partition (c2).
A kept banned-manual-task finding is therefore still subject to the `MIN_SEVERITY` partition like any
other finding — this slice does not exempt it from the below-threshold bucket, and must not be read
as doing so.

## Risks & edge cases

- **Over-broad reading.** A reviewer might stretch "subject is a manual task line" to any finding that
  quotes a manual-sounding phrase. Mitigated by the two *conjunctive* conditions: the subject must be
  a line inside the change's own `tasks.md` **and** the remedy must be an edit to that file. A finding
  that quotes manual language while asking a human to perform a check fails condition 2.
- **Boundary: a finding that both reports a banned task line and asks for a manual check.** The remedy
  half that is an artifact edit is fixable, so the finding stays — the same disposition the existing
  "defect + missing test" carve-out already gives to mixed findings. No new rule needed.
- **Boundary: a "make this task automated" suggestion against a task that is *not* a banned shape.**
  Condition 1 fails (the subject is not a banned manual-task line), so today's behavior is unchanged:
  if the remedy is a concrete edit it was never in (c1)'s scope anyway; if it is a bare "verify this
  by hand" it is still dropped.
- **Vocabulary drift with `0053_01`.** Mitigated by referencing the `tasks-authoring` capability for
  the banned shapes instead of copying its enumeration into (c1).
- **Restatement drift between the two agent phases.** Mitigated by making Phase 2 carry the carve-out
  by reference to Phase 1.
- **Unhappy path — the carve-out keeps a finding that is not a real defect.** Contained: a kept
  finding is not auto-fixed. It passes through carry-over and Confirm, where the reviewer reads the
  cited location; a wrong keep is REJECTED there and never edits anything.
- **Ordering dependency on `0053_01`.** If `0053_01` has not landed, the carve-out references a
  capability whose spec does not yet exist. Contained: the carve-out is written so the *structural*
  test (subject-vs-remedy, inside `tasks.md`) stands on its own, and the `tasks-authoring` pointer
  only supplies the banned-shape enumeration. The declared dependency keeps the intended order.

## Impact

- **Spec capabilities:** `review-loop` (`openspec/specs/review-loop/spec.md`) — one ADDED requirement.
  References the `tasks-authoring` capability introduced by `0053_01_no-manual-tasks-authoring`
  without modifying it.
- **Backwards compatibility:** N/A — pre-production plugin. The change is purely subtractive on the
  drop set: every finding dropped today that is not a banned-manual-task-in-`tasks.md` finding is
  still dropped, and every finding kept today is still kept.
- **Telemetry:** none. No new write points, no ledger or span fields.
- **Docs:** none beyond the three files above; the `commands/*.md` one-line summaries stay true.
- **Migration:** none. Prose-contract change only; no state, no persisted format.

## Success criteria

- `skills/ptp-review-loop/SKILL.md` step (c1) contains the carve-out with both conjunctive conditions
  and the subject-vs-remedy framing, and its two vocabulary lists plus the "defect + missing test"
  sentence are byte-identical to before.
- `openspec/changes/0053_02_manual-finding-filter-carveout/specs/review-loop/spec.md` carries an ADDED
  requirement stating the carve-out, with scenarios covering the carve-out firing, a pure manual
  suggestion still dropped, and a pure test suggestion still dropped.
- `agents/ptp-review.md` Phase 1's `Manual-check drop` sub-bullet states the carve-out, and Phase 2's
  "same two-part Filter" sentence names it and carries it by reference.
- No two of the three sites state a different test for the carve-out.
- `npx -y openspec validate 0053_02_manual-finding-filter-carveout --strict` exits 0.
- This slice edits no file outside those three (plus this change folder). A shared epic branch may
  legitimately carry a sibling slice's edits to other paths; those are not this slice's edits and are
  neither reverted nor counted against this criterion.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0053_02_manual-finding-filter-carveout\brainstorm.md`
- Filter under amendment: `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (step (c1))
- Restatements: `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` (Phase 1 Filter; Phase 2 "same two-part Filter")
- Spec under amendment: `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md`

Part of splitting `tasks.md must never contain manual QA / manual test tasks` into slices
`0053_01_no-manual-tasks-authoring`, `0053_02_manual-finding-filter-carveout`,
`0053_03_plan-review-manual-task-rubric`. This slice depends on `0053_01_no-manual-tasks-authoring`.
