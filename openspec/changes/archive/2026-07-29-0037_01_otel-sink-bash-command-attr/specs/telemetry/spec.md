## MODIFIED Requirements

### Requirement: tool_class makes search distinguishable from builds and tests

The receiver SHALL derive a `tool_class` bucket for every tool row from a single documented mapping
table, whose buckets SHALL be `search`, `read`, `write`, `build_test`, `git`, `agent`, and `other`.
`Grep` and `Glob` SHALL map to `search`; `Read` to `read`; write-capable file tools to `write`; `Bash`
commands matching a documented build/test pattern to `build_test`; `Bash` commands **any of whose
segment heads begins with `git`** to `git` — the qualification matters, because the ordered sub-rules
below split a command on `&&`, `||`, `;`, and `|` and examine every segment head, so `cd . && git status`
maps to `git` even though the command line does not begin with `git`; **`Bash` commands matching a
documented search pattern — `rg`, `grep`, `find`, `ls`, and the
like — to `search`**, because agents routinely search through `Bash` rather than through `Grep`/`Glob`
and routing that time to `other` would understate exactly the bucket this column exists to measure;
agent- and workflow-spawning tools to `agent`; everything else to `other`.

The `Bash` sub-rules SHALL be **ordered and the order documented**, since one command can match more
than one pattern (`git grep`, `npm test -- --grep`): `git` first, then `build_test`, then `search`,
then `other`. A single documented order is what makes the bucket reproducible across the receiver and
every later `export`.

**The source of the Bash command text SHALL be named, not left to inference, because the emitter does
not carry it as a flat attribute.** Claude Code carries a tool's inputs as a **JSON-encoded string**
inside a single flat OTLP attribute, so a receiver that reads only flat scalar attribute names SHALL
NOT be able to obtain the command however many names it tries. The receiver SHALL therefore resolve the
command text in this documented order, taking the first that yields a non-empty string:

1. the `full_command` field of the JSON payload in the attribute `tool_parameters` — present on both
   the tool-decision and tool-result events, and carrying the **whole** command line;
2. the `command` field of the JSON payload in the attribute `tool_input`;
3. the `bash_command` field of the JSON payload in `tool_parameters` — which SHALL be documented as
   the command's **first token only** and therefore a degraded last resort, and which SHALL NOT be
   confused with the raw record's own `bash_command` field despite the identical name;
4. the flat attributes `command`, `tool.command`, `tool_input.command`, `bash.command`, retained so
   that an emitter supplying a plain attribute still works.

Preferring the **whole** command line over the first token SHALL be treated as load-bearing rather than
cosmetic: the ordered sub-rules above split a command on `&&`, `||`, `;`, and `|` and examine every
segment head, so `cd . && git status` classifies `git` from the full line and `other` from its first
token. Reading the first token would silently defeat the ordering this requirement mandates.

Parsing that JSON payload SHALL NOT be able to fail the ptp command it instruments. An absent,
non-string, unparseable, or unexpectedly-shaped payload SHALL yield no command text and SHALL fall
through to the next source, and SHALL NOT raise.

**The command text SHALL additionally be documented as conditional on the emitter being configured to
send it.** Where the CLI gates tool-parameter attributes behind an environment key, that key SHALL be
part of the block the setup requirement enumerates, and the artifacts SHALL state that without it the
command text is **absent from the wire** rather than merely unread — so that an empty column is
diagnosed as a configuration gap and not as a receiver defect.

The derivation SHALL be documented as heuristic, and the raw `tool_name` together with the Bash command
prefix SHALL be preserved in the **raw NDJSON record** — not merely in the CSV projection, which has no
column for the command prefix — so that a misclassification is re-derivable by a later `export` rather
than permanent. **`Bash`** rows written **before** the command text was obtainable SHALL keep their empty
command and their `other` bucket: the raw store is append-only, no re-derivation input exists for them,
and they SHALL NOT be rewritten or backfilled. Non-`Bash` rows are unaffected either way — their bucket
never depended on command text — so this SHALL NOT be read as making every pre-existing row `other`.

The mapping table SHALL be defined in exactly one file, and what that means for an executable receiver
SHALL be stated rather than left as an impossible instruction: a process cannot read its rules out of a
Markdown skill at runtime, so the skill SHALL be the **normative** definition and the receiver SHALL
carry **exactly one executable implementation** of it. What is forbidden is a **second** statement of
the rules, not their expression in code. `export` SHALL therefore invoke that same implementation rather
than reimplementing the table, which is what guarantees a reclassification produces the buckets the
receiver would have produced, and no other prompt contract SHALL restate the rules. "Exactly one file"
SHALL be scoped to the **shipped plugin surface** — the skills, commands, workflows, scripts, and
README that an agent or a process acts on — and SHALL NOT be read as forbidding the OpenSpec
specification and planning artifacts from stating the rules they exist to mandate, which would make
the single-source check unsatisfiable by construction. Changing the skill's
table and changing the executable implementation SHALL be treated as a single change. The same
single-source rule SHALL govern the OTel-attribute→column mapping table.

#### Scenario: Build and test time is separable from repo search

- **WHEN** `spans.csv` tool rows are grouped by `tool_class`
- **THEN** time spent in builds and tests is separable from time spent in repository search, even though
  both arrive as the same `Bash` tool name

#### Scenario: A misclassification is repairable

- **WHEN** the mapping table is corrected and `export` is run
- **THEN** every existing row is reclassified from the preserved raw tool name and command prefix,
  without any span being re-collected and without any raw line being rewritten — and a row whose
  command text was never captured re-derives to `other` again, which is the repair mechanism working
  correctly on an empty input rather than an exception to it

#### Scenario: The command is read from the JSON payload, not a flat attribute

- **WHEN** a Bash tool event arrives carrying `tool_parameters` =
  `{"bash_command":"cd","full_command":"cd . && git status --porcelain"}` and no flat `command`
  attribute
- **THEN** the raw record's retained command is `cd . && git status --porcelain` and its `tool_class`
  is `git` — derived from the whole line, not from the first token `cd`

#### Scenario: A malformed payload costs one field and nothing else

- **WHEN** a tool event arrives whose `tool_parameters` attribute is not parseable as a JSON object
- **THEN** resolution falls through to the remaining sources in order, so the command text is still
  obtained when `tool_input` or a flat attribute supplies it and is empty only when none of them does;
  either way no exception propagates and the batch containing it is processed exactly as it would have
  been otherwise

#### Scenario: An unconfigured emitter is diagnosed as configuration, not defect

- **WHEN** spans are collected from that CLI while the environment key gating tool-parameter attributes
  is unset, so no source in the documented order is present — neither JSON payload, and no flat command
  attribute either, since that CLI emits none
- **THEN** every such Bash row's retained command is empty because the text never reached the receiver, and
  the artifacts identify the missing key and the re-run-setup-then-restart remedy rather than
  attributing the empty column to the mapping table

#### Scenario: Rows predating the fix are left alone

- **WHEN** the command text becomes obtainable and new rows are collected
- **THEN** previously written `Bash` raw lines still carry their empty command and `other` bucket, are
  not rewritten, and are not backfilled

### Requirement: A confirm-first setup command is the single exception to the never-write-a-setting rule

ptp SHALL provide `/ptp:telemetry setup`, the only ptp step permitted to write a Claude Code setting.
It SHALL render the exact `settings.local.json` `env` block it proposes as a diff, and SHALL write only after
explicit user confirmation.

The **target file SHALL be named, not left to inference**: `setup` writes the **local** project
settings file `<repo>/.claude/settings.local.json`. Two properties pick that file and both are
required. It is **per-repository**, because the telemetry store is per-repository and a user-global
write would enable emission for every repository the user opens — so `setup` SHALL NOT write
`~/.claude/settings.json`. It is also the **untracked** project layer, which the shared
`<repo>/.claude/settings.json` is not: the block carries the per-store ingestion credential, and
writing a secret into the file a team commits would contradict this change's own "the credential is
never committed" guarantee the moment the settings file was staged. `setup` SHALL therefore NOT write
`<repo>/.claude/settings.json` either, and SHALL apply the same managed-line reconciliation used for
the store's policy file to ensure `.claude/settings.local.json` is git-ignored before the block is
written. Ignoring a path does **not** untrack a file git already tracks, so the guarantee SHALL be
completed at the other end: when `.claude/settings.local.json` is already tracked, `setup` SHALL refuse
— non-fatally, writing nothing — and SHALL say that the file must be untracked before a credential can
be written into it. Writing the secret into a tracked file and calling it ignored would be a false
guarantee, which is worse than refusing. When a higher-precedence layer already defines any of the keys below, `setup` SHALL say so in
the diff rather than silently writing a value that layer will override.

The block's keys and values SHALL be enumerated exactly — `CLAUDE_CODE_ENABLE_TELEMETRY` = `"1"`;
`OTEL_EXPORTER_OTLP_PROTOCOL` = `"http/json"` (or the protocol the spike selected);
`OTEL_EXPORTER_OTLP_ENDPOINT` = `"http://127.0.0.1:<resolved telemetry.port>"`;
`OTEL_BSP_SCHEDULE_DELAY` = `"5000"`, so that the tail of a short run is not discarded by the default
batch delay; `OTEL_EXPORTER_OTLP_HEADERS` carrying a **stable per-store ingestion credential**
minted at `setup` time and recorded alongside the store, which the receiver checks on every batch (see
below); `OTEL_LOGS_EXPORTER` = `"otlp"` plus `OTEL_TRACES_EXPORTER` = `"otlp"` — without an
explicit exporter selection `CLAUDE_CODE_ENABLE_TELEMETRY=1` alone enables collection but emits
nothing (`OTEL_METRICS_EXPORTER` is deliberately left unset); and `OTEL_LOG_TOOL_DETAILS` = `"1"`,
without which the CLI emits **no** tool-parameter attribute at all and the Bash command text the
`tool_class` requirement depends on never reaches the receiver. **Eight keys, not seven** — and the
eighth SHALL be justified the same way the two exporter keys were, on **measured evidence** rather
than on expectation, because its absence produces the same class of failure: a block that looks
complete, passes every gate, starts a receiver, and records a column of blanks.

The eighth key SHALL be **non-gating**, exactly as `OTEL_BSP_SCHEDULE_DELAY` and the two exporter keys
are, and SHALL NOT join the four-key auto-start preamble gate, which stays exactly **four**. Its
absence costs one raw-only field, not emission, so refusing to start a receiver over it would discard
data the exporter is still sending. A block written before the eighth key existed SHALL keep working
unchanged, and the artifacts SHALL name **re-running `setup` and restarting** as the whole remedy.

Because the eighth key causes full `Bash` command lines to be recorded, and a command line can carry a
secret in an argument, its **privacy scope SHALL be stated wherever the block is enumerated** rather
than presented as one more row: it turns on tool *parameters* only, and SHALL NOT be accompanied by
`OTEL_LOG_USER_PROMPTS`, `OTEL_LOG_TOOL_CONTENT`, or `OTEL_LOG_RAW_API_BODIES`, which remain unset.
The existing confirm-first diff is what makes this reviewable: the user SHALL see the key before it is
written, as they already do for the credential.

Merge semantics SHALL be stated: `setup` SHALL replace only these eight keys inside `env`,
SHALL leave every other `env` key and every key outside `env` untouched, and when one of these keys is
already present with a different value SHALL show the old and new values in the diff and change it only
on confirmation. A later `telemetry.port` change SHALL be handled by re-running `setup`, whose diff
then shows only the endpoint line — the artifacts SHALL NOT imply the endpoint tracks the port
automatically.

The write SHALL preserve every other key in the file and SHALL refuse, without overwriting, a file that
does not parse as JSON or whose root is not an object, mirroring `/ptp:config`'s writer posture.

The confirm-first rule SHALL cover the **credential and the policy file too**, not only
`settings.local.json` — otherwise "writes nothing without confirmation" would be false the moment `setup`
needed a credential to render its diff. An absent credential SHALL therefore be generated
**provisionally in memory** for the diff and persisted only **after** confirmation. **Both** `.gitignore`
reconciliations SHALL likewise happen after confirmation and before the file each protects is written —
the store's `<telemetry.root>/.gitignore` before the credential is persisted, and the **repository-level
`.gitignore`** covering `.claude/settings.local.json` before that settings file is written, so neither
secret is ever briefly tracked. Both SHALL be shown in the rendered diff, since `setup` writes nothing
the user has not seen. Declining SHALL leave all four targets — `settings.local.json`, the credential
file, `<telemetry.root>/.gitignore`, and the repository-level `.gitignore` — each either still absent
or byte-identical.

On a confirmed write `setup` SHALL state that the `env` block takes effect at process start, so the
session that ran it must be restarted before any span is emitted. This is the same condition the
auto-start preamble detects from the live process environment, and stating it at the write is what stops
a user reading the resulting empty `spans.csv` as a failure.

`setup` SHALL remain manual and interactive: no automatic path SHALL invoke it, explicitly including the
telemetry auto-start preamble, which verifies the environment read-only and advises rather than writing
it. Automating the *start* of the receiver SHALL NOT be read as permission to automate `setup`; the two
are distinguished by what they write — `setup` writes a Claude Code setting, while `start` writes no
setting at all: only its own pidfile and the store's managed `.gitignore` lines, both of which live
inside the telemetry store.

Everywhere else, ptp SHALL continue to declare, verify read-only, and advise without ever auto-enabling
a setting. No other command SHALL write this block, and no command SHALL write it without confirmation.

#### Scenario: Nothing is written without confirmation

- **WHEN** `/ptp:telemetry setup` runs and the user does not confirm
- **THEN** `<repo>/.claude/settings.local.json`, `<telemetry.root>/.ptp-telemetry-credential`,
  `<telemetry.root>/.gitignore`, and the repository-level `.gitignore` are each still absent or
  byte-identical — the provisionally generated credential having never been persisted — and the command
  reports that nothing was written

#### Scenario: An existing store's policy file is upgraded, not left stale

- **WHEN** `setup` is confirmed in a store whose `.gitignore` was written by slice 1 and therefore has
  no credential rule, and separately in a store with no policy file at all
- **THEN** in both cases the credential's ignore line is present before the credential is persisted,
  every pre-existing line in the file is preserved, and the credential is never left tracked

#### Scenario: Other settings survive the write

- **WHEN** the user confirms and the block is written
- **THEN** every pre-existing key in `settings.local.json`, inside and outside the `env` block, is preserved
  except the eight managed telemetry keys, whose old-to-new replacements match exactly what the rendered
  diff showed before the confirmation

#### Scenario: The rule holds everywhere else

- **WHEN** any ptp step other than `/ptp:telemetry setup` encounters a missing telemetry environment
- **THEN** it advises without writing, exactly as the fast-mode posture requires, and no setting is
  enabled automatically

#### Scenario: The eighth key is rendered in the diff before it is written

- **WHEN** `setup` runs against a store whose block already carries the other seven keys
- **THEN** the rendered diff shows exactly one added line, `OTEL_LOG_TOOL_DETAILS`, nothing is written
  until the user confirms, and the reported effect names the restart the key requires

#### Scenario: The eighth key does not gate the receiver

- **WHEN** the auto-start preamble evaluates an environment in which the four gating keys agree but
  `OTEL_LOG_TOOL_DETAILS` is absent
- **THEN** the receiver still starts and still collects spans, and the only consequence is an empty
  retained command on those Bash rows for which no source in the documented order is present
