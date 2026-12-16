# telemetry Specification

## ADDED Requirements

### Requirement: Telemetry is gated by a layered telemetry.mode that defaults to off

ptp SHALL resolve a `telemetry.mode` value from the layered configuration files in the order global
`~/.claude/ptp/config.json` then project `<repo>/.claude/ptp/config.json`, the project layer overriding
key-by-key, using the same forgiving reader posture documented in `skills/ptp-codex-mode/SKILL.md`: a
missing file, missing key, parse error, or out-of-enum value SHALL leave the prior value and SHALL
never throw and never STOP a ptp command. The valid values SHALL be `off` and `on`, and the default
SHALL be `off`.

ptp SHALL also resolve a `telemetry.root` string, defaulting to `openspec/telemetry`. A value SHALL be
treated as invalid — falling back to the default — unless it is a non-empty repository-relative path
that resolves strictly **below** the repository root: an absolute path, any value containing a `..`
segment, and any value that resolves to the repository root itself (the empty string, `.`, `./`, `/`)
SHALL all be rejected. Rejecting the root-resolving cases is load-bearing, not pedantic: the store
writes its own `.gitignore` and `.gitattributes` into its root, so a `telemetry.root` of `.` would have
telemetry overwrite the repository's own git-policy files.

Rejection SHALL follow the same layered posture as `telemetry.mode`, not a jump straight to the
default: an invalid value in a layer SHALL be **ignored**, leaving whatever value the prior layer
validly resolved, and `openspec/telemetry` SHALL apply only when **no** layer supplied a valid value.
A valid global `telemetry.root` therefore survives an invalid project one, exactly as a valid global
`telemetry.mode` survives an invalid project mode.

When the resolved mode is not `on`, every telemetry write point SHALL return immediately after the
configuration read and before touching the telemetry store — creating no directory and no file, and
altering no prompt, argument, or command line — so that every ptp command behaves byte-identically to
its behavior before telemetry existed. (The layered configuration read is itself a filesystem read; it
is the only one the off path performs.)

#### Scenario: Telemetry is off by default

- **WHEN** neither configuration file contains a `telemetry` key and any ptp command runs
- **THEN** the mode resolves to `off`, no telemetry directory or file is created, and the command's
  behavior and output are unchanged

#### Scenario: An out-of-enum mode falls back rather than stopping

- **WHEN** a configuration file sets `telemetry.mode` to a value other than `off` or `on`, such as
  `"true"`, or the file itself does not parse as JSON
- **THEN** the reader leaves the value resolved by the prior layer — which is `off` only when no
  earlier layer validly set `on` — and the ptp command proceeds without a STOP, an error, or a warning
  that blocks it

#### Scenario: The project layer overrides the global layer key-by-key

- **WHEN** the global config sets `telemetry.mode` to `on` and the project config sets only
  `telemetry.root`
- **THEN** the mode remains `on` from the global layer while the root comes from the project layer

#### Scenario: An escaping root is ignored rather than clearing a valid layer

- **WHEN** `telemetry.root` is set to an absolute path, to a value containing `..`, or to a value that
  resolves to the repository root itself (`""`, `.`, `./`, `/`)
- **THEN** that layer's value is ignored — the root stays whatever an earlier layer validly resolved,
  and falls back to `openspec/telemetry` only when no layer supplied a valid value — no write occurs
  outside the repository, and the repository's own root `.gitignore` / `.gitattributes` are never
  written to

### Requirement: Telemetry is stored per epic outside the change folder

The telemetry store SHALL be rooted at `<telemetry.root>/<epic>/`, where `<epic>` is the four-digit
epic segment of the change id as defined in `skills/ptp-change-selector/SKILL.md` §1, making the store a
top-level sibling of `openspec/changes/` rather than a child of any change folder.

This placement SHALL be documented with its rationale: `/ptp:archive` **moves**
`openspec/changes/<id>/` to `openspec/changes/archive/YYYY-MM-DD-<id>/`, so telemetry held inside a
change folder would be relocated and date-prefixed on archive, splitting an epic's timing history
across the active and archived trees.

The directory key SHALL be the epic, never the change id, so that every story in an epic accumulates
into the same files and a per-change breakdown is a grouping over the `change_id` field rather than a
separate path. Directories SHALL be created lazily on first write. Rows whose epic cannot be resolved
SHALL be written under `<telemetry.root>/_unattributed/` rather than dropped or guessed.

The store SHALL carry its own git policy **inside the store root**, written by the telemetry writer on
every gated write as a create-if-absent — **not** only when the writer is the one that creates
`<telemetry.root>/` — so that a root which already exists (a customized `telemetry.root`, a directory a
user made by hand, a store whose policy files were deleted) still acquires them. It SHALL never be
authored into the ptp repository's own tree. The two files are a
`<telemetry.root>/.gitignore` that ignores `*.ndjson` and keeps `*.csv`, and a
`<telemetry.root>/.gitattributes` carrying `*.csv -text` so the CSV's CRLF line endings survive a
consumer repository's own `text=auto eol=lf` normalization. Both files SHALL be created by the same
gated, fire-and-forget path as any other telemetry write, and their creation SHALL be idempotent —
an existing file is left untouched.

Placing the policy inside the store root, rather than in ptp's own `.gitignore`/`.gitattributes`, is
required for it to have any effect: ptp's repository gitignores `/openspec/` entirely and the plugin
distributes only `commands/`, `skills/`, `workflows/`, `agents/`, and `.claude-plugin/`, so a policy
file authored under ptp's `openspec/` would be untracked in ptp and absent from every consumer
repository — precisely the repositories where the store actually lives. A per-directory `.gitattributes`
also tracks the configurable `telemetry.root` automatically, which a fixed root-level entry could not.

The ledger being ignored while the CSV is kept is deliberate: the NDJSON is per-machine raw capture that
would conflict on every merge, while the CSV is the shareable flat view. The NDJSON remains
authoritative for any machine that holds it; nothing in ptp reads a ledger it did not write.

#### Scenario: Two stories in one epic share one store

- **WHEN** telemetry rows are written for `0032_01_agent-telemetry-tracking` and for
  `0032_02_otel-sink-and-csv`
- **THEN** both are appended to the same `openspec/telemetry/0032/` files, distinguished only by their
  `change_id` field

#### Scenario: Archiving a change does not move its telemetry

- **WHEN** a change whose telemetry has been recorded is archived and its folder moves to
  `openspec/changes/archive/YYYY-MM-DD-<id>/`
- **THEN** the epic's telemetry files remain at `openspec/telemetry/<epic>/`, unmoved and
  unrenamed, and continue to receive rows from the epic's remaining stories

#### Scenario: A run with no resolvable epic is not dropped

- **WHEN** a ptp command runs with telemetry on but no change context from which an epic can be resolved
- **THEN** its rows are written under `<telemetry.root>/_unattributed/` and are counted as a health
  signal rather than discarded

#### Scenario: The store root carries its own git policy

- **WHEN** the telemetry writer performs a gated write into `<telemetry.root>/` — whether or not it is
  the writer that created the directory, and including a root that already existed
- **THEN** it also creates `<telemetry.root>/.gitignore` (ignoring `*.ndjson`, keeping `*.csv`) and
  `<telemetry.root>/.gitattributes` (`*.csv -text`) if they are absent, leaves them untouched if they
  are already present, and adds no entry to the repository's root `.gitignore` or `.gitattributes`

### Requirement: The run ledger is append-only and records one run window per main run

ptp SHALL maintain an append-only NDJSON run ledger at `<telemetry.root>/<epic>/runs.ndjson`, one JSON
object per line, whose record SHALL carry exactly these fields: `run_id`, `epic`, `change_id`,
`command`, `phase`, `agent_role`, `agent_label`, `cli`, `session_id`, `t_start`, `t_end`, `outcome`.

`phase` SHALL be one of `brainstorm`, `plan`, `apply`, `review`, `archive`, `deploy`, `other`.
`agent_role` SHALL be one of `main`, `subagent`, `workflow-agent`, `codex`. `cli` SHALL be one of
`claude`, `codex`. `t_start` and `t_end` SHALL be ISO-8601 UTC timestamps with milliseconds.

The `outcome` values a writer SHALL ever write are `completed`, `refused`, and `needs-human-action` on
a close line, and the empty string on an open line. `unclosed` SHALL be a **reader-derived** value only
— a reader assigns it to an open line that has no matching close line — and SHALL never be written to
the ledger by any write point.

Every non-timestamp field SHALL be derived, never guessed, and every derivation SHALL be defined in the
`ptp-telemetry` skill:

- `run_id` SHALL be minted **exactly once per run**, at that run's earliest known boundary, and SHALL
  then be **propagated** to any other writer of that run rather than re-derived by it. The minter is
  normally the side that writes the open line; the single exception is the `ptp-full-apply` fan-out,
  where the workflow measures the window but writes no file, so it mints the id when it captures
  `t_start` and hands it to both actual writers. Re-derivation is
  explicitly insufficient: two writers bracket the same run at slightly different instants, so their
  independently captured `t_start` values differ and independent derivation would yield two ids for one
  run. The minting scheme is free — a random nonce is as acceptable as a derived value, because
  propagation, not reproducibility, is what makes reconciliation work — but the **default** SHALL be the
  join `<agent_label>|<t_start>|<session_id>`, which is human-legible when grepping the ledger. Whatever
  scheme is used, the id SHALL be a single line-safe token containing no CR, LF, comma, or double quote,
  and a minter SHALL append a short random suffix whenever it cannot rule out that another run in the
  same session shares its `agent_label` and millisecond `t_start`.
- `session_id` SHALL be the ambient Claude Code session id of the **writing** session. Because every
  write point in this change is written by a Claude session — including the Codex windows, which are
  bracketed by the shelling-out Claude session — a Codex row SHALL carry that bracketing session's
  `session_id` rather than an empty one. Only a writer that genuinely has no session id writes the
  empty string, and an unavailable `session_id` SHALL never block a write.
- `phase` SHALL be derived from the observed ptp command by a documented command→phase mapping, with
  `other` as the fallback for any command the mapping does not cover.
- `agent_label` SHALL identify the observed unit of work in `<work>:<id>` form (for example
  `apply:0032_01`), matching the `label` the workflow already passes to `agent()` where one exists.
- `epic` and `change_id` SHALL come from the change id resolved by `skills/ptp-change-selector/SKILL.md`
  §1, with `change_id` empty for an epic-level or unresolved invocation.
- `agent_role` and `cli` SHALL come from a table in the `ptp-telemetry` skill keyed by the write point,
  so that no individual write point invents its own values: the `ptp-run-at-model` foreground spawn is
  `subagent`/`claude`; its `main=codex` shell-out is `main`/`codex` (the main implementer, not a
  reviewer); a read-only `codex exec` reviewer call site is `codex`/`codex`; a `ptp-full-apply` measured
  `agent()` is `workflow-agent`/`claude`. The `main`/`claude` pairing is reserved for a future
  whole-command outer-session row and is emitted by no write point in this change.
- `outcome` SHALL come from the observed unit's own terminal state, mapped by a table in the
  `ptp-telemetry` skill: `ptp-run-at-model` maps its three relayed states straight through, and the
  `ptp-full-apply` launcher maps its agents' enums per the workflow requirement below. An open line
  SHALL always carry the empty string, and no close line SHALL ever be written with an empty `outcome`.

Each run SHALL be recorded as **two** appended lines sharing one `run_id`: an *open* line written before
the observed work begins, with `t_end` and `outcome` empty; and a *close* line written after it ends,
with both populated. Every write SHALL be a single append of one complete line. No writer SHALL ever
read the ledger before writing to it, and no writer SHALL modify or rewrite an existing line — so
concurrent writers cannot produce a lost update or a partially overwritten record. Each record SHALL be
a single bounded line of controlled values, and no field SHALL contain a CR or LF character (a writer
strips them), so a record is always exactly one physical line. No writer SHALL take a lock: the
guarantee is that no existing line is ever lost or rewritten, **not** that a torn final line is
impossible — a partially flushed trailing line is tolerated and skipped by the reader.

**Post-hoc runs.** A writer that can only observe a run *after* it has ended — the `ptp-full-apply`
launcher, which receives the workflow's measured windows only once the workflow returns — SHALL still
write both lines, carrying the measured `t_start` and `t_end`, but appended together after the fact.
Such a run trades crash visibility (a workflow killed mid-run leaves no rows at all) for the sandbox
constraint that makes it unavoidable, and the post-hoc form SHALL NOT be used by any other write point.

The same fan-out path carries the other permitted departure from "open before the observed work
begins": the optional crash-visibility open line a spawned `ptp-full-apply` agent may append under the
injected `run_id` is necessarily written **after** that agent's own work has started, because the agent
must be running before it can write anything. It is a best-effort *late* open, it is likewise confined
to the fan-out path, and it SHALL NOT be used by any other write point.

A reader SHALL pair lines by `run_id`, SHALL report an open line with no matching close line as
`outcome=unclosed`, and SHALL skip an unparseable line rather than aborting.

Because two writers may record the same run, a reader SHALL reduce every line sharing one `run_id` to
exactly **one** run, using fixed precedence defined over field *values* rather than encounter order, so
the result does not depend on the order lines appear in the file: the **smallest valid `t_start`** wins;
among close lines the one with the **smallest valid `t_end`** contributes both its `t_end` and its
`outcome` (ties broken by the lexicographically smallest serialized line, so "earliest" never degrades
into "whichever was read first"); a run with any close line is closed; and the run counts as one —
never two — in every count `status` reports.

The record shape SHALL be defined in exactly one file — the `ptp-telemetry` skill. Every other write
point SHALL reference it rather than restating the field list.

#### Scenario: A crashed run is still visible

- **WHEN** a run's open line is written and the session is killed before the close line is written
- **THEN** the run remains present in the ledger and is reported with `outcome=unclosed`, rather than
  leaving no trace of the run at all

#### Scenario: Concurrent writers do not corrupt the ledger

- **WHEN** two agents append ledger lines at the same moment
- **THEN** neither line is lost and neither overwrites the other, because each write is a single append
  of one bounded line and neither writer reads or rewrites existing content; a torn trailing line, if
  one ever occurs, is skipped by the reader rather than aborting it

#### Scenario: The record shape is defined once

- **WHEN** the ledger's field list is searched for across `skills/`, `commands/`, and `workflows/`
- **THEN** it is enumerated only in `skills/ptp-telemetry/SKILL.md`, and every other site refers to
  that skill instead of repeating the fields

### Requirement: A flat CSV view is dual-written alongside the ledger

Whenever a close line is appended to `runs.ndjson`, the same record SHALL be appended as one row to
`<telemetry.root>/<epic>/runs.csv`, in the same field order, by the same writer at the same moment — so
the CSV keeps pace with the ledger and requires no separate export step.

Both appends are independent and fire-and-forget, so the CSV SHALL be specified as **best-effort
current, not guaranteed identical**: either append may be swallowed on error while the other succeeds.
The NDJSON is the authoritative store and the CSV a materialized view of it, so a divergence is a
recoverable, rebuildable condition rather than data loss — and no ptp behavior SHALL depend on the two
being in step.

The CSV SHALL be initialized with one header row emitted once, by whichever writer creates the file.
An exclusive-create on `runs.csv` itself is **not** sufficient: it stops a second header from being
written, but it leaves a window in which the loser observes a created-but-still-empty file and appends
its data row ahead of the BOM and header, yielding a CSV whose first physical line is data — which
Excel would then read as the column names. Initialization SHALL therefore make the complete header
atomically visible: the creating writer SHALL write the BOM and header row into a uniquely named
temporary file **in the same directory** and only then move it into place with a
**create-only** (no-clobber) rename, so `runs.csv` never exists in a headerless state. A writer that
loses that rename SHALL discard its temporary file and proceed to append its data row to the
now-complete file; a writer that finds `runs.csv` already present SHALL skip initialization entirely.
Data rows SHALL remain pure single-line appends — this one-time initialization is the only non-append
write to the CSV, matching the carve-out the store's `.gitignore` / `.gitattributes` already use. A
reader SHALL nonetheless tolerate a stray duplicate header row by skipping it. Rows SHALL
use RFC-4180 quoting with embedded quotes doubled; because no ledger field may contain a CR or LF (the
writer strips them), the embedded-line-break case cannot arise and every record occupies exactly one
physical line. The file SHALL be UTF-8 **with** a byte-order mark and CRLF line endings, so that
Microsoft Excel on Windows opens it correctly.

#### Scenario: The CSV is readable mid-pipeline

- **WHEN** a user opens `openspec/telemetry/0032/runs.csv` while an epic's pipeline is still running
- **THEN** every run whose close line was appended and whose paired CSV append succeeded is present as
  a row, with no export or regeneration step having been invoked — the ledger remaining authoritative
  for any row a swallowed CSV append left out

#### Scenario: The CSV survives git normalization

- **WHEN** `git check-attr -a -- openspec/telemetry/0032/runs.csv` is run in a repository whose store
  root carries the writer-created `.gitattributes`
- **THEN** the file is reported as exempt from that repository's LF normalization, so its CRLF line
  endings are preserved in the index

### Requirement: Telemetry writes are fire-and-forget and never fail a ptp command

Every telemetry write point SHALL apply this ordering: resolve `telemetry.mode`; return immediately if
it is not `on`; resolve `telemetry.root`; resolve the epic; create directories lazily; append the line.
Any error arising at any step — an unwritable path, a permission denial, a full disk, a malformed
configuration file — SHALL be swallowed, and the observed ptp command SHALL proceed and report exactly
as it would have with telemetry off.

The one permitted variation is a writer that cannot read the configuration on its own behalf: a spawned
`ptp-full-apply` agent SHALL treat possession of an injected `run_id` as the **delegated** mode gate,
because the workflow mints and injects one only when the launching skill already resolved the mode to
`on`, and an agent given no `run_id` SHALL write nothing. Every other clause of the ordering — resolve
the root, resolve the epic, create directories lazily, swallow every error — applies to it unchanged.

Telemetry SHALL never block, delay past its own write, retry in a way that stalls the pipeline, alter a
command's terminal state, or become a precondition of any ptp step.

#### Scenario: An unwritable store does not fail the command

- **WHEN** telemetry is on and the telemetry root cannot be written to
- **THEN** the write is abandoned silently and the ptp command completes with the same terminal state
  and the same output it would have produced with telemetry off

#### Scenario: Telemetry is never a precondition

- **WHEN** any ptp command's preconditions are evaluated
- **THEN** no telemetry condition appears among them, and no telemetry failure is capable of producing
  a STOP, a refusal, or a `needs-human-action` result

### Requirement: A /ptp:telemetry command exposes a read-only status subcommand

ptp SHALL provide a `/ptp:telemetry` command in `commands/telemetry.md` as a thin wrapper over a new
`ptp-telemetry` skill at `skills/ptp-telemetry/SKILL.md`, following the established command shape:
frontmatter carrying `description` and `argument-hint`, a framing paragraph, a `## Steps` section whose
first step invokes the skill via the Skill tool and whose last step STOPs at the skill's terminal
state, and a `## Hard rules` section. The command SHALL NOT restate the skill's methodology.

The command SHALL accept exactly one subcommand in this change, `status`, which SHALL report the
resolved `telemetry.mode`, the resolved store root, the per-epic total run count, the closed run count,
and the unclosed run count. Rows written under `<telemetry.root>/_unattributed/` SHALL be reported as
their own bucket alongside the epics, so the unattributed count stays visible as the health signal this
capability treats it as, rather than being silently folded into an epic or omitted.

`status` SHALL be strictly read-only: it SHALL create no directory and no file — including when the
store does not yet exist, in which case it SHALL report the store's absence — and SHALL run no git
command, no `ptp-branch-guard`, and no `openspec validate`.

#### Scenario: Status on a repository with no store reports absence without creating one

- **WHEN** `/ptp:telemetry status` runs in a repository where no telemetry has ever been written
- **THEN** it reports the resolved mode and that no telemetry store exists, and afterwards no telemetry
  directory or file has been created

#### Scenario: Status surfaces unclosed runs

- **WHEN** `/ptp:telemetry status` runs against a store containing one open line with no matching close
  line
- **THEN** the report includes an unclosed run count of one, distinguished from the closed run count

#### Scenario: The command delegates rather than restating

- **WHEN** `commands/telemetry.md` is read
- **THEN** it invokes the `ptp-telemetry` skill and does not duplicate the store layout, the ledger
  record shape, the CSV rules, or the gate ordering, all of which live in the skill

### Requirement: The ptp-run-at-model spawn boundary is bracketed by a ledger run

`skills/ptp-run-at-model/SKILL.md` SHALL open a ledger run **after** its step 4 (main-agent role
resolution, the earliest point at which both `agent_role` and `cli` are known — the resolved model is
not part of this rationale, since step 3 resolves it only for the `main=claude` branch and `model` is
not a ledger field) and
**before** its step 5 (the main run), and SHALL close that run at its step 6 (Relay) — the single funnel
through which both the `main=claude` foreground-subagent branch and the `main=codex` shell-out branch
return.

The `outcome` field SHALL be set from the skill's own relayed terminal state, mapping `completed`,
`refused`, and `needs-human-action` directly. The `main=codex` direction SHALL record `cli=codex` with
`agent_role=main`, because that site is the main implementer rather than a reviewer.

The skill SHALL reference the `ptp-telemetry` record shape rather than restating it, and SHALL state the
`telemetry.mode` gate and the fire-and-forget never-fail rule at the write point. Neither the branch
guard, the abort-preconditions, the target resolution, nor the relay contract SHALL change.

#### Scenario: The run is opened before the spawn and closed at the relay

- **WHEN** `ptp-run-at-model` runs with telemetry on
- **THEN** an open line is appended after role resolution and before the subagent is spawned, and a
  close line carrying the relayed terminal state as `outcome` is appended at the relay step

#### Scenario: A refusal is recorded as a refusal, not a success

- **WHEN** the main run returns `refused`
- **THEN** the close line's `outcome` is `refused`, and the relay itself is unchanged

#### Scenario: Telemetry off leaves the skill's behavior identical

- **WHEN** `ptp-run-at-model` runs with `telemetry.mode` unset
- **THEN** no ledger line is written, no directory is created, and the skill's sequence of steps and
  its relayed output are identical to their behavior before this change

### Requirement: Codex shell-out windows are bracketed by a ledger run

Every site that shells out to `codex exec` SHALL bracket the process with a ledger run written by the
shelling-out session, which already knows the epic, the change id, the command, and the exact process
window — so Codex runs are attributed exactly, with no Codex-side metadata required and no change to
Codex's own configuration in this change.

The read-only reviewer call sites governed by `skills/ptp-codex-mode/SKILL.md` §*Canonical Codex
invocation flag-append rule* SHALL record `cli=codex` with `agent_role=codex`. The write-capable
`workspace-write` site owned by `skills/ptp-run-at-model/SKILL.md` SHALL record `cli=codex` with
`agent_role=main`, because that site is the main implementer rather than a reviewer.

The canonical flag-append rule itself SHALL NOT change: no telemetry flag, environment variable, or
argument SHALL be added to the `codex exec` invocation by this change. When `codex.mode` resolves such
that the Codex phase is skipped, no Codex ledger run SHALL be opened, and the skip SHALL remain
reported exactly as `ptp-codex-mode`'s non-silent-skip rule already requires.

#### Scenario: A reviewer shell-out is recorded as a reviewer, not as the main agent

- **WHEN** a read-only `codex exec -s read-only` reviewer runs with telemetry on
- **THEN** its ledger run carries `cli=codex` and `agent_role=codex`, distinguishable from a
  `main=codex` implementer run which carries `agent_role=main`

#### Scenario: The Codex invocation is byte-identical

- **WHEN** a `codex exec` command line is constructed with telemetry on
- **THEN** it is byte-identical to the command line constructed with telemetry off, because the ledger
  row is written by the shelling-out session around the call rather than by altering the call

#### Scenario: A mode-skipped Codex phase opens no run

- **WHEN** `codex.mode` resolves so that the Codex phase is skipped
- **THEN** no Codex ledger run is opened or closed, and the skip is reported exactly as before

### Requirement: The workflow fan-out measures timing without writing files

Because the workflow sandbox cannot read configuration, the **launching skill** SHALL resolve
`telemetry.mode` before launching and, **only when it resolves to `on`**, SHALL add a top-level
`telemetry: true` property to the workflow's `args`; when it does not, the property SHALL be **omitted
entirely**, leaving `args` byte-identical to today's. The workflow SHALL read it by strict boolean
identity (`=== true`), exactly as the existing `fast` argument is read, so an omitted property is simply
false. When it is not `true`, the workflow SHALL capture no timestamp, mint no `run_id`, inject nothing
into any agent prompt, and return per-story records of exactly the shape it returns today — so with
telemetry off the workflow's arguments, prompts, result shape, and behavior are byte-identical to their
pre-change form.

When it is `true`, the workflow's per-story result SHALL carry the measurements in a property named
`timings`, an array of objects each carrying exactly `run_id`, `t_start`, `t_end`, and `agent_label`,
one per `agent()` call in call order. Naming the shape here rather than leaving it to the implementer is
deliberate: the workflow produces it and the launching skill consumes it, and they are edited as
separate files. The halted per-story record SHALL carry the same `timings` property, holding the apply
agent's entry.

When the boolean is `true`, `workflows/ptp-full-apply.js` SHALL capture a start and end timestamp around
each `await agent(...)`
call — the apply agent and the review agent alike — and SHALL surface them **per measured agent**, not
per story: the per-story result record SHALL gain one timing entry per `agent()` call, each carrying
that call's own `t_start`, `t_end`, and `agent_label`, so a story that ran two agents surfaces two
windows. A story whose apply agent did not complete SHALL still surface that agent's measured window,
because the halted run is exactly the one worth inspecting. The workflow SHALL NOT write any file.

This division SHALL be documented with its cause: the workflow sandbox exposes only `agent()`, `log()`,
and `args`, with no `fs`, `require`, `import`, `child_process`, or `process`, so a file write from
inside the workflow is not possible. The launching skill — which has `Bash` — SHALL append the ledger
rows from the workflow's return value after it returns.

Because the workflow's agents report their own enums rather than the relay's three terminal states, the
launching skill SHALL map every one of them onto a writable `outcome`, with no unmapped case: an apply
agent's `completed` and a review agent's `BOTH_PHASES_DONE` map to `completed`; an apply agent's
`blocked` and a review agent's `PHASE1_CAP` / `PHASE2_CAP` map to `needs-human-action`, since each halts
the run pending a human decision; an apply agent's `failed` maps to `refused`; and a missing or
unparseable agent result — the `null` the workflow already tolerates — maps to `needs-human-action`. No
workflow-derived row SHALL be written with an empty `outcome` on its close line.

The workflow SHALL continue to import nothing, to call only `agent()` and `log()`, to keep `meta.name`
unqualified as `ptp-full-apply`, and to keep its `agentType` values plugin-qualified, preserving the
`workflow-packaging` capability's guarantees.

Because both the launching skill and a spawned agent may write rows for the same run, the workflow SHALL
mint that run's `run_id` at the moment it captures `t_start`, SHALL inject it into the spawned agent's
prompt so the agent writes its own rows under that exact id, and SHALL return it in the agent's timing
entry so the launching skill appends under the same id. The spawned agents' own contracts
(`agents/ptp-apply.md`, `agents/ptp-review.md`) SHALL be updated to use a `run_id` supplied in their
prompt and never to mint one, and SHALL write no telemetry row when none is supplied — without that,
the reconciliation below would be unreachable in practice.

The spawned agent's write SHALL be scoped to exactly **one open line** under the supplied `run_id`: it
writes no close line and **no CSV row**. Its only purpose is crash visibility — leaving a trace when the
workflow dies before the launcher can append anything — and it is optional, so an agent that writes
nothing costs only that visibility. The launching skill SHALL be the **sole** writer of the close line
and of the CSV row for workflow runs, which is what keeps `runs.csv` at one row per closed run even when
a run has two ledger writers. Rows sharing a `run_id` SHALL then reconcile to
a single run rather than duplicating. Injecting a minted id is what makes this reconciliation possible;
having each writer derive its own id from its own timestamps would not.

#### Scenario: The minted run id is propagated, not re-derived

- **WHEN** the workflow captures `t_start` for an `agent()` call
- **THEN** it mints that run's `run_id` once, passes it into the spawned agent's prompt, and returns it
  in the timing entry, so the spawned agent and the launching skill both write under that identical id
  rather than each deriving one from its own clock reading

#### Scenario: Telemetry off leaves the workflow byte-identical

- **WHEN** the launching skill resolves `telemetry.mode` to anything other than `on` and launches the
  workflow
- **THEN** the `telemetry` property is absent from `args` entirely, no timestamp is captured, no
  `run_id` is minted or injected into any agent prompt, no `timings` property appears, and the
  arguments, both agent prompts, and every per-story result record are byte-identical to their
  pre-change form

#### Scenario: The workflow returns timings and writes nothing

- **WHEN** `workflows/ptp-full-apply.js` completes a story's apply and review agents
- **THEN** its per-story result carries a `timings` array of two entries — one for the apply agent and
  one for the review agent, each with its own `run_id`, `t_start`, `t_end`, and `agent_label` — and the
  file contains no `require`, `import`, `fs`, or `child_process` reference

#### Scenario: The launching session performs the append

- **WHEN** the workflow returns with telemetry on
- **THEN** the launching skill appends one ledger run per measured agent, with
  `agent_role=workflow-agent`, using the timestamps the workflow returned

#### Scenario: A doubly-written run collapses

- **WHEN** both a spawned agent and the launching skill write rows for the same `run_id`, producing two
  open lines (with slightly different timestamps) and one close line
- **THEN** a reader reduces them to one run — earliest `t_start`, the close line's `t_end` and `outcome`
  — counts it once, not twice, regardless of the order the lines appear in, and `runs.csv` holds exactly
  one row for it, because only the launching skill writes CSV rows for workflow runs
