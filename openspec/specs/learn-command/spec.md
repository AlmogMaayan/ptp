# learn-command Specification

## Purpose
TBD - created by archiving change 0101_06_learn-command. Update Purpose after archive.

## Requirements

### Requirement: `/ptp:learn` is an ordinary command owned by ptp-learn

ptp SHALL provide `commands/learn.md` with exactly the sections `## Arguments`, `## Owner` and `## Report`, in that order.  Its owner line SHALL invoke `ptp-learn`, and `skills/ptp-learn/SKILL.md` SHALL declare `Owns command: /ptp:learn`.

The router table in `skills/ptp/SKILL.md` SHALL map `commands/learn.md` to `skills/ptp-learn/SKILL.md`.

The `## Report` section SHALL end with the `learnings-size-line` sentence, verbatim: `` If the user invoked this command and you are the outer session, the `ptp-learn` size line ends your report. ``

#### Scenario: The budget checker sees an ordinary command

- **WHEN** `node scripts/check-prompt-budgets.js --list-ordinary` runs
- **THEN** it prints `commands/learn.md` mapped to `skills/ptp-learn/SKILL.md`, and the full run reports no violation for `commands/learn.md`

### Requirement: `/ptp:learn` writes nothing while learning is off

When `learning-mode` resolves to `off`, `/ptp:learn` SHALL start no main run and SHALL write no file.

It SHALL report that learning is off.  It SHALL say to set `learning-mode` via `/ptp:config`, name `learn-only`, `learn-and-suggest` and `learn-and-use`, and recommend the global layer for learning across all repos.

This check SHALL run after the `model:` token is stripped and before the empty-paste check.

#### Scenario: Default config

- **WHEN** no config layer sets `learning-mode` and the user runs `/ptp:learn` with a paste
- **THEN** no run starts, neither learnings file is created or changed, and the report says to set `learning-mode` via `/ptp:config`

### Requirement: `/ptp:learn` splits the paste in one prompt-family main run

When learning is on and the paste is not empty, `/ptp:learn` SHALL start one foreground `ptp-run-at-model` main run.  It runs at the valid `model:` override, else at the `prompt` family default target.

The main run SHALL return Reference, Response, a specific insight, a general insight and a scope, or `unsplittable`.  It SHALL write no file and ask no question.

`/ptp:learn` SHALL appear in the `model:` and `codex-model:` caller lists of `ptp-run-at-model`, and in its spawn-site audit `opus.high` row together with `ptp-learn`.

#### Scenario: A valid override

- **WHEN** learning is on and the user runs `/ptp:learn model:sonnet.high <paste>`
- **THEN** the main run executes at `sonnet.high` and receives the paste without the token

#### Scenario: An empty paste

- **WHEN** learning is on and the token-stripped paste is empty
- **THEN** no run starts, nothing is written, and the state is `not recorded`

### Requirement: The outer session records a verified lesson

The outer session SHALL write a lesson only when the returned Reference and Response each occur word for word in the paste and differ from each other.  It SHALL write through the `ptp-learn` append operation with source `learn`.

On `unsplittable`, a failed check, or a missing or malformed result, it SHALL write nothing and report `not recorded`.

It SHALL relay the append's lesson id, written paths, any named fallback and its `git` value (`ignored`, `not-ignored` or `no-git`), as `ptp-learn` reports them.  A failed append SHALL be reported as a failure, never as `recorded`.

#### Scenario: A paraphrased Response

- **WHEN** the main run returns a Response that does not occur in the paste
- **THEN** neither learnings file changes and the state is `not recorded`

#### Scenario: A clean split

- **WHEN** learning is `learn-only` and the run returns a Reference and Response found in the paste
- **THEN** one lesson with source `learn` is appended to both files and the report names its lesson id and the append's `git` value

### Requirement: `/ptp:learn` runs no branch guard

`/ptp:learn` SHALL NOT run the `ptp-branch-guard` preamble.  `skills/ptp-branch-guard/SKILL.md` SHALL list it with its reason: it writes only the learnings files and, outside the repository tree, the append's input file, never a ptp or OpenSpec artifact.

#### Scenario: Invoked on master

- **WHEN** learning is on, `HEAD` is `master`, and `/ptp:learn` records a lesson
- **THEN** no branch is cut and no stash is made
