Specs own the rules. "The gate section" is § *The scout gate* in `skills/ptp-run-at-model/references/scout-prestep.md` (0084_04_01). "The pre-step" is its *Brainstorm scout pre-step* (0084_03).

## Decisions

- **Additions only**, bar the in-place edits below. The "subsequence check": snapshot each edited file to OS temp first; afterwards `node -e` confirms the snapshot, those edits applied, is an ordered line subsequence of the file.
- **`commands/brainstorm-full.md`**, before `:8`:
  `First parse and strip the `scout:on|off` token, before the branch guard, per the gate section of `skills/ptp-run-at-model/references/scout-prestep.md`, and pass the effective decision to the skill as `scout`.`
- **`skills/ptp-brainstorm-full/SKILL.md`**:
  - an Inputs row after `target` (`:31`):
    ``| `scout` | `on` \| `off` | Resolved once by the command's outer session per the gate section (token, else `brainstorm.scout`). |``
  - a `## Scout pre-step (gated)` section, with its `---` rule, between `## Precondition` and `## Phase A` (`:50-52`). Its body:
    - Apply the pre-resolved `scout`; the pre-step is `references/scout-prestep.md`'s *Brainstorm scout pre-step*.
    - Gate `off`: no pre-step runs, neither phase prompt carries part (i), and both are byte-identical to today's.
    - Gate `on`: run the pre-step once, on the Phase A `ptp-run-at-model` call, and hold the checked map in the outer session. Phase A and Phase B each carry the same map as part (i), inline in `$WORK_PROMPT` under `main=codex`. The scout is never re-run for Phase B.
    - Before Phase B, drop Phase B's part (i) with the pre-step's `scout map omitted: <reason>` line when a map line cites a path inside `openspec/changes/<change-id>/` or its epic container.
    - A failed pre-step never STOPs.
- **`skills/ptp-review-loop/SKILL.md`.** A sub-bullet after `:478`, at its indent:
  `- **Scout map (kind `brainstorm`).** When this run's own prompt carries a scout map (`ptp-run-at-model` part (i)), inline it verbatim under its `Scout map — INDEX, NOT EVIDENCE` header on every iteration: prompt context outside the required set, never a finding's evidence. With no map the payload is unchanged.`
- **`commands/plan-multiple.md`**:
  - **Inputs**, after the *Ordering* paragraph (`:32`): `**Parse and strip the `scout:on|off` token too** — beat 1 sub-step (1), beside `parallel:`, on every path. Grammar and refusal: `references/scout-prestep.md` § *The scout gate*; restate none.`
  - **In place at `:42`**: `the `parallel:` token (see` → `the `parallel:` and `scout:` tokens (see`; `Sub-step (1) is **skipped` → `Sub-step (1)'s `parallel:` parse is **skipped`.
  - **Beat 2**, after the paragraph ending `:112`: `**Scout map.** Gate `on`: on this `ptp-run-at-model` call the outer session runs `scout-prestep.md`'s *Brainstorm scout pre-step* after beat 1 has passed, and beat 2 carries the checked map as part (i) in both directions (inline in `$WORK_PROMPT` under `roles.main=codex`, where part (f) still does not apply). Beat-3 members carry no part (i). Gate `off`: no pre-step runs and every prompt is byte-identical to today's. Either way, a fallback `/ptp:plan` is invoked with the stripped `scout:` token re-appended when one was given.`
- **`commands/brainstorm-decompose.md`**:
  - Inputs, after `:25`: `The `scout:on|off` token parse (`references/scout-prestep.md` § *The scout gate*) is identical to `/ptp:plan-multiple`'s.`
  - **In place at `:52`**: `` `parallel:` token, `` → `` `parallel:` and `scout:` tokens, ``.
  - Beat 2, after `:89`: `**Scout map.** Exactly `/ptp:plan-multiple`'s Beat 2 *Scout map* paragraph, with `/ptp:brainstorm` as the fallback and the members; restate none.`

## Interfaces

Fixture ids carry a `scout-` prefix.

`skills/ptp-brainstorm-full/behavior-tests.md`: create it, or merge into its existing JSON fence.
- `ordered`: `## Precondition`, `## Scout pre-step \(gated\)`, `## Phase A`, `## Brainstorm-gate`, `## Phase B`, `## Terminal report`.
- `requires` on the pre-step:
  - `\| .scout. \|`
  - `Gate .off.: no pre-step runs[\s\S]{0,160}byte-identical`
  - `once, on the Phase A`
  - `never re-run for Phase B`
  - `same map as part \(i\)`
  - `openspec/changes/<change-id>/. or its epic container`
  - `never STOPs`
- `requires` on the unchanged orchestration:
  - `One .ptp-run-at-model. call per phase`
  - `Brainstorm-gate blocks Phase B`
  - `Phase 1 main-agent brainstorm loop →\s*Phase-1-gates-Phase-2 gate →\s*Phase 2 reviewer-agent brainstorm loop`
  - `Phase 1 Claude →\s*Phase 2 Codex`
  - `Do NOT invoke .ptp-codex-mode. in this skill`
  - `BOTH PHASES DONE`
  - `PHASE 1 DONE — CODEX SKIPPED`
  - `\| .ITERATION CAP REACHED. \|`
  - `PHASE 2 ITERATION CAP REACHED`
  - `2\. Invoke the .ptp-brainstorming. skill \(or .superpowers:brainstorming. when the skill-set directive names .tdd-plugin=superpowers.\) in autonomous mode`
- Four-label pressure sections: Phase B tempts a second scout; the map cites the brainstorm Phase A rewrote; the pre-step tempts reordering the phases.

`skills/ptp-review-loop/behavior-tests.md`: extend it.
- `requires`:
  - `Scout map \(kind .brainstorm.\)[\s\S]{0,300}outside the required set`
  - `never a finding.s evidence`
  - `With no map the payload is unchanged`
  - `Inline exactly the required set: .brainstorm\.md. and the cited source excerpts, and no .openspec validate. result`
- One pressure section: a reviewer cites a forwarded map line as evidence.

**Release.** If `plugin.json` reads `0.19.0`, set both manifests to `0.20.0` with a `| **0.20.0** |` row above 0.19.0; else add a "(0084_04_02)" sentence to the current row.
