# run-at-model spec delta

## ADDED Requirements

### Requirement: ptp-run-at-model accepts an optional caller-side codex-model: override token

The `ptp-run-at-model` skill SHALL document, as the codex-direction counterpart of the `model:` token,
an optional `codex-model:<model>--<effort>` token that a user MAY embed anywhere in a supporting
command's free-text argument to override that command's resolved Codex model and reasoning effort for a
single invocation.  The token SHALL be documented in a section parallel to the `model:` section, and the
same commands that support `model:` SHALL support `codex-model:`.

Recognition SHALL be the same **two-stage detect-then-validate** the `model:` token uses.  A *candidate*
SHALL be detected as a whitespace-delimited token that **begins with the lowercase literal
`codex-model:`**, bounded by start-of-string or whitespace on the left and whitespace or end-of-string
on the right, so a `codex-model:` substring inside a larger word is NOT a candidate.  Detection SHALL key
on the `codex-model:` prefix, NOT on the presence of `--`.  Each detected candidate SHALL be validated by
splitting its body on the **last** occurrence of `--`: the segment after the last `--` SHALL be validated
case-sensitively against exactly the set `{minimal, low, medium, high}`, and the segment before the last
`--` (the free-form Codex model string, which MAY itself contain single dashes) SHALL be non-empty.  A
candidate that begins with the lowercase `codex-model:` prefix but does not satisfy both checks — no `--`
in the body, an empty model segment, or an effort segment outside the set — SHALL be treated as
**recognized-but-invalid** and SHALL refuse.  It SHALL NOT fall through as absent.  Only a non-lowercase
prefix SHALL fall through as absent.  At most one candidate SHALL be recognized; two or more
`codex-model:` candidates SHALL be treated as invalid, and the refusal SHALL report all detected
candidates.

Detection, validation, and refusal SHALL run in the calling command's outer session, before that
command's own argument grammar and before its branch-name derivation or branch guard, and SHALL NOT
depend on the resolved `main`.  Only the **effect** SHALL be main-gated: a single valid `codex-model:`
candidate SHALL replace the Codex model and reasoning effort for that `codex exec` invocation **only when
`main=codex`**, reading and writing no config file, and SHALL have **no effect when `main=claude`**
(documented, not silently ignored).  The existing note that `model:` has no effect when `main=codex`
SHALL gain the symmetric statement that `codex-model:` has no effect when `main=claude`.  Both tokens MAY
appear in the same argument text; both SHALL be stripped; only the token matching the resolved `main`
SHALL take effect.

#### Scenario: Absent token preserves the resolved Codex model and effort

- **WHEN** a supporting command's argument text carries no `codex-model:` token
- **THEN** the Codex model and reasoning effort are whatever the base resolution supplies, exactly as if
  this requirement did not exist

#### Scenario: Valid token overrides the Codex model and effort under main=codex

- **WHEN** `main` resolves to `codex` and the argument text carries `codex-model:gpt-5.1-codex--high`
- **THEN** that `codex exec` invocation uses model `gpt-5.1-codex` and reasoning effort `high`, no config
  file is read or written, and the token is stripped before the command's own argument grammar runs

#### Scenario: Split on the last double-dash isolates the effort

- **WHEN** the argument text carries `codex-model:gpt-5-codex--medium`
- **THEN** the body splits on the last `--` so the model segment is `gpt-5-codex` and the effort segment
  is `medium`, and the single dashes inside the model name are preserved

#### Scenario: Recognized-but-invalid candidate refuses before any spawn

- **WHEN** a supporting command's argument text carries a `codex-model:` candidate whose body has no
  `--`, an empty model segment, or an effort segment outside `{minimal, low, medium, high}` (e.g.
  `codex-model:gpt-5-codex`, `codex-model:--high`, `codex-model:gpt-5-codex--xhigh`), or carries more
  than one `codex-model:` candidate
- **THEN** the command refuses and stops in the outer session, reporting the offending candidate(s) and
  the valid effort set, without cutting a branch, allocating any id, or spawning a subagent or Codex
  shell-out — it does NOT fall through as absent

#### Scenario: Token has no effect under main=claude but still refuses when malformed

- **WHEN** `main` resolves to `claude`
- **THEN** a valid `codex-model:` candidate is stripped and has no effect on the target, while a
  malformed `codex-model:` candidate still refuses in the outer session, mirroring how a malformed
  `model:` candidate refuses today regardless of `main`

#### Scenario: Both tokens coexist and only the matching one takes effect

- **WHEN** the argument text carries both a valid `model:` candidate and a valid `codex-model:` candidate
- **THEN** both are stripped, and only the token matching the resolved `main` takes effect — `model:`
  under `main=claude`, `codex-model:` under `main=codex`
