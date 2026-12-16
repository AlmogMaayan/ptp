# Tasks — 0028_01_model-effort-override-switch

- [x] 1. Add the shared `model:<model>.<effort>` override contract to
      `skills/ptp-run-at-model/SKILL.md`: the **two-stage detect-then-validate** grammar — (a) *detect*
      a whitespace-delimited candidate beginning with the lowercase literal `model:` (bounded by
      start-of-string or whitespace on the left and whitespace or end-of-string on the right, so a
      `model:` substring inside a larger word is not a candidate; key on the prefix, NOT on a
      dot-bearing pattern), then (b) *validate* each candidate against the
      exact `model:<sonnet|opus|haiku|fable>.<low|medium|high|xhigh>` grammar — the two 4-element valid
      sets, case-sensitive matching (only the lowercase `model:` prefix is scanned, so a capitalized
      variant falls through as absent; a lowercase-`model:` candidate with a wrong body such as
      `model:opus` or `model:.high` is recognized-but-invalid and refuses rather than falling through),
      the at-most-one-candidate rule (two or more candidates refuse and report all detected candidates,
      not "last wins"), strip-before-use ordering, and the refuse-and-stop contract for invalid input
      (report the offending candidate(s) + valid enums, no spawn).
      Independently verifiable: re-read the new section in isolation and confirm it fully specifies the
      contract without needing either command file for context, and that `model:opus` (missing effort)
      refuses rather than being ignored.

- [x] 2. Update `commands/brainstorm.md`: add a parse-and-strip sub-step ahead of step 1
      ("Pick the change id") that scans `$ARGUMENTS` for the `model:` token per the shared rule, strips
      it before change-id derivation, validates it, and resolves the target (override or default
      `opus.high`). Update the "Run steps 2–8 via `ptp-run-at-model` at `opus.high`" instruction to use
      the resolved target instead of the hardcoded literal. Add the invalid-token STOP behavior.
      Independently verifiable: trace through the file for both an absent-token and a valid-token
      request and confirm the target passed to `ptp-run-at-model` is correct in each case.

- [x] 3. Update `commands/prd.md`: document the optional `model:` token in the Inputs section, AND add
      the parse-and-strip-and-validate step to the **"Branch safety"** section so it runs **in the outer
      session before that section's free-text-vs-selector classification and free-text branch-name
      derivation (both read raw `$ARGUMENTS`) and before the branch guard cuts a branch** — because
      prd.md derives the free-text branch name from `$ARGUMENTS` and cuts the branch *before* it invokes
      `ptp-prd` at step 1. An invalid token STOPs here, before the branch guard. Resolve the target once
      and pass the token-free `$ARGUMENTS` plus the resolved target into the `ptp-prd` invocation.
      Independently verifiable: trace `/ptp:prd model:sonnet.low "add feature"` and confirm the token is
      gone before the branch name is derived, and that `/ptp:prd model:opus.turbo` STOPs before any
      branch is cut.

- [x] 4. Update `skills/ptp-prd/SKILL.md`'s "Run at model — `ptp-run-at-model` at `opus.high`" section:
      state that it receives the already-token-free `$ARGUMENTS` and the resolved target from
      `commands/prd.md`'s outer session (the parse-and-strip lives in prd.md per task 3, because prd.md
      derives the branch name from `$ARGUMENTS` before this skill runs), applies its existing selector
      projection / free-text `<desc>` derivation to that clean text, and passes the resolved target into
      every per-epic `ptp-run-at-model` call instead of the hardcoded `opus.high`.
      Independently verifiable: trace through the multi-epic case (e.g. `epic:all model:sonnet.low`)
      and confirm every per-epic invocation in the loop uses the same resolved override, and that this
      skill never re-parses a `model:` token out of `$ARGUMENTS` (it is already stripped upstream).

- [x] 5. Add spec deltas:
      - `specs/run-at-model/spec.md` — MODIFIED Requirement "Adopt run-at-model in the opus.high
        brainstorm commands" to add the optional override for `/ptp:brainstorm`, plus new scenarios for
        override-applied and invalid-token-refuses.
      - `specs/prd-authoring/spec.md` — MODIFIED Requirement "ptp-prd skill" to add the optional
        override, plus new scenarios for override-applied and invalid-token-refuses.
      Independently verifiable: `npx -y openspec validate 0028_01_model-effort-override-switch --strict`
      recognizes the deltas as well-formed against the existing capabilities.

- [x] 6. Run `npx -y openspec validate 0028_01_model-effort-override-switch --strict` and fix any
      validation errors without changing the agreed direction.
      Independently verifiable: command exits 0 with no errors reported.

- [x] 7. Verification — confirm every item in `proposal.md`'s Success criteria is met by the files
      changed in tasks 1–6 (re-read each touched file against each success-criteria line).
