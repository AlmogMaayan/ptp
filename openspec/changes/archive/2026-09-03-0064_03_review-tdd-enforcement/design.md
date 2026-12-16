# Design — 0064_03_review-tdd-enforcement

## Decisions

### The narrowed `(c1)` rule is stated to be mechanically applicable by both reviewers

Step `(c1)` today drops any finding whose suggested fix consists **only** of tests-required
vocabulary (`should be covered by a test`, `add a regression test`, `test required`, `needs a
test`). The narrowing adds one `tdd`-gated exception, and it is worded so that the discriminator
lives entirely in the **finding text** — because the closed-book Codex reviewer gets no live file
access and must decide the drop from the prompt alone.

**Discriminator (both reviewers apply it identically).** A finding survives `(c1)` under the
narrowing when **all** hold:

1. `tdd` resolves `mandatory` for this pass (resolved once at pass start alongside `MIN_SEVERITY`,
   held fixed; forgiving layered read owned by `ptp-workspace`; missing/unparseable/unrecognized ⇒
   `advisory`);
2. the finding **cites a specific spec requirement** — its text names **both** the requirement's
   spec file (a `…/spec.md` path) **and** the requirement's name/title (a `Requirement: <name>`
   pointer), e.g. `openspec/specs/foo/spec.md`'s `Requirement: Bar`; and
3. it observes that no test covers that requirement.

A finding whose only remedy is a vague `needs more tests` / `should be covered by a test` with
**no** such spec-requirement pointer is still dropped exactly as today. Under `tdd=advisory` the
whole narrowing is inert: `(c1)` is byte-identical to its pre-`tdd` behavior, adding no carve-out
and changing no drop.

**Why a structured pointer, not "mentions a spec".** The Claude review loop could in principle
open the cited spec to verify a loose reference, but Codex cannot. Pinning the discriminator to
text the finding must itself carry (file path + requirement title) makes the rule closed-book: the
same finding text yields the same drop decision for both reviewers, with no file read. The rule is
therefore stated once in `skills/ptp-review-loop/SKILL.md` (for the main loop) and inlined
verbatim into `commands/codex-review.md`'s Codex prompt block (for Codex). The caller already
resolves `review.minSeverity` and inlines it as a literal into the closed-book prompt; it resolves
`tdd` the same way and inlines the literal (`mandatory`/`advisory`) beside it, so Codex is never
asked to read `config.json` or run a command.

**Ordering is unchanged.** `(c1)` still runs before `(c2)` and before severity rating. A finding
that survives the narrowed `(c1)` is still ranked against `MIN_SEVERITY` by `(c2)` and may land in
the below-threshold bucket — the narrowing changes only *what `(c1)` drops*, never the partition or
the convergence machinery. `commands/review.md`'s `High` classification of a missing test for a
stated behavior continues to apply; because `(c1)` is a pre-filter that runs first, the two never
conflict.

### The prose-exemption-loophole check reuses the existing gather step

The rubric line (change 5) fires when a reviewed diff, under `tdd=mandatory`, touches any file
under `scripts/` or `workflows/` **and** the change's own `tasks.md` or apply stage-record carries a
prose-exemption claim (`prose-exempt` / `RED: not applicable`). That is the exact failure signature
of the prose-contract loophole in `skills/ptp-test-driven-development/behavior-tests.md`: an
executable-code edit riding a documentation change's exemption.

**The match is deterministic and needs no file-name association.**
`ptp-test-driven-development/SKILL.md` already states the prose-contract exemption "does not apply
when the change also touches executable code," so the reviewer never has to associate a particular
`prose-exempt` / `RED: not applicable` claim with a particular changed path: a prose-exemption claim
present **anywhere** in the change's `tasks.md` / apply stage-record while the same diff edits a
`scripts/`/`workflows/` file is itself the violation. The claim need not name the executable path —
the exemption format names the bound reader, not a file — so an over-broad exemption sweeping a
sneaked-in script under a documentation change is caught, not missed. Both reviewers apply this same
two-signal test (executable-file-in-diff + exemption-claim-present); Codex reads both signals from
the inlined diff and `tasks.md` / apply stage-record without opening a file.

**No new gather pass.** Both reviewers already read `tasks.md` as artifact context —
`commands/review.md` step 1 ("Load the contract … `tasks.md`") and `commands/codex-review.md` step
1 (gather the `code` kind's required set, which includes `tasks.md`). The new check slots into that
same step: when — and only when — the diff touches `scripts/`/`workflows/` and `tdd=mandatory`, the
reviewer additionally reads the apply stage-record (`stages/apply.json`) for a matching exemption
claim. For Codex, the caller inlines `tasks.md` (already required) and the apply stage-record into
the closed-book prompt, so Codex checks the claim against the inlined diff without opening a file.
No new required-set member is added for the advisory case, and nothing is read that the reviewer
was not already positioned to read.

**Reading the exemption claim without depending on `0064_02`.** The claim the check looks for is
the `RED: not applicable — prose contract` line that `ptp-test-driven-development/SKILL.md` already
prescribes for a prose-only exemption; the apply stage-record is read for the same claim when it
carries one. The rubric does not assume `0064_02`'s optional `tests`/`exempt` array exists, so this
slice is correct whether or not `0064_02` has landed.

**Severity is fixed at High, not thresholded away here.** The rubric assigns the finding class its
severity (High); the configured `review.minSeverity` still governs whether it *blocks*, through the
unchanged `(c2)` partition. Under `advisory` the finding class does not exist, so there is nothing
to rate.
