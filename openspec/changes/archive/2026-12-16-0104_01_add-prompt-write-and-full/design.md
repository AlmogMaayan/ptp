## Invariants

The composer runs in the outer session, never inside a `ptp-run-at-model` main run.

Every check that can refuse runs before the first write, in this order:

1. Strip `--workspace <path>` and resolve the workspace root once (`ptp-workspace`).  Both halves reuse that root.
2. Parse and strip `parallel:`, `fast:` and `scout:` exactly as `commands/full.md` does, running the `fast:on` preflight once.  An invalid or repeated token refuses.
3. Resolve `codex.mode` per `ptp-codex-mode`.  Under `required`, a failing `codex --version` refuses.
4. Run the planned-target check (see *Decisions*).
5. Run the `ptp-prompt-write` flow, steps 1–6, unchanged.  Its own STOPs (bad `model:` token, nothing held, ambiguous selector) still fire before its write.
6. Apply the handoff gate, then run the `ptp-full` flow.

## Decisions

The planned-target check resolves the remaining text through `ptp-change-selector`, with any `model:` token left out.  It is read-only and never allocates.

It refuses only when the text resolves to exactly one existing change and the predicate of `ptp-full`'s Phase 0 skip check holds: that folder, or its epic container, holds `brainstorm.md` or `proposal.md`.  The predicate is cited, never copied.

No match, or several matches, passes the check.  The prompt-write flow then allocates a fresh epic or STOPs on the ambiguous selector itself.

## Interfaces

The id handed to `ptp-full` is the one prompt-write's outer step 3 resolved or allocated.  It is never read back out of the main run's report text.

The full half runs only when that main run returned `completed` and `openspec/changes/<id>/prompt.md` exists.

The composer plays the role `commands/full.md` plays for `ptp-full`.  It passes `big-change-id-or-request` = the id, plus the resolved `fast`, `parallel` and `scout`.  It also hands over a given `scout:` token verbatim, for `ptp-full`'s Phase A re-append.

## Risks

On `master`, prompt-write's branch guard cuts the branch, with the prompt-write id as its leaf.  `ptp-full`'s guard is then a no-op, so the branch is not named `epic-XXXX`.  This is accepted.

## Failure

The report has three parts.  First comes prompt-write's relay: the id and its state, minus its suggested next command.  Next comes `ptp-full`'s terminal report, word for word.  Last comes the `ptp-learn` size line, printed once.

When the full half was not reached, the report says so and why.  When `ptp-full` stops, its relayed next steps are the only ones given: a plain `/ptp:full <id>` after a brainstorm stop would plan from an unconverged brainstorm.

## Alternatives

- Validate `model:` in the composer too — this would duplicate prompt-write's step 1, which already refuses before any write.
- Parse the id out of the relayed report — that text is free-form.  Step 3's id is already known for certain.
