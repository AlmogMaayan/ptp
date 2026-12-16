# plugin-docs — spec delta (0026_01)

## ADDED Requirements

### Requirement: README codex config example uses an unmistakable placeholder model id

The README config example block in the **## Configuration** section SHALL express its `codex.model`
value as an unmistakable fill-in placeholder — specifically the angle-bracket form
`"<your-codex-model-id>"` — rather than any real-looking concrete or fictional model id (in particular
it SHALL NOT use `"gpt-5.6"`). The README SHALL NOT contain the string `gpt-5.6` anywhere.

Immediately adjacent to that example block (after its closing code fence and before the first per-key
subsection), the README SHALL include a caveat stating that the `model` value is an illustrative
placeholder that must be replaced with a model id the reader's own Codex CLI/account supports (or the
key omitted to fall back to the reader's `~/.codex/config.toml`), and that a value Codex does not
recognize is rejected and Codex falls back to its own default model.

#### Scenario: config example shows a placeholder, not a real-looking id

- **WHEN** a reader opens `README.md` at the **## Configuration** section and reads the example config
  JSON block
- **THEN** the `codex.model` value is the angle-bracket placeholder `"<your-codex-model-id>"`, and the
  string `gpt-5.6` does not appear anywhere in `README.md`

#### Scenario: a caveat warns the value must be an account-supported model id

- **WHEN** a reader reads the lines immediately after the config example block, before the first
  per-key subsection
- **THEN** a caveat is present stating the `model` value is an illustrative placeholder to be replaced
  with a model id the reader's own Codex CLI/account supports (or omitted to use their
  `~/.codex/config.toml`), and that an unrecognized value is rejected and Codex falls back to its
  default model
