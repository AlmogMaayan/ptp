# Design — dual-reviewer orchestrators honor `codex.mode`

## Architecture

One new skill (the canonical reader + decision contract) plus targeted precondition edits in six
orchestrator files and a new terminal state in the two `*-full` review commands. All markdown; no
executable code.

- `skills/ptp-codex-mode/SKILL.md` — **new.** Single source of truth: resolution, the three-mode
  decision, the `/ptp:codex-*` override, and the non-silent-skip rule.
- `commands/review-full.md`, `commands/review-plan-full.md` — replace the hard-require precondition
  with a reference to the skill; add the mode-skip terminal state to the phase/gate logic.
- `commands/full.md`, `skills/ptp-full/SKILL.md` — make the up-front precondition mode-aware.
- `commands/full-run.md`, `skills/ptp-full-run/SKILL.md` — make the pre-launch precondition
  mode-aware; the per-story `ptp-review` agent honors mode through the `review-full` it runs.

## The shared skill `ptp-codex-mode`

### Resolution (mirror `ptp-deploy:60-74`)

```
mode = "auto"                               # default
for path in [ ~/.claude/ptp/config.json,    # global first
              <repo>/.claude/ptp/config.json ]:   # then project (overrides)
    if file exists and parses as JSON and obj.codex?.mode ∈ {auto,required,off}:
        mode = obj.codex.mode
# any missing file / missing key / parse error / out-of-enum value → leave as the prior value
# (ultimately "auto" if nothing valid is found) — never throw, never stop
```

Reader posture: **never crash, never stop over a config typo** — identical to how `ptp-deploy`
reads its `deploy` block. (Contrast `ptp-config`, the *writer*, which refuses to overwrite a
malformed file. Reader tolerates; writer protects.)

### Decision contract (consumed by the four orchestrators)

| mode | `codex` on PATH? | Action |
|------|------------------|--------|
| `required` | yes | Run Codex phase. |
| `required` | no | **STOP** — install Codex or change the mode. |
| `auto` | yes | Run Codex phase (unchanged from today). |
| `auto` | no | **Skip** Codex phase, Superpowers-only, report `Codex phase skipped (mode=auto, codex not found)`. |
| `off` | (not probed) | **Skip** Codex phase, Superpowers-only, report `Codex phase skipped (mode=off)`. |

The Superpowers phase always runs. Only the Codex phase is gated.

### Explicit-override rule

`/ptp:codex-review`, `/ptp:codex-review-loop`, `/ptp:codex-review-plan`,
`/ptp:codex-review-plan-loop`, `/ptp:codex-review-uncommitted` are **not** gated by mode — invoking
them is the opt-in. They always attempt Codex and STOP only if `codex` is genuinely missing. The
skill states this so those commands need no edit.

## Terminal states and the convergence gates (the subtle part)

`/ptp:review-full` and `/ptp:review-plan-full` currently terminate in `BOTH PHASES DONE` (green),
`ITERATION CAP REACHED`, or `PHASE 2 ITERATION CAP REACHED`. This change adds a fourth, green-class
terminal state:

- **`PHASE 1 DONE — CODEX SKIPPED (mode=…)`** — the Superpowers phase converged and the Codex phase
  was intentionally skipped by mode resolution.

Both convergence gates must treat this as success:

- `/ptp:full`'s **plan-convergence gate** keys on `BOTH PHASES DONE`. It SHALL also accept
  `PHASE 1 DONE — CODEX SKIPPED` as converged and proceed to the run phase.
- `ptp-full-run`'s **review-convergence gate** keys on `terminalState === 'BOTH_PHASES_DONE'`. It
  SHALL also accept the mode-skip terminal state as converged and continue to the next story rather
  than setting `halted`.

This is the one place a careless edit would break things: a legitimately Codex-skipped run must not
be read as a non-convergence halt.

**Two layers, do not conflate them:**

1. **Human-facing terminal label** (what `/ptp:review-full` / `/ptp:review-plan-full` *print* in
   their combined summary): a distinct, green-class label `PHASE 1 DONE — CODEX SKIPPED (mode=…)`,
   so a human reader can tell a mode-skipped run from a true both-phases run. The spec's "expose a
   distinct terminal state" requirement is about this human-facing label.
2. **Machine `terminalState`** (what the `ptp-review` workflow agent *returns* to
   `workflows/ptp-full-run.js`, which gates on `terminalState === 'BOTH_PHASES_DONE'`): the agent
   reports a **gate-success** value for a mode-skipped review. The least-invasive expression is to
   return `BOTH_PHASES_DONE` for a mode-skip too (so the JS script needs no change); the human-facing
   label still distinguishes the two in the report. Alternatively the gate set is widened to accept
   an explicit mode-skip value — implementer's choice, documented.

Either way the observable contract is identical: **mode-skip ⇒ gate success** (no halt in
`ptp-full-run`, no pre-run stop in `/ptp:full`), while the printed summary still names the skip.

## Per-file change summary

| File | Change |
|------|--------|
| `skills/ptp-codex-mode/SKILL.md` | New — resolution + decision + override + skip-reporting. |
| `commands/review-full.md` | Precondition references the skill; Phase 2 gated by decision; add mode-skip terminal state; summary reports skip. |
| `commands/review-plan-full.md` | Same, for artifact phases. |
| `commands/full.md` | Up-front precondition mode-aware (required+missing → STOP; else proceed); hard-rule "Codex is required" reworded to "Codex per `codex.mode`". |
| `skills/ptp-full/SKILL.md` | Precondition section + hard rule mode-aware; plan-convergence gate accepts the mode-skip state. |
| `commands/full-run.md` | Pre-launch precondition mode-aware; hard rule reworded. |
| `skills/ptp-full-run/SKILL.md` | Handoff step 3 + hard rule mode-aware; review-convergence gate accepts the mode-skip state. |

## Error handling

| Situation | Behavior |
|-----------|----------|
| No config file anywhere | mode = `auto`. |
| Config present, `codex` key absent | mode = `auto`. |
| Config unparseable / out-of-enum value | mode = `auto` (reader never fails). |
| `required` + codex missing | STOP (install/change mode). |
| `auto` + codex missing | Skip Codex, Superpowers-only, report. |
| `off` | Skip Codex (no PATH probe), report. |
| Mode-skip during a `*-full` review | Terminal state = mode-skip (green); gates accept as success. |

## Testing

Markdown prompt/skill change — no executable code, so no unit tests. Verification is
`npx -y openspec validate 0004_01_orchestrators-honor-codex-mode --strict` plus manual scenario
walkthroughs mapped from the spec deltas (the four mode×PATH combinations, the non-silent-skip
summary line, the two convergence-gate acceptances, and the codex-* override), exercised during
`/ptp:review`. Listed as the final verification task in `tasks.md`.

## Tradeoffs

- **Shared skill vs inline:** one new file, but it eliminates six-way drift and matches the
  `ptp-branch-guard`/`ptp-change-selector` convention.
- **Resolution at each review entry point vs threading through workflow args:** resolving locally
  (the agent reads config itself) keeps one source of truth and avoids an args channel that could
  diverge.
- **New `codex-mode` capability vs extending `config`:** kept separate — `config` (0003) is the
  editor; `codex-mode` (this change) is the consumer/decision contract. Two sides of one knob.
