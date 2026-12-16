# Tasks — 0036_03_backlog-edit-and-recovery

Sequential. Each task is independently verifiable. This slice **consumes** the schema, validator, and
IO protocol from `0036_01_backlog-schema-skill-view` and the detection contract from
`0036_02_backlog-add-and-detection` — it must not redefine any part of either. Every contribution to
`skills/ptp-backlog/SKILL.md` is **additive**: no text written by `0036_01` or `0036_02` is rewritten.

## 1. Preconditions

- [x] 1.1 Confirm `skills/ptp-backlog/SKILL.md` exists and read its schema section, the entry field
      list (`status`, `changeEpics`, `attributionWarnings`, `runBaseline`, `dependsOn`,
      `dependencyEvidence`, `dependencyRejected`, `notes`), the whole-file read-modify-write IO
      protocol, and the validator's defect list. **Verify:** every field and rule this slice cites
      resolves to real text in that file; if the file does not exist, **STOP** — this slice cannot
      land before `0036_01`.
- [x] 1.2 Confirm the dependency-detection contract from `0036_02` is present (bidirectional
      analysis, additive-only, rejection check on the entry written to, `pending`/`blocked`/
      `cancelled` target restriction, whole-candidate-set cycle check with atomic refusal, reporting
      obligations). **Verify:** the section titles this slice references resolve; if absent, **STOP**.
- [x] 1.2a Record `0036_02`'s two rules this slice must honour verbatim rather than re-derive: (i) the
      **writer-eligible structural defects** set — `unknown-id`, `self-edge`, `cycle`,
      `depends-and-rejected`, and a `malformed-entry` on a non-`id` field — and its rule that any of
      them in the loaded file **suppresses detection** while the writer's own write proceeds; and
      (ii) the **already-present-edge precedence** — an edge already in the write-target's
      `dependsOn` is settled as a no-op **before** every refusal check including the target-status
      check. **Verify:** both rules resolve to real text in `skills/ptp-backlog/SKILL.md`; use
      `0036_02`'s own term for the defect set and never the phrase "graph-level", since one member is
      not a graph defect. If either rule is absent, **STOP** — this slice must not restate a second
      version of it.
- [x] 1.3 Read `commands/backlog-add.md` (from `0036_02`) and record its invocation shape — whether
      it wraps its work in a `ptp-run-at-model` main run, at what target, and whether it honours
      `model:`. **Verify:** `/ptp:backlog-edit` is written to the *same* shape; if `0036_02` chose a
      shape other than "one `ptp-run-at-model` main run at `opus.high`, `model:` honoured", adopt
      `0036_02`'s and note the deviation from `design.md` §2 in the task report.
- [x] 1.4 Confirm `ptp-backlog` owns a single definition of the `openspec/changes/` 4-digit prefix
      set used for `runBaseline`. **Verify:** reconciliation can cite that definition rather than
      restate one; if `0036_01` did not define it, add the definition to `ptp-backlog` in task 3.1
      as `design.md` §5.2 recommends (active **and** archived prefixes, mirroring
      `ptp-change-selector` §4) and say so in the report. Either way there SHALL be exactly one such
      definition and it SHALL live in `ptp-backlog` — this slice never carries a second, local one.

## 2. `skills/ptp-backlog/SKILL.md` — status transitions and their guards

- [x] 2.1 Add a new top-level section **Status transitions and their guards** carrying the complete
      seven-row transition table with a performer column (`/ptp:backlog-run` for the three runner
      rows; `/ptp:backlog-edit` for the four user rows). **Verify:** all seven rows are present and
      each names its performer; no existing section is rewritten.
- [x] 2.2 State the refusal rules: every runner-only row requested through `/ptp:backlog-edit` is
      refused naming the row and its performer; every transition absent from the table is refused,
      with `done → pending`, `done → in-progress`, `blocked → done`, `cancelled → done`,
      `cancelled → blocked`, and `pending → done` named explicitly; a status write that changes
      nothing is refused as a no-op. **Verify:** each named transition appears in the refusal list.
- [x] 2.3 State that `done → cancelled` is permitted and unconditional, because the "any →
      `cancelled`" row names `blocked` and stale `in-progress` as its only gated sources.
      **Verify:** the sentence is present and does not contradict 2.2's list.
- [x] 2.4 Write **guard 1** (`blocked → pending`): retain `changeEpics` in full (never clear, prune,
      or relabel); require the acknowledgement that the prior attempt's unconverged slices were
      resolved via `/ptp:review-full` or abandoned; refuse without it and list the retained ids; state
      that the acknowledgement is report-time only and that v1 persists no resolution field, no
      attempt id, no attempt boundary, and no per-attempt grouping; state that no `runBaseline` step
      is performed because the runner's terminal write already cleared it. **Verify:** all five
      clauses are present.
- [x] 2.5 Write **guard 2** (`any → cancelled`): unconditional from `pending` and from `done`;
      guard 1's acknowledgement from `blocked`, with `changeEpics` and `attributionWarnings`
      surviving unchanged; from a stale `in-progress`, the full recovery machinery plus the
      acknowledgement plus the mandatory `runBaseline` clear, justified by `cancelled` being terminal
      and never taken by the runner. State that when the post-reconciliation state is the
      availability table's ungated first row (no `changeEpics` ids, no `attributionWarnings`) **no
      disposition is required or offered** and the cancellation proceeds on the acknowledgement
      alone, still clearing `runBaseline` — so an empty stale entry is never uncancellable. Add the
      two pinned rules: the disposition governs the ids while the cancellation governs the status,
      and `rerun anyway` is not offered in a cancellation edit. **Verify:** the four source statuses
      are each addressed, the empty-state cancellation clause is present, and both pinned rules
      appear.
- [x] 2.6 Write **guard 3** (`cancelled → pending`): the refusal while any entry listing this id in
      `dependsOn` is `in-progress` or `done`, naming those dependents; exactly two bypasses (drop the
      stale edge on the dependent; or accept the inversion in one edit recording the already-run
      dependents in the revived entry's `notes`); an explicit "no flag, no force switch, no third
      path" sentence; and the statement that revival is unconditional when every dependent is
      `pending`, `blocked`, or `cancelled`. **Verify:** both bypasses and the no-third-path sentence
      are present.
- [x] 2.7 State that explicit user edits may target an entry in any status, and that §4.2's
      `pending`/`blocked`/`cancelled` target restriction binds **detection's automatic writes only** —
      without which guard 3's bypass 1 (which edits a `done` or `in-progress` dependent) would be
      unreachable. **Verify:** the sentence names bypass 1 as the reason.

## 3. `skills/ptp-backlog/SKILL.md` — recovery and reconciliation

- [x] 3.1 Add a new top-level section **Recovery and reconciliation** opening with the definition of
      a **stale `in-progress` entry** (status `in-progress` **and** `runBaseline` non-null) and the
      invariant that a lingering `runBaseline` means an un-reconciled crashed run and nothing else
      **once no backlog run is live**. State that a live run presents the identical on-disk state,
      that v1 has no locking, that invoking `/ptp:backlog-edit` on such an entry is the user's
      attestation that no run is live, and that the report and every gate refusal word the condition
      conditionally exactly as `/ptp:backlog` (`0036_01`) does rather than asserting a crash.
      **Verify:** the definition, the invariant sentence, and the live-run attestation clause are all
      present, and no sentence asserts a crash unconditionally.
- [x] 3.2 Write the reconciliation algorithm: compute the current prefix set using the identical
      definition the snapshot used (cite `ptp-backlog`'s own definition; do not restate a second
      one); `recovered = current \ runBaseline`; per prefix in ascending order — skip if already in
      `attributionWarnings`, keep the existing attribution if already in `changeEpics`, otherwise
      append as `folder-diff-unconfirmed`; remove nothing and relabel nothing. **Verify:** the skip
      rule cites the never-union rationale and the keep rule cites never-downgrades-provenance.
- [x] 3.3 State the hand-edit edge case: `in-progress` with a null `runBaseline` is not reconciled
      (nothing to diff), the gate still applies on the entry's existing holdings, and any refusal
      says no diff was possible. State that the gate's trigger is therefore **`in-progress` with a
      status-changing instruction**, not *stale* — reconciliation is the part conditioned on a
      non-null baseline — so the null-baseline entry cannot slip past the gate. **Verify:** all three
      clauses appear and the gate trigger is written as `in-progress`, not `stale`.
- [x] 3.4 Write the **gate**: an ordinary reset is refused while the entry holds any `changeEpics` id
      whatever its attribution, **or** any undispositioned `attributionWarnings` entry — with the
      "ids exist, not unconfirmed ids exist" rationale and the crash-between-`changeEpics`-and-status
      window that makes it necessary. **Verify:** both halves of the key and the rationale are
      present.
- [x] 3.5 Write the **availability table** verbatim in its four rows, with the `confirmed` /
      `provisional` definitions above it and the `disown`-withheld rationale below it, plus the
      sentence that `attributionWarnings` are dispositioned in the same edit in every gated row and
      the paragraph explaining why the warnings-only row is not a dead case. **Verify:** four rows,
      both definitions, and both explanatory paragraphs are present.
- [x] 3.6 Write the **disposition outcomes**: `claim` (only `folder-diff-unconfirmed` ids relabelled
      to `user-confirmed-reconciliation`, every already-confirmed id — `terminal-report` *and*
      pre-existing `user-confirmed-reconciliation` — untouched, status `blocked`); `disown` (only
      provisional ids dropped, every confirmed id retained unchanged, status `pending`, offered only
      per the table); `rerun anyway` (all
      ids retained and unrelabelled, status `pending`, duplication acknowledged in the report);
      `promote` and `dismiss` per warned prefix, with `promote`'s already-in-`changeEpics` case
      pinned (the warning is still removed, the existing element keeps its attribution, and no second
      element is appended, since ids are unique within the array). **Verify:** each row states its
      per-attribution outcome and its status, `promote`/`dismiss` are stated as per-prefix, and the
      duplicate-prefix case is covered.
- [x] 3.7 Write the **combination rules** for an id disposition plus warning dispositions: `claim` +
      any → `blocked`; `rerun anyway` + any → `pending`; `disown` + `dismiss` only → `pending`;
      `disown` + any `promote` → refused as self-contradictory; warnings-only with any `promote` →
      `blocked`, all `dismiss` → `pending`. **Verify:** all six combinations appear.
- [x] 3.8 State that **every settling edit clears `runBaseline` in the same write** — any
      disposition, the ungated reset of the first table row, and a cancellation — with the three
      consequences of failing to (the view keeps flagging a settled entry, guard 2 re-gates it, and a
      later `/ptp:backlog-run` overwrites the stale baseline and destroys evidence). **Verify:** the
      ungated-reset case is named explicitly, not only the dispositions.
- [x] 3.9 Write the **never-yields-`done`** rule with its full justification (`processed` requires
      code-review convergence; `ptp-review-loop` writes markers for `brainstorm`/`artifact`/`prd` and
      none for `code`; a wrongly-`done` epic satisfies dependents' edges) and name the durable
      code-review marker as the v2 seam. **Verify:** the `kind = code` fact and the v2 seam sentence
      are both present.
- [x] 3.10 State that an instruction against a gated entry that does not unambiguously name an
      offered disposition is **refused with the offered dispositions printed** — a refusal, not a
      clarifying question, preserving the autonomous contract. **Verify:** the sentence appears and
      says "refuse", not "ask".

## 4. `commands/backlog-edit.md`

- [x] 4.1 Create the file with frontmatter (`description`, `argument-hint`
      `"<BK-NNNN> <what to change>"`) matching the house style of `commands/backlog-add.md`.
      **Verify:** both frontmatter keys are present and the file is discovered without a manifest
      edit.
- [x] 4.2 Write the outer-session preamble in order: parse and strip the optional `model:` override
      per `ptp-run-at-model` (invalid or duplicated → STOP before the guard and before any spawn);
      require a positional backlog id **and** a non-empty edit instruction in the remaining text,
      STOPping in the outer session before the guard and before any spawn when either is missing —
      the same shape as `/ptp:backlog-add`'s empty-request STOP recorded in task 1.3; the
      `ptp-branch-guard` preamble; then one `ptp-run-at-model` main run at the resolved target
      (default `opus.high`, or the shape task 1.3 recorded) whose prompt states the main run's own
      branch guard is a no-op and it must not launch `ptp-branch-prep`. State that the main run
      starts no further main run. **Verify:** the ordering is explicit, the token grammar is
      referenced rather than restated, and the no-further-main-run sentence is present.
- [x] 4.3 State the argument grammar: required first positional backlog id, free-text remainder,
      exactly one entry per invocation, and refusal on a missing positional id, an unknown positional
      id, or more than one **positional** id — ids named inside the free-text instruction are
      mutation operands (an edge edit names one) and are never counted as additional targets. State
      that backlog ids are **not** routed through `ptp-change-selector`. **Verify:** all three
      refusals, the positional-only counting rule, and the selector statement are present.
- [x] 4.4 Write the eight-step fixed order (validate → resolve → classify → status legality then
      recovery gate → user
      edits → re-detection → single whole-file write → report), stating that an instruction resolving
      to no recognizable mutation is a refusal and that a refusal at any step leaves
      `openspec/backlog.json` byte-unchanged — a guarantee scoped to the backlog file, since the
      outer-session branch guard may already have cut a feature branch, so the command is never
      described as having left the repository untouched. In step 1, STOP **only** where `0036_01`'s validator obliges a writer to — any
      fatal problem, `duplicate-id`, and a `malformed-entry` on an entry's `id` — and proceed over
      the five writer-eligible structural defects (`unknown-id`, `self-edge`, `cycle`,
      `depends-and-rejected`, and a non-`id` `malformed-entry`), naming them by `0036_02`'s term and
      naming them in the report, because this command is the tool that repairs them. **Verify:** the
      steps are numbered in that order, the atomicity sentence is present, and the two validator
      classes are listed separately and match `0036_01`'s writer rule verbatim in effect. State in
      step 4 that transition legality is checked **before** the recovery gate, so an illegal request
      (notably `done` on a stale entry) is refused by the table rather than answered with an
      availability table no disposition could satisfy. **Verify:** the precedence sentence is
      present and names the `done`-on-a-stale-entry case.
- [x] 4.5 State the re-detection trigger and ordering: detection runs **after** the user's own edge
      edits, and **only** when the invocation changed `title`, `description`, `dependsOn`, or
      `dependencyRejected`; the report says whether it ran. Give the reason for the ordering (a
      just-rejected edge must be visible to the detector). **Verify:** the four trigger fields, the
      ordering, and the reason are present.
- [x] 4.5a State the inherited **suppression** rule: whatever the trigger says, re-detection does not
      run when the file **as loaded** carried any of the five writer-eligible structural defects; the
      user's edit still lands in the single write, no detected edge is written in that operation, and
      the report names the defect as the reason. State that suppression is keyed on the file as
      loaded (so the invocation that repairs the last defect is itself detection-free) and that it
      governs detection's candidates only — the user's own edge edits keep their unknown-id,
      self-edge, and cycle checks. **Verify:** the suppression rule cites `0036_02` as its owner
      rather than restating a second version, and the as-loaded keying and the
      does-not-relax-user-edge-checks clauses are both present.
- [x] 4.5b State the inherited **already-present-edge precedence**: a candidate already in the
      write-target's `dependsOn` is settled first as a no-op, ahead of every refusal check including
      the target-status check; on a `done` or `in-progress` target it is a silent no-op whose
      `dependencyEvidence` is left untouched and which is **not** reported as a `target-status`
      refusal. Note that `/ptp:backlog-edit` is the only place `0036_02` says this case is reachable.
      **Verify:** the precedence is stated as before-the-target-status-check, and the
      not-a-refusal consequence is explicit.
- [x] 4.6 Write the edge-edit rules: removal adds to `dependencyRejected` and deletes that edge's
      `dependencyEvidence` in the same write; a re-add clears the rejection in the same write and
      **writes no evidence** for the edge (an entry an earlier removal deleted stays absent; a
      residual entry a hand edit left behind is left exactly as found rather than cleared, matching
      `0036_02`'s treatment of residual entries); an id is never in both fields; user edge edits are
      subject to the same unknown-id / self-edge / whole-graph-cycle refusals with atomic rejection of
      the whole mutation — with the cycle check refusing only a cycle the mutation **introduces**, so
      a pre-existing cycle never blocks the edit that breaks it and a removal is never refused on
      cycle grounds. State that this introduces-only qualifier governs the **user's own mutation**
      and does not amend the detection contract's own atomic candidate-set cycle check, which needs
      no qualifier because a pre-existing cycle suppresses detection outright. **Verify:** all four
      rules appear, the residual-entry clause is present, the introduces-a-cycle qualifier is
      present, and it is explicitly scoped to user edge edits.
- [x] 4.7 Delegate the transition table, the three guards, and the recovery machinery to
      `skills/ptp-backlog/SKILL.md` **by reference**, restating none of it. **Verify:** the command
      file contains no copy of the transition table, the availability table, or the disposition
      outcomes.
- [x] 4.8 Write the report obligations of `design.md` §7, including "a refusal is never relayed as
      success" and the obligation to name every other entry re-detection modified and every candidate
      edge it refused. **Verify:** each bullet of §7 has a counterpart in the file.
- [x] 4.9 Add a hard-rules block: never commit, push, merge, archive, or deploy; never edit more than
      one target entry directly (reverse-edge writes by detection are the only other-entry writes,
      and they are reported); never set `done`; never ask clarifying questions. **Verify:** four
      rules present.

## 5. Docs and packaging

- [x] 5.1 Add the `/ptp:backlog-edit` entry to the README command catalog in the established
      bold-command + em-dash format, adjacent to the `/ptp:backlog-add` entry, naming the gate and
      the recovery dispositions in one sentence. **Verify:** the entry matches neighbouring entries'
      shape.
- [x] 5.2 Add the `/ptp:backlog-edit` line to the README Quick-reference card in the established
      `→ /ptp:backlog-edit <BK-NNNN> "<what to change>"   # comment` shape. **Verify:** alignment and
      comment style match the surrounding lines.
- [x] 5.3 Add a README version-history entry and bump the patch version in
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` together. **Verify:** both
      manifests carry the same new version and neither lists commands.
- [x] 5.4 Confirm no `plugin-docs` spec delta is required — its existing obligation already covers a
      new command's README entries. **Verify:** `openspec/specs/plugin-docs/spec.md` is unmodified by
      this slice.

## 6. Validation

- [x] 6.1 Run `npx -y openspec validate 0036_03_backlog-edit-and-recovery --strict` and fix any
      structural errors without changing direction. **Verify:** the command exits clean.
- [x] 6.2 Walk every scenario of the eleven requirements in `specs/backlog/spec.md` against the
      written command and skill
      text and confirm each has a corresponding rule. **Verify:** every scenario maps to a stated
      rule; any that does not is a gap to close before finishing.
- [x] 6.3 Confirm `ptp-change-selector`, `ptp-run-at-model`, `ptp-branch-guard`, `ptp-codex-mode`,
      and `ptp-parallel-fanout` are unmodified by this slice. **Verify:** a diff over
      `skills/` shows changes only under `skills/ptp-backlog/`.
