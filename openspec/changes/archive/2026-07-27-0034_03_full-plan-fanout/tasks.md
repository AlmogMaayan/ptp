# Tasks — 0034_03_full-plan-fanout

Sequential. Each task is independently verifiable. This slice **consumes** `0034_01`'s contract and
`0034_02`'s reported slice set — it redefines neither, and it touches nothing in the apply phase. It
adds two clauses to `commands/plan-multiple.md` (section 7) and edits nothing else there.

## 1. Preconditions

- [x] 1.1 Confirm `skills/ptp-parallel-fanout/SKILL.md` exists (from `0034_01`) and note the section
      titles to cite for the four conditions, the cap/batching rule, and the token grammar.
      **Verify:** each citation resolves to a real heading.
- [x] 1.2 Confirm `commands/plan-multiple.md` describes the three-beat structure, its internal
      `PLAN-MULTIPLE-SLICES` / `PLAN-MULTIPLE-FALLBACK` beat-2 → beat-3 handoff, and its step-6
      report (from `0034_02`). **Verify:** the three beats and the step-6 report are present; if not,
      STOP — this slice cannot land before `0034_02`. Note explicitly that the sentinels are internal
      to `plan-multiple` and are **not** what `full-plan` consumes.
- [x] 1.3 Record the four terminal states verbatim from `commands/full-plan.md:45` and
      `skills/ptp-full/SKILL.md` Phase A step 3 so the vocabulary is preserved exactly.
      **Verify:** all four strings are captured character-for-character.

## 2. `commands/full-plan.md` — preconditions and token threading

- [x] 2.1 Extend precondition 2 to parse and strip `parallel:on|off` alongside `fast:`, citing
      `ptp-parallel-fanout` for the grammar. **Verify:** the ordering sentence still places both
      parses after the `codex.mode` abort and before the handoff, branch-name derivation, and branch
      guard.
- [x] 2.2 State the refusal: an invalid or duplicated `parallel:` candidate STOPs in the outer
      session before the handoff, before the branch guard, and before any spawn, reporting every
      detected candidate. **Verify:** the refusal mirrors the existing `fast:` refusal wording.
- [x] 2.3 Amend precondition 3: delegated sub-steps still get stripped text and no `fast` input, but
      the **resolved parallel posture is threaded into `ptp:plan-multiple`** as an explicit input.
      State the reason — one token must govern both fan-outs, otherwise `parallel:on` would
      parallelize reviews while silently leaving planning serial. **Verify:** the `fast:` rationale is
      left intact and the divergence for `parallel:` is explained rather than asserted.

## 3. `commands/full-plan.md` — step 1

- [x] 3.1 Rewrite step 1 to consume `ptp:plan-multiple`'s **step-6 report**: ids in ascending change
      id order **and** the one-line scopes the plan-review report needs. **Verify:** no
      `openspec list` is used to derive the slice set, and no `PLAN-MULTIPLE-*` sentinel is parsed —
      state in the text that those are `plan-multiple`'s internal beat handoff.
- [x] 3.2 Map the single-change-fallback report's one change id to a one-element slice set,
      preserving the existing single-change-fallback bullet's behavior. **Verify:** the bullet's
      outcome is unchanged.
- [x] 3.3 State that a `plan-multiple` refusal, or any slice it reports as failed or
      cross-reference-unverified, stops `full-plan` before step 2 and is not reported as success.
      **Verify:** the STOP precedes any fan-out.

## 4. `commands/full-plan.md` — step 2 and the gate

- [x] 4.1 Add the four-condition assertion, **naming where each is established without reproducing
      the contract's rules** (the conditions are named solely to record establishment; the normative
      definitions stay in `ptp-parallel-fanout`) — per-slice artifact and
      `reviews/` marker writes; branch guard already run; sort by change id; gate after the join).
      **Verify:** the `reviews/` marker is called out explicitly as per-slice, not shared, and
      telemetry-store appends are cited as `0034_01`'s closed exception rather than left to look like
      a condition-1 violation.
- [x] 4.2 Add the parallel path: fan out one `review-plan-full` per slice at the `opus.high` target,
      capped by `parallel.maxConcurrency` and batched per the contract; join every member, recording
      failures rather than dropping them, and collecting each member's fixes-applied signal alongside
      its terminal state. State the direction-neutral invariant — each member is exactly one
      `ptp-run-at-model` main run at `opus.high` and starts no further main run — and **cite**
      `0034_01`'s `run-at-model` amendment for the per-direction mechanism instead of reproducing it.
      **Verify:** the cap, batching, and the one-main-run mechanics are cited to `0034_01`, not
      restated; no wording assumes the `claude` direction and none spells out the two directions.
- [x] 4.3 Keep the serial path with its fail-fast STOP verbatim, and add one sentence explaining why
      fail-fast is retained there (it is an economy mechanism that remains possible and free when
      runs are sequenced). **Verify:** the existing STOP wording survives unchanged.
- [x] 4.4 State the gate's decision rule **once**, identically for both paths, preserving all four
      terminal states and the mode-skip-is-success treatment; state that only the join point differs
      (and that the parallel path's recheck runs between join and gate). **Verify:** the rule appears
      once, no terminal-state string was altered, and the same pass/fail rule is not confused with the
      two paths evaluating different amounts of evidence.
- [x] 4.5 Document the deliberate report divergence between paths (parallel: every slice; serial: up
      to the first non-green), with the reason, **and** why this stage keeps a serial fail-fast where
      sibling slice `0034_02` unified `plan-multiple` to join-then-gate on both paths (its product is
      the slice set itself, so every member must complete; these reviews are independent verdicts, so
      later ones are pure waste once the gate is decided). **Verify:** it is stated as deliberate,
      with the "different amounts of work were done" justification, and the sibling divergence is
      named rather than left for a reader to discover.
- [x] 4.6 Add the **post-join cross-slice recheck** to the parallel path, between the join and the
      gate, as a single **ascending walk**: seed a `dirty` set with slices whose own member applied
      inline fixes; walk the slice set in ascending change id order; recheck any slice declaring a
      dirty dependency with one further `review-plan-full` pass; if that pass applies fixes, add that
      slice to `dirty`; then apply the gate over the updated outcomes. State the reason — fan-out
      removes the serial path's incidental "dependent reviewed after its dependencies were fixed"
      ordering, so per-slice greenness alone no longer evidences a coherent slice set — and the
      termination argument: `0034_02` guarantees strictly ascending ids with no forward or self
      dependencies, so a fix can only affect slices later in the walk. **Verify:** the walk is
      transitive (trace `A → B → C` where `A`'s fix makes `B`'s recheck fix, and confirm `C` is
      rechecked), the `dirty` seed comes from a fixes-applied signal collected from **every** member
      including non-green ones, an unavailable signal marks the slice dirty rather than clean **at
      every point in the walk — for a recheck pass exactly as for an initial member**,
      each slice is rechecked at most once, no iteration cap is invoked, a slice still
      non-green after its recheck fails the gate, the serial path runs no recheck, and `0034_01`'s
      dependency-wave variant is named as the eventual structural remedy and not implemented here.

## 5. `commands/full-plan.md` — step 3 and hard rules

- [x] 5.1 Rewrite step 3's report requirements: sorted by ascending change id, byte-stable with
      respect to completion order, per-slice scope and terminal state, every member failure listed,
      never collapsing a mode-skipped slice into a plain both-phases label, and never reporting a run
      with a failed member as successful. Name any slice that received a post-join cross-slice
      recheck, and make the path's report **coverage** evident (parallel: every slice; serial: up to
      and including the first non-green one). **Verify:** the existing never-collapse rule survives
      and the report never claims to list every slice on the serial fail-fast path.
- [x] 5.2 Update the hard rules: replace the unconditional "do not start a later slice's plan review
      if an earlier slice did not converge" with a path-aware form (serial: unchanged; parallel:
      members already started, so the gate applies over the joined set and no code is applied), and
      add that this command consumes but never redefines the `ptp-parallel-fanout` contract.
      **Verify:** no other hard rule was weakened or removed.

## 6. `skills/ptp-full/SKILL.md` Phase A

- [x] 6.1 Update Phase A step 1 to consume `plan-multiple`'s step-6 report (ids + scopes), matching
      `commands/full-plan.md` step 1 and parsing no internal beat sentinel. **Verify:** the
      single-change-fallback sentence still holds.
- [x] 6.2 Update Phase A step 2 to add the parallel path beside the serial path, mirroring
      `commands/full-plan.md` step 2. **Verify:** the wording is consistent between the two files.
- [x] 6.3 Update Phase A step 3's gate to join → post-join cross-slice recheck → gate on the parallel path, keeping the decision
      rule, the four terminal states, and the mode-skip treatment unchanged, and restating the
      Phase-B block as evaluated over the **joined set**. **Verify:** the Phase-B block reads as
      strengthened (sees every slice) and never as relaxed.
- [x] 6.4 Update the Phase-A-related hard rules and the plan-convergence-STOP terminal report bullet
      to match the path-aware gate. **Verify:** the terminal report still names the non-converged
      slice(s) and still states plainly that the apply phase was not entered.
- [x] 6.5 Add a `parallel` input to the skill's Inputs table beside `fast` (resolved once by
      `commands/full.md`'s outer session, consumed here without re-parsing), and have Phase A thread
      it into the delegated `ptp:plan-multiple`. **Verify:** Phase B receives no parallel input, the
      `fast`-threading rules are untouched, and the skill still never re-parses either token.

## 6b. `commands/full.md` — the `parallel:` token at the `/ptp:full` entrypoint

- [x] 6b.1 Add the `parallel:on|off` parse-and-strip to precondition 2, on the same terms as
      `commands/full-plan.md`: after the `codex.mode` guaranteed abort, before the `plan-multiple`
      handoff, and before branch-name derivation and the branch guard; cite `ptp-parallel-fanout` for
      the grammar. State the reason — Phase A forwards `$ARGUMENTS` to `plan-multiple`, which parses
      the token itself, so an unaware `/ptp:full` would fan out planning and leave reviewing on
      config. **Verify:** the `fast:` parse and its ordering sentence are unchanged.
- [x] 6b.2 Add the refusal: an invalid or duplicated `parallel:` candidate STOPs in the outer session
      before the handoff, before the branch guard, and before the workflow launch, reporting every
      detected candidate. **Verify:** it mirrors the existing `fast:` refusal wording.
- [x] 6b.3 Thread the resolved posture into `ptp-full` as an explicit input. **Verify:** the handoff
      text carries no token, and no parallel input reaches Phase B or the workflow launch args.
- [x] 6.6 Confirm Phase B, the workflow launch and its `stories`/`fast` args, the apply-convergence
      gate, the terminal-report bucket math, and the `fast`-threading rules are **unedited**.
      **Verify:** a diff of the file shows changes only within Phase A and its directly related
      hard-rule and terminal-report bullets.

## 7. `commands/plan-multiple.md` — the two clauses this slice adds to its capability

- [x] 7.1 Add the pre-resolved-posture clause: when an orchestrating command supplies an already
      resolved parallel posture, `/ptp:plan-multiple` uses it as the effective decision and does
      **not** parse the request text for a `parallel:` token; with no posture supplied it resolves the
      decision itself exactly as `0034_02` specifies. State the full three-level precedence order —
      supplied posture, then valid token, then resolved `parallel.mode` — matching the
      `## MODIFIED Requirements` delta, so exactly one resolution rule exists rather than two live
      SHALLs. State that a posture cannot override the four
      safety conditions. Also amend **beat 1** so its `parallel:` parse-and-strip is skipped when a
      posture was supplied — leaving an unconditional beat-1 parse would contradict the new
      precedence rule. **Verify:** beat 1's token parse survives unchanged for the
      direct-invocation path, beat 1's remaining ordering (epic allocation → branch guard → step 1
      gather-and-gate) is untouched, and the two inputs can never both be honored (the orchestrator
      stripped the token upstream).
- [x] 7.2 Add the report-exposure clause: the step-6 report presents each planned slice's change id
      and one-line scope, sorted by ascending change id, in a form an orchestrating caller can consume
      directly; the single-change-fallback report names the one change id it planned. **Verify:** no
      new sentinel is introduced, `0034_02`'s existing step-6 fields and its refusal / no-apply-command
      rules are unchanged, and the text states that the `PLAN-MULTIPLE-*` sentinels remain internal.
- [x] 7.3 Confirm nothing else in `commands/plan-multiple.md` changed. **Verify:** a diff shows only
      the two clauses above — the beat structure, beat-2 → beat-3 handoff grammar, fan-out conditions,
      and `fast:` handling are untouched.

## 8. Documentation

- [x] 8.1 Add `/ptp:full-plan` and `/ptp:full` Phase A as consumers in the README `parallel.mode`
      subsection. **Verify:** the subsection lists all consumers accurately.
- [x] 8.2 Add a README version-history entry citing `(0034_03)` and bump
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` together. **Verify:** both
      JSON files carry the same new version.

## 9. Verification

- [x] 9.1 Run `npx -y openspec validate 0034_03_full-plan-fanout --strict`. **Verify:** exits clean.
- [x] 9.2 **Gate-integrity audit.** Trace every path to Phase B and confirm no path enters it with a
      non-green slice in the set, under either serial or parallel, **including** after the post-join
      cross-slice recheck. **Verify:** each path is enumerated and checked, and the recheck is shown
      to run strictly before the gate on the parallel path.
- [x] 9.3 **Serial-equivalence walkthrough.** With no `parallel` config and no token, confirm
      `/ptp:full-plan`'s reviews, its STOP behavior, and its report match the pre-change behavior.
- [x] 9.4 **Token-threading check, both entrypoints.** For `/ptp:full-plan` **and** `/ptp:full`,
      confirm that a single `parallel:on` reaches both fan-outs: the token is stripped once in the
      outer session, the posture is threaded to `plan-multiple`, `plan-multiple` honors it without
      re-parsing, and neither stage is left serial when its own conditions hold. **Verify:** each
      handoff text contains no token and carries the posture, and no parallel input reaches the apply
      phase from either entrypoint.
- [x] 9.5 **Untouched-files proof.** Verify `skills/ptp-full-apply/SKILL.md`, `commands/apply.md`,
      `commands/full-apply.md`, `workflows/ptp-full-apply.js`, `skills/ptp-review-loop/SKILL.md`,
      `skills/ptp-codex-mode/SKILL.md`, and `skills/ptp-parallel-fanout/SKILL.md` are unmodified;
      that `commands/plan-multiple.md` changed **only** by section 7's two clauses; and that
      `commands/full.md` changed **only** by section 6b's token parse, refusal, and posture threading.
- [x] 9.6 **Role-direction walk.** Re-read the new step-2 text under `roles.main=codex` and confirm no
      sentence assumes an Agent-tool subagent — members, refusals, and spawn-ordering language must
      hold in both directions.
- [x] 9.7 **Success-criteria walk.** Re-read `proposal.md > Success criteria` and confirm each bullet
      is demonstrably satisfied, citing the task that establishes it.
