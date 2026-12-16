## ADDED Requirements

### Requirement: The scout gate decides whether a brainstorm site runs the scout pre-step

`skills/ptp-run-at-model/references/scout-prestep.md` SHALL own a *scout gate* section defining the
per-invocation `scout:on` / `scout:off` token by reference to `SKILL.md` § *Optional caller-side
`fast:` switch* (grammar, detect-then-validate, lowercase prefix, at most one candidate, refusal before
any branch guard or spawn, strip-before-use), stating only these deltas: a valid token decides for
that invocation and persists nothing; an absent token is not `off` — the layered `brainstorm.scout`
decides (a layer counts only when it is exactly `on` or `off`), else `off`; only a command that names
the section parses the token; the token is independent of `fast:`, `model:` and `parallel:`; the gate
is independent of `tdd-plugin`. A gate that resolves off SHALL add nothing: no pre-step, no part (i),
and a byte-identical spawned prompt. `scripts/ptp-resolve-scout-gate.js` SHALL embody the section as
a tested derived surface that no command runs.

#### Scenario: The config key decides when the token is absent

- **WHEN** the argument text carries no `scout:` candidate and `brainstorm.scout` resolves `on`
- **THEN** the gate resolves `on`

#### Scenario: An invalid token refuses

- **WHEN** the argument text carries `scout:true`, or both `scout:on` and `scout:off`
- **THEN** the command refuses in its outer session, reporting every candidate and the values `on`, `off`, before any branch guard or spawn

#### Scenario: Gate off adds nothing

- **WHEN** the gate resolves `off`
- **THEN** no scout runs and the main run's spawned prompt is byte-identical to today's

### Requirement: The single-run brainstorm sites read the scout gate

`/ptp:brainstorm`, `/ptp:brainstorm-only` and `/ptp:plan` SHALL each gain one added line, in the outer
session, that parses and resolves the scout gate by reference and, when it resolves on, invokes
`ptp-run-at-model` with its brainstorm scout pre-step requested. Each site SHALL parse and strip the token
before its branch guard and before any use of the argument text. `/ptp:plan` SHALL request it only
when *Preconditions* leaves step (a) to brainstorm inline, decided by brainstorm-file presence alone
(a found decision source, even a shallow one, requests no scout). A `/ptp:plan-multiple` or
`/ptp:brainstorm-decompose` member SHALL run no scout. Each site SHALL keep every other existing line unchanged, apart from in-place edits correcting a
claim that nothing else runs in the outer session, including its `tdd-plugin` dispatch line; under
`tdd-plugin=superpowers` the map reaches `superpowers:brainstorming` under the same index-not-evidence
rule.

#### Scenario: An existing brainstorm skips the scout in /ptp:plan

- **WHEN** `/ptp:plan` runs with `scout:on` and the change folder already holds `brainstorm.md`
- **THEN** no scout runs

#### Scenario: A gated brainstorm under superpowers still gets the map

- **WHEN** `/ptp:brainstorm scout:on` runs under `tdd-plugin=superpowers` and the map check passes
- **THEN** `superpowers:brainstorming` runs with part (i) carried as an index, not evidence
