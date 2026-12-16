# Proposal — dual-reviewer orchestrators honor `codex.mode`

## Why

`codex.mode` is documented in the README as governing whether the dual-reviewer orchestrators use Codex (`auto`/`required`/`off`), and change 0003_01 added `/ptp:config` to write it — but no orchestrator actually reads it: they all unconditionally hard-require Codex. This change makes the implementation match the documented contract so the knob users can now set actually does something.

## What Changes

- Add a `ptp-codex-mode` skill (`skills/ptp-codex-mode/SKILL.md`) — the single source of truth for resolving `codex.mode` from layered config and deciding whether a dual-reviewer step runs its Codex phase, including the `/ptp:codex-*` override and the non-silent-skip rule.
- Rewire the six orchestrator preconditions to reference that skill instead of hard-requiring Codex: `commands/full.md`, `skills/ptp-full/SKILL.md`, `commands/full-run.md`, `skills/ptp-full-run/SKILL.md`, `commands/review-full.md`, `commands/review-plan-full.md`.
- Add a mode-skip terminal state to `/ptp:review-full` and `/ptp:review-plan-full` (Codex phase legitimately skipped) that the convergence gates in `/ptp:full` and `ptp-full-run` accept as **success**, not a halt.
- **BREAKING (behavior, pre-production):** under the default `auto`, a missing `codex` now degrades to a Superpowers-only run instead of stopping the command. `required` preserves the previous hard-stop.

## Context

ptp's dual-reviewer flow runs a Superpowers review loop then a Codex review loop. The README §Configuration documents `codex.mode` (`auto` default | `required` | `off`) as controlling whether the Codex loop runs, with a "skip is never silent" promise. But every orchestrator hard-requires Codex today: `commands/full.md:22`, `skills/ptp-full/SKILL.md` (up-front precondition), `commands/full-run.md:29` + `skills/ptp-full-run/SKILL.md:26,82`, `commands/review-full.md:22`, and `commands/review-plan-full.md:22` all STOP if `codex --version` fails, explicitly refusing a Superpowers-only fallback.

The only runtime config reader in the repo is `skills/ptp-deploy/SKILL.md:60-74` (for its `deploy` block); there is no reader for `codex.mode`. ptp commands are markdown prompts, so the fix is to define one canonical resolution+decision contract and reference it from each orchestrator — the same "skill owns the rule" pattern as `ptp-branch-guard` and `ptp-change-selector`.

## Goals

- The orchestrators (`/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:full`, `/ptp:full-run`) resolve `codex.mode` from layered config (project over global, default `auto`) and honor it.
- `auto` + `codex` present → run the Codex phase exactly as today (no regression for the common case).
- `auto` + `codex` absent → run Superpowers-only and report `Codex phase skipped (mode=auto, codex not found)`.
- `off` → skip the Codex phase without probing PATH; report `Codex phase skipped (mode=off)`.
- `required` + `codex` absent → STOP with the install/change-mode message (today's behavior preserved).
- The convergence gates treat a mode-skipped Codex phase as success, not a non-convergence halt.
- `/ptp:codex-*` commands are unaffected — invoking them always attempts Codex regardless of mode.
- A missing or malformed config never breaks review — it resolves to `auto`.

## Non-goals

- Changing the `/ptp:codex-*` explicit commands (they already always attempt Codex; the shared skill only documents that they bypass the mode gate).
- Adding config keys or changing the `codex.mode` schema/enum.
- Changing `ptp-deploy`'s `deploy`-block reading or the Superpowers review loop internals.
- Changing the `ptp-review-loop` skill — the mode gate lives at the orchestrator level (whether to invoke a Codex phase at all), not inside the loop.
- A CLI flag to override the mode per-invocation.

## Alternatives considered

- **Inline the mode logic into each orchestrator.** *Rejected:* six copies of the resolution + skip-reporting logic guarantees drift; ptp already factors shared rules into skills.
- **One shared `ptp-codex-mode` skill referenced everywhere.** *Chosen.* DRY, matches the `ptp-branch-guard`/`ptp-change-selector` convention, extends in one place, and is the natural reader counterpart to `ptp-config` (writer) and `ptp-deploy` (the `deploy` reader).
- **Thread the resolved mode through `ptp-full-run`'s workflow `args` into the `ptp-review` agent.** *Rejected:* unnecessary — the `ptp-review` agent has file access and resolves mode itself via the shared skill (through the `review-full` it runs); an args channel would duplicate the source of truth.

## Design

**New skill `ptp-codex-mode`:**

1. **Resolution** — read global `~/.claude/ptp/config.json` then project `<repo>/.claude/ptp/config.json` (project overrides key-by-key); extract `codex.mode`; a missing file/key, unparseable JSON, or out-of-enum value → default `auto` (never fail over a config typo — same posture as `ptp-deploy`). Cross-reference `ptp-config` (writer) and the README (schema).
2. **Decision contract** for a dual-reviewer step: `required` → Codex MUST run, STOP if `codex --version` fails; `auto` → run Codex if on PATH, else skip + Superpowers-only + report; `off` → skip without probing PATH + Superpowers-only + report.
3. **Explicit-override rule** — the `/ptp:codex-*` commands are not gated by mode; they always attempt Codex and STOP only if it is genuinely missing.
4. **Non-silent skip** — a skipped Codex phase is always reported in the end-of-run summary as `Codex phase skipped (mode=…)`.

**Wiring (preconditions reference the skill):**

- `/ptp:review-full` — Phase 1 (Superpowers) always runs; Phase 2 (Codex) runs only if the decision permits. A skip yields a Phase-1-only terminal state ("Superpowers signed off; Codex skipped (mode=…)").
- `/ptp:review-plan-full` — symmetric for the artifact phases.
- `/ptp:full` + `ptp-full` — up-front precondition becomes mode-aware (`required`+missing → STOP up front; `auto`/`off` → proceed; sub-steps apply the skip per phase).
- `/ptp:full-run` + `ptp-full-run` — precondition step 3 becomes mode-aware (`required`+missing → STOP before launch; `auto`/`off` → launch; the per-story `ptp-review` agent's `review-full` honors mode).

**Convergence-gate compatibility (the subtle wiring point).** `/ptp:full`'s plan-convergence gate keys on `BOTH PHASES DONE`, and `ptp-full-run`'s review-convergence gate keys on `terminalState === 'BOTH_PHASES_DONE'`. Both must additionally treat the new mode-skip terminal state as **success**, or a legitimately Codex-skipped run would be misread as a non-convergence halt. The mode-skip terminal state is defined so the gates accept it alongside `BOTH_PHASES_DONE`.

## Risks & edge cases

- **`auto` + codex present must be a no-op vs today** — the common path is unchanged; only the missing-codex branch differs.
- **Silent single-reviewer runs** — prevented by the mandatory `Codex phase skipped (mode=…)` summary line.
- **Convergence gate misreading a skip as a halt** — prevented by defining the mode-skip terminal state as gate-success (see Design).
- **Malformed / typo'd config** — resolution defaults to `auto`, never crashes (reader posture; contrast `ptp-config` the writer, which refuses to overwrite a malformed file).
- **Workflow agent config access** — the `ptp-review` agent reads the global config by absolute path; no args channel needed.
- **`required` regression** — explicitly preserved as today's hard stop.

## Impact

- **Spec capabilities:** adds a new `codex-mode` capability (`openspec/changes/0004_01_orchestrators-honor-codex-mode/specs/codex-mode/spec.md`) for the consumer/decision contract. Distinct from 0003_01's `config` capability (the editor). No existing capability modified.
- **Backwards compatibility:** behavior change under the default `auto` (missing codex now degrades instead of stopping) — acceptable and intended; pre-production. `required` preserves prior behavior.
- **Docs:** the README already documents the target semantics; a short pointer to the `ptp-codex-mode` skill may be added but the schema is unchanged.
- **Telemetry / migration:** none.

## Success criteria

- `auto` + codex present → Codex phase runs as today.
- `auto` + codex absent → Superpowers-only, summary states `Codex phase skipped (mode=auto, codex not found)`.
- `off` → Codex phase skipped without probing PATH, summary states `Codex phase skipped (mode=off)`.
- `required` + codex absent → STOP with install/change-mode message.
- `/ptp:full` and `ptp-full-run` convergence gates accept a mode-skipped Codex phase as success.
- `/ptp:codex-*` commands always attempt Codex regardless of mode.
- Missing/malformed config resolves to `auto` and never breaks review.
- `npx -y openspec validate 0004_01_orchestrators-honor-codex-mode --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0004_01_orchestrators-honor-codex-mode\brainstorm.md`
- Target semantics: `README.md` §Configuration (`codex.mode` table + non-silent-skip promise + codex-* override).
- Reader-pattern reference: `skills/ptp-deploy/SKILL.md:60-74` (layered config read, defaults on typo).
- Writer counterpart: `skills/ptp-config/SKILL.md` (change 0003_01).
- Current hard-require sites: `commands/full.md:22`, `skills/ptp-full/SKILL.md` (precondition), `commands/full-run.md:29`, `skills/ptp-full-run/SKILL.md:26,82`, `commands/review-full.md:22`, `commands/review-plan-full.md:22`.
