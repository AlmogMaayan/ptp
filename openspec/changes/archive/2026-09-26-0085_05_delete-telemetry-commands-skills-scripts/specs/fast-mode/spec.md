## MODIFIED Requirements

### Requirement: The ptp-full-apply workflow receives fast as a top-level arg with an absent-means-off default

The `ptp-full-apply` workflow launch SHALL carry the resolved posture as a **top-level** arg —
`Workflow({ name: 'ptp:ptp-full-apply', args: { stories, fast } })` — at **every** place the launch snippet
appears: `commands/full-apply.md` (its step 4 launch), `commands/full.md` (its step 3 apply-phase launch),
and the apply phase in `skills/ptp-full/SKILL.md`; and `skills/ptp-full-apply/SKILL.md` SHALL document that
arg shape in its own command→workflow handoff snippet. All four occurrences SHALL be updated together — a
remaining occurrence that still reads `args: { stories }` is a defect, because either launch path could
otherwise silently drop the posture. The per-story entry shape SHALL be
`{ id, model, effort, reviewModel, reviewEffort }`, and **`fast` SHALL NOT be added to individual story
entries** — fast mode is an invocation-level posture, not a per-story attribute. That prohibition, not the
particular field list, is this requirement's obligation: a capability that adds a per-story field SHALL do so
without making `fast` per-story.

`workflows/ptp-full-apply.js` SHALL read the posture as a strict boolean identity
(`(parsedArgs && parsedArgs.fast) === true`), so an absent, `undefined`, `null`, or non-boolean value SHALL
resolve to `false`. With the posture so resolved, the workflow SHALL append **no fast-mode note to any
prompt**; that no-note outcome — rather than a freeze on the prompt strings themselves — is the
byte-identity obligation, so a later capability that edits a prompt for an unrelated reason does not violate
it. The workflow SHALL record the resolved posture in its existing per-story `log(...)` line.

#### Scenario: A launch without the fast arg behaves exactly as before

- **WHEN** the workflow is launched with `args: { stories }` only — including a resume or a hand-built launch
- **THEN** `fast` resolves to `false` and no fast-mode note is added to any prompt

#### Scenario: A non-boolean fast value resolves to off

- **WHEN** the workflow receives `fast` as `"on"`, `1`, or any value that is not the boolean `true`
- **THEN** the strict identity read resolves it to `false` rather than silently opting the run into the
  fast-mode note

#### Scenario: Every documented launch snippet passes the arg

- **WHEN** either `/ptp:full-apply` or the apply phase of `/ptp:full` launches the workflow with fast mode
  requested
- **THEN** that launch passes `args: { stories, fast }`, so the posture reaches the workflow on both paths,
  and no remaining launch snippet in `commands/full-apply.md`, `commands/full.md`,
  `skills/ptp-full/SKILL.md`, or `skills/ptp-full-apply/SKILL.md` still reads `args: { stories }`

#### Scenario: Fast is never per-story

- **WHEN** a capability adds a new per-story field to the `stories` entry shape
- **THEN** `fast` remains a top-level arg and never appears inside a story entry

#### Scenario: The run log records the posture

- **WHEN** the workflow processes a story with `fast` resolved true
- **THEN** its per-story log line records the fast posture, without emitting a second user-facing
  advisory
