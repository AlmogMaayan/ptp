# Design — 0005_04 review family run-at-model

## Component overview

Twelve command edits, one spec delta, two manifest bumps, one README note. No skill files change.

```
commands/review.md                    (edit) — read-only:    wrap @ opus.high, no guard
commands/review-loop.md               (edit) — write-capable: guard outer, then wrap @ opus.high
commands/review-full.md               (edit) — write-capable: guard outer, then wrap whole @ opus.high
commands/review-plan.md               (edit) — read-only:    wrap @ opus.high, no guard
commands/review-plan-loop.md          (edit) — write-capable: guard outer, then wrap @ opus.high
commands/review-plan-full.md          (edit) — write-capable: guard outer, then wrap whole @ opus.high
commands/review-fix.md                (edit) — write-capable: guard outer, then wrap @ opus.high
commands/codex-review.md              (edit) — read-only:    codex check outer, wrap @ opus.high
commands/codex-review-loop.md         (edit) — write-capable: guard + codex check outer, wrap @ opus.high
commands/codex-review-plan.md         (edit) — read-only:    codex check outer, wrap @ opus.high
commands/codex-review-plan-loop.md    (edit) — write-capable: guard + codex check outer, wrap @ opus.high
commands/codex-review-uncommitted.md  (edit) — read-only:    codex + single-change + tree gate outer, wrap @ opus.high
openspec/changes/0005_04_.../specs/run-at-model/spec.md  (new delta) — ADDED Requirements
.claude-plugin/plugin.json            (edit) — patch bump from then-current
.claude-plugin/marketplace.json       (edit) — patch bump from then-current
README.md                             (edit) — note review family @ opus.high via ptp-run-at-model
```

## The uniform per-command edit

Every command receives the same shape of edit — a `Run at model` step inserted at the right point in
the existing flow:

1. **Branch guard stays outer (write-capable only).** The existing "Branch safety (first step)"
   `ptp-branch-guard` preamble remains in the outer session, before the spawn, because cutting a
   branch uses the `ptp-branch-prep` Workflow which a subagent cannot launch. Read-only commands have
   no such preamble and gain none. (Each command keeps its existing relative order of "Branch safety
   (first step)" and its Preconditions section; this slice does not reorder them.)
2. **Outer abort-preconditions stay outer.** The command's existing cheap, abort-guaranteeing checks
   also run in the outer session, before the spawn: change-folder existence, `codex --version` (codex
   variants), `codex.mode` resolution (`-full`), selector disambiguation, codex-review-uncommitted's
   single-change + non-empty-tree gates. A guaranteed abort never spawns a subagent. (Both the branch
   guard and these aborts are outer; neither spawns, so their relative order does not affect the
   spawn invariant.)
3. **`ptp-run-at-model` at `opus.high` runs the work.** The command's existing body — "What this
   command does" (the `ptp-review-loop` skill invocation) for the loop commands, the orchestration
   for the `-full` commands, the inline rubric / Superpowers review for the read-only reviewers, or
   the `codex exec` protocol for the Codex variants — becomes the work description handed to
   `ptp-run-at-model`. The subagent's terminal state is relayed verbatim in meaning.

The wording inserted references the `ptp-run-at-model` skill (single source of truth for spawn/relay/
effort) rather than restating the spawn mechanics, matching how the commands already reference
`ptp-branch-guard` and `ptp-codex-mode`.

## Why this is safe — the nesting argument (grounded, not defensive)

The Agent/Workflow nesting limit is one level: a subagent cannot spawn another Agent-tool subagent or
launch a Workflow. The review family's inner work touches **neither**:

- Loop / orchestrator commands invoke the `ptp-review-loop` **skill**, which runs **inline** in the
  same context (a skill invocation is not an Agent spawn).
- Read-only reviewers run an **inline** rubric or invoke the Superpowers code-review **skill** inline.
- Codex variants shell out to `codex exec` as an external **Bash subprocess** — a child process, not
  an Agent and not a Workflow.

Therefore wrapping any of the 12 in one foreground subagent is legal. Apply MUST NOT add nesting
guards, MUST NOT try to "detect" a nested spawn, and MUST NOT split work to avoid a nesting break that
cannot occur here. This is stated so the apply step inherits the reasoning rather than re-deriving (or
over-engineering) it.

## The `-full` orchestrators wrap whole

`review-full` and `review-plan-full` are dual-reviewer orchestrators:

1. Resolve `codex.mode` (via `ptp-codex-mode`) — this is an OUTER precondition (including the
   `required`+codex-missing STOP), so a hard STOP never spawns.
2. Phase 1: Superpowers `ptp-review-loop` to convergence.
3. Gate: if Phase 1 hits ITERATION CAP REACHED, STOP — do not start Phase 2.
4. Phase 2 (mode permitting): Codex `ptp-review-loop` to convergence, or the mode-skip success
   terminal state.
5. Combined summary + overall verdict + next command.

Steps 2–5 are all inline skill work + `codex exec` subprocess. They run inside ONE `opus.high`
subagent. The Phase-1-gates-Phase-2 decision and the shared combined summary live in that single
subagent's context, so they stay coherent. Splitting into per-phase subagents (rejected alternative)
would fracture the gate and summary across contexts and double the spawns for no benefit.

## Per-command outer/subagent split

### Write-capable (outer = branch guard + cheap aborts; subagent = the work)

| Command | Outer (before spawn) | Subagent work @ opus.high |
|---------|----------------------|---------------------------|
| `review-loop` | branch guard; change-folder; selector resolution | `ptp-review-loop` (superpowers, code) |
| `review-plan-loop` | branch guard; change-folder; selector resolution | `ptp-review-loop` (superpowers, artifact) |
| `codex-review-loop` | branch guard; `codex --version`; change-folder; selector | `ptp-review-loop` (codex, code) |
| `codex-review-plan-loop` | branch guard; `codex --version`; change-folder; selector | `ptp-review-loop` (codex, artifact) |
| `review-full` | branch guard; `codex.mode` resolution (+required STOP); change-folder | two-phase orchestrator (code) |
| `review-plan-full` | branch guard; `codex.mode` resolution (+required STOP); change-folder | two-phase orchestrator (artifact) |
| `review-fix` | branch guard; locate/freeze the latest review's findings, "no review present → STOP" abort | confirm the passed findings + inline fix + verify + report |

### Read-only (no branch guard; outer = cheap aborts; subagent = the work)

| Command | Outer (before spawn) | Subagent work @ opus.high |
|---------|----------------------|---------------------------|
| `review` | change-folder (per change); selector; empty-arg=review-all default | load contract + Superpowers code review + classify + outcome |
| `review-plan` | existence; selector; empty-arg=review-all default | inline artifact rubric + verdict |
| `codex-review` | `codex --version`; change-folder; selector | closed-book prompt + `codex exec` + relay + classify |
| `codex-review-plan` | `codex --version`; existence; selector; empty-arg=audit-all default | closed-book prompt + `codex exec` + relay + classify |
| `codex-review-uncommitted` | `codex --version`; **single-change** resolution (STOP if >1); **non-empty-tree** gate (STOP if clean) | capture diff/untracked + prompt + `codex exec` + relay; never iterates |

## Assumptions

- **A1 — review-fix conversation context.** review-fix's "latest review in the conversation" is
  evaluated outer for the STOP-if-absent abort; when a review is present, its findings are passed into
  the subagent prompt so confirm/fix runs at `opus.high`. The "runs only on explicit invocation /
  never invents findings / never auto-archives or auto-commits" rules are preserved.
- **A2 — multi-change selectors.** Commands that iterate per resolved change in story order keep doing
  so; the iteration runs inside the one subagent (one subagent handles the whole multi-change pass,
  preserving per-change reporting). Empty-selector disambiguation that must STOP-and-ask stays outer.
- **A3 — `opus.high` is a fixed caller-supplied target** for the whole family (not read from
  `effort.md`), reflecting the review family's quality bar.

## Versioning

Bump the patch version in BOTH `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json`.
Current is `0.1.8`; sibling slice 0005_01 bumps to `0.1.9`. Because epic 0005's slices may merge in
any order, the apply step bumps from whatever the **then-current** value is — it does NOT hardcode a
target number. Both manifests must end on the same value.

## Test / verification plan

This is documentation/plugin text (no executable unit tests). Verification is structural — the final
task in `tasks.md`:

- Each of the 12 command files contains `ptp-run-at-model` and `opus.high`.
- The 7 write-capable files still contain the `ptp-branch-guard` "Branch safety" preamble; the 5
  read-only files do NOT add a branch guard.
- `codex-review-uncommitted.md` still resolves to exactly one change and never iterates; review /
  review-plan / codex-review-plan still document the empty-argument review-all default.
- `skills/ptp-review-loop/SKILL.md` and `skills/ptp-codex-mode/SKILL.md` are unchanged (git diff is
  empty for them); the iteration cap is still 5.
- Both manifests read the same bumped patch version; README has the review-family `opus.high` note.
- `npx -y openspec validate 0005_04_review-family-run-at-model --strict` passes.

## Rollback

Revert the slice's commit: restore the 12 command files, revert the manifests and README, and drop
the spec delta. No data migration, no runtime state — pure plugin text. Each command returns to
running its work in-session.
