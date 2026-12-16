# Design — 0028_01_model-effort-override-switch

## Component interactions

```
user input ($ARGUMENTS)
   │
   ▼
[outer session — command file]
   1. scan for a whitespace-delimited CANDIDATE beginning with the lowercase literal  model:
      (bounded by start/whitespace on the left and whitespace/end on the right — a `model:` substring
       inside a larger word is NOT a candidate; keys on the prefix, not on a dot-bearing pattern)
   2. candidate found?
        no  → target = "opus.high" (unchanged path)
        yes → validate the candidate against exact  model:<sonnet|opus|haiku|fable>.<low|medium|high|xhigh>
                exactly one valid candidate → strip it from text; target = "<model>.<effort>"
                candidate present but not an exact match (model:opus, model:.high, model:opus., bad
                  name, extra dots) → INVALID (does NOT fall through as absent)
                more than one candidate found → INVALID
              invalid → STOP here. Report the offending candidate(s) + valid enums. No spawn.
   3. proceed with the command file's OWN existing outer grammar over the (now token-free) text
        - brainstorm (commands/brainstorm.md): change-id derivation (ptp-change-selector §4)
        - prd (commands/prd.md): free-text vs. selector classification + free-text branch-name
          derivation  (NOTE: epic projection is NOT here — it happens later, inside the ptp-prd skill,
          after the branch guard; see Non-obvious wiring #3)
   4. branch guard (ptp-branch-guard) — unchanged, runs on the now-resolved change/branch context
        (for prd this is commands/prd.md's own branch guard, which cuts the branch BEFORE it invokes
         ptp-prd, so steps 1–4 must all precede the ptp-prd invocation)
   5. invoke ptp-run-at-model(target, work-description)   ← target is either "opus.high" or the override
        (for prd: commands/prd.md invokes ptp-prd, passing the resolved target; ptp-prd then does epic
         projection and calls ptp-run-at-model once per targeted epic with that target)
```

The override never touches steps 3–5's existing logic beyond substituting the literal target string —
`ptp-run-at-model`'s contract already accepts any `<model>.<effort>` literal from its caller, so no
change is needed inside `ptp-run-at-model` itself beyond documenting that this is a legitimate, opt-in
source of the literal.

## Data flow

There is no new persisted state. The resolved target is a plain string (`"opus.high"` or e.g.
`"fable.high"`) that flows, within a single command invocation, from the outer-session parse step
straight into the existing `ptp-run-at-model` call. Nothing is written to `config.json`; nothing
survives past the invocation that supplied it.

## Non-obvious wiring

1. **Order matters: parse-and-strip runs before everything else that reads `$ARGUMENTS`.** Both
   `brainstorm`'s change-id derivation and `prd`'s free-text/selector classification read the argument
   text to decide what kind of request this is. If `model:fable.high fix the thing` were classified
   *before* stripping, "model:fable.high" could get folded into a derived `<desc>` (brainstorm) or
   misread as an unrecognized selector token (prd). Stripping first guarantees the downstream grammar
   only ever sees the user's real request/selector text.

2. **Invalid-token abort must precede the branch guard and change-id/epic allocation.** These are
   themselves outer, cheap, abort-capable steps — but they still do *some* work (deriving a branch
   name, allocating an epic number). Running the `model:` validation first means a bad token never
   triggers a wasted branch cut or epic allocation that would then have to be reported as thrown away.

3. **`prd`'s parse-and-strip belongs to `commands/prd.md`'s outer session, not to `ptp-prd`.**
   `commands/prd.md` does real work on raw `$ARGUMENTS` *before* it ever invokes the `ptp-prd` skill:
   its "Branch safety" section classifies the free-text case, derives the free-text branch name from
   `$ARGUMENTS`, and **cuts the branch** — all ahead of the step-1 `ptp-prd` invocation. So the token
   must be parsed, validated, and stripped **in `commands/prd.md`'s outer session before that
   classification and branch-name derivation**, and an invalid token must STOP there **before the
   branch guard cuts anything**. Delegating the strip to `ptp-prd` (which runs only after the branch is
   already cut) would let the token contaminate the branch name and would refuse an invalid token only
   *after* a throwaway branch was created — violating the contract. `commands/prd.md` therefore resolves
   the override **once** and passes the token-free `$ARGUMENTS` plus the resolved target into `ptp-prd`,
   whose multi-epic loop reuses that one resolved target for every epic (no per-epic re-parsing, and no
   scenario where different epics in the same `/ptp:prd` invocation get different targets).

4. **The at-most-one-token rule is a correctness guard, not a UX nicety.** Silently picking "the last
   `model:` token found" would let a user accidentally typo a second token and get a target they didn't
   intend, with no signal anything was wrong. Treating multiple tokens as unconditionally invalid keeps
   the failure mode loud.

5. **Detect-then-validate keeps "wrong shape → refuse" honest — and case is the one exception.**
   Detection keys on the lowercase `model:` **prefix** of a whitespace-delimited token, NOT on a
   dot-bearing pattern. This matters: a dot-requiring detector (e.g. `model:\S+\.\S+`) would silently
   miss near-miss typos like `model:opus` (forgot the effort) or `model:.high`, letting them fall
   through as "absent" and contaminate the downstream text — contradicting the stated
   "wrong shape → refuse" contract. Keying on the prefix means every `model:`-prefixed token becomes a
   *candidate* that is then validated against the exact grammar; a candidate that fails validation
   refuses rather than falling through. **Case is the single deliberate exception:** only the lowercase
   `model:` prefix is scanned, so `Model:Fable.High` is never a candidate and falls through as "absent"
   (default `opus.high`) rather than refusing — acceptable because the documented usage
   (`model:fable.high`) is always lowercase, and avoiding case-insensitive matching keeps the scan
   simple. Shape errors (lowercase `model:` prefix, wrong body) refuse; case errors (non-lowercase
   prefix) fall through.

## Testing / verification approach

This is a markdown-only, prompt-contract change — there is no compiled code or automated test suite to
run. Verification is manual dry-run of the documented contract:

1. Read through `commands/brainstorm.md` and confirm the parse-and-strip step is unambiguously placed
   before step 1's change-id derivation, and that the target substitution is clear.
2. Read through `commands/prd.md` + `skills/ptp-prd/SKILL.md` and confirm the same for the
   free-text/selector classification and the per-epic loop.
3. Confirm `skills/ptp-run-at-model/SKILL.md`'s new section is self-contained enough that a reader
   arriving from either command file understands the full grammar/validation/refusal contract without
   needing to cross-reference anything else.
4. `npx -y openspec validate 0028_01_model-effort-override-switch --strict` passes (checks proposal/
   spec-delta format, not runtime behavior — there is no runtime to execute here).

## Rollback plan

Revert the four touched files (`skills/ptp-run-at-model/SKILL.md`, `commands/brainstorm.md`,
`commands/prd.md`, `skills/ptp-prd/SKILL.md`) to their pre-change content. No data migration, no config
cleanup — the change adds no persisted state.
