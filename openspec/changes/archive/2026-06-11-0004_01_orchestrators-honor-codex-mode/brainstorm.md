# Brainstorm — dual-reviewer orchestrators honor `codex.mode` (0004_01)

> Autonomous brainstorm produced by `/ptp:plan` (no user Q&A; assumptions documented inline).

## Context / current state

The README §Configuration documents `codex.mode` (`auto` | `required` | `off`, default `auto`) as
governing whether the dual-reviewer orchestrators use the Codex CLI:

| Mode | Orchestrators (`/ptp:review-full`, `/ptp:review-plan-full`, `/ptp:full-run`, `/ptp:full`) | When `codex` not on PATH |
|------|------|------|
| `auto` *(default)* | Use Codex if available | Skip Codex phase, run Superpowers-only, **report the skip** |
| `required` | Use Codex | **STOP** — install or change mode |
| `off` | Skip Codex phase, Superpowers-only | Skip (already disabled) |

Explicit `/ptp:codex-*` commands override the mode and always attempt Codex.

**But the implementation does not match the docs.** Every orchestrator hard-requires Codex:

- `commands/full.md:22` — "The `codex` CLI must be on PATH … If missing, **STOP** … no Superpowers-only fallback."
- `skills/ptp-full/SKILL.md` — "Precondition (checked once, up front): `codex --version` must succeed … no Superpowers-only fallback."
- `commands/full-run.md:29` + `skills/ptp-full-run/SKILL.md:26,82` — STOP without launching if `codex` missing.
- `commands/review-full.md:22` — "STOP and tell the user to install it — do **not** fall back to Superpowers-only and do **not** start Phase 1."
- `commands/review-plan-full.md:22` — same.

So `codex.mode` is a **documented-but-unread** knob. `/ptp:config` (change 0003_01) now writes it,
but nothing consumes it for review. The only runtime config reader today is `skills/ptp-deploy/SKILL.md:60-74`
(for its `deploy` block) — there is **no** reader for `codex.mode`.

## The idea (the user's request)

"Fix this, so the reviewer will read the config." Make the dual-reviewer orchestrators actually
read `codex.mode` at runtime and honor `auto` / `required` / `off`, exactly as the README already
describes — instead of unconditionally hard-requiring Codex.

## Mechanism

ptp commands/skills are markdown prompts. The fix is to (a) define one canonical "resolve
`codex.mode` and decide whether to run Codex" contract, and (b) replace the hard-require
precondition in each orchestrator with a reference to that contract. No executable code.

## Approaches considered

### A. Inline the mode logic into each orchestrator
Restate "read config → branch on mode → maybe skip" in all six files.
- **Pros:** no new file.
- **Cons:** six copies of subtle resolution + skip-reporting logic; guaranteed drift. ptp already
  rejects this pattern.

### B. One shared `ptp-codex-mode` skill, referenced by every orchestrator  ← CHOSEN
A new skill owns the single source of truth: config resolution (layered global+project, default
`auto`, never fail on a typo), the three-mode decision contract, the `/ptp:codex-*` override, and
the non-silent-skip reporting rule. Each orchestrator replaces its hard-require precondition with a
one-line reference to this skill (exactly how `ptp-branch-guard` and `ptp-change-selector` own
their rules in one place).
- **Pros:** DRY; matches the established skill-owns-the-rule convention; future config-driven review
  behavior extends in one place; mirrors `ptp-config` (the writer) + `ptp-deploy` (the `deploy`
  reader) — this is the `codex.mode` reader.
- **Cons:** one new skill file. Worth it.

### C. Thread mode through workflow args
Have `/ptp:full-run` resolve mode and pass it into the `ptp-review` workflow agent via `args`.
- **Pros:** explicit.
- **Cons:** unnecessary — the `ptp-review` agent has file access and can resolve mode itself via the
  shared skill (the review entry point it runs, `review-full`, already references the skill). Adding
  an arg channel duplicates the source of truth. Rejected; keep resolution at each review entry point.

**Decision: B**, with each review entry point (including the workflow's `ptp-review` agent, via the
`review-full` it runs) resolving mode itself through the shared skill.

## Chosen design

### New skill `ptp-codex-mode` (single source of truth)

1. **Resolution.** Read global `~/.claude/ptp/config.json`, then project
   `<repo>/.claude/ptp/config.json`; project overrides key-by-key. Extract `codex.mode`. A missing
   file, missing key, unparseable JSON, or out-of-enum value → **default `auto`** (never fail to
   start over a config typo — same posture as `ptp-deploy`). Cross-reference `ptp-config` as the
   writer and the README as the schema doc.
2. **Decision contract** for a dual-reviewer step:
   - `required` → Codex MUST run; if `codex --version` fails → **STOP** (install or change mode).
   - `auto` → if `codex` on PATH → run the Codex phase; else **skip** it, run Superpowers-only, and
     **report the skip**.
   - `off` → **skip** the Codex phase (do not even probe PATH), run Superpowers-only, report the skip.
3. **Explicit-override rule.** The `/ptp:codex-*` commands (`codex-review`, `codex-review-loop`,
   `codex-review-plan`, `codex-review-plan-loop`, `codex-review-uncommitted`) are **not** gated by
   mode — invoking them is itself the opt-in; they always attempt Codex and still STOP only if it is
   genuinely missing from PATH. The shared skill states this so the codex-* commands need no change.
4. **Non-silent skip.** Whenever the Codex phase is skipped, the orchestrator's end-of-run summary
   states `Codex phase skipped (mode=…)` (and, for `auto`, that `codex` was not found). A
   single-reviewer run is never silent.

### Wiring (each orchestrator references the skill in its precondition)

- **`/ptp:review-full`** — Phase 1 (Superpowers) always runs. Phase 2 (Codex) runs only if the mode
  decision permits. Skipped → terminal verdict is Phase-1-only ("Superpowers signed off; Codex
  skipped (mode=…)"); the "both reviewers sign off" framing becomes mode-conditional.
- **`/ptp:review-plan-full`** — symmetric for the artifact phases.
- **`/ptp:full` + `ptp-full`** — the up-front precondition becomes mode-aware: `required` + missing →
  STOP up front; `auto`/`off` → proceed (the sub-steps `review-plan-full` / `review-full` apply the
  skip per phase).
- **`/ptp:full-run` + `ptp-full-run`** — precondition step 3 becomes mode-aware: `required` + missing
  → STOP before launch; `auto`/`off` → launch (the per-story `ptp-review` agent's `review-full`
  honors the mode and skips its Codex phase as needed).

### Assumptions

- **A new capability `codex-mode`** holds the spec delta (the consumer/decision contract), distinct
  from 0003's `config` capability (the editor). They are two sides of the same knob.
- The README table is the **authoritative target semantics** — the spec restates it as testable
  requirements; no behavior is invented beyond what the README already promises.
- The `ptp-review-loop` skill (the per-iteration loop used with `reviewer=codex`) is **not** changed:
  the mode gate is at the orchestrator level (decide whether to invoke a Codex phase at all), not
  inside the loop.
- Workflow agents can `Read` the global `~/.claude/ptp/config.json` (absolute path) — so the
  `ptp-review` agent resolves mode without an args channel.
- This is **pre-production**; changing the default-path behavior (auto now degrades instead of
  stopping) is acceptable and is in fact the documented intent.

## Non-goals

- Changing the `/ptp:codex-*` explicit commands (they already always attempt Codex; the skill just
  documents that they bypass the mode gate).
- Adding new config keys or changing the schema (`codex.mode` and its enum are unchanged).
- Changing `ptp-deploy`'s `deploy`-block reading.
- A CLI/non-interactive mode override flag.
- Touching the Superpowers review loop's internals.

## Risks & edge cases

- **`auto` + codex present must behave exactly as today** — no regression for the common case.
- **`required` preserves today's hard-stop** — users relying on strict dual-review are unaffected.
- **Skip must never be silent** — enforced by the end-of-run summary rule; a reviewer reading the
  output must always be able to tell a single-reviewer run happened and why.
- **Terminal-state naming** — `review-full` / `review-plan-full` currently end in `BOTH PHASES DONE`.
  When Codex is skipped, a distinct terminal label is needed (e.g. `PHASE 1 DONE (Codex skipped,
  mode=…)`) so `/ptp:full`'s plan-convergence gate and `ptp-full-run`'s review-convergence gate
  treat a legitimately-skipped Codex phase as success, **not** as a non-convergence halt. This is the
  subtlest wiring point: the gates key on "did the review converge", and a mode-skip is convergence.
- **Layered-config typo** must not break review — default `auto`, never fail.
- **Malformed config file** — resolution treats unparseable/invalid as `auto` (reader posture:
  never crash; contrast with `ptp-config` the writer, which refuses to overwrite it).

## Success criteria

- With `codex.mode=auto` and `codex` on PATH, the orchestrators run the Codex phase exactly as today.
- With `auto` and `codex` absent, they run Superpowers-only and report `Codex phase skipped (mode=auto, codex not found)`.
- With `off`, they skip the Codex phase without probing PATH and report `Codex phase skipped (mode=off)`.
- With `required` and `codex` absent, they STOP with the install/-change-mode message (today's behavior).
- The convergence gates in `/ptp:full` and `ptp-full-run` treat a mode-skipped Codex phase as success, not a halt.
- `/ptp:codex-*` commands are unaffected — they always attempt Codex.
- A missing/typo'd config never breaks review — it resolves to `auto`.
- `npx -y openspec validate 0004_01_orchestrators-honor-codex-mode --strict` passes.

## Chosen direction (summary)

Add `skills/ptp-codex-mode/SKILL.md` (the canonical `codex.mode` reader + dual-reviewer decision +
codex-* override + non-silent-skip rule). Rewire the six orchestrator command/skill preconditions to
reference it and add a mode-skip terminal state to `review-full` / `review-plan-full` that the
convergence gates accept as success. New `codex-mode` capability spec delta. Markdown only; manual
verification.
