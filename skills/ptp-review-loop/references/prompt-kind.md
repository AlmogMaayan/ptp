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

## Finding key

```
key = {
  artifact_filename: "<prompt text>",
  section_heading:   nearest enclosing heading or bold label, or "<no heading>" when there is none,
  summary:           finding_one_line_description[:60]
}
```

The key has no line number, because lines move after edits.

## At a terminal state

At `DONE` and at `ITERATION CAP REACHED`, in both `deferMarker` modes:

- Return `promptText` (the latest text), `terminalState`, `reviewer`, `iterations`, `minSeverity` and `reviewTally`.
- Write no marker and no other file. An orchestrator that drives this kind writes none either.
- Leave out the next command and the `Do not archive` statement. The caller names what comes next. Every other report item stays.
