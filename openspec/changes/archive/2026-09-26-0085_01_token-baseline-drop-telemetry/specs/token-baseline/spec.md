## MODIFIED Requirements

### Requirement: A single tool computes the token-reduction baseline and writes nothing else

ptp SHALL provide `scripts/ptp-token-baseline.js`, a dependency-free Node script exposing exactly the
subcommands `corpus`, `capture`, `compare`, `verify`, and the flag `--selftest`.

The tool SHALL be read-only over the repository: within it the **only** files it ever writes are the
baseline record `capture` produces under `baselines/` and the comparison record `compare` writes to its
`--out` path, and it SHALL delete nothing and modify no existing file. It SHALL read no telemetry store
and no `telemetry.*` configuration key. It SHALL run no git mutation, make no network request, and
change no ptp runtime behaviour. It SHALL read `git rev-parse HEAD` solely to record the ref, and SHALL
record `gitRef: null` rather than failing when that read does not succeed. The single exception is
`--selftest`'s own fixture tree, which lives in a temporary directory **outside** the repository and
which the tool creates and removes itself; that exception is scoped to `--selftest` and extends to no
other subcommand.

Any other subcommand, `tokens` included, SHALL print the usage text and exit non-zero unless
`--selftest` is given.

The tool SHALL NOT be exposed as a `/ptp:` command.

`--selftest` SHALL execute assertions over fixtures it creates under a temporary directory outside the
repository, SHALL clean those fixtures up, and SHALL exit non-zero on any failed assertion.

#### Scenario: The tool touches nothing but its own record

- **WHEN** `corpus` or `verify` is run in a clean working tree
- **THEN** the working tree is unchanged afterwards — no file created, modified, or deleted — and the
  command's output is written to stdout only

#### Scenario: The retired token subcommand is gone

- **WHEN** `tokens` is run with any arguments other than `--selftest`, which always runs the self-test
- **THEN** the tool prints its usage text, reads no telemetry store, and exits non-zero

#### Scenario: The command surface is unchanged

- **WHEN** the `/ptp:` commands are enumerated
- **THEN** the baseline tool appears among none of them

### Requirement: A captured baseline record is frozen and never regenerated in place

The `capture` subcommand SHALL take only `--name` and SHALL write exactly one JSON record to
`baselines/<name>.json` carrying at least: `schema` (value `2`), `name`, `frozen: true`, `capturedAt`,
`gitRef`, `countingRule`, the telemetry block, the corpus block, and `proxyMetric`. A new record SHALL
carry no `window`.

`capture` SHALL refuse — exiting non-zero and writing nothing — when given `--from`, `--to`, `--root`,
or `--export-ran`, naming the refused flag, because no telemetry window or store is read any more and
silently ignoring the flag would let a caller believe one was.

`<name>` SHALL be a bare basename matching `^[A-Za-z0-9][A-Za-z0-9._-]*$`, and `capture` SHALL resolve
the target path and refuse unless its parent directory is the resolved `baselines/` directory —
otherwise a name containing a path separator or `..` would carry the tool's one write outside the
directory this capability's write-scope guarantee names. A rejected name SHALL exit non-zero and write
nothing.

`capture` SHALL refuse — exiting non-zero and writing nothing — when the target record already exists,
and SHALL enforce that refusal by an **exclusive create** rather than by testing for the file and then
writing it, so that two captures racing on one name cannot both find the target absent and let the
second overwrite the first. A second baseline SHALL be captured under a different name; an existing
record SHALL never be overwritten, appended to, or re-derived in place, because later slices state their
reduction claim against it.

`capture` SHALL refuse when more than one of the six representative changes is missing locally, since a
corpus missing two or more categories no longer represents the named change set.

Records captured before this change (`schema: 1`, carrying a `window` and a full telemetry block) SHALL
remain valid inputs to `verify` and `compare`, which read neither `schema`, `window`, nor the telemetry
block.

#### Scenario: A second capture cannot silently replace the first

- **WHEN** `capture --name X` is run and `baselines/X.json` already exists
- **THEN** the command exits non-zero, writes nothing, and names the existing record in its message

#### Scenario: A depleted corpus is refused rather than recorded

- **WHEN** two or more of the six named representative changes are absent from the local archive
- **THEN** `capture` exits non-zero and writes no record, rather than recording a corpus that silently
  represents fewer than six categories

#### Scenario: A retired telemetry flag is refused

- **WHEN** `capture --name X` is run with `--from`, `--to`, `--root`, or `--export-ran`
- **THEN** the command exits non-zero, names the refused flag, and creates no file

## REMOVED Requirements

### Requirement: Attributed model tokens are aggregated per command, phase, and change over a fixed window

**Reason**: Epic 0085 removes ptp's telemetry capability, so no span store exists to aggregate.

**Migration**: None. Frozen records keep their recorded telemetry blocks; the word corpus is the metric.

### Requirement: Input tokens are recorded but excluded from the baseline metric

**Reason**: No token data is read any more, so there are no input tokens to record.

**Migration**: None.

### Requirement: A baseline with no attributed rows degrades to the word proxy rather than failing

**Reason**: Replaced by "Every captured record carries a pending telemetry status and names the word proxy", since no record can resolve attributed rows any more.

**Migration**: None.

## ADDED Requirements

### Requirement: Every captured record carries a pending telemetry status and names the word proxy

Every record `capture` writes SHALL carry a telemetry block of exactly two keys: `status` with the value
`pending`, and a non-empty `reason` stating that ptp no longer records telemetry and that the word
corpus is the operative proxy metric. The record SHALL set `proxyMetric` to `corpus.totals`, SHALL
populate the word corpus in full, and `capture` SHALL exit 0.

The record SHALL never present a fabricated value in place of an unknown one: an absent file is
`missing`, the telemetry block is `pending`, and no zero SHALL stand in for either.

#### Scenario: A capture yields a usable word-proxy baseline

- **WHEN** `capture --name X` runs with at most one representative change missing
- **THEN** the record is written with `telemetry.status = "pending"` and a non-empty reason, no other
  telemetry key, the full word corpus, `proxyMetric = "corpus.totals"`, and an exit code of 0
