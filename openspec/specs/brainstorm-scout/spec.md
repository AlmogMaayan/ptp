# brainstorm-scout Specification

## Purpose
TBD - created by archiving change 0084_03_brainstorm-scout-core-handdown. Update Purpose after archive.

## Requirements

### Requirement: The brainstorm scout is a read-only plugin agent that returns only a cited impact map

The plugin SHALL ship `agents/ptp-brainstorm-scout.md` whose frontmatter grants exactly the tools
`Read`, `Glob`, and `Grep`, and whose body has the sections `## Inputs`, `## Task`, `## Return` in
that order. Its inputs SHALL be the request text, the workspace root, the `prompt.md`/`analysis.md`
paths when present, and the specs and prior-brainstorm index; it SHALL treat the specs, prior
brainstorms, and `analysis.md` as where to look first, never as evidence. It SHALL trace outward from the entry point, follow only an edge that adds
a new owner or new state, stop when the blast radius stops growing, and read at outline level. It
SHALL return only a map whose every line carries `path:line`, or the single line
`Nothing beyond the named files`, and SHALL emit no finding, verdict, recommendation, or conclusion.
Its `## Return` section SHALL state that a bare `path` is not a citation, and that the output begins
with `-` or the sentinel and carries no heading, preamble, blank line, or closing line. It SHALL also
state, as a hard rule, that the map holds at most 60 lines and 900 words, that the scout counts before
returning, and that an over-cap map drops its least-connected lines.

#### Scenario: The agent cannot write

- **WHEN** the agent frontmatter is read
- **THEN** its `tools` line names only `Read`, `Glob`, and `Grep`

#### Scenario: The agent shape is enforced

- **WHEN** a section is added to or removed from the agent body
- **THEN** `node scripts/check-prompt-budgets.js` reports `agent-shape` for that file

#### Scenario: The Return section forbids non-map lines

- **WHEN** the agent's `## Return` section is read
- **THEN** it says a bare `path` is not a citation and forbids a heading, preamble, blank line, or closing line

#### Scenario: The Return section makes the caps a hard rule

- **WHEN** the agent's `## Return` section is read
- **THEN** it says to count before returning and to drop the least-connected lines when over 60

### Requirement: A per-epic scout map cache is invalidated by the content hash of every cited file

`scripts/ptp-scout-map-cache.js` SHALL keep one entry per four-digit epic under `openspec/scout-cache/`
of the resolved workspace root, holding the persisted map lines and the sha256 (over CRLF-normalized
content, or `null` when the file is missing) of every file the map cites as `<path>:<digits>`.
`lookup` SHALL report `miss` when no complete entry exists, `hit` when every recorded hash equals the
file's current hash, and `invalidated`, listing the mismatched paths, when any hash differs or the
entry is unparsable. `store` SHALL drop every line citing a path under `openspec/changes/`, replace each
entry file by atomic rename, and report the lines added and removed relative to the prior map. On every store the
script SHALL reconcile a `.gitignore` in the cache directory carrying the line `*`. Malformed arguments
or an unreadable map SHALL exit 2 with empty stdout. The cache SHALL NOT be a change artifact.

#### Scenario: Cache hit

- **WHEN** an entry cites `src/a.js` and its recorded hash equals the current file's hash
- **THEN** `lookup` prints `state: "hit"` with an empty `changed` list

#### Scenario: A changed cited file invalidates the entry

- **WHEN** `src/a.js` changed after the entry was stored
- **THEN** `lookup` prints `state: "invalidated"` and `changed` lists `src/a.js`

#### Scenario: A re-run diffs against the cached map

- **WHEN** `store` runs with a prior entry and a map differing by one line
- **THEN** it prints `previous: true` with the new line in `added` and the replaced line in `removed`

#### Scenario: Change-folder citations are never persisted

- **WHEN** a stored map has a line citing `openspec/changes/<id>/brainstorm.md`
- **THEN** that line is dropped, counted in `dropped`, and its file is absent from the manifest

### Requirement: The scout re-verifies a prior map and never repeats it unchecked

When given a prior map, `agents/ptp-brainstorm-scout.md` SHALL treat it as an index only: it SHALL
re-verify every prior line against code, drop or correct any line its own read does not confirm, and
extend the map where the request reaches further, returning a fresh map under the same cap.

#### Scenario: A stale prior line is dropped

- **WHEN** a prior map line cites a symbol no longer at the cited location
- **THEN** the returned map omits or corrects that line

### Requirement: A deterministic check truncates the scout map to its cap

`scripts/ptp-scout-map-check.js <map-file>` SHALL normalize CRLF, ignore blank lines, and drop every
line that is neither the sentinel `Nothing beyond the named files` nor carries a `<path>:<digits>`
citation. It SHALL then keep the first 60 remaining lines and drop further tail lines while the kept
lines exceed 900 words, never keeping fewer than one line. It SHALL judge every other rule on the kept
lines only. It SHALL print one JSON object with `ok`, `lines`, `words`, `stripped`, `truncated`, and
`problems`, where `lines` and `words` count the kept lines, `stripped` counts the uncited lines dropped,
and `truncated` counts the tail lines dropped. It SHALL exit 1 when the map is empty (`empty`), when
no line remains after the strip (`no-cited-lines`), when the one kept line alone exceeds 900 words
(`too-many-words`), when a kept line's text outside its citations contains `recommend`, `should`,
`suggest`, `propose`, or `conclude` as a whole word, or when the sentinel is kept beside any other
line. When lines were stripped or truncated and no problem remains, it SHALL rewrite the map file in
place with only the kept lines; a failed write SHALL exit 1 with `problems` `["rewrite-failed"]`. It
SHALL NOT write the file otherwise. It SHALL exit 0 for a valid map and exit 2 with empty stdout for a
missing or unreadable file.

#### Scenario: An over-cap map is truncated

- **WHEN** the check runs on a map of 61 cited lines
- **THEN** it exits 0 with `lines` 60 and `truncated` 1, and the file holds the first 60 lines

#### Scenario: An over-word map is truncated to the word cap

- **WHEN** the check runs on 30 cited lines of 34 words each
- **THEN** it exits 0 with `lines` 26, `words` 884, and `truncated` 4

#### Scenario: A lone over-long line fails

- **WHEN** the one kept line alone exceeds 900 words
- **THEN** it exits 1 with `problems` `["too-many-words"]`, and the file is unchanged

#### Scenario: A problem on a dropped line is forgiven

- **WHEN** 60 clean cited lines are followed by a cited line carrying `should`
- **THEN** it exits 0 with `truncated` 1 and no `conclusion` problem

#### Scenario: The short answer passes only alone

- **WHEN** the map holds only `Nothing beyond the named files`
- **THEN** the check exits 0, and it exits 1 with `sentinel-not-alone` when a cited line accompanies it

#### Scenario: A conclusion word inside a path is not a conclusion

- **WHEN** a line's only occurrence of `should` is inside its cited path
- **THEN** the check reports no `conclusion` problem for it

#### Scenario: Uncited lines are stripped and the map is kept

- **WHEN** the check runs on one cited line and one uncited line
- **THEN** it exits 0 with `stripped` 1 and `lines` 1, and the file holds only the cited line

#### Scenario: A map with no cited line fails

- **WHEN** every line of the map is uncited
- **THEN** it exits 1, `problems` is `["no-cited-lines"]`, and the file is unchanged

#### Scenario: Stripping does not excuse a cited conclusion

- **WHEN** a cited line carries `should` and another line is uncited
- **THEN** it exits 1 with `problems` `["conclusion"]` and `stripped` 1, and the file is unchanged

#### Scenario: A failed rewrite fails the map

- **WHEN** lines were stripped and the map file cannot be written
- **THEN** it exits 1 with `problems` `["rewrite-failed"]` on stdout
