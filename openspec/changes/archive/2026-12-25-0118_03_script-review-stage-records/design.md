## Decisions

### The call

Section "Review-convergence marker" of `skills/ptp-review-loop/SKILL.md` shows one call, and the other files link to it:

```
node scripts/ptp-stage-record.js write --folder "<absolute change folder>" --kind code <<'JSON'
{ "terminalState": "converged", "gateState": "LOOP_DONE", "reviewers": ["ptp"], "iterations": 2, "minSeverity": "high", "dispatch": { "ptp": { "model": "opus", "effort": "high" } } }
JSON
```

The folder is the workspace root plus `openspec/changes/<change-id>`.  `reviewTally` is added when it is known.

Every writer file says that the script is named relative to the ptp checkout.  The loop skill, the three orchestrators and `commands/review-fix.md` also say that a Codex work prompt carries the script's absolute path.

The section states these rules once:

- The writer passes only fields it decides.  It never passes `kind`, `timestamp` or `fingerprint`, because the script adds them.
- Every `dispatch` and `reviewTally` key is a name from `reviewers`, except the `fix` key of `/ptp:review-fix`, or the script refuses the record.  So when Codex plays main and Phase 1 caps, the entries returned under `codex` are written under `ptp`, with the same values.
- A code record is written after the last fix edit and its verification, so the fingerprint describes the signed-off state.
- The report passes on the script's one line about a missing fingerprint.
- A failed run is reported with the script's reason.  It changes no result, and nothing else writes the file.  An older record stays.
- "Never write your own script for a record."  Every writer file repeats this exact sentence.

### What the loop skill keeps

The section keeps its heading, the stage-record family text, which kinds write a marker, the file per kind, and last-write-wins.  It also keeps the subsection "Combined review tally" and the `reviewTally` row untouched.

The field table keeps `terminalState`, `gateState`, `reviewers` with the legacy name, `iterations`, `minSeverity` and `dispatch`.  Its `kind`, `timestamp` and `fingerprint` rows go.  Readers still need the rule that a missing `minSeverity` means `low`.

The two "Marker write" paragraphs keep only the values of their state, the `deferMarker` return list, and a link to the section.  The return list must keep `openFindings` and `trimmedDocuments` within 700 characters of the first `deferMarker = true`, because existing checks need that.

### What each writer passes

| Writer | Kind | Stays as it is |
|---|---|---|
| `commands/review-full.md` | `code` | the write on a Phase 1 cap; no write on the precondition stops |
| `commands/review-plan-full.md` | `plan` | a budget halt is `cap-reached` |
| `skills/ptp-review-brainstorm-full/SKILL.md` | `brainstorm` | one combined write |
| `commands/review-fix.md` | `plan` or `brainstorm` | the synthesized values; `dispatch` under `fix`; no record for a frozen code review |
| `agents/ptp-review.md` | `code` | the `gateState` mapping; no record for `FIX_TARGET_ESCALATION` or a missing required Codex; a failure goes into `notes` |
| `narrow-recheck.md` | `plan` | written by the outer session; none after a passed recheck |

In `commands/review-full.md` the false sentence that no status column reads `stages/code.json` also goes.  In `agents/ptp-review.md`, `reviewers` now names the phases that ran, `ptp` and `codex`, not the agents: the script refuses other names.

The `reviewTally` bullets of these files belong to `0118_04`.  They still name the temp-then-rename protocol, so the checks below do not ban that name in the three orchestrators.

### The failed recheck

It runs `write --kind plan --update` with only `terminalState: "cap-reached"`.  The script renews the timestamp and keeps every other field.

Only when the script's reason is that there is no usable record, it runs `write --kind plan` with the whole record of today's fallback.  Any other failure is only reported.

### Checks

`skills/ptp-review-loop/behavior-tests.md` gets six assertions:

| Id | Kind | Pattern |
|---|---|---|
| `stage-script-call` | requires | `ptp-stage-record\.js write --folder` |
| `stage-no-own-script` | requires | `Never\s+write\s+your\s+own\s+script\s+for\s+a\s+record` |
| `stage-no-temp-steps` | forbids | `uniquely named temp\|replace-if-exists\|write-temp-then-rename` |
| `stage-no-old-example` | forbids | `"fingerprint":\s*\{` |
| `stage-no-fingerprint-file` | forbids | `code-marker-fingerprint` |
| `stage-skip-rules-cite-spec` | forbids, in `references/code-marker-skip-eligibility.md` | `Code-marker fingerprint` |

The backslash before a bar in this table is only table escaping.

`scripts/ptp-apply-role-tests.js` gets rows under a comment `(0118_03)`:

- For each of the six writer files, two `requires` rows: `ptp-stage-record\.js write`, and the "own script" pattern above.
- The three orchestrators and `commands/review-fix.md`: require `script's\s+absolute\s+path`.
- `narrow-recheck.md`: requires `--update`, forbids `atomic write protocol`.
- The three orchestrators: forbid `uniquely named temp`.
- `commands/review-fix.md` and `agents/ptp-review.md`: forbid `write-temp-then-rename`.
- `commands/review-full.md` and `agents/ptp-review.md`: forbid `code-marker-fingerprint`.
- `agents/ptp-review.md`: forbids `agents whose phases`.
- `skills/ptp-full-apply/SKILL.md`: forbids `code-marker-fingerprint` and `backlog-continue`.
