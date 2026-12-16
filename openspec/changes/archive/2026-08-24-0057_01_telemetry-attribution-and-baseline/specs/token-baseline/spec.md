# token-baseline Specification Delta

## ADDED Requirements

### Requirement: A single tool computes the token-reduction baseline and writes nothing else

ptp SHALL provide `scripts/ptp-token-baseline.js`, a dependency-free Node script exposing exactly the
subcommands `corpus`, `tokens`, `capture`, `verify`, and the flag `--selftest`.

The tool SHALL be read-only over the repository and over the telemetry store: within those two trees the
**only** file it ever writes is the baseline record `capture` produces under `baselines/`, and within
them it SHALL delete nothing and modify no existing file. It SHALL run no git mutation, make no network
request, and change no ptp runtime behaviour. It SHALL read `git rev-parse HEAD` solely to record the
ref, and SHALL record `gitRef: null` rather than failing when that read does not succeed. The single
exception is `--selftest`'s own fixture tree, which lives in a temporary directory **outside** both
trees and which the tool creates and removes itself; that exception is scoped to `--selftest` and
extends to no other subcommand.

The tool SHALL NOT be exposed as a `/ptp:` command or as a `/ptp:telemetry` subcommand; the telemetry
router remains a thin router over seven leaf commands, unchanged by this capability.

`--selftest` SHALL execute assertions over fixtures it creates under a temporary directory outside the
repository, SHALL clean those fixtures up, and SHALL exit non-zero on any failed assertion.

#### Scenario: The tool touches nothing but its own record

- **WHEN** `corpus`, `tokens`, or `verify` is run in a clean working tree
- **THEN** the working tree is unchanged afterwards — no file created, modified, or deleted — and the
  command's output is written to stdout only

#### Scenario: The command surface is unchanged

- **WHEN** the `/ptp:telemetry` router's subcommands are enumerated after this change
- **THEN** they are the same seven leaf subcommands as before, and the baseline tool appears among
  none of them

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

### Requirement: Attributed model tokens are aggregated per command, phase, and change over a fixed window

The `tokens` subcommand SHALL take an explicit half-open window `[from, to)` of ISO-8601 UTC timestamps
and SHALL report the sum of `output_tokens` over the in-window LLM rows of the telemetry span CSVs,
grouped three ways: by `command`, by `phase`, and by `change_id`.

It SHALL read the span CSVs produced by the telemetry `export` path rather than re-deriving rows from
the raw store, so that the source-to-column mapping has exactly one owner. The record SHALL therefore
carry the source file list with per-file SHA-256. Because the tool cannot observe whether `export` ran,
it SHALL NOT assert that it did: the record's `exportRanBefore` SHALL be `true` only when the caller
explicitly attests it at capture time, and SHALL be `null` otherwise — never hard-coded `true`.

It SHALL report an **attribution coverage** figure: the in-window model tokens that resolved to a run,
those that did not, their ratio, and the **count** of attributed in-window rows. The two buckets SHALL partition the in-window rows by a single
per-row predicate — a row is unattributed when it comes from `_unattributed/` **or** carries an empty
`command`, and attributed otherwise — so that a row satisfying both conditions is counted exactly once.
The ratio SHALL be `null`, never `0`, when the denominator is zero. A row whose `start_ts` is empty or
unparseable SHALL be counted into a reported `undatedRows` bucket rather than being assigned to the
window or silently dropped.

`telemetry.root` SHALL resolve exactly as the `telemetry` capability defines it, overridable per
invocation by an explicit root argument.

#### Scenario: Per-command output tokens are readable

- **WHEN** `tokens` is run over a window containing attributed rows from more than one ptp command
- **THEN** the output states each command's total output tokens, each phase's total, and each change
  id's total, and the three groupings each sum to the same in-window attributed total

#### Scenario: Unattributed tokens are surfaced, not hidden

- **WHEN** part of the in-window model tokens resolved to no ledger run
- **THEN** the coverage figure reports the attributed total, the unattributed total, and their ratio, so
  a reader can judge how much of the window the baseline actually explains — with a row that is both in
  `_unattributed/` and missing a `command` counted once, and with the ratio `null` when there are no
  in-window model tokens at all

### Requirement: Input tokens are recorded but excluded from the baseline metric

Input-token fields are cache-affected and incomplete, so the baseline metric SHALL be output tokens.
Input tokens SHALL still be summed and recorded, and SHALL be emitted with an explicit exclusion flag
and the reason for it. No headline figure, comparison, or acceptance judgement SHALL be computed from
them while that flag stands.

#### Scenario: Input tokens never enter a headline

- **WHEN** the baseline record's telemetry block is read
- **THEN** the input-token total is present, marked excluded, and carries its reason, and every headline
  and per-group figure in the record is derived from output tokens alone

### Requirement: A captured baseline record is frozen and never regenerated in place

The `capture` subcommand SHALL write exactly one JSON record to `baselines/<name>.json` combining the
telemetry aggregation and the word corpus, and carrying at least: `schema`, `name`, `frozen: true`,
`capturedAt`, `gitRef`, `countingRule`, the `window`, the telemetry block, and the corpus block.

`<name>` SHALL be a bare basename matching `^[A-Za-z0-9][A-Za-z0-9._-]*$`, and `capture` SHALL resolve
the target path and refuse unless its parent directory is the resolved `baselines/` directory —
otherwise a name containing a path separator or `..` would carry the tool's one write outside the
directory this capability's write-scope guarantee names. A rejected name SHALL exit non-zero and write
nothing.

`capture` SHALL refuse — exiting non-zero and writing nothing — when the target record already exists,
and SHALL enforce that refusal by an **exclusive create** rather than by testing for the file and then
writing it, so that two captures racing on one name cannot both find the target absent and let the
second overwrite the first. A
second baseline SHALL be captured under a different name; an existing record SHALL never be overwritten,
appended to, or re-derived in place, because later slices state their reduction claim against it.

`capture` SHALL refuse when more than one of the six representative changes is missing locally, since a
corpus missing two or more categories no longer represents the named change set.

#### Scenario: A second capture cannot silently replace the first

- **WHEN** `capture --name X` is run and `baselines/X.json` already exists
- **THEN** the command exits non-zero, writes nothing, and names the existing record in its message

#### Scenario: A depleted corpus is refused rather than recorded

- **WHEN** two or more of the six named representative changes are absent from the local archive
- **THEN** `capture` exits non-zero and writes no record, rather than recording a corpus that silently
  represents fewer than six categories

### Requirement: A baseline with no attributed rows degrades to the word proxy rather than failing

The telemetry block's status SHALL be `pending` **if and only if** the capture window contains no
attributed in-window LLM rows, and `captured` otherwise; a record SHALL never report `pending` over a
window that did resolve attributed rows, nor `captured` over one that did not. When the window contains
no attributed in-window LLM rows, `capture` SHALL still succeed: it SHALL set the status to `pending`,
record the reason, populate the word corpus in full, and exit 0. The word corpus is then the operative proxy metric, and the record SHALL name it as
such.

The record SHALL never present a fabricated value in place of an unknown one: an absent file is
`missing`, an unparseable timestamp is `undated`, an unavailable telemetry store is `pending`, and no
zero SHALL stand in for any of them.

#### Scenario: An unattributed store still yields a usable baseline

- **WHEN** `capture` runs against a store whose only data predates run attribution
- **THEN** the record is written with `telemetry.status = "pending"` and its reason, the full word
  corpus present, the proxy metric named, and an exit code of 0
