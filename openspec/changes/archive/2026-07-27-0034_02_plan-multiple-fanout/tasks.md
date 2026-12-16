# Tasks — 0034_02_plan-multiple-fanout

Sequential. Each task is independently verifiable. This slice **consumes** the `ptp-parallel-fanout`
contract from `0034_01` — it must not redefine any part of it.

## 1. Preconditions

- [x] 1.1 Confirm `skills/ptp-parallel-fanout/SKILL.md` exists and read its four safety conditions,
      cap/batching rule, aggregation rule, join-then-gate rule, and `parallel:` token section.
      **Verify:** the section titles this slice will cite resolve to real headings.
- [x] 1.2 Confirm `openspec/specs/run-at-model/spec.md` (post-`0034_01`) permits concurrent per-item
      invocations under the stated conditions. **Verify:** the amended requirement is present; if it
      is not, STOP — this slice cannot land before `0034_01`.
- [x] 1.3 Confirm `parallel.mode` and `parallel.maxConcurrency` are in the `ptp-config` registry.
      **Verify:** both appear in `skills/ptp-config/SKILL.md`.

## 2. Beat 1 — outer session

- [x] 2.1 In `commands/plan-multiple.md`, add `parallel:on|off` parse-and-strip to the outer session,
      citing `ptp-parallel-fanout` for the grammar rather than restating it, and placing it
      **before** the change-id/request classification and **before** branch-name derivation.
      **Verify:** the ordering is stated explicitly and the `fast:` handling is untouched.
- [x] 2.2 State that an invalid or duplicated `parallel:` candidate refuses and stops before the
      branch guard and before any spawn, reporting all candidates. **Verify:** the refusal precedes
      the branch-guard section in the document order.
- [x] 2.3 Relabel the existing epic allocation, branch guard, and step-1 gather-and-gate as **beat 1**
      without changing their content, and state beat 1's order explicitly as token parse → epic
      allocation → branch guard → step 1, since the guard derives a fresh-request branch name
      (`ptp/epic-XXXX`) from the allocated epic. Keep the guaranteed-abort STOP exactly as written.
      **Verify:** a diff shows only the beat label, the explicit ordering sentence, and the token
      paragraph added here.

## 3. Beat 2 — the decompose subagent

- [x] 3.1 Rewrite the "Run steps 2-6 via `ptp-run-at-model` at `opus.high`" block so that beat 2 is
      described as **one `ptp-run-at-model` main run at the `opus.high` target** (a foreground
      Agent-tool subagent under `roles.main=claude`, one write-capable `codex exec` run under
      `roles.main=codex`) rather than unconditionally as a subagent, and so that it runs
      **steps 2-3, plus step 4 only on the split path**, and ends by returning the structured slice
      list. **Verify:** the block no longer mentions per-slice planning as the subagent's work, and
      the fallback path still returns before step 4 so the monolithic folder is never deleted when no
      split happens (matching the pre-change step-3 fallback, which stops before step 4).
- [x] 3.2 Specify the return format: the `PLAN-MULTIPLE-SLICES` sentinel plus one fixed-field,
      pipe-delimited line per slice in ascending story order (id | depends | single-line scope),
      where `depends:` is either `-` or lower-story ids separated by `, ` with no trailing
      separator, and
      the `PLAN-MULTIPLE-FALLBACK` sentinel plus the id/request for the no-split path. State that
      scope is the last field and the parse splits on the first two `|` only, so a `|` inside the
      scope text is harmless while the id and `depends:` fields may never contain one.
      **Verify:** both sentinels, the field order, and the split-on-first-two-pipes rule are stated
      verbatim in the command.
- [x] 3.3 State that every slice id is allocated in beat 2, before any member starts, and that the
      ids must be unique and strictly ascending — the basis of safety condition 1. **Verify:** the
      sentence names the no-allocation-race consequence and the uniqueness requirement.
- [x] 3.6 Specify the fallback invocation shape: on `PLAN-MULTIPLE-FALLBACK` the outer session
      invokes `/ptp:plan` **once** with the payload as an ordinary top-level command invocation,
      which runs its own `ptp-run-at-model` main run at `/ptp:plan`'s own target — beat 3's member
      contract does not apply. **Verify:** the deterministic-model guarantee the pre-change inline
      fallback had is explicitly preserved, and no second main run is started around it.
- [x] 3.4 State the refusal rule: no sentinel, **fewer than two** slice lines, a malformed line, a
      **duplicate or out-of-order slice id**, a forward/self dependency, or a
      `PLAN-MULTIPLE-FALLBACK` with an **empty or multi-line payload** ⇒ refusal, never a partial
      list, never an empty success, never a one-slice pseudo-split (step 3's rule is ≥ 2 slices; a
      one-unit decision must return `PLAN-MULTIPLE-FALLBACK`), and never a `/ptp:plan` invoked with
      an undefined argument. **Verify:** the rule is present, names the two-line minimum, the
      uniqueness requirement, and the one-line fallback payload, and uses the word refusal, not
      warning.
- [x] 3.5 Remove the now-obsolete "keep the per-slice loop inline in the subagent" paragraph
      (`commands/plan-multiple.md:57-62`) and replace it with the beat-3 member contract reference,
      so the file does not contradict itself. **Verify:** no surviving sentence tells the subagent to
      run `N × ptp:plan` inline.

## 4. Beat 3 — outer-session fan-out

- [x] 4.1 Add the beat-3 section: assert the four conditions, naming for each **where** it is
      established (pre-allocated per-slice folders as the members' work product, with the shared
      `ptp-telemetry` store named as `0034_01`'s closed exception; guard ran in beat 1; sort by
      change id; verify and report only after the join). **Verify:** all four appear with their
      establishing mechanism, and condition 1's wording matches `0034_01`'s work-product scoping
      rather than claiming members write nothing outside their own folder.
- [x] 4.2 Specify the effective-decision resolution (valid token, else resolved `parallel.mode`) and
      the serial fallback: `off`, or any unestablished condition ⇒ members run serially in ascending
      story order. State that failure handling is join-then-gate on **both** paths — a failing member
      never stops the members after it — so there is one failure semantics, not two. **Verify:** the
      serial path is described as a live path, not a theoretical one, and the shared failure
      semantics is stated as the one deliberate divergence from the pre-change command.
- [x] 4.3 Specify the member run: one per slice, as exactly one `ptp-run-at-model` main run in the
      direction `ptp-agent-roles` resolves (`claude` ⇒ a foreground Agent-tool subagent at
      `opus.high` with effort injected as a prompt directive; `codex` ⇒ one write-capable
      `codex exec` run at the resolved `codex.model`/`codex.reasoningEffort`), capped by
      `parallel.maxConcurrency` and batched per the contract. State why the `opus.high` target
      rather than the slice's `effort.md` (that file does not exist yet). **Verify:** the cap is
      cited to `ptp-parallel-fanout`, not restated, and the member is described as one main run per
      invocation rather than "one foreground subagent" universally, per `0034_01`.
- [x] 4.4 Specify the member prompt's mandatory content: slice id, scope paragraph, dependency notes,
      the cross-reference line, *run `/ptp:plan` steps 2-6 inline*, *do NOT invoke `ptp-run-at-model`*,
      *do NOT start any further main run — no Agent, no Workflow, no nested `codex exec`*,
      *your branch guard is a no-op — do not launch
      `ptp-branch-prep`*, and *do NOT run `/ptp:apply`*. **Verify:** every one of those directives is
      present verbatim in intent.
- [x] 4.5 Specify the join: every member is joined, and a failed or refused member is recorded rather
      than dropped. **Verify:** the text forbids dropping a failed member.
- [x] 4.6 Move the cross-reference verification into beat 3, after the join, keeping the existing
      "append it yourself if missing" exception wording, and add the failed-member case: a slice
      whose member failed or refused and left no `proposal.md` is recorded as
      cross-reference-unverified — no `proposal.md` is created for it. **Verify:** the exception
      language survives unchanged, now sits after the join, and the absent-proposal case is defined.
- [x] 4.7 Rewrite step 6's report requirements: sorted by ascending change id, its content a
      function of the joined member results plus beat-2's deterministic terminal metadata (the slice
      list and the monolith-deletion outcome) and invariant to completion order, listing each
      slice's scope, dependency, validation result and
      recommended apply model/effort, plus every member failure, **plus the two non-member fields
      step 6 already required** — whether a monolithic plan was deleted (and which id) and, **only
      when every member succeeded**, the exact next command `/ptp:apply <first-slice-id>` (on any
      failure, name the failed/unverified slices and offer no apply command); never reporting a
      partial run as success; never
      chaining `/ptp:apply` (reporting it as the next command is not chaining). **Verify:** the sort,
      the never-success-on-failure rule, and the retention of the deletion-status and next-command
      fields are explicit.

## 5. Hard rules and cross-file consistency

- [x] 5.1 Update the command's hard-rules block: keep every existing rule, and add that no member may
      start a further main run, that the serial path must remain live, and that this command consumes but never
      redefines the `ptp-parallel-fanout` contract. **Verify:** no pre-existing hard rule was removed.
- [x] 5.2 Confirm `commands/full-plan.md` and `skills/ptp-full/SKILL.md` still describe delegating to
      `/ptp:plan-multiple` correctly given the restructure, and make **no** edits to them (slice
      `0034_03` owns those). **Verify:** both files are unmodified; note any wording that
      `0034_03` will need to reconcile.
- [x] 5.3 Add a README version-history entry citing `(0034_02)` and bump
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` together. **Verify:** both
      JSON files carry the same new version.
- [x] 5.4 Add a sentence to the README `parallel.mode` subsection naming `/ptp:plan-multiple` as the
      first consumer. **Verify:** the subsection no longer describes the keys as having no consumer.
- [x] 5.5 Check `skills/ptp-parallel-fanout/SKILL.md`'s contract-only statement (required by
      `0034_01`) for present-tense staleness — e.g. "no command consumes these keys" or "no command
      parses this token". If it is provenance-framed (defined in `0034_01`, first consumed by
      `0034_02`), leave it untouched. If it asserts the present-tense absence of a consumer, correct
      **only** that sentence to name this slice as the now-landed first consumer. **Verify:** no
      requirement, condition, cap, or token rule in the skill is altered — the contract itself is
      consumed, never redefined.

## 6. Verification

- [x] 6.1 Run `npx -y openspec validate 0034_02_plan-multiple-fanout --strict`. **Verify:** exits
      clean.
- [x] 6.2 **Serial-equivalence walkthrough.** Trace the command with no `parallel` config and no
      token: confirm the slices planned, the artifacts written, and the report content match the
      pre-change behavior. **Verify:** the only difference is where members run.
- [x] 6.3 **Nesting audit.** Confirm no path in the restructured command has a main run starting
      another main run: beat 2 starts nothing; beat 3's members are told to start nothing further, in
      both `roles.main` directions. **Verify:** grep the command for spawn/`codex exec` language and
      check each site.
- [x] 6.4 **Refusal-path audit.** Confirm four **pre-member** refusal/abort paths are documented and
      precede any member spawn: invalid `parallel:` token; step-1 implementation-already-started
      STOP; unparseable beat-2 return (including a duplicate id or an empty fallback payload); a
      `PLAN-MULTIPLE-SLICES` return with fewer than two slice lines. Separately confirm the one
      **post-join** path: a member failure surfacing in the report without the run being called
      successful.
- [x] 6.5 **Fallback-safety check.** Trace the `PLAN-MULTIPLE-FALLBACK` path end to end and confirm
      the monolithic `openspec/changes/<id>/` folder still exists when the single `/ptp:plan` is
      invoked with its id — i.e. step 4 did not run. **Verify:** no document order permits deletion
      before the fallback return.
- [x] 6.6 **Untouched-files proof.** Verify `commands/full-plan.md`, `skills/ptp-full/SKILL.md`,
      `commands/apply.md`, `workflows/ptp-full-apply.js`, `commands/archive.md`, and
      `skills/ptp-branch-guard/SKILL.md` are unmodified by this change, and that
      `skills/ptp-parallel-fanout/SKILL.md` is unmodified apart from the at-most-one-sentence
      provenance correction task 5.5 permits.
- [x] 6.7 **Success-criteria walk.** Re-read `proposal.md > Success criteria` and confirm each bullet
      is demonstrably satisfied, citing the task that establishes it.
