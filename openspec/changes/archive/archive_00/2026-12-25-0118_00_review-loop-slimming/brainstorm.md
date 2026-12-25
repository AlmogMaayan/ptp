## Decision

Add one script, `scripts/ptp-stage-record.js`, for the review loop's mechanical work.  Delete the prose it replaces, then split the rest of `skills/ptp-review-loop/SKILL.md` by review kind.

The script has two jobs:

- **Write** any of the eight stage records, whole or in part: add the timestamp, check the fields and replace the file safely.  For `code.json` it also adds the fingerprint, or reports that it could not and writes the rest.
- **Tally**: add up the agent's counts, merge two phases, and return the data or the printed table.

The agent judges, picks the terminal state and supplies every count.

`SKILL.md` keeps the shared steps.  Code, artifact and brainstorm each get a reference file, like `references/prompt-kind.md`.  Every kind file also holds its finding key.  Of these kind files, a run loads only its own; references the script does not replace keep their triggers.

Every record writer switches to the script (`agents/ptp-review.md:76`, `commands/archive.md:91`).

## Alternatives

- Only shorten and split the prose — rejected: agents still script records by hand (`agents/ptp-review.md:4` has no `Write` tool).
- Keep the full prose beside the script — rejected: copies drift; `SKILL.md:356` shows fingerprint version 1, `references/code-marker-fingerprint.md:19` version 2.
- Script only the three review records — rejected: other writers cite this skill for the write steps (`authoring-run-records.md:24`, `opus-recut.md:45`).
- Extend `scripts/ptp-check.js` — rejected: it promises to write nothing (`scripts/ptp-check.js:19`).
- Script the whole loop — rejected: loop state must stay off disk (`SKILL.md:820`).
- One skill per kind — rejected: it copies the shared steps.
- Script the marker skip check — rejected: no command runs it now (`skills/ptp-backlog-continue/SKILL.md:695`).
- Stop writing the fingerprint, which nothing reads now — rejected: the request and the `review-loop` spec require it.

## Assumptions

- Record shapes and fingerprint version 2 stay the same, so existing markers stay valid.
- The `review-loop` spec keeps the full fingerprint rules.
- A failed script run is reported and changes no result.  Agents never write their own script.
- **Write** takes a folder path, because `archive.json` is written after the folder moves.
- `references/review-tally-table.md` keeps its path; many commands cite it.
- The `prompt-compaction` spec allows only word-for-word moves, so it must change too.
- Phrase checks in `behavior-tests.md` and `scripts/ptp-apply-role-tests.js` follow the text.
- In 30 days of transcripts, 843 runs read the whole `SKILL.md` directly and 373 loaded it as a skill, once each.
- This epic ships alone.
