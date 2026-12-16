# Design — 0057_04_compact-readers-and-review-rubrics

## The rubric, restated as two closed lists

`commands/review-plan.md` remains the single author of the artifact rubric. Its numbered checklist is
replaced by two closed lists.

**Blocking conditions — exhaustive.** A finding may block only when one of these holds:

1. `npx -y openspec validate <change-id> --strict` fails.
2. Scope/capability mapping is missing or contradictory — `proposal.md` does not name the
   capabilities the spec deltas touch, or names capabilities they do not touch.
3. A normative requirement (SHALL/MUST) has no `#### Scenario:`.
4. A requirement has no implementing task in `tasks.md`.
5. A task is not agent-executable, or is not verifiable by an automated check. This is the detection
   half of the `tasks-authoring` ban; the executor test, the narrow automated-test exception, the
   finding shape, and the fix contract stay authored where `manual-task-rubric` already puts them.
6. A non-obvious implementation decision or invariant is missing — apply could not proceed without
   asking a human to re-decide it.
7. Two artifacts disagree.
8. An artifact carries current and obsolete truth at the same time (an obsolete statement plus its
   correction is defective even when the later statement is right).

**Must not be required — closed list.** No reader may block, or raise a finding, on: a fixed number
of alternatives; boilerplate sections populated with "None"; rationale present in both `proposal.md`
and `design.md`; effort justification; `TLDR.md` presence or consistency; restated happy-path /
unhappy-path prose where the spec scenarios already express them.

## Why the severity vocabulary is untouched

`review-severity` keys eight reviewers on the Critical/High/Medium/Low labels and on the PASS/WARN/
FAIL thresholds; `manual-task-rubric` requires banned manual tasks to stay **High**. The block-list is
therefore expressed as a mapping onto the existing labels rather than a new vocabulary:

- **Critical** — `proposal.md` missing; condition 1; a spec delta contradicting the proposal's stated
  scope (the contradictory half of condition 2).
- **High** — conditions 2 (missing mapping), 3, 4, 5, 6, 7, 8.
- **Medium / Low** — everything else, including compactness-lint reports that map to no blocking
  condition. These never produce WARN or FAIL, exactly as today.

Consequently `PASS = no actionable Critical or High`, `WARN = actionable High`, `FAIL = actionable
Critical` are unchanged, and the whole `review-severity` threshold machinery (resolve-once, layer
reporting, below-threshold listing, demotion disclosure) continues to operate over it untouched.

## Ordering: lint first, then one structured model pass

Each artifact-review pass runs in this order:

1. `npx -y openspec validate <change-id> --strict` (already authoritative and caller-run).
2. The deterministic compactness lint defined by `0057_02_compact-artifact-contract-and-schema`.
3. Exactly one model review pass, which receives the validation result and the lint report as inputs
   and returns **all** findings for that iteration in one structured emission — no incremental drip,
   no second pass inside the same iteration.

Lint output is not a separate finding stream: each lint report is classified by the same mapping
above, so a lint report matching a blocking condition becomes a blocking finding and everything else
is Medium/Low. If the lint is unavailable or errors, the pass records a non-blocking note and
continues — it never STOPs a review, never changes a verdict, and never changes a terminal state.

For the closed-book Codex readers the lint is run **caller-side**, like `openspec validate`, and its
report is inlined as authoritative text; Codex still runs no commands.

## Inputs the readers load

Artifact review loads `proposal.md`, `design.md` (may be absent — absence is never itself a finding),
`tasks.md`, `specs/**/spec.md`, and `effort.md` **line 1 only**. It no longer loads `TLDR.md`.
`brainstorm.md` is not a default input; it is read only to adjudicate a disputed decision source, and
the `Source` path failing to resolve is no longer a blocking condition.

## Legacy tolerance

A change created under the old contract may carry `TLDR.md`, a multi-line `effort.md`, and a
`design.md` for mechanical work. None of those is a finding at any severity. An absent or malformed
`effort.md` first line stays at most Medium and never blocks `/ptp:apply`, as today.

## What is explicitly preserved

`review.maxIterations` (default 5) and `review.minSeverity` (default `low`) with their report/fix/
convergence behaviour; the main/reviewer phase gate and the codex-mode skip terminal states;
`stages/<kind>.json` contents including `gateState`, `reviewers`, `minSeverity`, and the code
fingerprint; rejection carry-over; confirmation before any fix; the `(c1)` manual-check drop and its
banned-manual-task carve-out; and the code-review exclusion of `TLDR.md`, `brainstorm.md`, and
`effort.md` from the code contract and its fingerprint. This slice changes only *what content the
rubric requires*.

## Delta shape

`review-loop` receives ADDED requirements because no existing requirement owns the artifact rubric —
the rubric lives only in command prose today. `review-brainstorm`, `review-severity`, and
`manual-task-rubric` receive MODIFIED requirements. The `manual-task-rubric` delta exists solely
because that capability anchors its check to "rubric item 5" of the numbered rubric being replaced;
its executor test, exception, severity, finding shape, and fix contract are carried over verbatim.

## Anchor stability

`commands/review-plan.md` keeps its six-step structure (1 resolve scope, 2 load artifacts, 3 run the
rubric, 4 classify, 5 verdict, 6 report) and `commands/codex-review-plan.md` keeps its seven-step
structure. Only the **content** of the rubric step and the examples in the classification step
change, so every external anchor of the form "`commands/review-plan.md` step 3 / step 4" and
"`commands/codex-review-plan.md` step 4" that other capabilities already carry stays valid. The one
anchor that does break is `manual-task-rubric`'s "within rubric item 5 (`tasks.md` quality)", because
the numbered rubric items are replaced by the block-condition list; that single reference is
retargeted by this slice's `manual-task-rubric` delta.
