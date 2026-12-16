opus.medium

Prose-only and strictly subtractive: five edits inside one section of one skill file, one
spec-delta audit, no code, no tests, no runtime surface. `design.md` carries the final text of
every edit verbatim, so the implementer transcribes rather than decides — which on its own would
argue for a small model at low effort.

Opus is warranted by *what* the prose is, not by how much of it there is. The passages being
rewritten are the transport contract's own safety reasoning about why a construction is admitted
or refused, and three of the five edits are load-bearing in a way a careless transcription
silently breaks: rule 1 must lose its exception while keeping the argument that stops it reading
as forbidding its own prescribed heredoc; rule 3a's flag-spelling warning must be *inverted*, not
deleted, or `-f body="$(cat "$f")"` becomes the obvious "not literally forbidden" reading on the
passthrough; and the retirement must be stated by citation to `ptp-backlog-write` rather than
restated, or the change creates the second normative home it exists to avoid. The failure mode of
getting any of these subtly wrong is not a broken build — it is a contract that still contradicts
itself, undetectable by any test, on the path that wiped a live issue body.

Effort lands at medium rather than high: the design judgment is closed (`design.md` fixes every
word, and `tasks.md` names the file, the passage, and the verification for each edit), and the
blast radius is a single section of a single file. It is not rounded further down to low despite
the transcription framing, because the residual risk here is executional — Tasks 8 and 9 exist
precisely because one surviving "both" or "either form" reintroduces the ambiguity the slice
removes, and that sweep needs real reading, not pattern-matching.
