# Design — codex-model token grammar

## Decisions

### Double-dash delimiter

The token separates a free-form Codex model string from an effort word.  A single dash cannot serve as
the delimiter.  Real Codex model names already use single dashes as an ordinary separator, for example
`gpt-5-codex`, `gpt-5.1-codex`, and `o3-mini`.  A single-dash split would be ambiguous against the model
string itself.  A dot also fails.  The Claude `model:` token already uses a dot, and Codex model names
contain dots too (`gpt-5.1-codex`).  A double dash is currently unambiguous because no known Codex model
name contains `--`.

This safety is real today but not provably permanent.  `codex.model` has no CLI-enforced enum, so a
future or custom model alias could in principle contain `--`.  The contract documents the delimiter as
currently-safe-but-not-provably-permanent rather than as a permanent guarantee.

### Split on the last double-dash

Given a detected candidate body (the text after the `codex-model:` prefix), the parse splits on the
**last** occurrence of `--`.  The segment after it is the effort word.  Everything before it is the
model string.

The reason is that the effort vocabulary `{minimal, low, medium, high}` never contains `--`, so a valid
effort is always the final `--`-delimited segment.  Splitting on the last `--` therefore always isolates
the effort correctly and treats the entire remainder as the model string.  This gives the model string
the most freedom.  It stays correct even in the hypothetical case where a model name itself contained a
`--`, because only the trailing effort segment is peeled off.

### What the two stages validate

Stage 1 detects a candidate purely by the lowercase `codex-model:` prefix on a whitespace-delimited
token.  It does not key on the presence of `--`.  This mirrors the `model:` rule, which keys on the
prefix, not on a dot.  Keying on `--` would let a near-miss such as `codex-model:gpt-5-codex` (no
delimiter) fall through as absent, which the contract forbids.

Stage 2 validates the split result.  The effort segment must be exactly one of `{minimal, low, medium,
high}`, matched case-sensitively.  The model segment must be non-empty.  A candidate that carries the
lowercase prefix but fails either check is recognized-but-invalid and refuses.  It never falls through
as absent.  A non-lowercase prefix such as `Codex-model:` is not a candidate at all and falls through as
absent, the single documented case exception, exactly as `model:` and `fast:` treat case.

## Invariants

### Effect is main-gated, refusal is not

Detection, validation, and refusal run in the calling command's outer session, before the branch guard,
regardless of the resolved `main`.  A malformed `codex-model:` candidate refuses even under
`main=claude`, exactly as a malformed `model:` candidate refuses even under `main=codex` today.  This
avoids a silent-swallow class of bug.

Only the *effect* is gated on the resolved `main`.  A valid `codex-model:` candidate replaces the
Codex model and effort for that one `codex exec` invocation only when `main=codex`.  Under `main=claude`
it is stripped and has no effect, documented rather than silently ignored.  Symmetrically a valid
`model:` candidate takes effect only under `main=claude`.  Both tokens may appear in the same argument
text.  Both are stripped.  Only the one matching the resolved `main` takes effect.

### No config, no persistence

A resolved token replaces the target for that invocation only.  No config file is read or written.  This
matches the `model:` and `fast:` contracts.  No new config key is introduced.

### Version-bump drift at apply time

The tasks called for bumping `0.13.1` -> `0.14.0`.  By the time this slice's apply step ran, sibling
slices `0076_01` and `0076_03` had already landed in the shared working tree and claimed `0.14.0` and
`0.14.1` for the same minor line, documenting their own features.  Reusing `0.14.0` here would regress
the version and collide with an already-shipped changelog row for a different feature, so this slice
bumped to the next free version, `0.14.2`, and added its changelog row there instead.  The intent behind
the task — a minor version bump plus a changelog entry documenting the new `codex-model:` token — is
preserved; only the literal number moved to stay monotonic against concurrent sibling work.
