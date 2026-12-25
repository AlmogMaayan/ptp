## Interface

```
node scripts/ptp-stage-record.js write --folder <absolute folder> --kind <kind> [--update] <<'JSON'
{ "terminalState": "completed", "dispatch": { "model": "opus", "effort": "high" } }
JSON
node scripts/ptp-stage-record.js --self-test
```

Each value flag also takes the `--flag=value` form.  A byte order mark at the start of stdin is ignored.

| Result | Exit | Output |
|---|---|---|
| written | 0 | `record written: <path>` on stdout |
| `code` record without a fingerprint | 0 | also `fingerprint: none, this script does not compute it` |
| not written | 1 | one line with the reason on stderr |
| usage error | 2 | one line with the reason on stderr |

Usage errors are an unknown job or flag, a missing value, an unknown kind, and a folder that is not absolute.

The new file holds `kind`, `terminalState` and `timestamp` first, then the passed fields in their order.  The time has whole seconds, like `2026-12-25T14:04:53Z`.

## Field table

`terminalState` is the only required field, except with `--update`.  Its values per kind are the ones in the `stage-records` spec.

| Kind | Other fields |
|---|---|
| `brainstorm`, `plan` | `reviewers`, `iterations`, `minSeverity`, `dispatch`, `reviewTally` |
| `code` | the same, and `gateState` |
| `apply` | `tasksChecked`, `tasksTotal`, `validationPassed`, `writer`, `dispatch`, `tests` |
| `archive` | `archivedTo`, `specsSynced`, `writer`, `dispatch` |
| `opus-recut` | `reason`, `effortLine`, `opusParent` |
| `brainstorm-run`, `plan-run` | `dispatch` |

| Field | Accepted value |
|---|---|
| `reviewers` | non-empty list without repeats, of `ptp` and `codex` |
| `iterations` | whole number, 1 or more |
| `minSeverity` | `low`, `medium`, `high` or `critical` |
| `gateState` | one of the six values in the marker table of `skills/ptp-review-loop/SKILL.md` |
| `reviewTally` | per reviewer, exactly the eight counters of the `stage-records` spec, each a whole number of 0 or more; its keys equal `reviewers` |
| review `dispatch` | one or more whole `{model, effort}` pairs under names from `reviewers`, or one pair under `fix` alone |
| lifecycle `dispatch` | one whole `{model, effort}` pair |
| `tests` | a list of the two entry shapes in the spec, at most one entry per `task` |
| `tasksChecked`, `tasksTotal` | whole number, 0 or more |
| `validationPassed`, `specsSynced` | boolean |
| `archivedTo` | a path that is not absolute |
| `opusParent` | string, only with the state `split` |
| `effortLine` | any string |
| other strings | not empty |

The script refuses every other field by name.  It checks shapes, not the wording inside a string.

## Decisions

**The script refuses `kind`, `timestamp` and `fingerprint`.**  A caller must not set a value the script owns, or claim a fingerprint nobody computed.

**The folder must exist.**  The script creates only `stages/`.  So the opus re-cut pass can never create a slice folder, and a wrong archive path is a reported failure.

**All checks run before the first write.**  A refused record creates no `stages/` folder and no temporary file.

**`--update` checks the passed fields, not the old ones.**  It keeps the old fields as they are, a stored fingerprint included.  A passed object replaces the old object whole.  A rule about two fields runs when at least one of them is passed, on the merged record.

**`--update` with nothing usable says `no usable <kind> record to update`.**  A caller can then decide to write a whole record.

## Failure

The temporary file is `<kind>.json.<pid>-<random>.tmp` in `stages/`, opened so that it never overwrites another file.  On an error the script removes the file it created.

An empty `stages/` folder may stay after a failed first write.  Readers treat it as "unknown".

## Adopted wording

Each of the six files names the call and says `named relative to the ptp checkout`.  Each carries these sentences: "Never write a script of your own for a record." and "The script adds `kind` and `timestamp`."  So no list or example of fields to pass holds these two.  Each says that a failed run is reported with the script's reason, where the run's return allows it, and changes no result.

A Codex main run may start outside the ptp checkout.  So all but `agents/ptp-apply.md` and `opus-recut.md`, whose writer is always Claude, say that a Codex work prompt carries the script's absolute path.

`scripts/ptp-apply-role-tests.js` checks each file with these patterns, the last one only in those four files:

| Kind | Pattern |
|---|---|
| requires | `node\s+scripts/ptp-stage-record\.js\s+write\s+--folder` |
| requires | `never\s+write\s+a\s+script\s+of\s+your\s+own` |
| requires | ``script\s+adds\s+`kind`\s+and\s+`timestamp` `` |
| forbids | `replace-if-exists`, `write-temp-then-rename`, `uniquely\s+named\s+temp` or `temporary\s+file\s+in\s+the\s+same` |
| requires | `script's\s+absolute\s+path` |

## Tests

`--self-test` runs the script as a child process on a temporary folder.  Two files preloaded with `--require` make a write fail on every system: one breaks the rename, the other writes half of the temporary file and then fails.
