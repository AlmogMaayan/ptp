# telemetry Specification

## ADDED Requirements

### Requirement: Codex telemetry implements exactly the shape the recorded decision selected

This change SHALL implement exactly one shape, and that shape SHALL be the outcome selected by `0032_05_codex-telemetry-scope-spike`'s decision record.

The record is the single authoritative input. It selected the **repository-scoped** outcome — **shape R**,
the fine-grained implementation — so shape R is the shape this change implements. The selection SHALL NOT
be re-litigated here, and the recorded outcome SHALL remain the one binding answer to the
configuration-scope question.

Before any implementation work, the record SHALL be read, the live shape SHALL be recorded in this
change's **forward-looking** artifacts — `proposal.md`, `design.md`, `tasks.md`, `TLDR.md`, and the spec
deltas — and every clause describing the unselected shape SHALL be removed from them, so that what is
implemented and reviewed is single-shaped. `brainstorm.md` and `effort.md` SHALL be left untouched: they
record how this slice was reached, and rewriting them would destroy the record of why two shapes were
planned. The Codex CLI version the record pinned SHALL be
compared against the installed version, and a mismatch SHALL be reported rather than proceeding — an
answer about a different build is not an answer. Where the installed version cannot be **obtained at all**
— `codex` absent from `PATH`, or the version query failing — the comparison is neither equality nor
mismatch, so this change SHALL likewise stop and report rather than proceed unchecked. That is distinct
from the predecessor's unavailable-CLI rule, which governs whether the spike selects an outcome; here a
selected outcome simply cannot be confirmed to describe the build this repository would run.

The record SHALL be read from its canonical path
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`, with the archived copy
`openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md` resolved as a
fallback — active path first, archived path second — because the record travels with its change folder and
that slice may already be archived. The record SHALL be treated as **absent** only when **neither** path
exists.

When the decision record is **absent**, or selects **no outcome** (including because the Codex CLI was
unavailable when it was produced), or does not select exactly one of the two permitted outcomes, this
change SHALL stop and report, and SHALL NOT infer a shape. Guessing a shape is the failure this
decomposition exists to prevent. A record that names shape R while establishing **no record-level origin
discriminator** SHALL be treated the same way — it contradicts the predecessor's own selection criteria,
under which that state would not have selected the repository-scoped outcome at all — so this change SHALL
stop and report rather than inferring a shape from it (see the shape-R attribution requirement below).

Every escalation the decision record carries SHALL be honored **under the label the record gave it**, and
this change SHALL NOT downgrade one label to the other:

- An **advisory consequence** — such as unobtainable token and cost fields, or a span-name-mapping
  shortfall — SHALL be recorded here as an explicit out-of-scope note and the change SHALL proceed.
- A **blocking prerequisite** — such as a Codex-origin discriminator observed on the wire but **not
  recoverable from the persisted raw record**, or an unresolved residual OTLP-encoding re-check the record
  carried because `0032_02_otel-sink-and-csv`'s encoding decision was still unrecorded — SHALL cause this
  change to **stop and report before implementing the dependent part**. Filing a blocking prerequisite as
  an out-of-scope note SHALL NOT be permitted, and an escalation the record left unlabelled SHALL be
  treated as blocking rather than advisory.

An unmet blocking prerequisite SHALL NOT be worked around by re-opening the configuration-scope question:
the recorded outcome answers it and remains the one binding answer, and the prerequisite
SHALL be re-opened through a separately authorized change. Where the record carried a residual encoding
re-check, this change SHALL resolve it against the branch `0032_02_otel-sink-and-csv` ultimately recorded;
a mismatch, or a baseline encoding decision still unrecorded, leaves the prerequisite unmet. Nothing the
record escalated SHALL be implemented here.

#### Scenario: The selected shape is implemented and the other is removed

- **WHEN** the decision record selects one of the two outcomes
- **THEN** that shape is implemented, the forward-looking artifacts name it, and no clause describing the
  unselected shape survives in any of them, while `brainstorm.md` and `effort.md` are left unchanged

#### Scenario: A missing or undecided record stops the change

- **WHEN** neither the canonical nor the archived decision-record path exists, or the record selects no
  outcome — including because the Codex CLI was unavailable — or selects other than exactly one of the two
  permitted outcomes
- **THEN** this change stops and reports, rather than inferring a shape

#### Scenario: An archived decision record is still found rather than treated as missing

- **WHEN** `0032_05_codex-telemetry-scope-spike` has been archived, so the record exists only at
  `openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md`
- **THEN** the archived copy is resolved and used, rather than the record being reported as absent

#### Scenario: A blocking prerequisite stops the change instead of becoming a note

- **WHEN** the decision record labels an escalation a blocking prerequisite — a Codex-origin discriminator
  not recoverable from the persisted raw record, or an unresolved residual encoding re-check — and it is
  still unmet
- **THEN** this change stops and reports before implementing the dependent part, rather than recording it
  as an out-of-scope note, implementing around it, or re-opening the configuration-scope question

#### Scenario: An advisory consequence is noted and the change proceeds

- **WHEN** the decision record labels an escalation an advisory consequence, such as unobtainable token
  and cost fields
- **THEN** it is recorded as an explicit out-of-scope note, the change proceeds, and no silent Codex
  exception to the baseline's LLM-row rule is added

#### Scenario: A stale decision is reported rather than applied

- **WHEN** the Codex CLI version pinned by the record differs from the installed version, or the installed
  version cannot be obtained at all because `codex` is absent from `PATH` or the version query fails
- **THEN** the mismatch, or the inability to determine it, is reported and the change stops, rather than
  the recorded answers being applied to an unconfirmed build

### Requirement: Codex telemetry never writes a user-global configuration and adds no gate

Codex telemetry SHALL NOT write any Codex configuration to a user-global location, and SHALL introduce no ptp gate, configuration key, or decision point governing whether Codex runs.

This change satisfies the first clause by writing only the **repository-scoped** target the decision
selected. It SHALL NOT be satisfied by disclosure, by consent
text, or by a documented caveat — a single user-global file holds one endpoint and one credential while
stores, ports, and ingestion credentials are per repository, so a second repository's setup redirects the
first and the displaced repository's spans are **accepted** by the receiving store on that store's own
credential.

`skills/ptp-codex-mode/SKILL.md`'s existing three-mode resolution SHALL be reused verbatim. The scope of
the no-gate claim SHALL be stated exactly, because a broader reading is false: what is forbidden is a
ptp-side switch that could disagree with `codex.mode` about **whether Codex ran**. The
user's consented telemetry opt-in does determine whether Codex *emits* anything, and where the selected
mechanism has no configuration file of its own that opt-in is a ptp-side telemetry-consent record that ptp
does read at call-site construction. That is permitted: it is a **telemetry-wiring** decision point, it
cannot cause or suppress a Codex run, and a run made without it proceeds normally and simply produces no
rows. Every no-gate statement in this change SHALL be scoped to run authority in exactly this way, and
SHALL NOT be written as "no new key or decision point of any kind".

No field SHALL be added to the baseline raw record or to the run-ledger record. Telemetry SHALL NOT fail,
block, or alter the terminal outcome of any ptp command; the interactive `/ptp:telemetry setup` write is
the baseline's existing carve-out and MAY decline or non-fatally refuse a write, always leaving files
intact.

No telemetry flag, environment variable, or argument SHALL be added to any `codex exec` invocation,
**except** exactly the relaxation the decision record explicitly decided and documented — repeated **`-c`
arguments confined to the `otel.*` key space**, appended **only when telemetry is on**, with no
environment variable, no configuration file, and no key outside `otel.*`. With telemetry off — including
when the repository-scoped telemetry-consent record does not record consent — a constructed `codex exec`
command line SHALL be byte-identical to the pre-change one.

Degradation SHALL follow the stages derived from `codex.mode`, each of which degrades data and never a
ptp command: `off`, or `auto` with the CLI absent, yields no Codex rows with the absence stated rather
than silent; `required` with the CLI absent behaves exactly as the existing mode resolution already does,
with no shell-out window and no rows; and Codex running without telemetry configured leaves its wall time
preserved **in the run ledger** for the reporting slice to present, this change claiming no presentation
surface of its own for it. `codex mcp-server` SHALL be documented as out of scope — ptp does not use it
and configures no telemetry for it — and nothing stronger SHALL be asserted about it. The baseline's
receiver-wide behavior — its `telemetry.mode` gate, its port-drift gate, a sink that is not running, and
per-request rejection of an unparseable body — applies unchanged and is inherited rather than restated.

#### Scenario: No user-global Codex configuration is written

- **WHEN** the change is applied
- **THEN** no Codex configuration exists at any user-global path as a result of it

#### Scenario: Only `codex.mode` governs whether Codex runs

- **WHEN** the configuration surface is inspected for anything governing Codex telemetry
- **THEN** no telemetry-specific authority over whether Codex runs exists in config, in any skill, or in
  any command — a telemetry-wiring opt-in that only changes which rows are produced not being one

#### Scenario: A skipped Codex phase produces no rows and is stated

- **WHEN** `codex.mode` is `off`, or is `auto` while the CLI is absent
- **THEN** no Codex span rows are produced and the absence is reported explicitly rather than silently

#### Scenario: Unconfigured Codex still preserves wall time in the ledger

- **WHEN** Codex runs with no telemetry configuration in effect
- **THEN** the run ledger still records the shell-out window, so the wall time is preserved for the
  reporting slice, and this change claims no presentation surface of its own for it

#### Scenario: The command line changes only by the decided relaxation

- **WHEN** a `codex exec` command line is constructed with telemetry on and again with telemetry off
- **THEN** the two differ only by appended `-c otel.*` arguments, and the telemetry-off line is
  byte-identical to the pre-change one

#### Scenario: No schema is extended

- **WHEN** the change is applied
- **THEN** no field has been added to the baseline raw record or to the run-ledger record, and anything
  the decision escalated remains escalated

### Requirement: Shape R setup writes the repository-scoped Codex configuration under separate consent

Under shape R, `/ptp:telemetry setup` SHALL gain a second, independently-consented step that renders the Codex exporter configuration for the repository-scoped target the decision selected, as a diff, and SHALL apply it only after explicit confirmation of that step.

Which clauses of this requirement bind SHALL follow the **form** of the mechanism the record selected,
since the record is entitled to select a per-invocation mechanism — an environment variable or an
invocation argument — as well as a persistent file. **The record selected the third form below**: the
Codex CLI's `-c` / `--config` per-invocation override carrying dotted `otel.*` keys, which has **no Codex
configuration file of its own**.

- **Persistent repository-scoped configuration file selected** — the file-shaped clauses below bind in
  full: managed-key replacement, refusal without overwrite of an unparseable file, and creation of an
  absent file and its missing parent directories on confirmation.
- **Per-invocation mechanism that points at a ptp-written repository-scoped file** — an environment
  variable or argument naming a configuration ptp writes. The file-shaped clauses bind to that file, and
  the wiring that names it SHALL be limited to exactly the `codex exec` invariant relaxation the decision
  record explicitly decided and documented — no exception invented here.
- **Purely per-invocation mechanism with no configuration file of its own** — the file-shaped clauses
  cannot bind to a Codex configuration file, because there is none to preserve, parse, or create. This
  SHALL NOT be treated as a disqualifier: the record is entitled to select such a mechanism, and stopping
  on it would be a criterion invented after the decision. What the form does require is a durable place
  for the consent to live, since a one-time `setup` answer must still govern how a later `codex exec`
  command line is constructed and `status` must be able to read it. `setup` SHALL therefore record the
  consent in a **repository-scoped ptp telemetry-consent record** under `<telemetry.root>`, written only
  on confirmation, and the `codex exec` construction SHALL add the recorded wiring only when that record
  says consent was given. Consent SHALL NOT be inferred from the presence of the credential file, which
  would configure a user who declined, and the wiring SHALL NOT be added unconditionally, which would make
  declining meaningless. That record SHALL be written under the same managed-key, parse-refusal, and
  create-on-confirmation posture as a configuration file target, and SHALL be read by `status` as the
  configuration-present check for this form.

  This record SHALL NOT be a ptp gate over whether Codex runs, and the distinction SHALL be stated: it
  governs only whether telemetry wiring is appended to an invocation that `codex.mode` has already decided
  to make, so it cannot disagree with `codex.mode` about whether Codex ran. A run that proceeds without
  consent simply produces no Codex rows, exactly as an unconfigured Codex does under the degradation
  stages.

Exactly one of these contracts SHALL be implemented; the re-fit selects it, and they SHALL NOT be
combined.

The exact rendering — block shape, endpoint form, exporter values, and how the credential header is
expressed — SHALL be pinned once in `skills/ptp-telemetry/SKILL.md` as a single canonical definition that
`setup`'s writer, `status`'s parser, and the README example all consume. A conceptual key list is not
sufficient: the writing side and the reading side are separate contracts, and two renderings that both
satisfy the prose can fail to parse each other.

The configuration SHALL cover the exporter and its **trace and log** signals pointed at `127.0.0.1` on
the resolved `telemetry.port`. No **metrics** exporter SHALL be enabled, and the reason SHALL be
recorded rather than left as an omission: the baseline receiver accepts `POST /v1/traces` and
`POST /v1/logs` and exposes no `/v1/metrics` endpoint. Version-dependent metrics support SHALL be
documented as the reason metrics are **out of scope for this slice** rather than as a degradation of it.

The rendered configuration SHALL carry the store's **ingestion credential** as the `x-ptp-store-token`
header, reusing the credential already persisted at `<telemetry.root>/.ptp-telemetry-credential` rather
than minting a second one. Of the batches surviving the baseline's `telemetry.mode` and port-drift gates
— which accept-and-discard ahead of the credential check, a distinct outcome that SHALL NOT be conflated
with rejection — the receiver rejects every one whose credential is absent, writing no raw line, no CSV
row, and no unattributed record. The credential's value SHALL NOT be printed in the diff or in any status
output; the diff SHALL show the header's presence with the value redacted.

Redaction in output SHALL NOT be treated as sufficient protection, because the target is a file **inside
the repository** and a secret written there can leave through source control or a copied tree. Where the
selected mechanism supports a credential **indirection** — the value referenced rather than inlined — the
canonical rendering SHALL use it. Where it does not, an inline-secret write SHALL require the target to be **both** matched by
repository-local ignore rules **and** untracked by the repository, because ignore rules have no effect on
an already-tracked file and managed-key replacement of one would commit the credential. Where the target
is tracked, `setup` SHALL use credential indirection if the mechanism offers any, and otherwise SHALL
refuse the write with remediation guidance rather than proceeding; it SHALL NOT untrack a user's file on
their behalf. Where the write does proceed, the consent text SHALL state that a store credential is being
written to that path in cleartext and the residual exposure SHALL be recorded in the documentation. The
consent SHALL NOT be presented as though redacted display had removed the risk.

`setup` SHALL NOT claim to detect that an installed Codex will transmit the header, because it writes a
file and starts no process. Where the installed Codex's version or documented schema makes header support
determinable it MAY report that; otherwise the written configuration SHALL be described as **written but
unverified end to end**.

The consent SHALL be separate from the Claude-side `settings.local.json` consent and SHALL name what it is
consenting to, in the form the mechanism actually has: the selected target's absolute path where a
configuration file is written, and otherwise the absolute path of the telemetry-consent record together
with the per-invocation wiring that record authorizes. It SHALL state the scope in either case, and SHALL
NOT name an absolute path for a target that has none. Every reference to "the Claude-side step" SHALL mean
the baseline's `<repo>/.claude/settings.local.json` step and SHALL NOT be written as a `settings.json`
step. Because the selected target is repository-scoped, the consent text SHALL NOT carry the
out-of-repository framing or the cross-repository repointing disclosure the user-global design required:
that failure mode does not exist here, and describing it would misstate the design.

The blocking condition for the Codex step SHALL be stated as **no credential file exists at
`<telemetry.root>/.ptp-telemetry-credential`**, and SHALL NOT be stated as "the Claude-side step was
declined" — the baseline mints the credential once and reuses it, so a re-run may decline the
Claude-side write while a valid credential remains on disk, and in that case the Codex step SHALL
proceed and reuse it. Only when no credential file exists SHALL the Codex step report that it cannot
produce a working configuration and write nothing; it SHALL NOT mint a credential of its own.

Declining the Codex step SHALL leave the target byte-identical while the Claude-side setup still
completes. The write SHALL diff against any exporter block already present rather than silently
repointing it, and SHALL refuse — without overwriting — a file that does not parse.

Key preservation SHALL be **managed-key replacement, not block replacement**: the canonical rendering
SHALL enumerate the keys this change manages, and the write SHALL replace exactly those while preserving
every other key in the file — **including keys inside the managed block**. When the target file does not
exist, the step SHALL render the same diff against an empty file and, on confirmation, create the file
and any missing parent directory containing only the managed block; declining SHALL leave nothing
created.

#### Scenario: A per-invocation mechanism binds the consent clauses but not the file clauses

- **WHEN** the decision record selected a per-invocation mechanism — an environment variable or argument
  — that names a repository-scoped configuration file ptp writes
- **THEN** the file-shaped clauses bind to that file and the restated invariant relaxation covers the
  wiring that names it

#### Scenario: A mechanism with no configuration file of its own records consent durably

- **WHEN** the decision record selected a per-invocation mechanism that has no Codex configuration file,
  and the user confirms the Codex step
- **THEN** the consent is recorded in a repository-scoped ptp telemetry-consent record under
  `<telemetry.root>`, the `codex exec` construction appends the recorded wiring only while that record
  says consent was given, and `status` reads it as the configuration-present check — rather than consent
  being inferred from the credential file or the wiring being added unconditionally; declining writes
  nothing, so the absence of an affirmative record is what withholds the wiring

#### Scenario: The consent record is not an authority over whether Codex runs

- **WHEN** no affirmative telemetry-consent record exists — the user having declined, so nothing was
  written — and `codex.mode` resolves to run Codex
- **THEN** Codex runs exactly as it would have, producing no Codex span rows, and the absence is stated —
  the record's absence having governed only whether telemetry wiring was appended, never whether Codex ran

#### Scenario: Declining the Codex step leaves the target untouched

- **WHEN** the user confirms the Claude-side step and declines the Codex step
- **THEN** the selected target is byte-identical to before, and the Claude-side setup is still reported
  as completed

#### Scenario: Unrelated keys survive the write, inside the managed block as well as outside

- **WHEN** the user confirms the Codex step in a file whose managed block also holds settings this change
  does not manage
- **THEN** only the enumerated managed keys are replaced, and every other key — inside the block and
  outside it — is preserved unchanged

#### Scenario: An existing exporter is shown, not silently repointed

- **WHEN** the target already contains an exporter block pointing elsewhere
- **THEN** the rendered diff shows the change to that existing block, and no write occurs without a
  confirmation given after seeing it

#### Scenario: A malformed file is refused, not overwritten

- **WHEN** the target exists but does not parse
- **THEN** the command reports and refuses, and the file is left exactly as it was

#### Scenario: An absent target is created rather than erroring

- **WHEN** the target does not exist and the user confirms the Codex step
- **THEN** the file and any missing parent directory are created containing only the managed block, and
  declining instead leaves nothing created

#### Scenario: The written configuration carries the ingestion credential

- **WHEN** the Codex configuration is rendered and written
- **THEN** it carries the store's existing `x-ptp-store-token` credential — no second credential being
  minted — with the value redacted in the diff, so Codex batches survive the receiver's credential check

#### Scenario: A credential written into the repository is protected at rest, not just in output

- **WHEN** the selected target is a file inside the repository and the mechanism offers no credential
  indirection
- **THEN** the write proceeds only when the path is both ignored and untracked, with the consent text
  stating that a store credential is being written there in cleartext and the residual exposure
  documented — rather than redacted display being presented as the protection

#### Scenario: A tracked target is not given an inline credential

- **WHEN** the selected target is already tracked by the repository, so ignore rules cannot protect it
- **THEN** `setup` uses credential indirection where the mechanism offers it and otherwise refuses the
  write with remediation guidance, never committing the credential and never untracking the user's file

#### Scenario: An existing credential is reused even if this run's Claude-side write is declined

- **WHEN** `setup` is re-run in a store whose credential file already exists and the user declines the
  Claude-side write but confirms the Codex step
- **THEN** the Codex step proceeds and embeds the existing credential, because credential absence — not
  the declined write — is what blocks it

#### Scenario: The Codex step writes nothing when no credential exists

- **WHEN** the Codex step is reached in a store that has no credential file at all
- **THEN** it reports that it cannot produce a working configuration, writes nothing, and mints no
  credential of its own

### Requirement: Shape R attributes Codex spans by the decision's selected mechanism

Under shape R, Codex records SHALL be routed to the Codex join by the **positive record-level origin discriminator** the decision record established, and SHALL NOT be routed by the absence of a Claude match.

A negative predicate — "whatever matches no ledger run is Codex" — SHALL NOT be used, and the reason
SHALL be recorded: a Claude session in this same store that never ran a ptp command matches no run
either, and would then be attributed to whichever Codex window happened to overlap it in wall-clock time.

The positive evidence used SHALL be the **record-level origin discriminator** the decision record
established by paired comparison against a real Claude-originated record, and SHALL NOT be the
configuration mechanism's invocation-level scoping, the observed Codex span-name and attribute catalogue,
or any other substitute. The record keeps that discriminator's two failure states **separate** and this
change SHALL NOT merge them:

- **Discriminator established and recoverable from the persisted raw record** — routing SHALL use that
  discriminator. This is the only state in which shape R's routing is implemented, and it **is the live
  state**: `0032_07_raw-record-service-name` persists the OTel resource attribute `service.name` as the
  raw-only record field `service_name`, so the discriminator the decision record established by paired
  comparison — `service.name = codex_exec` — is recoverable from the persisted raw record. Routing SHALL
  read that field, and SHALL treat an **absent** `service_name` key on a raw line written before that
  change as equivalent to an **empty** field — carrying no discriminator — rather than as a malformed
  entry, and SHALL NOT use key presence as the test for whether a record carries a discriminator.
- **Discriminator established but not recoverable from the persisted raw record** — the state the
  decision record observed, which it carries as **BP-1, a blocking prerequisite** on shape R. In that
  state this change SHALL stop and report before implementing this routing at all, rather than
  substituting a weaker rule, and the prerequisite SHALL be re-opened only through a separately
  authorized baseline change that persists the discriminator. That is what happened: the first apply run
  stopped after task group 1, `0032_07_raw-record-service-name` was authorized and landed, and the state
  above became live. No field is added by **this** change to satisfy it.

A **third route SHALL NOT exist.** The decision record's contract makes the discriminator's existence and
separability a selection criterion for the repository-scoped outcome in its own right — one that the
mechanism's invocation-level scoping SHALL NOT be treated as satisfying, because scoping excludes a
**foreign Codex** session while the discriminator is what separates a Codex record from a **Claude**
record in the store both land in. A record that established no such discriminator would therefore not have
selected the repository-scoped outcome at all. Shape R SHALL NOT be implemented on the
configuration path alone, nor on the span-name/attribute catalogue as a Codex-versus-Claude separator: the
catalogue was never established against a real Claude-originated record, so treating it as an origin
separator would be precisely the successor-invented separator the predecessor's criteria forbid.

Where a decision record nonetheless names shape R while recording **no** record-level discriminator, that
record is internally inconsistent with its own criteria, and this change SHALL **stop and report** rather
than routing on any substitute. It SHALL NOT resolve the contradiction by re-opening the
configuration-scope question either — the recorded outcome remains the one binding answer to it, and the
inconsistency SHALL be re-opened against the predecessor's contract through a separately authorized change.

References below to "the discriminator" mean the record-level origin discriminator described above.

Routing SHALL be decided at **trace-group scope**, before either join is applied, so the baseline's
never-split-a-trace guarantee is not broken by a per-record decision. The discriminator SHALL be
normalized at group scope by the same rule the correlation value uses, and **unanimity SHALL be
required**: a group SHALL be routed to the Codex join only where **every** member carries the
discriminator and every member's value agrees. A group whose members carry **differing** values, and a
group in which **some** members carry the discriminator while others carry **none**, SHALL both go
**wholly** to `_unattributed/` with every observed value and the count of members carrying none recorded
in `notes` — partial presence SHALL NOT be resolved by routing on any positive member, because a group
containing even one record that is not demonstrably Codex-originated is exactly the case where origin is
unknown. A record that is neither positively Codex-identified nor attributable by the Claude join SHALL go
to `_unattributed/`, never to a Codex window on timestamp containment alone.

Attribution SHALL use the mechanism the decision selected, and a Codex-origin discriminator alone SHALL
NOT be treated as sufficient — it establishes that telemetry came from Codex, not that it came from **the
`codex exec` ptp launched**:

- **Correlated branch.** The correlation value SHALL be normalized at **group** scope before matching, so
  the never-split-a-trace guarantee is not broken by a per-record decision: a group SHALL carry exactly
  one correlation value, being the value every member carrying one agrees on. A group whose members carry
  **differing** values, or in which some members carry a value and others carry none, SHALL go **wholly**
  to `_unattributed/` with every observed value recorded in `notes`; and a group in which **no** member
  carries a correlation value SHALL go to `_unattributed/` rather than being matched by window. Only a
  group with one agreed value SHALL be matched, to the run whose **`run_id`** that value names, with that
  run's window required to contain the group's usable timestamps as a consistency check; a group whose
  correlation and window disagree SHALL go to `_unattributed/` with both recorded. The correlation value
  SHALL be the ledger run's existing `run_id`; no new ledger field SHALL be introduced. The receiver and
  `export` SHALL derive it by the **one** extraction the decision record documented, resolving it into the
  raw record's existing `run_id` field at ingest and re-resolving it identically from the persisted raw
  record later; a previously projected `run_id` SHALL NOT be read back as correlation input, which would
  make `export` consume its own earlier output, and no raw-record field SHALL be added to make this work.
- **Scoped-configuration branch.** Window containment alone SHALL be permitted **only** where the
  decision record established that the selected configuration is readable solely by ptp-launched
  invocations.

Attribution SHALL copy the run's `epic`, `change_id`, `command`, `phase`, `agent_role`, `agent_label`,
and `run_id` onto the record, and SHALL set `cli` to `codex`. The Claude `session_id` join SHALL NOT be
used for Codex records. The `session_id` column SHALL be populated with Codex's **own** session identity
as received and left empty when absent; it SHALL never be used as a join key and SHALL never borrow the
shelling-out Claude session's id.

What is inherited and what is replaced SHALL be enumerated rather than summarized as "unchanged".
**Inherited:** trace grouping, missing-`start_ts` handling, the total ordering, and resolution when
exactly one candidate window contains the group — with the candidate set drawn from `cli=codex` windows.
**Replaced on the uncorrelated branch:** the innermost-window tiebreak, which here SHALL yield
`_unattributed/` plus the competing `run_id`s in ascending order instead of a winner, because that
tiebreak resolves *nested* windows within one session and applying it across concurrent sessions would
silently attribute one session's Codex time to the other. A Codex trace SHALL be resolved as one group
and never split, and a record with no usable `start_ts` SHALL be excluded from candidate narrowing and
inherit its group's attribution.

The **near-miss** set recorded in `notes` SHALL have its Codex substitution stated rather than inherited
verbatim, because the baseline defines it with a `session_id`-matching term no Codex run can satisfy: for
a Codex group it SHALL be the `cli=codex` runs whose window contains at least one usable-timestamp member
of the group, in ascending lexicographic `run_id` order.

`agent_role` SHALL be taken from the ledger run and never inferred from the span, so a read-only reviewer
invocation is recorded as `agent_role=codex` and a `main=codex` implementer invocation as
`agent_role=main`.

What a later `export` can recover SHALL be stated precisely, because attribution tests `start_ts` and not
arrival time. A record whose `start_ts` genuinely lies outside every `cli=codex` window SHALL be recorded
as **permanently unattributed**. The recoverable cases are exactly those where the *ledger* was unreadable
at join time — the run's open line not yet visible, or a trailing line torn — and those SHALL be
re-resolved by a later `export`. A **missing close line SHALL NOT** be listed among them, since the
baseline already treats an open run as extending to the present.

The existing single source-to-column mapping table SHALL be extended with the Codex trace and log shapes
the decision catalogued, so a Codex row's `span_kind` separates LLM time from tool time. It SHALL remain
a **single** table consumed by both the receiver and `export`; the baseline's unknown-name behavior SHALL
be preserved: an uncovered span name in a group **already positively identified as Codex independently of
the span-name catalogue** maps to `other` with its raw name retained. That scoping is necessary, because
the catalogue maps **kinds of Codex work** and SHALL NOT be read as origin evidence: a group the
record-level discriminator did not identify stays in `_unattributed/` and SHALL NOT produce a `cli=codex`
row of kind `other`, however well its span names match the catalogue. The
baseline's rule that `input_tokens`, `output_tokens`, and `cost_usd` are populated for LLM rows SHALL be
honored **from the field paths the decision record recorded**, evaluated **per column**: the record states
availability and a path for `input_tokens`, `output_tokens`, and `cost_usd` individually, so a result in
which token counts are obtainable and cost is not SHALL be honored as such. Each field with a recorded
path SHALL be populated; only a field the record recorded as unobtainable SHALL be left in the fixed
schema's empty representation, and treating the three as jointly available or jointly unavailable SHALL
NOT be permitted. Each such gap is an **advisory consequence**: it SHALL be named precisely in
`skills/ptp-telemetry/SKILL.md` and the README as a gap escalated to a separately authorized change, and
SHALL NOT be treated as a reason to stop, to add a field, or to relax the rule silently.

#### Scenario: A Codex span inherits the shell-out run's attribution

- **WHEN** a Codex trace group resolves to exactly one `cli=codex` ledger run under the selected
  mechanism
- **THEN** every row in that group carries that run's epic, change id, command, phase, agent label, and
  run id, with `cli=codex`

#### Scenario: A Claude span is not swept into a Codex window it merely overlaps

- **WHEN** a span from a non-ptp Claude prompt in this store overlaps a `cli=codex` window in time and
  matches no ledger run, but carries no Codex-origin discriminator
- **THEN** it goes to `_unattributed/` rather than being routed to the Codex join

#### Scenario: A trace whose records disagree on origin is not split between the two joins

- **WHEN** the records sharing one `trace_id` do not agree on the Codex-origin discriminator
- **THEN** the whole group goes to `_unattributed/` with the disagreement recorded in `notes`

#### Scenario: A group where only some records carry the discriminator is not routed to Codex

- **WHEN** the records sharing one `trace_id` include members carrying the Codex-origin discriminator and
  members carrying none at all
- **THEN** the whole group goes to `_unattributed/` with the observed value and the count of members
  carrying none recorded in `notes`, rather than the group being routed to the Codex join on its positive
  members

#### Scenario: A Codex session ptp did not launch is not adopted into a run

- **WHEN** Codex-origin telemetry overlaps a ptp `cli=codex` window but is not the invocation ptp
  launched — carrying no valid correlation value, or arriving from a configuration the decision did not
  prove scoped to ptp-launched invocations
- **THEN** it goes to `_unattributed/` rather than being attributed to the overlapping ptp run

#### Scenario: No record-level discriminator is not a third route into shape R

- **WHEN** the decision record establishes no record-level origin discriminator — none emitted by Codex,
  none settable through the selected mechanism, or one that failed the paired comparison against a real
  Claude-originated record
- **THEN** the repository-scoped outcome is not reachable on that record at all, and shape R is
  implemented neither on the mechanism's invocation-level scoping nor on the observed span-name and
  attribute catalogue as a Codex-versus-Claude separator

#### Scenario: A record naming shape R with no discriminator stops the change

- **WHEN** a decision record selects shape R yet records no record-level origin discriminator, contradicting
  its own selection criteria
- **THEN** the change stops and reports the inconsistency for re-opening against the predecessor's
  contract, implementing neither a substitute routing rule nor a silent re-opening of the
  configuration-scope question

#### Scenario: A group with partial or conflicting correlation values is not split

- **WHEN** the records sharing one `trace_id` carry differing `run_id` values, or some carry one and
  others carry none
- **THEN** the whole group goes to `_unattributed/` with every observed value recorded in `notes`, rather
  than part of it being matched

#### Scenario: Unobtainable Codex token and cost fields are an advisory gap, not a stop

- **WHEN** the decision record recorded a path for some of `input_tokens`, `output_tokens`, and
  `cost_usd` and recorded the rest as unobtainable
- **THEN** every field with a recorded path is populated on Codex LLM rows and only the unobtainable ones
  are left empty, each named precisely as an escalated gap in the skill and the README, and shape R still
  ships — with no field added and no silent relaxation of the baseline rule

#### Scenario: Correlation is re-derived from the raw record, not from its own earlier projection

- **WHEN** a stored raw record is re-exported after an attribution change
- **THEN** its correlation value is re-derived from the persisted raw record by the same extraction the
  receiver used, rather than being read back from the `run_id` a previous export projected

#### Scenario: A correlation value inconsistent with its window is not guessed at

- **WHEN** a Codex trace group carries a `run_id` whose ledger window does not contain the group's usable
  timestamps
- **THEN** the group goes to `_unattributed/` with both the correlation value and the window mismatch
  recorded, rather than one of the two being preferred

#### Scenario: Two concurrent sessions' Codex windows do not misattribute each other

- **WHEN** correlation is unavailable and more than one `cli=codex` window fully contains a trace group
- **THEN** the group goes to `_unattributed/` with the competing `run_id`s in `notes`, rather than being
  awarded to one session by the innermost-window tiebreak

#### Scenario: Reviewer and implementer roles stay distinguishable

- **WHEN** one Codex run is a read-only reviewer and another is a `main=codex` implementer
- **THEN** their rows carry `agent_role=codex` and `agent_role=main` respectively

#### Scenario: A span genuinely outside every window is permanently unattributed

- **WHEN** a Codex record's `start_ts` lies outside every `cli=codex` window
- **THEN** it stays unattributed on every later `export`, recorded as a permanent outcome rather than as
  pending recovery

#### Scenario: A span missed because the ledger was incomplete is recovered on the next export

- **WHEN** a Codex record whose `start_ts` lies inside a run's window is written as unattributed because
  that run's open line was not yet visible, or a trailing ledger line was torn, at join time
- **THEN** a subsequent `export` attributes it against the completed ledger

#### Scenario: Codex LLM and tool time are separable

- **WHEN** `spans.csv` Codex rows are grouped by `span_kind`
- **THEN** the Codex reviewer's LLM time and its tool time are separately summable, and an uncovered span
  name in a group already identified as Codex by the record-level origin discriminator still maps to
  `other` with its raw name retained — while a group that discriminator did not identify stays in
  `_unattributed/` and yields no `cli=codex` row even where its span names match the catalogue

### Requirement: Shape R status reports a read-only Codex preflight

Under shape R, `/ptp:telemetry status` SHALL report a Codex preflight of four read-only checks: whether `codex` is on `PATH`, whether the selected mechanism's configuration is in place, whether its endpoint matches the resolved `telemetry.port`, and whether its credential matches the store's.

Checks two through four SHALL read whichever durable artifact the selected mechanism's form provides.
**The record selected the third form below** — a per-invocation override with no configuration file of its
own — so that is the form this change implements:

- **A configuration file** (directly selected) — the **configuration-present** check reads the managed
  block in that file, and the endpoint and credential checks read the same file.
- **Wiring that names a configuration file** — the configuration-present check SHALL be satisfied only
  when **both** hold: the wiring points at the expected repository-scoped path, and that file contains the
  managed block. Wiring aimed elsewhere and a correct file that nothing points at each produce zero rows
  just as surely. Endpoint and credential are then read from that same file.
- **No configuration file of its own** — the configuration-present check reads the repository-scoped ptp
  telemetry-consent record, and the endpoint and credential checks read the wiring that record authorizes
  `setup` to construct, resolving the endpoint it would carry and the credential source it would name.

The count of four checks, the read-only posture, the redaction rule, and every honesty constraint below
are unchanged across all three forms.

The credential check SHALL be reported as a match verdict **without printing either value**, mirroring
the credential verdict `status` already reports for the Claude-side environment. The preflight SHALL NOT
invoke Codex and SHALL NOT write any file.

A port mismatch and a credential mismatch SHALL each be reported explicitly, because a stale endpoint left
behind by a later `telemetry.port` change, or a credential the receiver will reject, each cause Codex
spans to stop arriving with no error anywhere else.

What the preflight asserts SHALL be scoped honestly, since all four checks read `PATH` and a file and
none observes an actual batch: a fully-matching result SHALL be reported as **configured; delivery not
verified**, never as a claim that Codex is emitting or that the receiver is accepting. It SHALL NOT be
described as detecting credential-*rejected batches* — it detects a configured value that will be
rejected, which is a different and weaker statement.

An absent CLI SHALL be reported as absent with the remaining checks marked not applicable, without
erroring.

#### Scenario: A port mismatch is reported rather than silent

- **WHEN** the configured endpoint points at a port other than the resolved `telemetry.port`
- **THEN** `/ptp:telemetry status` reports the mismatch explicitly

#### Scenario: A credential mismatch is reported without printing the credential

- **WHEN** the configured `x-ptp-store-token` is absent or does not match
  `<telemetry.root>/.ptp-telemetry-credential`
- **THEN** `/ptp:telemetry status` reports the mismatch as the reason Codex rows will be absent, and
  prints neither the configured value nor the store's

#### Scenario: A fully-matching preflight does not claim delivery

- **WHEN** all four checks pass
- **THEN** the verdict is reported as configured with delivery unverified

#### Scenario: The preflight never runs Codex

- **WHEN** `/ptp:telemetry status` runs
- **THEN** no `codex` process is started and no file is written, regardless of what the preflight finds

#### Scenario: An absent CLI is reported as absent

- **WHEN** `codex` is not on `PATH`
- **THEN** the preflight reports its absence and the remaining checks as not applicable, without erroring
