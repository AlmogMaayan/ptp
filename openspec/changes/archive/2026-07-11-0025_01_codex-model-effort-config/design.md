# Design — 0025_01_codex-model-effort-config

Architectural drill-down for the model/effort override. `proposal.md > Design` is the summary; this is
the substance. See `brainstorm.md` for the alternatives analysis.

## Component map

| Component | Role | Change |
|-----------|------|--------|
| `skills/ptp-codex-mode/SKILL.md` | Codex-config resolution SSOT (today: `codex.mode`) | **Extend**: resolve `codex.model` + `codex.reasoningEffort`; own the canonical flag-append rule |
| `skills/ptp-review-loop/SKILL.md` | Shared review-loop protocol; canonical `codex exec` definer (codex reviewer) | **Edit**: reference the flag-append rule at the codex invocation; update the codex hard rule |
| `commands/codex-review.md` | Canonical closed-book code-review invocation | **Edit**: reference the flag-append rule at step 5 + hard rules |
| `commands/codex-review-plan.md` | Canonical closed-book artifact-review invocation | **Edit**: reference the flag-append rule at step 5 + hard rules |
| 13 other call-site files | Reference/restate the codex invocation | **Edit**: one-line reference to the flag-append rule where the invocation is described |
| `skills/ptp-config/SKILL.md` | `/ptp:config` writer registry | **Extend**: two registry entries + `string`-kind value branch + table/hard-rules |
| `README.md` §Configuration | User-facing config schema doc | **Edit**: document both keys; update parameter-menu note |
| `openspec/specs/codex-mode/spec.md` | codex-mode capability spec | **Delta**: ADD resolution + flag-append requirements |
| `openspec/specs/config/spec.md` | config capability spec | **Delta**: MODIFY editor + merge-write requirements; ADD value-selection requirement |

## Resolution contract (mirrors the `codex.mode` block in `ptp-codex-mode`)

Two independent resolvers, each iterating global then project config, last-valid-layer wins:

```
# codex.model — valid iff non-empty string
model = unset
for path in [ ~/.claude/ptp/config.json, <repo>/.claude/ptp/config.json ]:
    if file exists ∧ parses as JSON ∧ obj.codex?.model is a non-empty string:
        model = obj.codex.model

# codex.reasoningEffort — valid iff ∈ {minimal, low, medium, high}
effort = unset
for path in [ global, project ]:
    if file exists ∧ parses as JSON ∧ obj.codex?.reasoningEffort ∈ {minimal, low, medium, high}:
        effort = obj.codex.reasoningEffort
```

Reader posture is identical to the existing `codex.mode` reader: **never crash, never STOP over a
typo.** A missing file, missing key, unparseable JSON, wrong type, empty string (`model`), or
out-of-set value (`reasoningEffort`) leaves the prior layer's value in force — ultimately "unset",
which emits no flag. The two keys are resolved separately, so any combination of set/unset is valid.

## Flag-append rule (the one-place definition)

```
codex exec -s read-only [ -m <model> ] [ -c model_reasoning_effort=<effort> ] -
```

Assembly order and invariants:

1. Start from the invariant prefix `codex exec -s read-only`.
2. If `model` is set, append `-m <model>`.
3. If `effort` is set, append `-c model_reasoning_effort=<effort>`.
4. Always end with the stdin marker `-`; the prompt is piped via `printf '%s' "$PROMPT" | … -`.
5. Never append `--full-auto`, `--sandbox workspace-write`, or
   `--dangerously-bypass-approvals-and-sandbox` — the reviewer sandbox stays read-only.

**Quoting.** `<model>` (e.g. `gpt-5.6`) and `<effort>` (e.g. `high`) are single space-free tokens, so
`-m gpt-5.6 -c model_reasoning_effort=high` passes cleanly through the existing
`printf '%s' "$PROMPT" | codex exec … -` pipeline with no extra quoting. This is an explicit
assumption (model ids remain space-free); documented as a risk.

**Both-unset equals today.** With neither key set, steps 2–3 append nothing, yielding exactly
`codex exec -s read-only -` — the current literal invocation, byte-for-byte. This is the backwards-
compatibility guarantee.

## Orthogonality to `codex.mode`

`codex.mode` decides *whether* the Codex phase runs (the gate). `codex.model`/`codex.reasoningEffort`
decide *how* the codex CLI runs *once invoked* (the flags). They never interact:

- Mode-gated dual-reviewer commands only reach `codex exec` when the mode gate lets the Codex phase
  run; when they do, they assemble the invocation via the flag-append rule.
- The always-Codex `/ptp:codex-*` explicit-override commands bypass the mode gate but still assemble
  the same invocation via the same rule.
- `codex.mode = off` + model/effort set → no `codex exec` runs, flags unused, no conflict.

## Writer registry extension (`ptp-config`)

Two new registry entries (the flow is data-driven — a new entry auto-appears in the menu):

```
{ key: "codex.model",           label: "Codex model override",
  jsonPath: ["codex","model"],  kind: "string",  default: unset }

{ key: "codex.reasoningEffort", label: "Codex reasoning effort",
  jsonPath: ["codex","reasoningEffort"], kind: "enum",
  values: [ {value:"minimal"}, {value:"low"}, {value:"medium"}, {value:"high"} ], default: unset }
```

New `string` kind — step 4 gains a branch: prompt for free text, reject empty/whitespace-only input
and re-prompt, write the trimmed value verbatim as a JSON string. The `enum` kind reuses the existing
`codex.mode` value-menu machinery.

Safe merge-write is unchanged in mechanism and preserved for the new keys: `codex` parent created as
`{}` if absent; STOP if `codex` exists but is not an object (mirrors the existing `codex.mode` /
`review` guards); never clobber `deploy`, `codex.mode`, `review`, or unknown keys. The error-handling
summary table and hard rules gain rows for `codex.model` (non-empty-string validation) and
`codex.reasoningEffort` (enum-constrained, out-of-enum never written).

## Editor ↔ resolver relationship (same complementary contract as `review.maxIterations`)

The `/ptp:config` editor is **STRICT** for `codex.reasoningEffort` (offers only the four valid values;
never writes an out-of-set value) and validates `codex.model` as a non-empty string. The
`ptp-codex-mode` resolver is **FORGIVING** (a hand-edited out-of-set effort or empty model is ignored →
unset → no flag; never STOPs). Do not align one to the other — this is the same deliberate split the
change already documents for `review.maxIterations`.

## Verification strategy (no runtime)

This edits the ptp plugin's own markdown/config contract; there is no application runtime. Verification
is contract self-consistency plus `openspec validate`:

- `grep` confirms all 16 `codex exec -s read-only` call sites reference the flag-append rule.
- `grep` confirms `ptp-config` registry contains both keys and README documents both.
- `npx -y openspec validate 0025_01_codex-model-effort-config --strict` passes.
- Manual read-through confirms the both-unset invocation remains `codex exec -s read-only -`.

## Rollback

Pure markdown/JSON-schema change. Revert the commit (or unset the config keys) → resolvers find no
values, no flags are appended, and every call site falls back to `codex exec -s read-only -` — today's
behavior. No data migration, no state, nothing to clean up.
