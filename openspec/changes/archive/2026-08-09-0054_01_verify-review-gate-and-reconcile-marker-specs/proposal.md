# 0054_01 — Verify the review gate and reconcile the marker specs

## Why

Problem 1 of the parent epic asked whether a slice can be marked processed without its code review
converging. Reading the actual chain says **no** — the gate exists and holds end to end — but the same
reading turned up two live-spec contradictions about the code review-convergence marker that sit
directly under the four later slices of this epic. This slice records the verified chain as spec
scenarios so it cannot silently regress, and repairs the two contradictions before anything is built
on top of them.

## What Changes

- Record, as spec scenarios in `full-apply-review-target`, that `workflows/ptp-full-apply.js`'s
  per-slice gate treats `BOTH_PHASES_DONE` as the **only** green value, reads the **escalated** run's
  result when a story escalated, halts on a null/absent result, and breaks the loop so no later story
  applies on top of an unreviewed one.
- Record, as a spec scenario in `backlog-run`, that the epic-level `in-review` write is downstream of
  every slice reaching `BOTH_PHASES_DONE` — the end-to-end chain, citing the existing all-or-nothing
  collapse rather than restating it.
- **BREAKING** (to the spec text, not to runtime behavior): remove `review-severity`'s stale
  normative sentence "`kind = code` SHALL continue to write no review-convergence marker", which
  contradicts `review-loop` and contradicts the shipped `agents/ptp-review.md`. `review-loop` becomes
  the single owner of that fact.
- Widen `review-loop`'s marker-directory exclusion from `contractDigest` alone to **all three**
  digests, landing the amendment `skills/ptp-review-loop/SKILL.md` has been carrying as an
  acknowledged-but-unlanded divergence.
- Update `skills/ptp-review-loop/SKILL.md` so its *Exclusions* section states agreement with the
  capability instead of describing itself as the operative algorithm pending an amendment.

## Context

`workflows/ptp-full-apply.js` runs one story at a time; its loop tail (lines 289–313) sets `halted`
and `break`s unless the story's review returns `terminalState === 'BOTH_PHASES_DONE'`. The value it
tests is `finalReview`, which is the **escalated** run's result where an escalation occurred (line
277) — the first run's result is retained for reporting only. `FIX_TARGET_ESCALATION` is consumed by
an earlier halt (line 304) precisely so the gate's literal comparison stays exhaustive.
`skills/ptp-full/SKILL.md` Phase B is three numbered steps: (1) read each slice's `effort.md` and
derive its apply model and review target, which spawns nothing and applies nothing; (2) the
`ptp-workflow-cache-heal` step followed by a single `Workflow({ name: 'ptp:ptp-full-apply', … })`
launch; and (3) the apply-convergence gate, which it names as that workflow's own. Step 2's launch is
the only step that executes an apply — there is no second apply path and no weaker gate. `skills/ptp-backlog-run/SKILL.md`
defines the slice-to-epic collapse as all-or-nothing and gives WRITE 2 exactly two branches: converged
→ `status: in-review`, not converged → `status: blocked` + halt. The chain therefore holds, and
Problem 1's suspicion of a gap is not borne out.

The same reading exposed two contradictions. First,
`openspec/specs/review-severity/spec.md:48-49` still states normatively that `kind = code` writes no
review-convergence marker — true when `0040_03` archived, false since `0052`. `openspec/specs/review-loop/spec.md`
says the opposite at `:165`, `:203-206`, `:263-266`, and throughout the requirement at `:940+`, and
the shipped `agents/ptp-review.md` (its `## Review-convergence marker` section, line 226+) implements
`review-loop`'s version. Second, `skills/ptp-review-loop/SKILL.md` (§ *Code-marker fingerprint*,
*Exclusions*, lines 419–451) states that the `reviews/` exclusion holds for every fingerprint input,
explicitly flags this as a narrowing refinement of the capability, and says the capability text
"should be amended to carry this exclusion on all three digests" — an amendment never landed.
`openspec/specs/review-loop/spec.md:986-987` still states the exclusion against the contract set only,
under which the marker is unimplementable wherever `openspec/` is tracked.

## Goals

- A reader of the live specs can determine, from `full-apply-review-target` and `backlog-run` alone,
  that no path marks a slice processed without its review converging — including the escalation and
  null-result edges.
- Exactly one capability (`review-loop`) states whether a `kind = code` marker is written; no live
  spec contradicts it.
- `review-loop` normatively excludes every `openspec/changes/*/reviews/` path from all three digests,
  so a marker can match itself and a sibling marker cannot invalidate it, in a repository where
  `openspec/` is tracked as well as in one where it is ignored.
- `skills/ptp-review-loop/SKILL.md` describes no unlanded divergence from its own capability.

## Non-goals

- No rename of `reviews/code.json` or any marker path — that is `0054_02`.
- No change to **what** the fingerprint hashes (its scope, the contract set membership, the
  repo-wide-ness of the tracked/untracked digests) — that is `0054_03`. This slice changes only
  *which paths are excluded from which digests*.
- No apply/archive stage records — that is `0054_04`.
- No change to `in-review` board-status prose or semantics — that is `0054_05`.
- No change to `workflows/ptp-full-apply.js`, `skills/ptp-full/SKILL.md`, or
  `skills/ptp-backlog-run/SKILL.md` behavior. The gate is correct; this slice documents it.
- No new `/ptp:status` column, no schema version bump, no migration.

## Alternatives considered

**A. Verification only; file both contradictions as separate follow-ups.** Lower blast radius for
this slice, and it keeps the slice honest to its "verify" framing. Rejected: both contradictions sit
directly under later slices of this same epic — `0054_02` renames the marker files and `0054_03`
re-scopes the fingerprint, and each would be planned against a spec pair that disagrees about whether
the marker exists at all and about which digests exclude it. The deferral cost is paid immediately, by
the very next slice, and this is the exact cross-slice-contradiction failure mode already recorded
from an earlier parallel-planning run. Reversibility is equal either way; effort is lower now than
after two slices have built on the inconsistency.

**B. Treat Problem 1 as a real bug and harden the gate defensively** (an explicit green-state
allowlist, or re-reading the marker at the gate). Rejected on evidence: the gate is correct, and its
narrowness is deliberate — `FIX_TARGET_ESCALATION` is consumed *before* the gate specifically so the
literal comparison stays exhaustive, which the code states in a comment. Adding a second mechanism
against a non-existent bug creates two places to keep in sync, raises the risk of the two disagreeing,
and would have to be re-reconciled by `0054_04` when stage records land. Risk of the change exceeds
the risk it removes.

**C. Resolve the marker contradiction the other way** — make `review-severity` win and delete the
marker write. Rejected: `review-loop` owns the marker capability, `0052` shipped it deliberately, and
`agents/ptp-review.md` already implements it. Choosing the stale sentence would delete shipped,
reviewed behavior that three later slices depend on.

## Design

Four spec deltas and one documentation edit; no source behavior change.

**`full-apply-review-target` — ADDED requirement.** The capability already owns the review agent's
model/effort resolution and the escalation path, including the scenario *"The escalation state is
never gate-success"*. It does not yet state the gate's exhaustiveness as a whole. The added
requirement states four properties as one: `BOTH_PHASES_DONE` is the sole green value; the gate reads
`finalReview` (escalated where escalation occurred, retaining the first run for reporting only); a
null or absent result is a halt, not a pass; and the halt `break`s the story loop. It also pins that
`/ptp:full` Phase B reaches this gate through the `ptp:ptp-full-apply` workflow launch with no bypass.

**`backlog-run` — ADDED requirement.** The capability already has *"A converged epic lands on
`in-review` and the runner writes `done` nowhere"* (`:1151`), which covers the WRITE 2 branches. The
added requirement covers the *chain* one level up: `in-review` is reachable only via the converged
branch, whose input is `ptp-full-apply` having placed every slice in `processed`, whose per-slice
precondition is `BOTH_PHASES_DONE`. It cites the existing collapse rule and transition scope rather
than restating them, so the two requirements cannot drift.

**`review-severity` — MODIFIED requirement** *Workflow review agent applies the review.minSeverity
threshold*. The trailing sentence at `:48-49` is replaced by a citation: the agent's marker behavior
is whatever `review-loop` defines, and this capability asserts nothing about it. A new scenario
asserts over the shipped spec text that no such claim remains, so a future edit that reintroduces it
fails review. Everything else in the requirement — the resolution algorithm, the ordering, the
fail-safe, the two-phase rules, the seven existing scenarios — is reproduced verbatim.

**`review-loop` — MODIFIED requirement** *The code review-convergence marker carries a content
fingerprint*. The single sentence excluding `reviews/` from the contract set is replaced by a
paragraph excluding every `openspec/changes/*/reviews/` path from all three digests, naming the
mechanism for each (a path exclusion on the `git diff <merge base>`, and dropping the same paths from
the `git ls-files --others --exclude-standard` list) and the two fatal reasons (self-invalidation and
sibling invalidation). Three scenarios are added. The digests' definitions, the domain tag, the
ordering rule, the failure rule, and the eight existing scenarios are reproduced verbatim.

**`skills/ptp-review-loop/SKILL.md`.** The *Exclusions* bullet's second paragraph currently reads as a
divergence notice ("**The capability text should be amended…**; until it is, **this section is the
operative algorithm**"). It becomes a statement that the capability carries the exclusion on all three
digests and that this section restates the mechanism. The algorithm is byte-identical in effect — only
its status changes.

## Risks & edge cases

- **A long MODIFIED requirement can lose a scenario in transcription.** OpenSpec deltas require the
  complete new requirement text, and the two modified requirements carry seven and eight existing
  scenarios respectively (`review-severity` seven, `review-loop` eight). Mitigated
  by an explicit two-level task per delta: a `#### Scenario:` heading-list superset check, **and** a
  body-level diff of the whole requirement block against the live one that admits only the intended
  edits. The heading check alone is insufficient — it cannot see a dropped normative paragraph or an
  altered WHEN/THEN under a heading that survived — so the body diff is what actually substantiates
  "reproduced verbatim".
- **Overlap with `0054_03`.** That slice re-scopes the fingerprint. This slice deliberately touches
  only the exclusion list, not digest scope, so `0054_03` rebases on a self-consistent pair instead of
  colliding with an inconsistent one.
- **The exclusion is unexercisable in this repository.** `openspec/` is gitignored here, so the two
  git-derived digests are already blind to marker files and no runtime test can distinguish the old
  wording from the new. Verification is by spec-text assertion, recorded honestly rather than faked
  with a vacuous test.
- **Deleting a normative sentence could be read as removing a severity guarantee.** It is not: the
  removed sentence is about markers, not severity, and every severity rule in that requirement is
  reproduced unchanged.
- **Archive-time interaction.** Two MODIFIED requirements and two ADDED requirements across four
  capabilities; none is a REMOVED delta that empties a spec, so the known OpenSpec archive defect for
  emptied specs is not in play.

## Impact

- Affected spec capabilities: `openspec/specs/full-apply-review-target/spec.md` (ADDED),
  `openspec/specs/backlog-run/spec.md` (ADDED), `openspec/specs/review-severity/spec.md` (MODIFIED),
  `openspec/specs/review-loop/spec.md` (MODIFIED).
- Affected source: `skills/ptp-review-loop/SKILL.md` (documentation only). No `.js` file changes.
- Backwards compatibility: N/A — pre-production, and no runtime behavior changes. Existing
  `reviews/code.json` markers remain valid; no migration, no version bump.
- Telemetry: unaffected.
- Docs: the SKILL.md edit is the docs impact. `README.md` states nothing about digest exclusions and
  needs no change.

## Success criteria

- `npx -y openspec validate 0054_01_verify-review-gate-and-reconcile-marker-specs --strict` exits 0.
- Searching the change's spec deltas finds no remaining assertion that `kind = code` writes no
  review-convergence marker, and the live specs carry exactly one such assertion — the very sentence
  at `openspec/specs/review-severity/spec.md:48-49` that this change's MODIFIED delta removes. That
  live sentence persists **by design** until `openspec archive` syncs the delta; a MODIFIED delta does
  not edit the live spec at apply time, so its presence during apply is expected and is not a
  criterion failure. No *other* live capability asserts it.
- The `review-loop` delta's fingerprint requirement names `trackedDigest` and `untrackedDigest` in its
  exclusion paragraph, not `contractDigest` alone.
- `skills/ptp-review-loop/SKILL.md`'s `## Code-marker fingerprint` section contains no text describing
  the marker-directory exclusion as pending an amendment or as diverging from the capability. The
  unrelated divergence notice in `## Code-marker skip eligibility` (condition 6's role-resolution
  refinement) is out of scope and is deliberately left in place.
- Each MODIFIED requirement's `#### Scenario:` heading list is a superset of the live spec's for that
  requirement — nothing dropped.
- Non-checkbox note (relocated, no automated equivalent): the verified gate-chain findings recorded in
  this proposal's `## Context` were established by direct reading of `workflows/ptp-full-apply.js`,
  `skills/ptp-full/SKILL.md`, and `skills/ptp-backlog-run/SKILL.md` during planning. A reviewer who
  wants independent confirmation reads those three surfaces at the cited locations; no code change in
  this slice depends on that confirmation.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0054_01_verify-review-gate-and-reconcile-marker-specs\brainstorm.md`
- Verified source surfaces: `E:\git\AlmogMaayan\ptp\workflows\ptp-full-apply.js` (lines 250–315),
  `E:\git\AlmogMaayan\ptp\skills\ptp-full\SKILL.md` (Phase B),
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-run\SKILL.md` (WRITE 2, backlog-level buckets),
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-severity\spec.md` (lines 6–97),
  `E:\git\AlmogMaayan\ptp\openspec\specs\review-loop\spec.md` (lines 160–290, 940–1035),
  `E:\git\AlmogMaayan\ptp\skills\ptp-review-loop\SKILL.md` (lines 367–472),
  `E:\git\AlmogMaayan\ptp\agents\ptp-review.md` (line 226+).

Part of splitting "Fix: /ptp:backlog-continue re-runs code review that /ptp:full already completed" into slices 0054_01_verify-review-gate-and-reconcile-marker-specs, 0054_02_rename-review-markers-to-stages, 0054_03_scope-code-fingerprint-to-change-footprint, 0054_04_stages-record-apply-and-archive, 0054_05_clarify-in-review-semantics. This slice has no dependencies (foundational).
