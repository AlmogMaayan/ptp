# token-baseline Specification

## Purpose
TBD - created by archiving change 0057_01_telemetry-attribution-and-baseline. Update Purpose after archive.

## Requirements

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

### Requirement: Word counts are produced under one pinned, versioned counting rule

The `corpus` subcommand SHALL compute exact word counts under a single counting rule, identified by the
integer `countingRule`, whose version 1 SHALL be: read the file's bytes; decode as UTF-8; strip a
leading byte-order mark; normalize CRLF and lone CR to LF; count words as the number of maximal runs of
non-whitespace characters.

For every `commands/*.md` and every `skills/*/SKILL.md` in the repository, `corpus` SHALL report
`descriptionWords` — the word count of the YAML frontmatter's `description` value — and `bodyWords` —
the word count of everything after the frontmatter — **separately**, because the routing surface and the
loaded body are separately targeted by later slices. A file without frontmatter SHALL report
`descriptionWords: 0`.

The `description` value SHALL be extracted by a rule the counting rule pins explicitly rather than by
delegating to an unnamed YAML parser, so that two conforming implementations cannot produce different
counts for the same file. Version 1 of that rule is: the frontmatter is the block between a `---` on the
first line and the next line that is exactly `---`; the value is the remainder of the first line inside
it matching `^description:[ 	]*`, extended by every following line indented more deeply than that key
(folded and literal block scalars included, with the block indicator and any chomping character
dropped), and terminated by the next line at column 0 or by the closing `---`; a matching pair of
surrounding `'` or `"` characters is stripped and nothing else is unescaped; newlines inside the value
are whitespace like any other, so the block-scalar style cannot change the count; and any other
`description:` occurrence — nested under another key, or in the body — is ignored.

`corpus` SHALL also report, for each of six categories — trivial, standard, cross-cutting, migration,
security, concurrency — the word count of each of the six recurring planning artifacts (`proposal.md`,
`design.md`, `tasks.md`, `brainstorm.md`, `TLDR.md`, `effort.md`) of one named archived change, and
their total. Spec deltas SHALL be excluded from these totals. The six changes SHALL be named in the
record so the corpus is reconstructable, and a change may appear in exactly one category.

Every counted file SHALL be recorded with its path, its SHA-256 over the normalized bytes, and its
counts, so a recorded number remains verifiable against the file even where that file is not committed.
A file that does not exist SHALL be recorded with status `missing` and SHALL NOT contribute a zero to
any total.

Changing the counting rule SHALL require a new `countingRule` version and a new baseline record; a
recorded count SHALL never be re-computed under a different rule and presented as the same baseline.

#### Scenario: Description and body are separable

- **WHEN** `corpus` output for `skills/ptp-review-loop/SKILL.md` is read
- **THEN** its frontmatter description word count and its body word count appear as two figures, not one

#### Scenario: A missing artifact is recorded, not zeroed

- **WHEN** a named representative change has no `design.md`
- **THEN** that artifact is recorded with status `missing`, the change's total omits it, and no zero is
  added to any aggregate

`verify` SHALL compare each entry against the state that was **recorded** for it, not against mere
presence: an entry recorded `counted` matches when the file is present with the same SHA-256 and count,
is `changed` when present with different **normalized** bytes — as normalized by the counting rule, so a
pure line-ending or byte-order-mark change is not drift — or a different count, and is `missing` when it
has disappeared; an entry
recorded `missing` matches when it is still absent and is `changed` when it has since appeared. `verify`
SHALL exit 0 only when every entry matches, so a freshly captured record — which legitimately carries
`missing` entries — always verifies clean.

#### Scenario: Counts stay verifiable

- **WHEN** `verify` is run against a record whose `counted` files are all unchanged and whose `missing`
  entries are all still absent
- **THEN** every entry is reported as matching and the command exits 0; when a `counted` file's
  normalized bytes or count have changed, or it has disappeared, or a `missing` entry has appeared, the
  drift is reported per file and the command exits non-zero without rewriting the record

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

### Requirement: A scoped comparison attributes a program epic's word delta to the surfaces that epic changed

The baseline tool SHALL provide a `compare` subcommand taking two captured records (`--before`,
`--after`), a scope list (`--scope`), and an output path (`--out`). It SHALL be part of the same tool as
`capture` and `corpus`, so the `countingRule` keeps exactly one owner and no second word-counting
implementation exists.

The scope list MAY additionally carry named metadata that is not a path classification. Exactly one such
key is defined: an optional `programBaseline`, whose value is the path of the frozen program-baseline
record an attribution comparison uses as its `--before`, pinned so the comparison names its source
explicitly rather than discovering it by globbing a directory. `compare` SHALL ignore every metadata key
when classifying, and SHALL NOT treat one as a path present in neither record. Apart from such metadata,
the scope list SHALL classify every path it names as exactly one of:

- `b2` — changed only by the epic being measured;
- `shared` — changed by that epic **and** by another epic of the same program;
- `external` — a file outside the repository whose loading the epic removes.

The comparison's **headline** SHALL be the sum over `b2`-classified paths only. Every `shared` path SHALL
be reported individually as excluded, with its own before/after counts, and SHALL NOT be split, prorated,
or estimated between the epics; a saving another epic produced SHALL therefore be structurally unavailable
to this epic's headline. An `external` path SHALL be counted under the same `countingRule` when it is
readable, and SHALL otherwise be recorded with status `unavailable` and the reason; it SHALL NOT be
recorded as `0` and SHALL NOT enter the in-repository headline.

An `external` path is not present in either captured record — it lies outside the repository — so its
counts SHALL NOT be derived from `--before`/`--after`. It SHALL instead be read at comparison time and
reported in its own `external` section under an explicit direction: a body the epic stops loading SHALL
be reported as `before: <its word count>`, `after: 0`, `delta: -<its word count>` and status `measured`,
that direction being what makes the number a saving rather than an unlabelled count. The `external`
section SHALL carry its own total, SHALL be reported separately from and SHALL NOT be added to the
in-repository headline, and an `unavailable` entry SHALL contribute to neither.

A path counted in `--after` that is either absent from `--before` or carried there as a `missing` entry
SHALL be reported as `added` (a cost) with its full `--after` count: a file that did not exist at the
before-record's capture is a cost of the measured epic whether that record omits it or records it
`missing`, those two forms of not-existing being equivalent for attribution. Symmetrically, a path
counted in `--before` that is either absent from `--after` or carried there as a `missing` entry SHALL be
reported as `removed`. Only a path carried as a `missing` entry in **both** records SHALL propagate as
`missing`, contributing to no total rather than a zero count. A path named by the scope list but present
in neither record SHALL be reported as a scope defect, not silently dropped — a rule that applies to the
in-repository classes `b2` and `shared` only. An `external` path is by definition absent from both
captured records, which cover the repository, so presence in a record SHALL NOT be tested for it and its
absence SHALL NOT be a scope defect; its own rule governs it instead.

The written record SHALL carry `frozen: true`, the two source record names with their digests, the
`countingRule` both records were produced under, and SHALL refuse — exiting non-zero and writing nothing —
when the output path already exists, exactly as `capture` does. When the two records carry different
`countingRule` values, `compare` SHALL refuse rather than compare across rules.

#### Scenario: The headline covers only the measured epic's own surfaces

- **WHEN** `compare` runs with a scope list containing `b2`, `shared`, and `external` entries
- **THEN** the record's headline sums the `b2` entries alone, lists every `shared` entry as excluded with its counts, and no `shared` reduction contributes to the headline figure

#### Scenario: A readable external body is reported as a directed saving

- **WHEN** an `external` path — a Superpowers skill body the epic stops loading — is readable on the measuring machine
- **THEN** it is counted under the shared `countingRule` and reported in the `external` section as `before` = that count, `after` = `0`, `delta` = the negated count, with status `measured`, and that total is reported beside the in-repository headline rather than added into it

#### Scenario: An unmeasurable external saving is named, not zeroed

- **WHEN** an `external` path cannot be read on the measuring machine
- **THEN** its entry carries status `unavailable` with the reason, contributes to no total, and the record still reports the in-repository result

#### Scenario: A new file counts as a cost

- **WHEN** a `b2` path is counted in the `--after` record and the `--before` record either omits it or carries it as a `missing` entry
- **THEN** it is reported as `added` in both cases, with its full word count entering the headline as an increase, so an epic that adds more text than it removes reports an increase — and so the seven replacement skills, which did not exist at the program baseline, are counted as the measured epic's cost rather than propagated as `missing`

#### Scenario: Scope metadata is not classified as a path

- **WHEN** a scope list carries a `programBaseline` key naming a record path alongside its classified paths
- **THEN** `compare` uses it as the pinned `--before` identity where the caller asks for it, ignores it during classification, and does not report it as an unclassified path or a scope defect

#### Scenario: A scoped path in neither record is a defect, and a path missing on both sides stays missing

- **WHEN** the scope list names a `b2` or `shared` path that appears in neither the `--before` nor the `--after` record, and separately names a path carried as a `missing` entry in both
- **THEN** the first is reported as a scope defect rather than silently dropped, the second propagates as `missing`, and neither contributes a zero to any total; an `external` path absent from both records is **not** a scope defect, its counts coming from the cache read rather than from either record

#### Scenario: A file the epic deleted is reported as removed

- **WHEN** a `b2` path is counted in the `--before` record and the `--after` record either omits it or carries it as a `missing` entry
- **THEN** it is reported as `removed` in both cases, its before-count entering the headline as a reduction

#### Scenario: A comparison record is frozen

- **WHEN** `compare` is re-run with an `--out` path that already exists
- **THEN** it exits non-zero, writes nothing, and names the existing record

#### Scenario: Rules are never mixed

- **WHEN** the two supplied records carry different `countingRule` values
- **THEN** `compare` refuses and writes nothing, rather than presenting a cross-rule difference as a result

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
