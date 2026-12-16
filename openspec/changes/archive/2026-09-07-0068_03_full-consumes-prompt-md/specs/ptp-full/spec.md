# ptp-full Specification

## ADDED Requirements

### Requirement: `/ptp:full` consumes an existing `prompt.md` as the request

The `ptp-full` skill SHALL, when `/ptp:full`'s argument resolves to an existing `openspec/changes/<id>/`
folder that contains `prompt.md` and holds neither `brainstorm.md` nor `proposal.md`, materialize
`prompt.md`'s content into `openspec/changes/<id>/brainstorm.md` (verbatim, prefixed with a one-line
provenance comment) before invoking `ptp:plan-multiple` with the same change id, unchanged from
today's behavior otherwise. This is scoped to `/ptp:full` only — no other producer command is changed
by this requirement.

#### Scenario: A prompt-only folder is used as the request

- **WHEN** `/ptp:full 0042_01_my-change` is invoked and that folder contains `prompt.md` but no
  `brainstorm.md` or `proposal.md`
- **THEN** `openspec/changes/0042_01_my-change/brainstorm.md` is created from `prompt.md`'s content
  before `ptp:plan-multiple` is invoked with the id `0042_01_my-change`

### Requirement: Existing planning artifacts take precedence over `prompt.md`

`ptp-full` SHALL leave `prompt.md` unread and proceed exactly as it does today whenever the resolved
folder already holds `brainstorm.md` or `proposal.md`.

#### Scenario: A previously planned folder is unaffected

- **WHEN** `/ptp:full 0042_01_my-change` is invoked and that folder already contains `proposal.md`
- **THEN** no file is written by this check and `prompt.md`, if present, is not consulted
