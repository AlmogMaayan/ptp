## ADDED Requirements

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
