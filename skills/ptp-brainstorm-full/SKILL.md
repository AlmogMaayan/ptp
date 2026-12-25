---
name: ptp-brainstorm-full
description: Own the brainstorm-then-review flow, running exploration and its dual-reviewer review in one pass
---

# ptp-brainstorm-full — brainstorm-then-review two-phase orchestration

## Purpose

This skill is the orchestration contract behind the single `/ptp:brainstorm-full` command. It is the
union of `/ptp:brainstorm` and `/ptp:review-brainstorm-full`: it runs the brainstorm phase (producing
`brainstorm.md`) and — without a user re-invocation in between — continues into the dual-reviewer
(main agent + reviewer agent; default Claude + Codex) inline-fix brainstorm-review loop. The seam between the two commands is exactly
why this skill exists: the change id produced by the brainstorm phase is passed *explicitly* into the
review phase, so the review phase skips any scope-confirmation stop. "Run brainstorm and continue
without stopping to review-brainstorm-full."

The `/ptp:brainstorm-full` command is the thin front door; this skill holds the substance. The command
has already resolved `codex.mode`, allocated the change id, resolved both targets, and run the branch guard before invoking
this skill — the skill receives these as inputs and does **not** redo them.

---

## Inputs

| Input | Values | Source |
|-------|--------|--------|
| `request` | the original change request text (free-text path), or empty for the re-run-with-bare-id path | `$ARGUMENTS` from the command; threaded through to the Phase A brainstorm subagent so it brainstorms the actual request, not the lossy id slug. In the bare-id re-run path there is no request text — Phase A brainstorms from the change context (the id's `<desc>` and any existing `openspec/changes/<id>/` artifacts), exactly as `/ptp:brainstorm <id>` does. |
| `change-id` | fully-formed `XXXX_NN_<desc>` change id, or an epic container id `XXXX_00_<desc>` | Allocated/preserved by the outer session per `ptp-change-selector` §4 *Container writers*: free text allocates a fresh epic and yields its container id `XXXX_00_<desc>` (no story folder); a fully-formed id in `$ARGUMENTS`, story or container, is preserved verbatim; a `_00` id that names no folder STOPs, before any write, when its epic already has another container (the second-container STOP). |
| `codex.mode` decision | already-resolved mode decision from `ptp-codex-mode` | Resolved once in the outer session; threaded through to Phase B so the review subagent does not re-resolve it. |
| `target` | The Phase A target: a `<model>.<effort>` literal with its source | Resolved once by the caller's outer session: a valid `model:` override, else a valid `models.brainstorm` entry, else the score, per *Scored target* in `skills/ptp-run-at-model/references/family-default-target.md`. It has no built-in value. |
| `review-target` | The Phase B target: a `<model>.<effort>` literal with its source | Resolved once by the caller's outer session: the same override, else the same entry, else the built-in `opus.high`. It is never scored. |
| `scout` | `on` \| `off` | Resolved once by the command's outer session per the gate section (token, else `brainstorm.scout`). |

Phase A runs at `target` and Phase B at `review-target`, each via `ptp-run-at-model`. Right before each
of the two runs, print its target line by *Scored target*'s *Printing the target* rule. Under `main=codex`
neither is scored: both runs are `brainstorm` family runs, whoever calls this skill, and both inputs are
that family's Codex model and effort, with the sources that rule names. This skill
consumes both already-resolved inputs: it never scores, never reads `models.brainstorm` and does **not**
re-parse a `model:` token — the command's outer session parsed and stripped it (see the "Optional caller-side `model:` override token" section of
`ptp-run-at-model` for the token's grammar, validation, and refusal contract). This skill does not restate that grammar.

---

## Precondition

`codex.mode` is **pre-resolved** by the command's outer session. The skill does NOT re-resolve it.
The outer session guarantees:

- Under `required` with `codex` not on PATH: the command already STOPped before invoking this skill —
  this skill is never entered in that case.
- Under `auto` or `off`: this skill proceeds; Phase B applies the pre-resolved mode decision to
  determine whether the Codex loop runs.

---

## Scout pre-step (gated)

Apply the pre-resolved `scout`; the pre-step is `skills/ptp-run-at-model/references/scout-prestep.md`'s *Brainstorm scout pre-step*.

- Gate `off`: no pre-step runs, neither phase prompt carries part (i), and both are byte-identical to today's.
- Gate `on`: run the pre-step once, on the Phase A `ptp-run-at-model` call, and hold the checked map in the outer session. Phase A and Phase B each carry the same map as part (i), inline in `$WORK_PROMPT` under `main=codex`. The scout is never re-run for Phase B.
- Before Phase B, drop Phase B's part (i) with the pre-step's `scout map omitted: <reason>` line when a map line cites a path inside `openspec/changes/<change-id>/` or its epic container.
- A failed pre-step never STOPs.

---

## Learned insights read-back

Phase A carries part (j) and Phase B carries no part (j): only Phase A states assumptions, so only it receives learned insights (`ptp-learn` § *Read-back*).

- Right before the Phase A `ptp-run-at-model` call, the outer session runs `node scripts/ptp-learn.js [--workspace <root>] --list-insights` (named relative to the ptp checkout; `--workspace <root>` only when the command resolved a workspace root) and passes non-empty output verbatim as part (j) (`skills/ptp-run-at-model/references/learnings-readback.md`), inline in `$WORK_PROMPT` under `main=codex`.
- Empty output passes no part (j) and adds no line, so the Phase A prompt is byte-identical to today's.
- A non-zero exit passes no part (j), prints the single line `learned insights omitted: <reason>`, and never STOPs.

---

## Phase A — brainstorm

Invoke **`ptp-run-at-model`** at the resolved `target` with the work being the brainstorm-production steps
(steps 2–7 of `/ptp:brainstorm`). The subagent prompt MUST include the original `request` text (the
command's `$ARGUMENTS`) so the brainstorm operates on the actual request, not the lossy slug derived
for the change id. In the bare-id re-run path (no request text) the subagent brainstorms from the
change context — the id's `<desc>` and any existing `openspec/changes/<id>/` artifacts — exactly as
`/ptp:brainstorm <id>` does:

1. Load context — read `openspec/project.md` if present, run `npx -y openspec list` and
   `npx -y openspec list --specs` to see existing specs and in-flight changes; read
   `prompt.md` and `analysis.md` when present, as request context, located by `ptp-change-selector`
   §4c's lookup (the target folder first, then its epic container).
2. Invoke the `ptp-brainstorming` skill in autonomous mode on the passed-through `request`
   (no clarifying questions — make reasonable assumptions and document them inline).
3. Compare only material alternatives (what each changes, risk/blast radius, effort,
   reversibility, interaction with existing specs); when only one direction is viable, record that
   fact and the reason rather than manufacturing alternatives.
4. Decide: state the chosen direction and why, in 1–3 sentences.
5. Persist the decision capsule — decision, material alternatives each with its tradeoff and
   why it lost (or the single-direction reason), assumptions — to
   `openspec/changes/<change-id>/brainstorm.md` (create the directory if absent). Nothing else:
   no full design document, no implementation plan, no deliberation history. Write current truth
   only: replace a superseded capsule in place rather than appending to it.
   Then save `stages/brainstorm-run.json` beside it per
   `skills/ptp-run-at-model/references/authoring-run-records.md`.

   Prose in every markdown artifact this step writes follows skills/ptp-artifact-contract/SKILL.md §4 "Prose readability".

**Step 8's STOP and `/ptp:plan` recommendation are suppressed** — the brainstorm subagent writes
`brainstorm.md` and returns its terminal result to the outer session; the outer session continues to
the brainstorm-gate. The subagent prompt MUST carry: the original `request` text (so the brainstorm
targets the real request, not the id slug); the branch guard is a **no-op** (HEAD is already
on the feature branch from the outer guard); the subagent MUST NOT attempt to launch the
`ptp-branch-prep` workflow; the brainstorm work invokes `ptp-brainstorming` as an inline Skill
call — no nesting concern.

Relay the Phase A result: the absolute path of the written `brainstorm.md` (or the failure description
if the subagent did not write it), plus any record notice of that file.

**Codex work-prompt delivery (Phase A).** Under `main=codex`, the PTP-owned `ptp-brainstorming` skill
plus its closure must reach this Codex main run, per `ptp-run-at-model`'s *The `main=codex` direction*
and `ptp-skill-contract` § *Agent neutrality*, by one of that section's two delivery modes. The work prompt also names
`skills/ptp-run-at-model/references/authoring-run-records.md`, which item 5 applies.

---

## Brainstorm-gate

After Phase A returns, read `openspec/changes/<change-id>/brainstorm.md`:

- **Present** → proceed to Phase B.
- **Missing** → **STOP**. Do NOT invoke `ptp-run-at-model` for Phase B.
  Report: Phase A failed to write `brainstorm.md`. Recommend
  `/ptp:brainstorm <change-id>` to debug and produce the brainstorm manually, then re-run
  `/ptp:review-brainstorm-full <change-id>` for the review.

---

## Phase B — review (the `/ptp:review-brainstorm-full` flow)

**Only if the brainstorm-gate passed**, invoke **`ptp-run-at-model`** at the resolved `review-target` with the work
being "run the `ptp-review-brainstorm-full` skill over `<change-id>` with the pre-resolved
`codex.mode`." Pass the already-resolved `codex.mode` decision so the review subagent does not
re-resolve it.

The subagent prompt MUST carry:
- The branch guard is a **no-op** (HEAD is already on the feature branch).
- The change-folder existence check passes (`brainstorm.md` was just written by Phase A).
- `codex.mode` is pre-resolved: `<decision>`. Apply it directly; do NOT re-resolve via `ptp-codex-mode`.

The subagent runs the full `ptp-review-brainstorm-full` skill: Phase 1 main-agent brainstorm loop →
Phase-1-gates-Phase-2 gate → Phase 2 reviewer-agent brainstorm loop (gated for a Codex reviewer) →
combined terminal state + report. At the default `roles.main=claude` this is Phase 1 Claude →
Phase 2 Codex, byte-identical to before.

Relay the Phase B terminal state exactly as `ptp-review-brainstorm-full` emits it — never downgrade
or misreport it.

**Codex work-prompt delivery (Phase B).** Under `main=codex`, the PTP-owned `ptp-review-brainstorm-full`
skill plus its closure must reach this Codex main run, per `ptp-run-at-model`'s *The `main=codex`
direction* and `ptp-skill-contract` § *Agent neutrality*, by one of that section's two delivery modes.

---

## Terminal report

Report at whichever terminal point is reached:

| Terminal state | Meaning | Next-step recommendation |
|---|---|---|
| `BOTH PHASES DONE` | Phase A wrote brainstorm.md; Phase 1 (main agent) and Phase 2 (reviewer agent) both converged (default: Claude then Codex) | `/ptp:plan <change-id>` |
| `PHASE 1 DONE — CODEX SKIPPED (mode=…)` | Phase A wrote brainstorm.md; Phase 1 converged; a Codex reviewer skipped per `codex.mode` | `/ptp:plan <change-id>` |
| `ITERATION CAP REACHED` | Phase A wrote brainstorm.md; Phase 1 hit the iteration cap before converging; Phase 2 not started | Fix remaining Phase 1 findings → re-run `/ptp:review-brainstorm-full <change-id>` |
| `PHASE 2 ITERATION CAP REACHED` | Phase A wrote brainstorm.md; Phase 1 converged; Phase 2 hit the cap | Fix remaining Phase 2 findings → re-run `/ptp:review-brainstorm-full <change-id>` |
| `ARTIFACT BUDGET EXCEEDED` | Phase A wrote brainstorm.md; Phase 1 halted on the artifact budget; Phase 2 not started | Split the change: `/ptp:plan-multiple <change-id>` |
| `PHASE 2 ARTIFACT BUDGET EXCEEDED` | Phase A wrote brainstorm.md; Phase 1 converged; Phase 2 halted on the artifact budget | Split the change: `/ptp:plan-multiple <change-id>` |
| Brainstorm-gate STOP | Phase A completed but `brainstorm.md` is absent | Debug Phase A → run `/ptp:brainstorm <change-id>`, then re-run `/ptp:review-brainstorm-full <change-id>` |

Report format:
1. Phase A result — absolute path of `brainstorm.md` written (or gate-stop reason if missing), with any
   record notice Phase A returned.
2. Brainstorm-gate status.
3. Phase B combined terminal state and loop summary (per `ptp-review-brainstorm-full`'s report shape)
   — or omitted (with the gate-stop note) if the brainstorm-gate fired.
4. The relayed **review tally** — the aggregate Phase B's `ptp-review-brainstorm-full` returned,
   as the table it printed or, when only its `reviewTally` came back, drawn through the `tally` call
   (`skills/ptp-review-loop/references/review-tally-table.md`). Printed at **every** terminal state in the table above, the two caps
   (`ITERATION CAP REACHED`, `PHASE 2 ITERATION CAP REACHED`) and the two size halts
   (`ARTIFACT BUDGET EXCEEDED`, `PHASE 2 ARTIFACT BUDGET EXCEEDED`) included: a capped run is exactly when
   the counts matter most, so the tally is never dropped for not being green. On the
   **Brainstorm-gate STOP** row Phase B never ran and returned no tally, so this item is the
   non-table line `Review tally: unknown` — no caption, no header, no rows, no zero counts.
5. On either size halt only, the relayed **open findings** of the halted phase, `None` when the returned list is empty and `unknown` when none was returned, and on `ARTIFACT BUDGET EXCEEDED` the line `Second reviewer never ran: Phase 1 halted on the artifact budget.` Neither size halt starts the split it recommends.
6. The next-step recommendation (one of the seven rows above).

---

## Hard rules

- **Branch safety is the outer session's responsibility.** The command runs the `ptp-branch-guard`
  preamble before invoking this skill. The Phase A and Phase B subagents' own branch guards are
  **no-ops** — both subagent prompts MUST carry this note.
- **`codex.mode` is pre-resolved.** Do NOT invoke `ptp-codex-mode` in this skill. Apply the pre-
  resolved decision the command passed in.
- **Never re-allocate the change id.** The outer session allocated it; the skill uses it verbatim.
- **Brainstorm-gate blocks Phase B.** If `brainstorm.md` is missing after Phase A, do NOT invoke
  `ptp-run-at-model` for Phase B — STOP and report.
- **Never archive** the change. Archiving is always an explicit `/ptp:archive <id>` user action.
- **Never auto-commit** any edits made during brainstorming or brainstorm review.
- **Never re-confirm scope between phases.** The change id is passed explicitly; Phase B does not
  stop to ask the user.
- **No `openspec validate`.** A brainstorm precedes any proposal/spec — there is nothing to validate.
- **Relay terminal states accurately.** Do not collapse `PHASE 1 DONE — CODEX SKIPPED (mode=…)` into
  a plain done state — the mode-skip must remain visible in the terminal report.
- **Relay the review tally, never reconstruct it.** Print what Phase B's terminal result carried and
  nothing else. Never substitute **zero** counts for a tally that was not returned, never **recompute**
  the tally from `stages/` records, and never re-derive it from the phase summaries' prose — a missing
  tally renders `unknown` so a relay bug is visible instead of a plausible wrong number.
- **One `ptp-run-at-model` call per phase.** Phase A and Phase B are sequential; the outer session
  calls `ptp-run-at-model` twice in sequence, never concurrently. No nesting concern.
