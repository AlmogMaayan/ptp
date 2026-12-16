# workflow-packaging Specification

## ADDED Requirements

### Requirement: Bundled helper scripts share the workflow scripts' line-ending protections

`scripts/*.js` SHALL be brought under both protections that currently cover `workflows/*.js`, as a
deliberate extension rather than an incidental one, because `scripts/` is a new packaging surface that
this repository did not previously have.

The tracked root `.gitattributes` SHALL pin `scripts/*.js` to `text eol=lf`, so a consumer checkout with
`core.autocrlf=true` or a non-LF `core.eol` cannot inject carriage returns into a shipped script. The
existing `workflows/*.js` pin and the repository-wide default SHALL remain unchanged.

The `ptp-workflow-cache-heal` self-heal SHALL extend its glob to cover cached `scripts/*.js` alongside
cached `workflows/*.js`, stripping carriage returns in place and only when a file contains them. It
SHALL remain idempotent, SHALL remain a safe no-op when the cache directory is absent, SHALL remain a
plain shell step rather than a `Workflow()` call, and its logic SHALL continue to live in exactly one
skill and be referenced rather than duplicated.

The rationale SHALL be documented: a helper script is not subject to the named-workflow validator, but
it is subject to the same carriage-return injection, and a shebang or command line terminated by a
stray `\r` fails in a way that is hard to diagnose.

#### Scenario: A shipped helper script checks out with LF on every platform

- **WHEN** `git check-attr eol` is run against the executable the selected sink branch actually ships —
  `scripts/ptp-otel-sink.js` on the `http/json` branch, or the recorded flatten helper and supervising
  process on the collector branch (which MAY be a single file recorded as serving both roles) — every
  such executable path SHALL be recorded, and each SHALL be a
  `.js` file under `scripts/`, since the protections are the globs `scripts/*.js`: placement under
  `scripts/` alone does not pin a non-`.js` executable, and an unrecorded one cannot be checked at all.
  The collector's configuration file is not an executable and is outside this requirement
- **THEN** it reports `eol: lf`, and `git check-attr eol -- workflows/ptp-full-apply.js` still reports
  `eol: lf` — a check naming only the Node receiver's path would pass vacuously on the branch where that
  file does not exist, leaving the shipped helper unprotected

#### Scenario: The cache self-heal covers helper scripts

- **WHEN** a cached `scripts/*.js` file containing carriage returns is present and the self-heal runs
- **THEN** the carriage returns are stripped in place, a file already free of them is not rewritten, and
  an absent cache directory is a no-op

#### Scenario: The self-heal logic is still single-sourced

- **WHEN** the self-heal logic is searched for across skills and commands
- **THEN** it is defined only in `ptp-workflow-cache-heal` and referenced elsewhere, with the extended
  glob stated once
