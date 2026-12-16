# Tasks — 0052_01_review-convergence-marker

Sequential. Each task is independently verifiable. This repository is a prose-contract codebase (skills,
commands, agents, workflows): "tests" are `grep` consistency checks plus
`npx -y openspec validate <id> --strict`. Nothing here changes `workflows/*.js`.

## 1. Marker definition in the loop skill

- [x] 1.1 In `skills/ptp-review-loop/SKILL.md` § *Review-convergence marker*, change "Which kinds write a
      marker" so **every** kind writes one, and add `loop kind = code → reviews/code.json` to the
      per-kind file-naming list. Remove the "`kind = code` writes NONE" clause and the
      "no `/ptp:status` code-review column to feed" justification from that section.
- [x] 1.2 In the same section, extend the marker JSON schema block and field table with the two
      code-only fields: `gateState` (domain `BOTH_PHASES_DONE` / `PHASE1_DONE_CODEX_SKIPPED` /
      `PHASE1_CAP` / `PHASE2_CAP` for a `-full` run, `LOOP_DONE` / `LOOP_CAP` for a standalone loop run)
      and `fingerprint`. State that `terminalState` keeps its two-value domain and that the mode-skip
      green state is recorded as `converged`.
- [x] 1.3 Add a new subsection **`## Code-marker fingerprint`** to the same skill, defining the algorithm
      exactly as `design.md` §2: the `value` composition with the `ptp-code-fingerprint/1` domain tag, the
      five inputs (`baseBranch`, `mergeBase`, `trackedDigest`, `untrackedDigest`, `contractDigest`), the
      `git diff <mergeBase>` **one-revision** rule (written with neither `..` nor `...`, both
      commit-to-commit forms omitting the working tree entirely) and why (ptp never commits during
      apply/review, so the reviewed work is uncommitted),
      the direct-hashing rule for the contract set and why (`openspec/` may be gitignored), the exclusion
      of `HEAD`, `reviews/`, `TLDR.md`, `brainstorm.md`, and `effort.md`, the compute-after-the-last-fix
      ordering, and the omit-the-field-entirely failure rule.
- [x] 1.4 Add a new subsection **`## Code-marker skip eligibility`** to the same skill, stating the five
      conjunctive conditions verbatim per `design.md` §4, the fail-closed rule (any other outcome runs
      the review, and ineligibility is never an error/refusal/halt), the read-only rule (never repair,
      overwrite, or delete a marker), and the reporting obligation on a skipping caller.
- [x] 1.5 Update the two terminal-state sections (`DONE`, `ITERATION CAP REACHED`) so their "Marker
      write" paragraphs cover `kind = code` (writing `reviews/code.json`, honoring `deferMarker`) and no
      longer say "Skip the write entirely for `kind = code`".
- [x] 1.6 Update the two affected **Hard rules** bullets: the marker-write rule now covers all four
      kinds and names `reviews/code.json`; the "Never persist loop control state" rule keeps its existing
      marker carve-out wording.
- [x] 1.7 Update the skill's frontmatter `description` so it no longer says `kind=code` writes none.
- [x] 1.8 Verify: `grep -n "code" skills/ptp-review-loop/SKILL.md` shows no surviving claim that
      `kind = code` writes no marker, and the file names `reviews/code.json` in the schema, naming,
      terminal-state, and hard-rules sections.

## 2. `/ptp:review-full` writes the combined marker

- [x] 2.1 In `commands/review-full.md`, add a **Review-convergence marker** section modeled on
      `commands/review-plan-full.md` (§ combined write): both phases are driven with `deferMarker = true`,
      and exactly one `reviews/code.json` write happens after the run resolves, using the atomic
      write-temp-then-rename protocol, with `reviewers` = the union of phases that ran and `gateState`
      = the run's **own terminal outcome**: the three verdicts already listed in *Combined summary*
      item 3 (`BOTH_PHASES_DONE` / `PHASE1_DONE_CODEX_SKIPPED` / `PHASE2_CAP`) **plus `PHASE1_CAP`** for
      the Phase-1-cap path, which STOPs at the *Gate* before that summary is reached. State that the
      write happens on that STOP path too.
- [x] 2.2 In the same file, add the two Phase invocation bullet lists' `deferMarker = true` input, and
      state that the fingerprint is computed after the last fix edit, immediately before the write, and
      that a marker-write failure is reported but never changes the terminal state.
- [x] 2.3 Add a hard rule: never skip the marker write on a `cap-reached` outcome — including the
      **Phase-1 cap**, whose `STOP` at the gate short-circuits the combined summary but not the write (a
      cap-reached marker is still written; it simply never authorizes a skip).
- [x] 2.4 Verify: `grep -n "deferMarker\|reviews/code.json" commands/review-full.md` shows both phases
      deferring and exactly one combined write described.

## 3. The workflow review agent writes the same marker

- [x] 3.1 In `agents/ptp-review.md`, add a **Review-convergence marker** section: at the agent's terminal
      point — **every** terminal outcome, i.e. `BOTH_PHASES_DONE` (including the mode-skip variant),
      `PHASE1_CAP` (which STOPs at the gate without Phase 2 ever running), and `PHASE2_CAP` — and before
      returning the structured JSON, perform exactly one `reviews/code.json` write with
      the same schema, fingerprint, and atomic protocol, `gateState` derived from the `terminalState` it
      is about to return (including the mode-skip case, which returns `BOTH_PHASES_DONE` but records
      `gateState: "PHASE1_DONE_CODEX_SKIPPED"`). State the one exclusion explicitly: on a
      `terminalState: "FIX_TARGET_ESCALATION"` return the agent writes **NO** marker and assigns no
      `gateState`, that value being a dispatch signal emitted *before* any edit for the triggering
      finding set — the agent's own hard rules already forbid treating it as convergence — and the
      workflow's single re-spawned escalated run performs the write when it terminates.
      Note the one structural difference from task 2: this agent **inlines** its two phase loops (its
      own *Phase 1* / *Phase 2* sections) rather than invoking `ptp-review-loop`, so there is no
      `deferMarker` input to pass. The "exactly one combined write" property is satisfied directly, by
      the agent writing once at its terminal point and its phases writing nothing — say so explicitly,
      so the absence of a `deferMarker = true` line is not read as an omission.
- [x] 3.2 State explicitly that a marker-write failure is swallowed into a `notes` line and never changes
      the returned `terminalState` or any JSON field, mirroring the agent's existing fire-and-forget
      telemetry posture.
- [x] 3.3 Verify: `grep -n "reviews/code.json" agents/ptp-review.md` returns the new section, and the
      agent's returned-JSON schema section is unchanged (no new JSON field).

## 4. The two standalone `kind = code` loop commands

- [x] 4.1 In `commands/review-loop.md`, replace the line "this is a `kind = code` loop, so it writes
      **NO** review-column marker…" with the new stamp note: it writes `reviews/code.json`
      (`terminalState` converged / cap-reached, `gateState` `LOOP_DONE` / `LOOP_CAP`,
      `reviewers: ["superpowers"]`, plus the fingerprint), and note that no `/ptp:status` column reads it.
- [x] 4.2 Make the same replacement in `commands/codex-review-loop.md` with `reviewers: ["codex"]`.
- [x] 4.3 Verify: `grep -rn "NO\*\* review-column marker" commands/` returns nothing.

## 5. `/ptp:review-fix` stays a non-writer, explicitly

- [x] 5.1 In `commands/review-fix.md` (step 7 marker mapping and the hard-rules bullet), keep "a frozen
      **code** review → **NO** marker" but replace the parenthetical justification "(there is no
      code-review column)" with the real reason: a single frozen-set fix pass is not a convergence proof,
      and its edits move the code fingerprint, so any existing `reviews/code.json` self-invalidates.
      Also delete the trailing clause **"exactly as a `kind = code` loop writes none"** on the same
      step-7 line — task 1.1 makes it false — replacing it with a note that the loop *does* now write
      `reviews/code.json` and that `/ptp:review-fix` is the deliberate exception.
- [x] 5.2 Verify: `grep -n "code" commands/review-fix.md` shows no claim that code markers do not exist.

## 6. `ptp-backlog-continue` — the skip check

- [x] 6.1 In `skills/ptp-backlog-continue/SKILL.md` § *The bare flow*, rewrite step 4 as the two-branch
      step (the marker-evaluation branch that `design.md` §4 calls *step 4a* — a name for step 4's first
      branch, **not** a separately numbered step): evaluate `reviews/code.json` per `ptp-review-loop`'s
      skip-eligibility predicate (cited, not restated), skip `/ptp:review-full` when eligible, otherwise
      drive it and require its convergence gate exactly as today. Do not renumber steps 1–3 or 5.
- [x] 6.2 Add the ordering paragraph immediately under step 4: the evaluation happens **here**, after
      step 2's flip and step 3's re-verification, per change folder, never hoisted and never cached across
      prefixes or stories — and state plainly that this ordering is what makes the checkbox flip
      self-invalidating.
- [x] 6.3 Update § *Driving `/ptp:archive`* → *Review-clean* so the evidence has two forms: this
      invocation's own converged `review-full`, or the verified marker (timestamp, reviewers, gateState,
      minSeverity, fingerprint verified at that moment). Keep "performed, never self-answered" and the
      withheld/declined behavior unchanged.
- [x] 6.4 Update § *Report contract* shapes 1 and 2 to distinguish review-skipped prefixes from reviewed
      ones, carry the marker evidence, forbid reporting a skip as a review that ran, forbid flattening a
      `PHASE1_DONE_CODEX_SKIPPED` marker, and require naming the ineligibility reason when a marker was
      present but unusable.
- [x] 6.5 Add one **Hard rule**: never skip `/ptp:review-full` on anything but an eligible marker, and
      never write, repair, or delete a marker from this command.
- [x] 6.6 Add two rows to § *Delegated methodology*: the marker schema, fingerprint, and skip-eligibility
      predicate → `ptp-review-loop`; the `review.minSeverity` resolution → the `/ptp:config` parameter
      registry (consumed, not owned). State that `codex.mode` is still **not** resolved here.
- [x] 6.7 Verify: `grep -n "codex.mode" skills/ptp-backlog-continue/SKILL.md` still shows the
      deliberately-not-resolved paragraph intact.

## 7. Command-file mirror and the producer note

- [x] 7.1 In `commands/backlog-continue.md` § *What this command does*, update the bare-invocation bullet
      so `/ptp:review-full` is described as run **unless an eligible `reviews/code.json` marker proves it
      redundant**, citing the skill rather than restating the predicate.
- [x] 7.2 In `skills/ptp-full-apply/SKILL.md` § *Terminal report*, add one sentence that each converged
      story's review agent leaves a `reviews/code.json` marker, so a later settle path can prove the
      review happened. Add no new report column and no new workflow argument.
- [x] 7.3 Verify: `grep -rn "reviews/code.json" commands/ skills/ agents/` lists exactly the files this
      change touched (`review-loop`, `review-full`, `review-loop.md`, `codex-review-loop.md`,
      `review-fix.md`, `backlog-continue` skill + command, `ptp-review.md`, `ptp-full-apply`), and no
      other file claims a code review writes no marker.

## 8. Final verification

- [x] 8.1 Run `npx -y openspec validate 0052_01_review-convergence-marker --strict` from the repo root and
      confirm it passes.
- [x] 8.2 Contradiction sweep: `grep -rn "no code-review column\|writes \*\*NO\*\*\|kind = code. writes NONE" commands/ skills/ agents/`
      returns nothing that still asserts a code review writes no marker.
- [x] 8.3 Confirm each `proposal.md` § *Success criteria* bullet maps to a written contract clause: the
      marker's existence and shape (tasks 1–3), fingerprint invalidation on contract or source edits
      (task 1.3 + the `review-loop` spec delta), the backlog-continue skip and its post-flip re-run
      (task 6), fail-closed degradation (tasks 1.4, 6.1), and the skip-reporting rules (task 6.4).
- [x] 8.4 Confirm no `workflows/*.js`, no `/ptp:status` file, and no telemetry contract was modified:
      `git status --porcelain` lists only the files named in tasks 1–7 (plus this change folder, which is
      gitignored here).

## 9. Condition 6 — reviewer sufficiency for the currently resolved `codex.mode`

Added after this change's code review found that the five-condition predicate accepts **any** converged
code marker — including the `gateState: "LOOP_DONE"` single-reviewer marker a standalone
`/ptp:review-loop` or `/ptp:codex-review-loop` writes — and would therefore let
`/ptp:backlog-continue` skip the two-phase `/ptp:review-full` that `codex.mode = required` makes
mandatory. See `design.md` §6 **A6**.

- [x] 9.1 In `skills/ptp-review-loop/SKILL.md` § *Code-marker skip eligibility*, change "all five of the
      following" to "all six of the following" and append **condition 6**: the marker's `reviewers` set
      must be sufficient for **the reviewer set a `/ptp:review-full` invoked at this moment would run**,
      per `ptp-codex-mode`'s decision contract resolved at check time — both halves of it, the layered
      `codex.mode` **and**, under `auto`, the `codex` CLI-presence test that contract already
      specifies — never a mode or CLI verdict cached from, stamped into, or inferred from the marker,
      both being changeable between the marker's write and this check. Define sufficiency by the number
      of phases that contract yields, not by the mode string:
      - **two phases** (`codex.mode = required`; `codex.mode = auto` with `codex` present on PATH) →
        `reviewers` MUST contain **both** `"superpowers"` and `"codex"`, the two agents a completed
        two-phase run always comprises in either `roles.main` direction. **No** single-reviewer marker
        qualifies: neither the `["superpowers"]` `"LOOP_DONE"` a standalone `/ptp:review-loop` writes,
        nor the `["codex"]` `"LOOP_DONE"` a standalone `/ptp:codex-review-loop` writes, nor a
        `"PHASE1_DONE_CODEX_SKIPPED"` marker written while the CLI was absent — a lone `"codex"` being
        no more sufficient than a lone `"superpowers"`.
      - **one phase** (`codex.mode = off`; `codex.mode = auto` with `codex` absent) → a single-reviewer
        marker is sufficient, preserving the narrowed `PHASE1_DONE_CODEX_SKIPPED` eligibility of
        `design.md` §6 A1.
      State the load-bearing-field rule explicitly: `reviewers` decides, `gateState` stays
      reported-never-deciding, so "only `BOTH_PHASES_DONE` qualifies under a two-phase mode" is written
      as a **consequence** for producible markers rather than as a second test. Add
      `reviewer-insufficient` to the *Fail-closed* rule's list of ineligible outcomes, and add the
      reason to the *Reporting obligation*.
- [x] 9.2 In the same section, narrow condition 2's clause so it no longer reads as a blanket ban:
      `gateState` is reported and does not decide **condition 2**, reviewer sufficiency being decided
      solely by condition 6. Make the same narrowing in the § *Hard rules* bullet ("The five conjunctive
      conditions …" → six) and in the skill's frontmatter `description` ("the five-condition predicate"
      → six-condition).
- [x] 9.3 In `skills/ptp-backlog-continue/SKILL.md`, update every site that enumerates or counts the
      conditions — § *The bare flow* step 4 (currently "its five conjunctive conditions, cited here and
      …"), the § *Hard rules* bullet ("`ptp-review-loop`'s five-condition predicate"), and the
      § *Delegated methodology* row ("the five-condition skip-eligibility predicate") — to six.
- [x] 9.4 In the same skill, narrow the two `codex.mode` statements that condition 6 now contradicts:
      § *Codex mode*'s "**neither resolves nor gates on `codex.mode`**" and the step-2/3 precondition
      note's "this command neither re-resolves it nor gates on it". Replace the blanket claim with the
      accurate one: the command performs exactly one **read-only** `ptp-codex-mode` resolution — the
      mode and, under `auto`, that contract's `codex` CLI-presence test — at step
      4, solely to evaluate the skip predicate's condition 6 — it still gates on the mode nowhere, still
      passes no pre-resolved mode to anything, and the `/ptp:review-full` it may go on to invoke still
      resolves and applies the mode itself. Keep the existing consequence paragraph (a `required` +
      `codex`-missing STOP still surfaces from inside `/ptp:review-full`, after the checkbox sign-off)
      intact.
- [x] 9.4b In the same skill's § *Delegated methodology* table, narrow the **third** site carrying the
      blanket claim — the `review.minSeverity` row's trailing clause "and `codex.mode` is still
      **not** resolved by this skill (see § *Codex mode*)", written by task 6.6 and now false — to the
      same accurate statement 9.4 installs: `codex.mode` is resolved here **exactly once, read-only, at
      step 4, for the skip predicate's condition 6 and nothing else**, its ownership (the gate, the
      model/effort keys, the mode-skip terminal state) remaining `ptp-codex-mode`'s in the row above.
      Task 6.6's original instruction is superseded by this task; do not re-add the blanket claim.
- [x] 9.5 In `skills/ptp-backlog-continue/SKILL.md` § *Report contract*, add reviewer insufficiency under
      the currently resolved `codex.mode` to the enumerated ineligibility reasons a report must name.
- [x] 9.6 In `skills/ptp-backlog/SKILL.md` (the `in-review → done` guard's citation of the predicate),
      change "five-condition skip-eligibility predicate" to "six-condition". Change nothing else in that
      file — it cites the predicate, it does not own it.
- [x] 9.7 Verify — every site that lists or counts the conditions carries six, and the mode is resolved
      at check time:
      - `grep -rn "five[- ]condition\|five conjunctive\|all five of the" skills/ commands/ agents/`
        returns nothing referring to this predicate (the `ptp-telemetry-stop` "five conjuncts" hits are
        unrelated and must remain).
      - `grep -n "condition 6\|reviewers.*sufficient\|resolved at check time" skills/ptp-review-loop/SKILL.md`
        shows condition 6 defined once, in § *Code-marker skip eligibility*.
      - `grep -n "neither resolves nor gates\|neither re-resolves it nor gates\|not\*\* resolved by this skill" skills/ptp-backlog-continue/SKILL.md`
        returns nothing — all three blanket-claim sites (§ *Codex mode*, the step-2/3 precondition note,
        and the § *Delegated methodology* row) now carry the narrowed read-only statement.
      - Manual check: no site tells a reader to use a `codex.mode` recorded in, or carried alongside, the
        marker; the marker schema and field table in § *Review-convergence marker* gained **no** new
        field; and `skills/ptp-backlog-continue/SKILL.md` states the resolution is read-only and
        predicate-scoped.
- [x] 9.8 Re-run `npx -y openspec validate 0052_01_review-convergence-marker --strict` and confirm it
      still passes.
