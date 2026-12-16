# Design — 0082_03_codex-family-model-default

## Decisions

### Family entry reader

`codex.<family>` is read over the layered config that `ptp-workspace` owns.  `<family>` is one of `analyze`, `prompt`, `brainstorm`, `plan-review`, `apply-review`.

The value is valid only when it is a string that passes the split rule in `skills/ptp-run-at-model/references/codex-model-token.md` step 2.  That rule is referenced, not copied.

An invalid value leaves the prior layer's value.  If no layer is valid, the entry is unset.  It never refuses and never STOPs.  This is the opposite of the token, which refuses.

### The chain (per field)

```
model  = family.model  ?? codex.judgment.model           ?? codex.model           ?? "gpt-6-astra"
effort = family.effort ?? codex.judgment.reasoningEffort ?? codex.reasoningEffort ?? "high"
```

A valid family entry always supplies both fields.  The later steps fill each field on its own, so a set `codex.judgment.model` with no effort key gives `-m <that> -c model_reasoning_effort=high`.

### Family of a call site

- **Read-only sites** use their review kind: `code` → `apply-review`, `artifact` → `plan-review`, `brainstorm` → `brainstorm`, `prd` → none.  With no family, the chain starts at `codex.judgment.*`.

- **`main=codex` runs** in `ptp-run-at-model` use the command's family from the membership that `ptp-config` owns (0082_01).  For these commands, membership wins over the target-literal tier classification.  This matters because 0082_02 can pass a non-`opus.high` target.

- Any other `main=codex` run keeps today's sourcing: mechanical tier, the judgment tier for other `opus.high` commands, and the `effort.md` line-2 apply arm.  No gpt-6-astra default is added for them.

### Precedence above the chain

A Codex dispatch target passed by the workflow (the `codexReview*` fields) still wins.  `ptp-full` and `ptp-full-apply` compute that target with the `apply-review` chain, so it is now always set.

## Failure

If Codex rejects the model, the error is surfaced as today.  No site drops `-m` to retry bare.

The smoke test in `ptp-codex-mode` runs the same assembled invocation (`-m gpt-6-astra -c model_reasoning_effort=high`, or the resolved values).

## Invariants

### Telemetry

The `otel.*` appendix is unchanged.  With telemetry off, the line is exactly `codex exec -s read-only -m <model> -c model_reasoning_effort=<effort> -`.
