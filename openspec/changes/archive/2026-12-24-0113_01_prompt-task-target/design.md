## Decisions

- **The rubric is a closed first-match table.**  It has four possible results and no round-down.  The apply rubric's two free dials were rejected here, because the input is a few sentences and the score has no written justification to check.

- **The stage table holds one row in this slice.**  Slices 02 and 03 add a `brainstorm` and a `plan` row to both tables below.  Nothing else in the two sections names a stage, so those slices add rows and rewrite no rule.

- **`opus.high` stays in the text as step 3 for every unscored run.**  *Family default target* keeps meaning the unscored resolution.  `ptp-learn`, `ptp-prompt-write` and `ptp-prompt-write-to-backlog` cite that term, so they need no edit.

- **Scoring happens after the token strip and the role resolution.**  An invalid token still refuses first.  Role resolution is only a config read, so moving it ahead of the score costs nothing.

- **The review target is resolved without the score.**  In `ptp-prompt-full` it is the valid `model:` token, else `models.prompt`, else `opus.high`.  So a `models.prompt` entry also still sets both runs.  The review run's running target is this review target.

- **A failed restatement prints one target line, not two.**  Each line prints right before its own run, and the review run never starts then.

- **The target lines do not break the "never show the draft" rule.**  They name a model and a source, not a part of the restatement.

- **The scored commands leave the `opus.high` audit row.**  They get their own row in the spawn-site audit, with the same verdict shape as `/ptp:apply`.  `/ptp:prompt-full`, `/ptp:prompt-fix-full` and `ptp-prompt-full` stay in the `opus.high` row for their review run, and the new row names only their restatement run.

## Text for `commands/effort.md`

This goes at the end of the file, after the fix-mode section:

```
## Planning-stage rubric

This rubric scores the target of a run that works on a request before any tasks exist. It is separate from the apply and fix rubrics: it has no `mode:` token, runs no branch guard and writes no file. *Scored target* in `skills/ptp-run-at-model/references/family-default-target.md` says which runs use it and when.

### Input and floor

| Stage | Text to score | Floor |
|---|---|---|
| prompt | the token-stripped request; on a fix turn, the correction and the held understanding, as one task | `sonnet.medium` |

Score only this text, which exists before the run. Open no other file and start no agent to score it.

### Three signals

Read each signal as low, middle or high. When two levels fit, take the higher. When the text does not let you tell, the signal is unclear.

| Signal | Low | Middle | High |
|---|---|---|---|
| Subject risk | wording, docs or display only | ordinary behavior | security, auth, permissions, concurrency, invariants, data migration or data loss |
| Reach | one place | one feature, in several places | several features, or a contract others rely on |
| Undecided | what to do and how are settled | the outcome is settled, some choices are open | the outcome is open, or approaches compete |

### Result

The first row that matches wins:

| Readings | Target |
|---|---|
| any signal is unclear | `opus.high` |
| subject risk is high, and so is reach or undecided | `opus.xhigh` |
| any signal is high | `opus.high` |
| any signal is middle | `sonnet.high` |
| every signal is low | the stage's floor |

The rubric gives no other result, so it never picks `haiku` or `fable`.
```

## Text for `family-default-target.md`

This goes after *Resolution*:

```
## Scored target

A scored run is a run in this table. The outer session scores it with the *Planning-stage rubric* in `commands/effort.md`, at the named stage.

| Stage | Scored runs |
|-------|-------------|
| prompt | the restatement run of `/ptp:prompt`, `/ptp:prompt-fix`, `/ptp:prompt-new`, `/ptp:prompt-full` and `/ptp:prompt-fix-full` |

- The score replaces only the built-in `opus.high`, step 3 of *Resolution*. When a valid `model:` token or a valid `models.<family>` entry supplies the target, nothing is scored.
- The outer session scores in its own context, once, before the run starts. It starts no extra agent and writes no file.
- Under `main=codex` nothing is scored, so resolve `main` first.
- Every other run of a family command is unscored and uses the family default target. That includes `/ptp:learn`, the `/ptp:prompt-write*` commands and every review run.

### Printing the target

A command with a run in the table prints one line right before each main run it starts, scored or not:

`target: <model>.<effort> (<source>)`

`<source>` is one of:

- `model: token`;
- the config key that supplied the target, such as `models.prompt`;
- `scored: <the readings that decided it>`, such as `scored: reach high`;
- `built-in`.

Under `main=codex` the line carries the values sent to Codex, as `<model>--<effort>`. Its source names the config key of each value, model first, or one key when both share it. A value from the end of the lookup chain has the source `built-in`. A value ptp leaves unset, so no flag is sent, prints as `codex-default` with the source `unset`.

Other files cite this rule and do not restate it.
```
