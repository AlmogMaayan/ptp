## Decisions

- **Rules live in one reference file.**  `SKILL.md` keeps only pointers and the corrected lists.  Every prompt rule sits in `references/prompt-kind.md`, loaded when `kind = prompt`.

- **The Codex fix is read-only and returns whole text.**  The reply is one call: the complete fixed text, then each edit's before and after text.  A patch-style reply was rejected, because a patch that does not apply would leave half-fixed text.

- **The Codex fix resolves its model from the `prompt` family**, through the flag-append rule every read-only call uses.

- **The finding key reuses the artifact shape** with `<prompt text>` as a fixed file name.  A restatement may use bold labels in place of headings, so a label counts as a section heading.

- **`promptText` is the one name for the text**, as input, as loop state and in the terminal outcome.  Slice `0112_02_prompt-full-commands` reads it back under that name.

- **`mode:fix` runs with no change selector.**  `commands/effort.md` already reads change artifacts only when a selector resolves, so it needs a kind note, the `prompt` family exception and no new input.

## The reference file

`skills/ptp-review-loop/references/prompt-kind.md` has this text:

```
# The prompt kind

Loaded by `skills/ptp-review-loop/SKILL.md` when `kind = prompt`. The subject is text the caller passes in. The loop returns that text fixed and touches no file. Follow `SKILL.md` except where this file says otherwise.

## Inputs

The caller supplies three inputs beside `reviewer` and `runningTarget`:

- `promptText`: the text under review. The loop holds the current version as in-conversation state.
- `requestContext`: what the text is checked against. The loop never edits it.
- `reviewRubric`: the audit instructions. The loop never edits it and names no rubric of its own.

There is no `change-id` and no change folder check. When one of the three is missing or empty, refuse before iteration 1 and name it.

## Review pass (step (b))

Apply `reviewRubric` and the acceptance bar to the current `promptText`, checked against `requestContext`. In the bar's sentence, the text is the artifact. A finding's location is the nearest heading or bold label.

- `ptp`: in session, reading any code the text makes a claim about.
- `codex`: one closed-book prompt piped to `codex exec -s read-only` over stdin, family `prompt`. The instructions are the rubric and the bar. The required set is the current `promptText`, `requestContext` and the cited source excerpts. It holds no change artifact and no `openspec validate` result.

Step (e) confirms a finding against the current text, `requestContext` and the cited code.

## Fix (step (g))

Step (g1) runs `mode:fix` with no change selector and passes the current text in place of the change artifacts.

Step (g2) makes minimal edits to `promptText` only and follows any fix rule in `reviewRubric`. Never restate the text from scratch. The mode is always `inline`; a `dispatched` value runs, and is reported, as `inline`.

- `roles.main = claude`: the running session edits the held text.
- `roles.main = codex`: the Claude context edits nothing. The Codex main fixes through one `codex exec -s read-only` call, built per `ptp-codex-mode`'s flag-append rule for family `prompt`, in place of the write-capable call. Its prompt carries the text, `requestContext`, `reviewRubric`, the confirmed findings and the prohibitions. It returns the whole fixed text between a start and an end marker line that the text does not contain, then each edit's before and after text. The step (h) divergence line names the model this call used. When the call fails, the marker pair is missing or repeated, or applying the listed edits to the held text does not give exactly the returned text, the held text stays as it was and the findings stay unfixed.

A fix diff names the section in place of the file.

## Verify and size (step (h))

Record `verify = N/A (prompt text has nothing to validate)`. Measure no artifact size.

## At a terminal state

At `DONE` and at `ITERATION CAP REACHED`, in both `deferMarker` modes:

- Return `promptText` (the latest text), `terminalState`, `reviewer`, `iterations`, `minSeverity` and `reviewTally`.
- Write no marker and no other file. An orchestrator that drives this kind writes none either.
- Leave out the next command and the `Do not archive` statement. The caller names what comes next. Every other report item stays.
```

## Failure behavior

A failed Codex fix call leaves the findings open.  An earlier pass raises them again in the next review.  On the last allowed pass they count as open, so the run ends at `ITERATION CAP REACHED` with the unchanged text returned.
