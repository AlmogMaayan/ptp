# workflow-packaging Specification (delta)

## ADDED Requirements

### Requirement: Named-workflow invocations use the plugin-qualified name

The ptp plugin SHALL invoke its named workflows using the fully-qualified, plugin-namespaced name
`ptp:<meta.name>` — i.e. `ptp:ptp-full-run` and `ptp:ptp-branch-prep` — at every call site in its
skills and commands, because the Claude Code harness registers plugin-owned workflows under the
registry key `<plugin>:<meta.name>` and does not reliably resolve the unqualified short name within the
plugin's own context. The `meta.name` field in each `workflows/*.js` script SHALL remain the
unqualified short form (`ptp-full-run`, `ptp-branch-prep`); the `ptp:` prefix SHALL appear only in the
caller-supplied `name:` argument, never in `meta.name`, so that the harness does not double-prefix the
registry key.

#### Scenario: Full-run launch uses the qualified workflow name

- **WHEN** `/ptp:full-run` (or `/ptp:full`, or the `ptp-full-run` skill resume path) launches the
  apply→review workflow
- **THEN** it invokes `Workflow({ name: 'ptp:ptp-full-run', ... })` (the `ptp:`-prefixed name), which
  matches the harness registry key, rather than the unqualified `Workflow({ name: 'ptp-full-run' })`

#### Scenario: Branch guard uses the qualified workflow name

- **WHEN** the `ptp-branch-guard` preamble determines HEAD is `master` and launches the git-prep
  workflow
- **THEN** it invokes `Workflow({ name: 'ptp:ptp-branch-prep', ... })` (the `ptp:`-prefixed name), which
  matches the harness registry key

#### Scenario: No unqualified named-workflow invocation remains

- **WHEN** `grep -rE "Workflow\(\{\s*name:\s*'ptp-(full-run|branch-prep)'" skills commands` is run at the
  repository root
- **THEN** it returns no matches, because every named-workflow invocation in the plugin's skills and
  commands uses the `ptp:`-prefixed form

#### Scenario: Workflow meta.name stays unqualified

- **WHEN** `workflows/ptp-full-run.js` and `workflows/ptp-branch-prep.js` are inspected
- **THEN** each `meta.name` remains the unqualified short form (`ptp-full-run`, `ptp-branch-prep`), so
  the harness-constructed registry key is `ptp:ptp-full-run` / `ptp:ptp-branch-prep` and not a
  double-prefixed `ptp:ptp:...`
