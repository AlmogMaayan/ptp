# Design — 0027_02_symmetric-reviewer-gate

## Component interactions

```
ptp-agent-roles (0027_01) ──► { main, reviewer }
        │
        ▼
ptp-codex-mode (this slice) — symmetric reviewer gate
        │  reviewer == codex ─► today's codex.mode table + PATH probe + codex exec flags
        │  reviewer == claude ─► Superpowers review loop, always runs, no codex.* consulted
        ▼
consumed by 0027_03 (orchestrator phase ordering + print sites)
```

`ptp-codex-mode` remains the owner of Codex-invocation mechanics. It now *asks* `ptp-agent-roles`
who the reviewer is, then branches.

## Decision contract (generalized)

**Invariant:** the MAIN agent's phase always runs; only the REVIEWER agent's phase is gated.

**Branch on reviewer:**

| reviewer | gate | mechanics |
|----------|------|-----------|
| `codex` (default; main=claude) | `codex.mode` table + `codex --version` probe | `codex exec -s read-only [-m][-c model_reasoning_effort] -`; skip line `Codex phase skipped (mode=…)`; terminal `PHASE 1 DONE — CODEX SKIPPED (mode=…)` — all byte-identical to today |
| `claude` (main=codex) | none — always runs | Superpowers review loop; no PATH probe, no `codex exec`, `codex.mode` not consulted |

**Composition rule:** `codex.mode` concerns the Codex CLI. It gates the reviewer phase **iff**
reviewer=codex. It never gates a Claude phase. (When main=codex, `codex.mode`/`codex.model`/
`codex.reasoningEffort` govern the *main* Codex invocation instead — wired in 0027_04, out of
scope here.)

## Data flow / no-new-state

No new config key. This slice reads `ptp-agent-roles`' resolved reviewer and, for reviewer=codex,
the already-defined `codex.mode`/`codex.model`/`codex.reasoningEffort`. Nothing is stored.

## Files

| File | Action | Purpose |
|------|--------|---------|
| `skills/ptp-codex-mode/SKILL.md` | modify | Add symmetric invariant, consume `ptp-agent-roles`, restate codex.mode table as reviewer=codex case, add composition rule + claude-reviewer-always-runs, generalize skip/terminal vocabulary |

Plus the OpenSpec spec delta (`codex-mode` MODIFIED) in this change folder.

## Non-obvious wiring / ordering

- **Byte-identical default is load-bearing.** The reviewer=codex branch text must reproduce
  today's table, probe, skip strings, and terminal state exactly — the four orchestrators still
  reference these unchanged in 0027_03. Any wording drift here would silently change today's
  behavior. Prefer restating the existing table verbatim under a "reviewer=codex (default)"
  heading rather than paraphrasing.
- **Don't move Codex mechanics out.** The flag-append rule and model/effort resolution stay in
  `ptp-codex-mode`; only the *framing* becomes symmetric.
- **Don't touch print sites.** The skip line / terminal state are printed by the orchestrators;
  this slice generalizes the vocabulary in the contract but leaves the orchestrator edits to
  0027_03. To avoid a half-wired state, the reviewer=codex strings remain identical, so
  orchestrators printing them today keep working with no change.
- **Scope fence vs 0027_04.** State explicitly that main-Codex invocation (and how codex.* govern
  a *main* Codex) is out of scope; here codex.* only ever concern a Codex *reviewer*.

## Testing / verification approach

Prompt/skill change, verified by inspection against the spec scenarios:
- The reviewer=codex branch matches today's `codex-mode` spec table (required/auto/off, probe,
  skip line, terminal state) exactly.
- The reviewer=claude branch states "always runs; codex.mode/PATH/codex exec not consulted."
- The composition rule is present and scopes codex.mode to reviewer=codex.
- Confirm (grep/diff) no `*-full` orchestrator or `full*`-family file changed.
- `npx -y openspec validate 0027_02_symmetric-reviewer-gate --strict` passes.

## Tradeoffs

Generalizing in place (vs a new `ptp-reviewer-gate` skill) keeps blast radius minimal and the
default byte-identical, at the cost of `ptp-codex-mode` spanning both the general invariant and
Codex specifics. Acceptable because Codex mechanics genuinely live in this skill; a future split
remains possible if the file grows unwieldy.
