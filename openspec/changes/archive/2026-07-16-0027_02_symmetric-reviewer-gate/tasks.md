# Tasks — 0027_02_symmetric-reviewer-gate

## 1. Add the symmetric invariant to ptp-codex-mode
- [x] 1.1 In `skills/ptp-codex-mode/SKILL.md`, add a section stating the invariant: **the MAIN
      agent's phase always runs; only the REVIEWER agent's phase is gated**, with main/reviewer
      resolved by `ptp-agent-roles` (0027_01).
- [x] 1.2 Reference `ptp-agent-roles` as the source that names the reviewer the gate applies to.

## 2. Restate today's behavior as the reviewer=codex case
- [x] 2.1 Under a "reviewer = codex (default; main=claude)" heading, restate the existing
      `codex.mode` decision table verbatim (required → run/STOP; auto → run-if-PATH/else
      skip+report; off → skip without probe), the `codex --version` probe, the non-silent-skip
      lines (`Codex phase skipped (mode=off)` / `(mode=auto, codex not found)`), and the
      mode-skip terminal state (`PHASE 1 DONE — CODEX SKIPPED (mode=…)`) — byte-identical to
      today.
- [x] 2.2 Confirm the `codex exec -s read-only [-m <model>][-c model_reasoning_effort=<effort>] -`
      flag-append rule and `codex.model`/`codex.reasoningEffort` resolution remain owned by this
      skill, unchanged.

## 3. Specify the reviewer=claude case
- [x] 3.1 Under a "reviewer = claude (main=codex)" heading, state that the reviewer is the
      Superpowers review loop and **always runs** (mirroring today's always-run Superpowers
      phase).
- [x] 3.2 State that for a Claude reviewer, `codex.mode` is NOT consulted, there is no
      `codex --version` probe, and no `codex exec` invocation.

## 4. State the composition rule
- [x] 4.1 Add a single explicit statement: `codex.mode` concerns the Codex CLI and gates the
      reviewer phase **iff** the reviewer is Codex; it never gates a Claude phase.
- [x] 4.2 Add a scope fence: main-agent-as-Codex invocation — including how
      `codex.mode`/`codex.model`/`codex.reasoningEffort` govern a *main* Codex — is out of scope
      here (slice 0027_04); in this slice codex.* only ever concern a Codex *reviewer*.

## 5. Generalize skip/terminal vocabulary (contract only)
- [x] 5.1 Generalize the descriptions of the skip line and terminal state in the contract so they
      name the actual reviewer, while keeping the reviewer=codex strings identical to today; do
      NOT edit any orchestrator print site (that is 0027_03).

## 6. Guard scope
- [x] 6.1 Verify (grep/diff) that no `*-full` orchestrator command/skill (`review-full`,
      `review-plan-full`, `review-brainstorm-full`, `review-prd-full`) and no `full*`-family
      file is modified in this change; only `skills/ptp-codex-mode/SKILL.md` changes.

## 7. Validate
- [x] 7.1 Run `npx -y openspec validate 0027_02_symmetric-reviewer-gate --strict` and fix any
      errors without changing direction.

## 8. Verification (maps to Success criteria)
- [x] 8.1 Confirm the invariant is stated, the reviewer=codex path is byte-identical to today,
      the reviewer=claude path says "always runs; no codex.* consulted," all Codex mechanics
      remain here, and no orchestrator file changed. (Maps to proposal.md `## Success criteria`.)
