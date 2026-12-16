# telemetry Specification

## ADDED Requirements

### Requirement: Codex telemetry's configuration scope and invocation attribution are settled by a recorded decision

Codex telemetry's configuration target and invocation-attribution mechanism SHALL be settled by a durable, version-pinned decision record before any Codex telemetry implementation is undertaken.

The record SHALL be stored at the single canonical path
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`, so that a successor change can cite
one location rather than search for it. It travels with its change folder, so once that change is
archived the same file SHALL be read from the archived folder
(`openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md`); a consumer
SHALL resolve the active path first and the archived path second, and SHALL treat the record as absent
only when **neither** exists. It SHALL cover the configuration target that a ptp-launched `codex exec`
reads and the mechanism by which its telemetry is attributed to a specific ptp run, and SHALL NOT be
assumed from documentation.

The record SHALL pin the **tested Codex CLI version** and the date alongside every answer, so that a
later re-evaluation is a re-test rather than a re-derivation, and SHALL record each answer either as an
observation naming the command that produced it or as an explicit *not determined*, with the reason. An
answer with no observation behind it SHALL NOT be recorded as a finding.

The record SHALL answer all of the following:

- Whether a **repository-scoped** Codex configuration can be supplied for a ptp-launched `codex exec`
  invocation, the installed CLI's observed configuration precedence order, which candidate mechanisms
  exist on the tested version, and the cost of each — an environment variable, an argument on the
  invocation, or neither.
- Whether any viable mechanism is scoped to **ptp-launched invocations specifically**, i.e. whether a
  developer's own `codex exec` in the same repository would read the same configuration.
- Whether a **per-invocation correlation value** can be carried by that invocation's Codex telemetry and
  observed on the receiving side. The value SHALL be the run ledger's **existing `run_id`**; a mechanism
  requiring a new field on the ledger record SHALL be recorded as a **no-go for that mechanism** rather
  than as a proposed field, because the ledger record's fields are fixed by the baseline. Where the run
  ledger is not yet implemented, the transport half SHALL be observed with a stand-in value, and the two
  halves that cannot be observed — that the shelling-out session can mint the value before the shell-out
  and inject it into the constructed invocation — SHALL be recorded as **read from that sibling's record
  definition, not observed**, and labelled as such. This labelled third form is permitted **only** for
  those two sub-claims and SHALL NOT be used for any of the seven questions' answers.
- Whether that correlation value is **re-resolvable from the raw record the baseline persists**, which
  the record SHALL treat as a question distinct from — and decisive over — its arrival on the wire,
  exactly as it does for the origin discriminator. The baseline's `export` re-resolves attribution from
  the persisted record and the baseline's raw-record field set is closed, so the record SHALL state
  either that the value can be resolved into the record's **existing** `run_id` field at ingest and
  re-resolved the same way, or that re-resolution would require a **new** raw-record field — which SHALL
  be recorded as a **no-go for that mechanism** and escalated as a baseline change requiring separate
  authorization, never authored here.
- The **record-level origin discriminator**: a concrete attribute key and value — a resource, scope,
  span, or log attribute, either emitted by Codex itself or **set by ptp through the selected
  configuration mechanism** — that separates a Codex-originated record from a Claude-originated one **on
  the record itself**. The record SHALL state the key, the value, where it sits, and its provenance. It
  SHALL be established by a **paired comparison against a real Claude-originated record** — one captured
  at the same listener the Codex records were captured at, or, where the baseline receiver has already
  shipped, one read from its persisted store — and SHALL NOT be established by presence on Codex records
  alone. The persisted-store source SHALL be admissible **only** where the candidate's exact key and value
  are known to survive into that persisted shape; otherwise the two sides of the comparison are not like
  for like, and the candidate's absence from a persisted Claude record would evidence that the baseline
  dropped the attribute rather than that Claude never carried it. It qualifies only when it is present
  with a
  stable value on **every** Codex-originated record captured, absent or provably different in value on
  **every** Claude-originated record compared against — a comparison set that SHALL include at least one
  Claude record of the **same OTLP signal** and at the **same structural level** as the Codex candidate,
  a span attribute's absence from a Claude log being no evidence about Claude spans; where no
  structurally comparable Claude record can be produced, separability SHALL be recorded as *not
  determined* — and carried in the record's own payload rather
  than only in the invocation's configuration, environment, or command line. This is required because the
  baseline receiver is **shared**: Claude-originated and Codex-originated records reach one endpoint, one
  store, one raw file, and one `spans.csv`, so the baseline's attribution logic and the successor
  change's routing need a separator the persisted record carries. The mechanism's **invocation-level**
  scoping SHALL NOT be recorded as satisfying this, and the record SHALL keep the two apart: scoping
  establishes that a process was launched by ptp, which is a property of how the process was configured
  and puts nothing on a record.
- Whether that discriminator is **recoverable from the raw record the baseline already persists** — so
  that a later re-derivation can route records without reading the stored `cli` value, which would be
  circular. If it is not recoverable, the record SHALL state that persisting it is a **change to the
  baseline raw record requiring separate authorization**, and SHALL NOT author that change here.
- Whether the installed Codex **transmits a configured custom OTLP header**, so that the store's
  per-repository ingestion credential reaches the receiver. The record SHALL state plainly that a
  negative answer means every batch is rejected before anything is written, which is a go/no-go fact
  rather than a degraded column.
- Whether the emitted **OTLP encoding** is the one the baseline receiver parses. Where the baseline's
  encoding decision is not yet recorded, the observation SHALL be recorded against both candidate
  encodings rather than guessing which will ship.
- Whether Codex LLM telemetry supplies `input_tokens`, `output_tokens`, and `cost_usd`, and from which
  field paths.
- The observed span names classified as LLM, tool, or other, with the sources of `tool_name`,
  `tool_class`, and `model`.

The record SHALL select **exactly one** outcome, and the permitted outcomes SHALL be exactly two, with
no third and no partial hybrid:

1. A **repository-scoped mechanism** — selected only when a per-invocation mechanism exists, the custom
   header is transmitted, the encoding criterion below is met, **a record-level origin discriminator has
   been identified and its concrete key and value recorded**, and foreign same-repository
   Codex traffic is excluded either by that mechanism's scoping or by the correlation value. The
   record-level discriminator SHALL be a criterion in its own right and SHALL NOT be satisfied by the
   mechanism's invocation-level scoping, because the two answer different questions: scoping excludes a
   **foreign Codex** session, while the discriminator is what lets the **shared** receiver tell a Codex
   record from a **Claude** record once both flow through one endpoint into one store. Selecting this
   outcome without one would leave the successor change with no separator to route on and no recorded
   fact to derive one from — the successor SHALL NOT be left to invent it. The
   scoping route SHALL be established by a **paired capture with a negative control** — one invocation
   with the mechanism applied and one otherwise-identical invocation without it, from the same
   repository — because observing the configuration on the invocation that was configured proves only
   that it works, never that an unconfigured session lacks it. The correlation route SHALL count **only**
   where the value both resolves into the record's existing `run_id` field and stays re-resolvable from
   the persisted raw record without any new ledger or raw-record field; a value merely observed on the
   wire SHALL NOT satisfy this criterion.

   Where more than one candidate mechanism is viable, **every** criterion SHALL be satisfied by one and
   the same named mechanism, and the record SHALL name it as the configuration target the successor
   change is written against. Evidence pooled across different candidates — scoping demonstrated on one,
   header transmission on another — SHALL NOT satisfy the criteria, because it describes a mechanism
   that does not exist. Outcome 2 SHALL be selected only when **no** viable candidate satisfies the
   complete set.

   The **encoding criterion** SHALL be evaluated against the state the baseline's own encoding decision
   is actually in, because that decision is itself the outcome of a sibling spike that may not have run
   yet, and an unrun sibling spike SHALL NOT be read as evidence against Codex:

   - Baseline encoding **already recorded** — the criterion is met when the observed encoding matches it.
   - Baseline encoding **not yet recorded** — the criterion is met when the observed encoding matches **at
     least one** of the candidate encodings the baseline may select. The record SHALL then state which
     candidate(s) it matches and SHALL carry the residual as a **blocking prerequisite** on this
     outcome, in the same form as the origin-discriminator prerequisite below.
   - The observed encoding matches **neither** candidate — the criterion fails.

   Each escalation the record carries SHALL be labelled either an **advisory consequence** (the
   successor proceeds and notes it) or a **blocking prerequisite** (the successor SHALL stop and report
   before implementing the dependent part). The record SHALL state that obligation imperatively rather
   than descriptively, so a successor task that files escalations as out-of-scope notes cannot silently
   downgrade a prerequisite to a note.

   A blocking prerequisite SHALL NOT be a deferred second outcome selection. The outcome this record
   selects answers the **configuration-scope** question and SHALL remain the one binding answer; a
   prerequisite is a condition the successor change SHALL verify before implementing the dependent part
   and SHALL **stop and report** on when unmet, re-opening the question through an authorized change
   rather than silently re-selecting the other outcome. Recording an outcome as conditional on a future
   sibling decision SHALL NOT be permitted — that is the question-conditioned shape this change exists
   to replace.
2. **Coarse attribution** — no Codex OTel configuration write of any kind, Codex time remaining the run
   ledger's wall time.

An **indeterminate** selection criterion SHALL NOT be treated as a met one. Because each criterion is
phrased as positive evidence ("selected only when … is demonstrated"), a criterion recorded as *not
determined* is **not met**, and outcome 2 SHALL be selected — with the record naming which criterion was
indeterminate and why, so that a later re-run knows exactly what to re-test. This SHALL NOT be conflated
with the unavailable-CLI state, which selects **no** outcome: an indeterminate criterion is an answer
about Codex obtained from a run that happened, whereas an absent CLI is no run at all.

The **origin discriminator's recoverability** SHALL NOT be a selection criterion, and the record SHALL
state that explicitly rather than leaving its absence from the list to inference. Recoverability is a
property of the baseline's persistence rather than of Codex's configuration scope — the question this
decision exists to settle — and a shortfall there is repairable by a separately authorized baseline
change, whereas a missing configuration mechanism is not.

The discriminator's **existence and separability**, by contrast, SHALL be a selection criterion, and the
record SHALL state that distinction explicitly with its reason: no authorized baseline change can persist
a discriminator that does not exist, so unlike recoverability this shortfall is not repairable
downstream.

The discriminator's two failure states SHALL be recorded **separately**, because only one of them a
baseline change can repair — persistence cannot recover an attribute that was never emitted:

- **Established and separable, but not recoverable from the persisted raw record** — a **blocking
  prerequisite** on outcome 1. The successor change SHALL NOT implement the routing that depends on it
  until the separately authorized baseline raw-record change exists, and the record SHALL carry that as a
  prerequisite in its consequences section rather than as an advisory note.
- **No record-level discriminator at all** — none emitted by Codex, none settable through the selected
  mechanism, or one that exists but fails the paired comparison against a real Claude-originated record.
  No attribute exists for any baseline change to persist, so this SHALL NOT be recorded as a
  baseline-change prerequisite. The record SHALL state which of those states holds, with the evidence,
  and **outcome 2 SHALL be selected**: the record-level-discriminator criterion is unmet, and this
  failure folds into outcome 2 rather than opening a third outcome. Outcome 1 SHALL NOT remain selectable
  on the mechanism's invocation-level scoping alone, because that scoping excludes a foreign Codex
  session and does not separate a Codex record from a Claude record in the store both land in — leaving
  that separation to be devised by the successor change is precisely what this criterion forbids. Routing
  by the **absence** of a match SHALL NOT be recorded as an alternative, and a best-available separator
  the spike did not verify against a real Claude-originated record SHALL NOT be recorded as satisfying
  the criterion.

Shipping a **user-global** Codex configuration as the design of record SHALL NOT be a permitted outcome,
because a single user-global file holds one endpoint and one credential while stores, ports, and
ingestion credentials are per repository — so a second repository's setup redirects the first, and the
displaced repository's spans are **accepted** by the receiving store on that store's own credential and
either land in its unattributed bucket or are attributed to one of its runs.

A shortfall in the token/cost fields or in the span-name mapping SHALL be recorded as a **scoped
consequence** of outcome 1 — a schema question routed through a separately authorized change — and SHALL
NOT be treated as a reason to reject a repository-scoped mechanism that was otherwise demonstrated.

When the Codex CLI is **unavailable** in the evaluating environment, the record SHALL state that and
SHALL select **no** outcome. Defaulting to coarse attribution in that case SHALL NOT be permitted,
because the absence of the tool is not evidence about the tool.

Where the selected mechanism requires relaxing the invariant that no telemetry flag, environment
variable, or argument is added to any `codex exec` invocation, the record SHALL name that invariant,
state exactly what is added, give the arguments for and against relaxing it, and record the decision
taken, so that the successor change inherits a decided trade rather than a silent exception.

Producing this record SHALL change no runtime behavior: no durable configuration file SHALL be written,
no `codex exec` call site SHALL be modified, and no telemetry feature surface — configuration block,
attribution join, span mapping, status preflight, or user documentation — SHALL ship from it. The
**scratch** Codex configuration the experiments point Codex at is the sole permitted **configuration**
write — incidental agent session state written by an experiment's own process outside the enumerated
watch set is not one — SHALL live
only inside a throwaway scratch directory outside the repository tree, SHALL NOT be
`~/.codex/config.toml` or any ptp configuration file, and SHALL be discarded with that directory.

#### Scenario: The decision is recorded from observation rather than assumed from documentation

- **WHEN** the configuration-scope question is evaluated
- **THEN** each answer names the command that produced it or is recorded as explicitly not determined
  with a reason, and the tested Codex CLI version is pinned alongside them

#### Scenario: Exactly one outcome is selected

- **WHEN** the evaluation completes with the Codex CLI available
- **THEN** either a repository-scoped mechanism or coarse ledger-wall-time-only attribution is selected,
  with the criteria that selected it recorded, and no third or hybrid outcome is permitted

#### Scenario: An undecided baseline encoding does not by itself force coarse attribution

- **WHEN** the baseline's own encoding decision has not yet been recorded, and the observed Codex
  encoding matches at least one of the candidate encodings the baseline may select
- **THEN** the encoding criterion is met, the matching candidate(s) are recorded, and the residual
  re-check against the baseline's eventual branch is carried as a named **blocking prerequisite** on
  outcome 1 for the successor change — rather than the unrun sibling spike being counted as an encoding
  failure

#### Scenario: A user-global configuration is never a permitted outcome

- **WHEN** no repository-scoped mechanism is found
- **THEN** coarse attribution is selected, rather than shipping a user-global configuration whose spans
  are accepted into another repository's store on that store's own credential

#### Scenario: An unavailable CLI selects nothing

- **WHEN** the Codex CLI is not installed in the evaluating environment
- **THEN** the record states the blocked state with its environment detail and selects no outcome,
  rather than defaulting to coarse attribution

#### Scenario: A mechanism needing a new ledger field is a no-go, not a schema proposal

- **WHEN** carrying the per-invocation correlation value would require a field the run ledger's record,
  or the raw record the baseline persists, does not already have
- **THEN** that mechanism is recorded as a no-go, and no ledger field or raw-record field is proposed or
  added

#### Scenario: A non-recoverable origin discriminator is escalated rather than persisted

- **WHEN** the record-level origin discriminator is established and separable on the wire but is not
  recoverable from the raw record the baseline already persists
- **THEN** the record states that persisting it is a change to the baseline raw record requiring
  separate authorization, rather than adding it, and carries it as a blocking prerequisite on outcome 1
  that the successor change may not implement the dependent routing without

#### Scenario: A discriminator present on Codex records is checked against a real Claude record

- **WHEN** a candidate attribute is observed on every Codex-originated record captured
- **THEN** it is recorded as a record-level discriminator only after a paired comparison against a real
  Claude-originated record — captured at the same listener, or read from the baseline's persisted store
  where that has shipped **and** the candidate is known to survive into that persisted shape — shows it
  absent or provably different there — presence on Codex records alone
  not being separability, since the receiver both record kinds reach is one shared endpoint and store

#### Scenario: Invocation scoping alone does not select the repository-scoped outcome

- **WHEN** the configuration mechanism is demonstrated scoped to ptp-launched invocations specifically,
  but no record-level discriminator is emitted by Codex or settable through that mechanism
- **THEN** outcome 2 is selected, the record states which of those states holds and that no baseline
  change can repair it — rather than selecting outcome 1 on the configuration path alone and leaving the
  successor change to devise a Codex-versus-Claude separator the record never established

#### Scenario: An indeterminate selection criterion selects coarse attribution, not outcome 1

- **WHEN** the Codex CLI was available and the run happened, but a selection criterion is recorded as
  not determined rather than demonstrated
- **THEN** that criterion counts as not met, coarse attribution is selected, and the record names which
  criterion was indeterminate and why — distinctly from the unavailable-CLI state, which selects no
  outcome at all

#### Scenario: A column shortfall does not veto a proven configuration mechanism

- **WHEN** a repository-scoped mechanism, header transmission, encoding compatibility, a record-level
  origin discriminator that passed the paired comparison against a real Claude-originated record, and
  exclusion of foreign same-repository Codex traffic are all demonstrated by one and the same mechanism,
  but Codex LLM telemetry does not supply the token or cost fields
- **THEN** the repository-scoped outcome is still selected, with the column gap recorded as a scoped
  consequence to be routed through a separately authorized change

#### Scenario: The evaluation leaves the user's Codex configuration untouched

- **WHEN** the experiments are run
- **THEN** they use a scratch configuration only; every path in an enumerated watch set of Codex and ptp
  configuration paths — recorded with a before-state and compared per path, since an unbounded
  "anywhere on the machine" claim is not checkable — is unchanged, each existing one byte-identical and
  each absent one still absent; and no `codex exec` call site is modified
