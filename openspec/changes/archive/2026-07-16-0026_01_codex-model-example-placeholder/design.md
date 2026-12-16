# Design — 0026_01 codex config example uses an unmistakable placeholder model id

This is a mechanical, documentation-only change to `README.md`. The design below fixes the exact text
so the implementer has zero ambiguity.

## Edit 1 — placeholder swap in the config example block

Location: the fenced JSON block under `## Configuration` (`README.md:133-141`).

Before:

```json
{
  "codex": {
    "mode": "auto",
    "model": "gpt-5.6",
    "reasoningEffort": "high"
  }
}
```

After:

```json
{
  "codex": {
    "mode": "auto",
    "model": "<your-codex-model-id>",
    "reasoningEffort": "high"
  }
}
```

Only the `model` line changes. `mode: "auto"` and `reasoningEffort: "high"` are both genuinely valid
values and are left as-is. The block stays valid JSON — the angle brackets live inside a double-quoted
JSON string, so they render literally in the fenced code block and are not interpreted as HTML.

## Edit 2 — caveat sentence after the block

Insert a single caveat line in the blank space immediately after the block's closing ``` fence
(`README.md:142`) and before the existing `### codex.mode` heading (`README.md:143`). Recommended text:

> The `model` value above is an illustrative placeholder — replace it with a model id your own Codex
> CLI/account actually supports, or omit the key to use the model from your `~/.codex/config.toml`. A
> value Codex doesn't recognize is rejected, and Codex falls back to its own default model.

Rationale for placement: sitting between the example block and the first per-key subsection, it reads
as a note on the whole example rather than on any single key. It is deliberately short and points at
(rather than restates) the unset/fallback semantics already documented in the dedicated
`### codex.model and codex.reasoningEffort` section (`README.md:162-179`), so the two do not drift.

## Why not touch the other `gpt-5.6` occurrences

`skills/ptp-codex-mode/SKILL.md:113` and `skills/ptp-config/SKILL.md:179` also contain `gpt-5.6`, but
each is an inline example of a token's *shape* inside internal reference documentation — not a
copy-pasteable config block a user would lift wholesale into their config. Leaving them avoids scope
creep beyond the copy-paste vector that actually caused the incident. This is recorded as a non-goal in
`proposal.md`.

## Verification approach

Pure text/grep verification — there is no runtime surface to exercise:

- `grep -n 'gpt-5.6' README.md` returns no matches.
- `grep -n '<your-codex-model-id>' README.md` returns the example line.
- The caveat sentence is present between the config example block and the `### codex.mode` heading.
- `npx -y openspec validate 0026_01_codex-model-example-placeholder --strict` passes.
