# Tasks — 0049_01_fix-effort-evaluation

All edits are prompt/contract prose. Two files are touched: `commands/effort.md` (authority) and
`commands/plan.md` (pointer only). No skill, no workflow, no consumer.

## 1. Add the mode selector to `commands/effort.md`

- [x] 1.1 In `commands/effort.md`, under the existing `## Inputs` section, after the
      `Resolve $ARGUMENTS as a change selector…` paragraph, add a short **Mode** paragraph: the
      command has two modes, `apply` (default) and `fix`, selected by an explicit `mode:` token in
      the invocation (`mode:fix` / `mode:apply`); with no `mode:` token the command behaves exactly
      as documented in the sections below.
- [x] 1.2 In the same paragraph, state the forgiving-reader rule: a `mode:` value outside
      `{apply, fix}` is **reported and treated as `apply`**, never stopping the command — matching
      the posture `ptp-codex-mode` and `ptp-agent-roles` use for out-of-enum config values.
- [x] 1.3 In the same paragraph, state that the `mode:` token is a per-invocation token that is
      recognized and **removed from `$ARGUMENTS` before** the remainder is handed to
      `ptp-change-selector` (matching `rounds:{count}` / `fast:on`), so it is never resolved as part
      of the selector; and that after stripping, an **empty** remainder is legal — the selector-less
      programmatic fix invocation, which resolves no change folder.
- [x] 1.3a In the same paragraph, add one sentence stating that everything from `## Branch safety`
      through `## Hard rules` is the **apply** rubric — naming `## Branch safety`, step 6's
      `effort.md` write, and the `## Hard rules` "writes exactly one file" line as apply-scoped —
      and that fix mode is defined in the `## Fix mode (mode:fix)` section added by task 2.
- [x] 1.4 Verify: `commands/effort.md` steps 1–6, the step-3 signal table, the step-4 decision
      table, the round-down trigger prose, and the `## Hard rules` list are **textually unchanged**
      (`git diff commands/effort.md` shows additions only in the Inputs paragraph and the new
      trailing section).

## 2. Add the `## Fix mode (mode:fix)` section to `commands/effort.md`

Add one new top-level section **after** the existing `## Hard rules`, with the sub-parts below.

- [x] 2.1 **Purpose + inputs.** State that fix mode scores the model+effort for *fixing* a review's
      findings, and that its input is a **frozen set of confirmed findings supplied by the caller**
      plus (when a selector resolves) the change artifacts. State that fix mode never runs a
      review, never confirms a finding, and never invents one — confirmation is the caller's
      precondition.
- [x] 2.2 **Empty-set outcome.** State that an absent or empty frozen set produces **no**
      recommendation, is reported in one line, and is **not** an error, so the caller keeps
      whatever dispatch target it already uses.
- [x] 2.3 **Signal 1 — finding count.** Add the table from `design.md` §4.1 (1–2 ⇒ low effort; 3–8
      ⇒ medium; >8 ⇒ high), noting the count is taken **after** confirmation.
- [x] 2.4 **Signal 2 — severity mix.** Add the table from `design.md` §4.2, defining *ceiling* as
      the highest severity present (not the modal one) and including the `≥3 findings at the
      ceiling ⇒ +1 effort tier` row.
- [x] 2.5 **Signal 3 — file count and spread.** Add the table from `design.md` §4.3, defining
      *surface* as the kind of artifact touched (`commands/`, `skills/`, spec deltas, `workflows/`,
      source), stating that spread outweighs raw count, and including the row that a spec-delta
      edit counts as `+1` spread for its re-validation coupling.
- [x] 2.6 **Signal 4 — transcription vs open design judgment.** Define both terms per `design.md`
      §4.4 and add its table (all transcription ⇒ round down; any open judgment ⇒ no round-down;
      most open judgment ⇒ +1 model tier). State the test is *is any decision left open?*, not a
      keyword test.
- [x] 2.7 **Two dials + anchor table.** State that model and effort are two independent dials —
      independent meaning neither is computed from the other — with a primary signal split (model
      primarily from signals 2–3, effort primarily from signals 1 and 4) plus the two
      cross-contributions from `design.md` §5.1 stated explicitly: `≥3` findings at the ceiling
      severity adds one effort tier, and file count and spread point at an effort level as well as
      at a model; add the eight-row calibration table
      from `design.md` §5.2 verbatim; state it is a **non-exhaustive anchor set** and that the more
      specific row wins on a multi-row match.
- [x] 2.7a **Order of operations.** State the three-step order from `design.md` §5.2 — (1) select
      the anchor row; (2) apply the **single** cumulative tier adjustment (`≥3` at the ceiling
      severity ⇒ `+1` effort tier, applied once, never to the model dial), stating that the spread
      signal is consumed at step 1 as an anchor-selection input and that its `+1 file of spread`
      rule for spec-delta edits feeds that step's file count, so no spread result applies twice;
      (3) apply the round-down last, subject to its bounds and the carve-out — and include the
      worked three-concrete-`high`-findings example that resolves to `opus.high`, so anchor row and
      tier adjustment can never be read as two competing answers.
- [x] 2.7b **Executional risk is not a fifth signal.** State that the executional-risk test
      (concurrency, invariants, security, auth, data migration) is a one-directional **safety
      override** applied at step 3 — able only to hold or raise the effort dial, never to lower
      either dial — and is deliberately **not** one of the four scoring signals and not an input to
      anchor selection or tier adjustment.
- [x] 2.8 **Vocabulary pin.** State that models are exactly `haiku`/`sonnet`/`opus` and efforts
      exactly `low`/`medium`/`high`/`xhigh` — no new token, no second machine format, no fix-only
      scale.
- [x] 2.9 **Round-down trigger + carve-out.** State the trigger (every confirmed finding is a
      transcription ⇒ effort down exactly one step, named in the justification) and its four
      bounds from `design.md` §5.3: EFFORT dial only; one step with `low` as floor; not applied
      twice to a row that already encodes it; executional-risk carve-out (concurrency, invariants,
      security, auth, data migration keep `high`/`xhigh`) which **outranks** the round-down.
- [x] 2.10 **Review-kind notes.** Add the three one-line notes from `design.md` §7 (code /
      artifact / brainstorm), keeping the four signals shared rather than forking the rubric.
- [x] 2.11 **Fallback.** State that indeterminate signals fall back to `opus.high` with the
      fallback named in the justification, matching the existing missing/unparseable-`effort.md`
      default.
- [x] 2.12 **Output contract.** State the two-part block (line 1 exactly `{model}.{effort}`,
      lowercase dot-joined, no prefix/suffix/label/backticks; line 2 empty; lines 3+ a 1–4 sentence
      justification naming the deciding signals) and include the `design.md` §8 example.
- [x] 2.13 **No-write rule.** State that fix mode runs **no** branch guard (the `## Branch safety`
      preamble exists to protect the `effort.md` write, which fix mode never performs, so fix mode
      never stashes, switches, or cuts a branch) and writes **no** file: it never writes, overwrites,
      or truncates `openspec/changes/<id>/effort.md` (which stays the apply recommendation
      `/ptp:apply` and `ptp-full-apply` read) and creates no durable sibling artifact, because a
      fix score is valid only for the frozen set that produced it.
- [x] 2.14 **`roles.main=codex` branch.** State that the runtime model comes from `codex.model` and
      the runtime reasoning effort **solely** from `codex.reasoningEffort`; that a fix
      recommendation is **never** derived into, defaulted into, or substituted for the
      `-c model_reasoning_effort` value (its dial includes `xhigh`, absent from the Codex scale
      `minimal`/`low`/`medium`/`high`); and that the fix recommendation MAY inform an **optional
      natural-language prompt hint** only, with the `{model}.{effort}` line still emitted in the
      Claude vocabulary.
- [x] 2.15 **No-consumer-wiring note.** State that this section defines a contract only: no fix
      runner reads it yet, `/ptp:review-fix` still dispatches at `opus.high`, and
      `ptp-full-apply`'s review agent is still hardcoded `opus`.

## 3. State the divergence from apply scoring inside `commands/effort.md`

Add as a titled sub-part of the fix-mode section (so it cannot be trimmed as commentary).

- [x] 3.1 State that the apply task-count signal (`>30` / `15–30` / `<15`) and the
      spec-delta-file-count signal (`>3` ⇒ `+1` tier) are **not** inputs to fix scoring, because
      they have **no defined value** over a finding set.
- [x] 3.2 Record the counter-example verbatim: a 40-task apply scored `opus.high` can yield three
      trivial `low` fixes, so the apply score's biggest input is silent about the fix job.
- [x] 3.3 State that the fix target is computed **independently** of the change's apply target — it
      is **neither floored at nor capped by** it — and that landing above or below the apply
      recommendation on either dial is legal.
- [x] 3.4 Record the second counter-example: a change scored `sonnet.medium` can attract one
      architectural `high`-severity finding whose remedy is genuine `opus` work, which is why
      capping is rejected.
- [x] 3.5 State what **is** inherited — structure, not thresholds: two independent dials, the same
      token vocabulary, the non-exhaustive-anchor reading, a one-step round-down on a
      no-design-judgment-left condition, and the executional-risk carve-out.

## 4. Mirror-pointer in `commands/plan.md`

- [x] 4.1 In `commands/plan.md`, locate the existing *Model + effort rubric for `/ptp:apply`*
      section (the mirror the `effort-rubric` capability governs).
- [x] 4.2 Append 2–3 sentences stating that this mirror covers **apply** scoring only; that
      `/ptp:effort … mode:fix` scores fixing a frozen set of confirmed review findings under a
      different rubric (four signals: finding count, severity mix, file count and spread,
      transcription vs open judgment); and that the fix rubric is defined **only** in
      `commands/effort.md`, which remains authoritative.
- [x] 4.3 Verify no fix table, threshold, or trigger is **copied** into `commands/plan.md` — the
      addition is a pointer, so the two files cannot drift on fix content.

## 5. Guard the no-consumer-wiring invariant

- [x] 5.1 Run `git status --porcelain` and confirm exactly two tracked source files are modified:
      `commands/effort.md` and `commands/plan.md` (plus the untracked `openspec/changes/0049_01_*/`
      artifacts).
- [x] 5.2 Grep-verify the hardcoded targets are intact: `commands/review-fix.md` still contains
      `opus.high`, `commands/review-loop.md` and `commands/review-full.md` still contain
      `opus.high`, and `skills/ptp-full-apply/SKILL.md` + `commands/full-apply.md` +
      `workflows/ptp-full-apply.js` still carry the hardcoded `opus` review agent.
- [x] 5.3 Grep-verify no edit landed in `skills/ptp-run-at-model/`, `skills/ptp-review-loop/`,
      `skills/ptp-agent-roles/`, `skills/ptp-codex-mode/`, or `skills/ptp-full-apply/`.
- [x] 5.4 Confirm no `skills/ptp-effort/` directory was created and `README.md` is unmodified (no
      config key and no command was added).

## Verification

- [x] V.1 `npx -y openspec validate 0049_01_fix-effort-evaluation --strict` passes.
- [x] V.2 Read back the new `## Fix mode (mode:fix)` section and confirm each *Success criteria*
      bullet in `proposal.md` is discharged: four named signals present; both divergence
      prohibitions stated with their counter-examples; the no-write rule stated; the codex
      prompt-hint-only rule stated; line 1 of the documented block parses as `{model}.{effort}` in
      the unchanged vocabulary.
- [x] V.3 `git diff commands/effort.md` shows the apply rubric (steps 1–6, both tables, the
      round-down prose, `## Hard rules`) with **zero** modified lines — additions only.
