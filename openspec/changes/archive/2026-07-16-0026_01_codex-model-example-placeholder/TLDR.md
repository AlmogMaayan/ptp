# TLDR — 0026_01_codex-model-example-placeholder

*Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.*

**In one sentence:** Make the README's codex config example use an obvious placeholder model id
(`<your-codex-model-id>`) instead of the real-looking fictional `gpt-5.6`, plus a one-line caveat, so
users stop copy-pasting an invalid model id into their real config.

## What changes

- Swap `"model": "gpt-5.6"` → `"model": "<your-codex-model-id>"` in the README config example block.
- Add a caveat after the block: the value is a placeholder, use a model id your own Codex CLI/account
  supports (or omit it), and an unrecognized value is rejected and falls back to Codex's default.
- No ptp behavior change; the two internal skill-doc `gpt-5.6` examples are intentionally left as-is.

## Surface area

- **Files:** `README.md` — modified — placeholder swap + caveat in the `## Configuration` example.
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None.
