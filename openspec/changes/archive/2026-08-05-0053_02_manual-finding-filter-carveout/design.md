# Design — 0053_02_manual-finding-filter-carveout

## The shape of the defect

Step **(c1)** of the shared review loop is a *drop* filter. Its stated test is about the finding's
**suggested fix**:

> Before the convergence check, drop any finding whose suggested fix consists **only** of: …

but its enumerated triggers are *phrases* (`manually verify`, `needs manual QA`, `manual check
required`, `verify by hand`, …). A reviewer under time pressure reads phrases, not intent. That is
tolerable while no legitimate finding *quotes* those phrases — which was true until epic 0053, whose
whole point is a rule violated by task lines that read exactly like them.

So the defect is not "(c1) is wrong"; it is "(c1)'s text under-specifies a boundary that was
previously unreachable." The fix is to state the boundary, not to restructure the filter.

## Component interactions

```
review pass (b)
      │  findings
      ▼
   (c1) manual-check / tests-required drop     ← amended here
      │  survivors
      ▼
   (c2) severity partition vs MIN_SEVERITY     ← untouched
      │  in-scope
      ▼
   (d) carry-over → (e) confirm → (f) exit check → (g) fix → (h) report
```

Three consumers restate (c1) and must not drift from it:

| Site | Role | Change |
| --- | --- | --- |
| `skills/ptp-review-loop/SKILL.md` → `#### (c1)` | authoritative rule | carve-out paragraph added |
| `openspec/specs/review-loop/spec.md` | durable obligation | ADDED requirement (via this change's delta) |
| `agents/ptp-review.md` → Phase 1 `Filter` part 1 | agent-facing restatement | carve-out stated |
| `agents/ptp-review.md` → Phase 2 `same two-part Filter` | agent-facing restatement | carve-out **by reference** |

The Phase 2 asymmetry is deliberate: Phase 2 already says "the **same** two-part Filter", so naming
the carve-out and pointing back at Phase 1 keeps a single statement of the test inside that file. Two
full copies in one file is exactly how the two phases would drift on a later edit.

## The predicate, stated once

A finding survives (c1) — is *not* dropped — when **both**:

1. its **subject** is a task line inside the change's own `tasks.md` that the `tasks-authoring`
   capability bans (the offending text is quoted as evidence); **and**
2. its **remedy** is a concrete edit to that same file — replace the task with one the implementing
   agent can perform or, absent an automated equivalent, relocate its intent per `tasks-authoring`'s
   substitute-then-relocate rule. Not bare deletion: `0053_01` requires the verification intent to
   survive, so naming deletion here would put this slice in direct conflict with it.

Otherwise the pre-existing drop applies unchanged.

The generalizing sentence that makes this memorable, and that is what actually gets added to all three
sites: **(c1) drops a finding for what it asks *you* to do, never for which words appear in it.**

### Why conjunctive, not disjunctive

Condition 1 alone would let through any finding that merely mentions a task line — including "add a
task that writes a regression test", which is a pure test suggestion (c1) exists to drop. Condition 2
alone would be vacuous, since a finding proposing any artifact edit was never in (c1)'s scope to begin
with. The conjunction is what makes the carve-out both non-empty and narrow.

## Tradeoff: reference vs. restate the banned shapes

The banned task shapes (the enumeration of what counts as a manual-QA / manual-test task) are owned by
`0053_01_no-manual-tasks-authoring`'s `tasks-authoring` capability.

- **Restating them in (c1)** would make the carve-out self-contained and readable in one place — but
  creates a second enumeration that must be kept in sync with `0053_01` forever, in a repo whose
  entire skill architecture is built on single-sourcing prose contracts.
- **Referencing them** costs the reader one hop but makes drift structurally impossible.

Referencing wins, consistent with how every other ptp skill delegates (`ptp-branch-guard` owns branch
safety, `ptp-codex-mode` owns the reviewer gate, and so on). The *structural* half of the predicate —
"inside the change's `tasks.md`", "remedy is an edit to that file" — is stated locally, so (c1) still
carries a usable test even for a reader who does not follow the hop.

## Tradeoff: ADDED requirement vs. MODIFIED of the `review.minSeverity` requirement

`openspec/specs/review-loop/spec.md` already contains, inside the `Review-loop convergence threshold
resolved from review.minSeverity` requirement, the clause:

> The iteration cap, the rejection carry-over mechanism, the stable-key schema, the manual-check /
> tests-required filter, the per-kind dispatch, the fix-pass rules, and the verification step SHALL
> otherwise be unchanged.

Read out of context that clause looks like it forbids the amendment. Two ways to resolve:

- **MODIFIED delta** rewriting that requirement so the clause reads as scoped. Most explicit, but
  OpenSpec's MODIFIED form requires reproducing the entire requirement *including all its scenarios* —
  roughly 120 lines here — purely to adjust one clause. That is a large re-transcription surface for
  no behavioral gain, and every re-transcription is a chance to corrupt an unrelated scenario.
- **ADDED requirement that names the clause and scopes it** — states that the "otherwise unchanged"
  clause is scoped to the `review.minSeverity` change itself (it means *that* change alters nothing
  else), and that this requirement is a later, deliberate amendment to the filter's boundary.

The second is chosen: same clarity for a reader arriving at either requirement, a fraction of the
edit surface. Recorded here because a reviewer who sees only the delta may otherwise ask for the
MODIFIED form.

## Ordering with the severity partition

The carve-out lives in (c1), which runs strictly before (c2). A kept banned-manual-task finding is
therefore **still** partitioned against `MIN_SEVERITY` like any other finding, and can legitimately
land in the below-threshold bucket at a raised floor. The carve-out grants survival of the *drop*, not
exemption from the *partition*. The spec delta says so explicitly, because "not dropped" is easy to
over-read as "always blocks convergence".

## Kind-agnosticism

(c1) is shared by `kind ∈ {code, artifact, brainstorm, prd}` and has never branched per kind. The
finding this carve-out protects will in practice be emitted by the **artifact** review (which reads
`tasks.md`), but writing a per-kind branch would (a) add the loop's first kind-conditional filter rule
and (b) leave the `code` reviewer free to drop the finding if it ever notices the same violation. The
carve-out is therefore stated once, kind-agnostically. `agents/ptp-review.md` is the `code`-kind
agent and still receives the restatement for exactly that reason.

## Rollback

Purely additive prose. Rollback is deleting the added paragraph from (c1), the added sub-bullet text
and Phase 2 clause from `agents/ptp-review.md`, and the change folder. No state, no persisted format,
no migration. The `review-loop` spec returns to its prior text on `git revert` of the archive commit.

## Verification approach

The repo ships prose contracts, not executable review code, so verification is textual and
mechanical: `npx -y openspec validate <id> --strict` for the delta, plus targeted greps asserting
(i) the carve-out is present at each of the three sites, (ii) the two vocabulary lists and the
"defect + missing test" sentence in (c1) are unchanged, and (iii) a positive check that this slice's
own two edited paths appear in `git status --porcelain`. That third check is deliberately *not* an
assertion that nothing else in the working tree is modified: sibling slices `0053_01` and `0053_03`
share this feature branch and legitimately modify other paths, so their hunks are not this slice's
edits and are neither judged nor reverted. Every one of those checks is runnable by the implementing
agent with no human in the loop — which is itself the standard epic 0053 is imposing.
