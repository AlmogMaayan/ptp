## MODIFIED Requirements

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
with `-` or the sentinel and carries no heading, preamble, blank line, or closing line.

#### Scenario: The agent cannot write

- **WHEN** the agent frontmatter is read
- **THEN** its `tools` line names only `Read`, `Glob`, and `Grep`

#### Scenario: The agent shape is enforced

- **WHEN** a section is added to or removed from the agent body
- **THEN** `node scripts/check-prompt-budgets.js` reports `agent-shape` for that file

#### Scenario: The Return section forbids non-map lines

- **WHEN** the agent's `## Return` section is read
- **THEN** it says a bare `path` is not a citation and forbids a heading, preamble, blank line, or closing line

### Requirement: A deterministic check enforces the scout map cap

`scripts/ptp-scout-map-check.js <map-file>` SHALL normalize CRLF, ignore blank lines, and drop every
line that is neither the sentinel `Nothing beyond the named files` nor carries a `<path>:<digits>`
citation. It SHALL judge every other rule on the kept lines only. It SHALL print one JSON object with
`ok`, `lines`, `words`, `stripped`, and `problems`, where `lines` and `words` count the kept lines and
`stripped` counts the dropped ones. It SHALL exit 1 when the map is empty (`empty`), when no line is
kept (`no-cited-lines`), when the kept lines exceed 60 lines or 900 words, when a kept line's text
outside its citations contains `recommend`, `should`, `suggest`, `propose`, or `conclude` as a whole
word, or when the sentinel is kept beside any other line. When lines were dropped and no problem
remains, it SHALL rewrite the map file in place with only the kept lines; a failed write SHALL exit 1
with `problems` `["rewrite-failed"]`. It SHALL NOT write the file otherwise. It SHALL exit 0 for a
valid map and exit 2 with empty stdout for a missing or unreadable file.

#### Scenario: An over-cap map fails

- **WHEN** the check runs on a map of 61 cited lines
- **THEN** it exits 1 and `problems` is `["too-many-lines"]`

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
