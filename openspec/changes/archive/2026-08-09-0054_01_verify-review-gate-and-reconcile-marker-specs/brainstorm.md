# Brainstorm — 0054_01 verify review gate and reconcile marker specs

*Autonomous brainstorm run inline from `/ptp:plan` (no clarifying questions asked; assumptions
documented below).*

## Context

The parent epic — *"Fix: `/ptp:backlog-continue` re-runs code review that `/ptp:full` already
completed"* — was split into five slices. This is the foundational one, and it was framed as
**Problem 1: is a slice ever marked processed without its code review converging?**

The framing matters. Problem 1 was written as a suspected *bug*. Before proposing any repair, this
slice was required to go read the actual chain. It did. The suspicion is **not** borne out: the gate
exists and holds end to end. What the reading *did* turn up is two live-spec contradictions sitting
directly under the later slices, which are real and which this slice repairs.

## What was verified (evidence)

### 1. The per-slice review-convergence gate exists — `workflows/ptp-full-apply.js`

The story loop's tail (lines 289–313) is unambiguous:

```js
if (escalationHalt) { halted = { id: s.id, reason: escalationHalt }; break }

if (!finalReview || finalReview.terminalState !== 'BOTH_PHASES_DONE') {
  halted = { id: s.id, reason: `review did not converge (terminalState=${finalReview ? finalReview.terminalState : 'null'})` }
  break
}
```

Three properties fall out of that shape, all of them load-bearing:

- The gate reads `finalReview`, which is the **escalated** run's result when an escalation happened
  (`finalReview = escReview`, line 277) and the first run's otherwise. The pre-escalation result is
  retained only for reporting (`storyRecord.reviewEscalatedFrom`). So an escalation cannot smuggle a
  green verdict past the gate on the strength of the superseded run.
- A **null / absent** review result fails the gate (`!finalReview`), so a review that returned
  nothing is not silently green.
- `FIX_TARGET_ESCALATION` never reaches the gate as a value at all — the unhonorable-escalation halt
  at line 304 consumes it *before* the gate, which is why the gate's literal comparison against
  `BOTH_PHASES_DONE` stays exhaustive.
- Both failures `break` the loop, so no *later* story is applied on top of an unreviewed one.

### 2. `/ptp:full` Phase B has no bypass — `skills/ptp-full/SKILL.md`

Phase B is entered only on full plan convergence and consists, in its entirety, of a cache-heal step
and one workflow launch:

```
Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })
```

Step 3 of that section names the apply-convergence gate explicitly and attributes it to the workflow
("the workflow stops the loop"), i.e. Phase B does not implement a second, weaker gate of its own —
it inherits the one above. There is no alternative apply path in the skill, and the hard rules
restate that code is applied only in Phase B.

### 3. `in-review` requires *every* slice processed — `skills/ptp-backlog-run/SKILL.md`

- The slice-to-epic collapse is stated as **all-or-nothing, deliberately**, with the rationale spelled
  out: a slice in `applied (review pending)` means code was applied but its review did not converge,
  and calling that epic-level success "would let the runner start the *next* epic on top of unreviewed
  code — the exact hazard `ptp-full-apply` halts on."
- WRITE 2 has exactly two branches: **converged** → `status: in-review`; **not converged** →
  `status: blocked` + halt.
- `processed` is defined as "the epic's `/ptp:full` converged end to end", entry status `in-review`.
- The runner writes `done` nowhere; `in-review` is WRITE 2's commit stage, so a partial write cannot
  produce it.

**Conclusion on Problem 1: the chain holds.** `BOTH_PHASES_DONE` per slice → no halt → every slice
`processed` → epic `in-review`. There is no path that marks a slice processed without its review
converging. The finding is *verification*, not repair.

## What the verification exposed (the two real defects)

### Defect A — `review-severity` still says the code marker is never written

`openspec/specs/review-severity/spec.md:48-49`, inside the requirement *"Workflow review agent applies
the review.minSeverity threshold"*, ends its list-of-things-that-are-unchanged with:

> `kind = code` SHALL continue to write **no** review-convergence marker.

That was true when `0040_03` was archived. It is false now. `openspec/specs/review-loop/spec.md`
says the opposite in four places:

- `:165` — `kind = code` → `reviews/code.json`;
- `:203-206` — "The `ptp-review` workflow agent SHALL reach the same end state — no per-phase marker,
  **exactly one combined write at its terminal point**";
- `:263-266` — the *Code kind writes a code marker* scenario;
- `:940+` — the whole *code review-convergence marker carries a content fingerprint* requirement.

And the implementation already follows `review-loop`: `agents/ptp-review.md` carries a
`## Review-convergence marker` section (line 226+) that performs the `reviews/code.json` write.

So the two live specs contradict each other, the shipped agent implements one of them, and the stale
one is the *other*. Two capabilities cannot both be normative on the same fact.

**Which one is wrong is not a judgment call**: `review-severity`'s sentence describes a
should-be-unchanged property of a *pre-existing* agent, written before the marker existed;
`review-loop` is the capability that *owns* the marker. The stale sentence loses.

### Defect B — the marker-directory exclusion is stated against one digest, not three

`skills/ptp-review-loop/SKILL.md` (§ *Code-marker fingerprint*, *Exclusions*, lines 419–451) carries
an explicitly self-flagged, unlanded amendment. It states that the `reviews/` exclusion "is **not**
confined to `contractDigest` — it holds for **every** input", gives the two fatal reasons, and then
says in as many words:

> **The capability text should be amended to carry this exclusion on all three digests**; until it
> is, **this section is the operative algorithm**.

The capability text (`review-loop/spec.md:986-987`) indeed says only:

> The `reviews/` subfolder SHALL be excluded from the **contract set**, so a marker is never an input
> to its own digest.

with `trackedDigest` / `untrackedDigest` defined as the plain `git diff <mergeBase>` and the full
`git ls-files --others --exclude-standard` list — i.e. read narrowly, both *include* marker files.

The two fatal consequences, both already reasoned out in the skill and both real:

1. **Self-invalidation.** The marker write lands *after* the fingerprint is computed and *inside* the
   inputs it just hashed. No marker could ever match itself, so no skip could ever be authorized —
   the feature is unimplementable wherever `openspec/` is tracked.
2. **Sibling invalidation.** A multi-story `/ptp:full-apply` writes one marker per story; each write
   would invalidate every other change's marker for a write that changed no reviewed content.

In *this* repo `openspec/` is gitignored, so the two git-derived digests are blind to the folder and
the defect is latent. That is exactly why it must be fixed by spec rather than left to be discovered:
it is invisible here and fatal elsewhere.

## Assumptions (autonomous mode)

1. **The narrowing refinement is correct and should be landed as written**, not re-litigated. It
   removes marker files and only marker files from view; no reviewed content escapes either digest,
   so the skip predicate is never weakened. The skill already argues this; the slice transcribes it.
2. **The exclusion is repo-wide over `openspec/changes/*/reviews/`**, not scoped to the change's own
   marker — required by the sibling-invalidation reason.
3. **`review-severity` keeps ownership of severity and gives up ownership of marker-writing.** The
   repair deletes the stale sentence and replaces it with a citation of `review-loop`, rather than
   restating `review-loop`'s rule in a second place (which would just re-create the drift later).
4. **The gate finding is recorded as spec scenarios, not as code.** No behavior changes in
   `workflows/ptp-full-apply.js`. Assumption: a regression lock in spec form is what "lock that chain"
   means, since the code is already correct.
5. **Out of scope, deferred to the named later slices**: the `reviews/code.json` → stage-file rename
   (0054_02), any change to what the fingerprint hashes (0054_03), apply/archive stage records
   (0054_04), and `in-review` prose semantics (0054_05).

## Options considered

### Option 1 — Verification-plus-repair (chosen)

Record the verified gate chain as explicit scenarios in `full-apply-review-target` and `backlog-run`,
and fix the two contradictions in `review-severity` and `review-loop`. No source behavior change; the
only non-spec edit is deleting the now-landed hedge paragraph from `skills/ptp-review-loop/SKILL.md`.

- **Risk:** very low. Spec-delta-only plus one documentation edit.
- **Effort:** low-to-moderate — the two MODIFIED requirements are long and must be reproduced whole.
- **Reversibility:** total.
- **Blast radius:** none at runtime; large in *authority* terms, since it settles which capability
  governs the code marker before four later slices build on it.

### Option 2 — Verification only; file the contradictions as follow-ups

Write the gate scenarios, leave both contradictions in place, open them as separate backlog items.

- **Rejected.** Both contradictions sit directly under later slices in this same epic. 0054_02
  renames the marker files and 0054_03 re-scopes the fingerprint — each would be planned against a
  spec pair that disagrees about whether the marker exists at all and about which digests exclude it.
  The cost of deferring is paid immediately and by the very next slice. This is precisely the
  cross-slice-contradiction failure mode already recorded from an earlier parallel-planning run.

### Option 3 — Treat Problem 1 as a real bug and harden the gate anyway

Add defensive checks (e.g. an explicit green-state allowlist, a re-read of the marker at the gate).

- **Rejected.** The evidence says the gate is correct, and its current form is *deliberately* narrow:
  the escalation halt is consumed before the gate specifically so the gate's literal comparison stays
  exhaustive (the code says so in a comment). Adding a second mechanism against a non-existent bug
  would create two places to keep in sync and could reintroduce the very ambiguity the current shape
  avoids. Writing tests/scenarios against correct code is the right response to "verify"; rewriting
  correct code is not.

## Design

Four spec deltas and one doc edit.

**ADDED — `full-apply-review-target`:** one requirement, *the per-slice review-convergence gate is
exhaustive and reads the final review*, with scenarios pinning: `BOTH_PHASES_DONE` is the sole green
value; a null/absent result halts; the escalated run's result is the gate's input; the halt breaks the
loop so no later story applies; `/ptp:full` Phase B reaches the gate through the workflow with no
bypass.

**ADDED — `backlog-run`:** one requirement asserting the end-to-end chain — that the epic-level
`in-review` write is downstream of every slice's `BOTH_PHASES_DONE`, citing (never restating) the
existing all-or-nothing collapse and WRITE 2 branches.

**MODIFIED — `review-severity`:** the stale sentence is replaced by a citation of `review-loop`, plus
a scenario asserting that this capability's shipped text contains no claim about whether the code
marker is written.

**MODIFIED — `review-loop`:** the fingerprint requirement's exclusion paragraph is widened from the
contract set to all three digests, with the two fatal reasons and the tracked/untracked mechanics
stated normatively, plus scenarios for self-invalidation and sibling invalidation.

**Doc — `skills/ptp-review-loop/SKILL.md`:** the "*should be amended … until it is, this section is
the operative algorithm*" hedge becomes a plain statement that the capability carries the exclusion.
The algorithm text itself does not change — only its status changes from divergence to agreement.

## Risks & edge cases

- **Reproducing a long MODIFIED requirement risks dropping a scenario.** Mitigated by a task that
  diffs scenario headings between the delta and the live spec before validating.
- **`review-loop`'s requirement is also the surface 0054_03 will re-scope.** This slice deliberately
  changes only *which digests exclude markers*, not *what the digests cover* — so 0054_03 rebases on a
  consistent pair rather than colliding.
- **The exclusion cannot be exercised in this repo** (`openspec/` is gitignored). It is verifiable by
  spec-text assertion only; a runtime test would be vacuous here. Recorded honestly rather than
  faked.

## Success criteria

- `openspec validate 0054_01_... --strict` passes.
- No live spec asserts both that the code marker is written and that it is not.
- `skills/ptp-review-loop/SKILL.md` no longer describes its exclusion as an unlanded divergence.
- The gate chain is asserted by scenario in two capabilities, so a future edit that weakens it fails
  review rather than passing silently.
