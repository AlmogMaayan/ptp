## ADDED Requirements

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
