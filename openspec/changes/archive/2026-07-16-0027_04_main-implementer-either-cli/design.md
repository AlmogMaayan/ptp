# Design — 0027_04_main-implementer-either-cli

## Component interactions

```
ptp-agent-roles (0027_01) ─► main agent
ptp-codex-mode  (0027_02) ─► codex.model / codex.reasoningEffort resolution (reused)
        │
        ▼
ptp-run-at-model (this slice) — resolve main agent, then:
    main == claude ─► spawn ONE foreground Claude Agent-tool subagent   (today, unchanged)
                        effort = prompt directive; model = Agent `model` param
    main == codex  ─► shell out to WRITE-capable codex exec              (new call site)
                        codex exec -s workspace-write [-m <model>] [-c model_reasoning_effort=<effort>] -
                        model = codex.model; effort = codex.reasoningEffort (+ optional soft prompt hint)
    → relay terminal result (completed | refused | needs-human-action)   (contract unchanged)
        │
        ├─ consumed by /ptp:apply (implementation) and /ptp:plan (its own steps 2–6)
        └─ /ptp:effort recommendation notes the active main agent
```

## The two call sites (ownership)

| Concern | Owner | Sandbox |
|---------|-------|---------|
| Read-only Codex **reviewer** invocation | `ptp-codex-mode` (unchanged) | `-s read-only` |
| Write-capable Codex **main implementer** invocation | `ptp-run-at-model` (new, this slice) | `-s workspace-write` |
| `codex.model` / `codex.reasoningEffort` resolution | `ptp-codex-mode` (reused by both) | — |

The write-capable invocation is explicitly a distinct call site, NOT a loosening of the reviewer's
read-only rule (which `ptp-codex-mode` forbids relaxing).

## Files

| File | Action | What changes |
|------|--------|--------------|
| `skills/ptp-run-at-model/SKILL.md` | modify | Resolve main agent; add the codex-exec write-capable branch; document the four constraints; keep the claude branch and the contract/relay unchanged |
| `commands/apply.md` | modify | Note that implementation runs via `ptp-run-at-model`'s main-agent branch (Codex when `main=codex`); default text unchanged |
| `skills/openspec-apply-change/SKILL.md` | modify (if it hardcodes Claude-as-implementer) | Generalize implementer references; keep TDD discipline the same prompt content |
| `commands/effort.md` | modify | Recommendation acknowledges the active main agent; for Codex, model = `codex.model`, effort = Codex reasoning-effort scale; Claude default output/format unchanged |

Plus the `run-at-model` spec delta in this change folder.

## Data flow / no new config

No new config keys. Codex model/effort resolve from the existing `codex.model` /
`codex.reasoningEffort` (owned by `ptp-codex-mode`). `effort.md` keeps its Claude `{model}.{effort}`
machine format for the default; when `main=codex`, `ptp-run-at-model` sources model/effort from
`codex.*`, and `effort.md`'s effort word can still inform the reasoning-effort hint.

## Non-obvious wiring / ordering

- **Branch guard + abort-preconditions still run in the outer session** before any main work, for
  both directions — unchanged. A write-capable Codex run must not start on the base branch.
- **Write-capable flag spelling** (`--sandbox workspace-write` vs `-s workspace-write`) is
  confirmed against the installed `codex` CLI during apply; the design mandates a write-capable
  posture, not a specific spelling. Never use `--dangerously-bypass-approvals-and-sandbox`.
- **Shell-out vs nesting.** A `codex exec` main run is a Bash shell-out, not a Claude Agent-tool
  subagent — so it does not consume the one-level Agent nesting budget. But the shelled-out Codex
  cannot itself launch a Claude Workflow; long-running writes occur outside the Agent tree. This is
  documented so callers understand the difference from the Claude Agent path.
- **Result relay unchanged.** The three terminal states (completed / refused / needs-human-action)
  still apply. A missing `codex` CLI while `main=codex` surfaces as refused/needs-human-action
  (install `codex` or set `roles.main=claude`), never silent success.
- **`/ptp:effort` model vocabulary.** Keep haiku/sonnet/opus output for `main=claude`. For
  `main=codex`, the recommendation names the Codex model source (`codex.model`) and the reasoning
  effort scale rather than a Claude model — without changing the default machine format.

## Testing / verification approach

Prompt/skill change, verified by inspection against the spec scenarios:
- The `main=claude` branch is the unchanged Agent-subagent path (byte-identical); grep confirms
  the Claude Agent-tool spawn text and the effort-directive table remain.
- The `main=codex` branch specifies a write-capable `codex exec` shell-out with model/effort from
  `codex.*` and never loosens the reviewer's read-only rule.
- The four constraints are present in `ptp-run-at-model`.
- `/ptp:apply` and `/ptp:effort` acknowledge a possibly-Codex main agent; default output unchanged.
- `npx -y openspec validate 0027_04_main-implementer-either-cli --strict` passes.

## Tradeoffs

Putting the branch inside `ptp-run-at-model` (vs a parallel skill) keeps a single "run main work at
a target" contract and a byte-identical default, at the cost of that skill now documenting a
write-capable sandbox posture. Reusing `ptp-codex-mode`'s model/effort resolution avoids new config
and keeps a single source of truth for Codex model/effort. Deferring a Codex-native `effort.md`
format keeps this slice focused; it can be refined later without blocking role-swap.
