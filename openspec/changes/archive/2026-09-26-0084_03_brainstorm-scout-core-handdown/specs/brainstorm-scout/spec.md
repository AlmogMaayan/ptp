## ADDED Requirements

### Requirement: The brainstorm scout is a read-only plugin agent that returns only a cited impact map

The plugin SHALL ship `agents/ptp-brainstorm-scout.md` whose frontmatter grants exactly the tools
`Read`, `Glob`, and `Grep`, and whose body has the sections `## Inputs`, `## Task`, `## Return` in
that order. Its inputs SHALL be the request text, the workspace root, the `prompt.md`/`analysis.md`
paths when present, and the specs and prior-brainstorm index; it SHALL treat the specs, prior
brainstorms, and `analysis.md` as where to look first, never as evidence. It SHALL trace outward from the entry point, follow only an edge that adds
a new owner or new state, stop when the blast radius stops growing, and read at outline level. It
SHALL return only a map whose every line carries `path:line`, or the single line
`Nothing beyond the named files`, and SHALL emit no finding, verdict, recommendation, or conclusion.

#### Scenario: The agent cannot write

- **WHEN** the agent frontmatter is read
- **THEN** its `tools` line names only `Read`, `Glob`, and `Grep`

#### Scenario: The agent shape is enforced

- **WHEN** a section is added to or removed from the agent body
- **THEN** `node scripts/check-prompt-budgets.js` reports `agent-shape` for that file

### Requirement: A deterministic check enforces the scout map cap

`scripts/ptp-scout-map-check.js <map-file>` SHALL normalize CRLF, ignore blank lines, print one JSON
object with `ok`, `lines`, `words`, and `problems`, and exit 1 when the map is empty, exceeds 60
non-blank lines, exceeds 900 words, has a line without a `<path>:<digits>` citation, has a line whose
text outside its citations contains `recommend`, `should`, `suggest`, `propose`, or `conclude` as a
whole word, or carries the sentinel `Nothing beyond the named files` beside any other line. It SHALL
exit 0 for a valid map and exit 2 with empty stdout for a missing or unreadable file.

#### Scenario: An over-cap map fails

- **WHEN** the check runs on a map of 61 cited lines
- **THEN** it exits 1 and `problems` is `["too-many-lines"]`

#### Scenario: The short answer passes only alone

- **WHEN** the map holds only `Nothing beyond the named files`
- **THEN** the check exits 0, and it exits 1 with `sentinel-not-alone` when a cited line accompanies it

#### Scenario: A conclusion word inside a path is not a conclusion

- **WHEN** a line's only occurrence of `should` is inside its cited path
- **THEN** the check reports no `conclusion` problem for it
