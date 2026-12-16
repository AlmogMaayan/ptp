# Tasks — 0032_05_codex-telemetry-scope-spike

**Goal:** Answer, from observed behavior, whether a ptp-launched `codex exec` can read a
repository-scoped configuration and carry a per-invocation identity — and record one binding decision.

**Architecture:** A throwaway loopback capture listener, seven experiments against a scratch Codex
configuration, and one decision record at
`openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`.

**Tech stack:** The installed Codex CLI, a small scratch HTTP listener (not committed), Markdown.

## Global constraints

- **Depends on `0032_01_agent-telemetry-tracking`** (the run ledger, its `cli=codex` shell-out windows,
  and its fixed record fields including `run_id`) **and on `0032_02_otel-sink-and-csv`** (the receiver,
  the per-repository store/port/credential guarantees, the persisted raw-record shape, and the OTLP
  encoding its own spike selected). Read them; redefine nothing in them.
- **Ships no feature code.** No `[otel]` block, no join, no mapping-table extension, no `status`
  preflight, no README change. Those are `0032_06_codex-telemetry`.
- **Writes no durable configuration anywhere**, and never touches `~/.codex/config.toml`. The one
  permitted write is the throwaway **scratch** Codex configuration the experiments point Codex at, which
  lives only in the scratch directory outside the repository tree and is discarded with it.
- **Changes no `codex exec` call site.** `skills/ptp-codex-mode/SKILL.md` and
  `skills/ptp-run-at-model/SKILL.md` stay textually unchanged.
- **Extends no schema.** A mechanism that would need a new field in the baseline raw record or the
  ledger record is recorded as a no-go for that mechanism.
- Record observations, never expectations. Every answer is either a capture with the command that
  produced it, or an explicit "not determined, because …".

---

## 1. Set up an isolated experiment environment

- [x] 1.1 Record the installed Codex CLI's version string as reported by the binary, plus host OS. If
  the CLI is absent, still record task 1.2's before-state — section 7's isolation verification is
  unconditional and cannot compare against a before-state that was never taken — then skip the remaining
  setup and go to task 6.4 (the blocked-state record), and on from there through the applicable
  section 7 verifications; do not select an outcome. Mark every
  skipped experiment task (2.1 through 5.4) **not applicable — Codex CLI absent** rather than leaving it
  silently unchecked, so the blocked state is legible in this file and not mistaken for unfinished work.
- [x] 1.2 Record the before-state for the isolation check in 7.1 over an **enumerated watch set**, not
  over "the machine" — an unbounded claim is not checkable. The set is the Codex and ptp configuration
  paths this spike could plausibly touch: `~/.codex/config.toml`, anything else directly under
  `~/.codex/`, the user ptp config `~/.claude/ptp/config.json`, and the project ptp config
  `<repo>/.claude/ptp/config.json`. For each, record existence and, where it exists, a hash. Write the
  enumerated list into the record so 7.1 compares a named set rather than an intention.
- [x] 1.3 Read `0032_02_otel-sink-and-csv`'s change folder for the OTLP encoding its spike selected and
  for the raw-record field set it persists — noting that the field set is **closed** (the 26 projected
  fields plus exactly two enumerated extras), which is what makes tasks 3.3 and 4.1 go/no-go questions
  rather than schema wishes. If the encoding decision is not yet recorded, note that and plan Q5
  (task 4.3) against both candidate encodings, and apply task 6.2's encoding criterion for that state.
- [x] 1.4 Read `0032_01_agent-telemetry-tracking`'s ledger record definition and confirm `run_id` is an
  existing field, so Q2 (tasks 3.1–3.3) tests carrying an existing value rather than inventing one.
- [x] 1.5 Stand up the throwaway capture listener in a scratch directory outside the repository tree:
  accepts `POST /v1/traces` and `POST /v1/logs`, answers `200` to everything, and records per request
  the method, path, **all** headers, `Content-Type`, and the raw body bytes. Bind a scratch port
  distinct from any resolved `telemetry.port`.
- [x] 1.6 **Verify:** the listener captures a hand-crafted `POST /v1/traces` with a custom header, and
  the recorded capture shows that header — so a later negative result is a fact about Codex, not about
  the harness.
- [x] 1.7 Fix the **capture-completion protocol** every later experiment follows, since most of this
  spike's answers may come back negative and a negative is evidence only when "nothing more was coming"
  was established: reset the capture directory before each run; record the `codex exec` exit status and
  treat a failed or interrupted run as *not determined*, never as a negative; wait for the exporter by
  an observed final export, by process exit, or otherwise by a **fixed grace period recorded as a
  number** so a re-run reproduces the window; and classify every negative as either **zero requests
  captured** or **requests captured with the field/header/attribute absent** — only the second being
  evidence about that field. Record the protocol once and cite it from each experiment's answer. The
  protocol binds the **Claude-originated comparison run of task 4.1a** exactly as it binds the Codex
  runs, with that process's exit status read in place of `codex exec`'s: a Claude run that produced zero
  captured requests is *not determined*, never "no Claude record exists".

## 2. Q1 — can a repository-scoped configuration be supplied per invocation?

- [x] 2.1 Record the installed CLI's own documented configuration surface and precedence order from the
  binary itself (its help output and any config subcommand), not from memory of the product docs.
- [x] 2.2 Enumerate the candidate mechanisms present on this version — a configuration-home environment
  variable, a `-c` / `--config` key override, a named profile, any other — and record which exist and
  which do not.
- [x] 2.3 For each candidate that exists, point it at a **scratch** configuration whose exporter targets
  the capture listener, run a trivial `codex exec`, and confirm from the capture that the *scratch*
  endpoint was used. A mechanism that silently loses to the user-global file is recorded as
  non-viable with that evidence.
- [x] 2.4 Establish the precedence order by **conflict**, not by testing each mechanism alone — one
  mechanism reaching the listener proves it is read, never that it wins. For every ordered pair of
  mechanisms that both exist, set each layer to a **distinguishable sentinel** (a different scratch
  endpoint path, or the same endpoint with a different sentinel attribute value), run one `codex exec`,
  and derive the order solely from **which sentinel arrived**. Record the resulting order, each pair's
  command, and — for any layer that cannot be set without writing `~/.codex/config.toml` — an explicit
  *not determined, because setting it would violate the isolation invariant*, never an inferred order.
  Then record, for each viable mechanism, its cost: an environment variable, an argument on the
  invocation, or neither.
- [x] 2.5 Establish whether any viable mechanism is scoped to **ptp-launched invocations specifically**
  by **paired capture with a negative control**, not by inspection — seeing the marker on the invocation
  that was configured proves only that the configuration works, never that an unconfigured one lacks it.
  From the same repository and working directory, run two otherwise-identical trivial `codex exec`
  invocations: one **with** the candidate mechanism applied as ptp would apply it, and one **without**
  it, standing in for a developer's own session. Record both captures. The mechanism is scoped to
  ptp-launched invocations only when the configured invocation reaches the scratch endpoint and the
  control invocation demonstrably does **not** — an absent capture from the control counting only when
  task 1.6 has already shown the listener records what it does receive. This is what decides whether
  Q2's correlation value is required or merely useful, so an untested claim here is recorded as *not
  determined*, never as scoped.
- [x] 2.6 **Verify:** every recorded Q1 answer names the command that produced it; no answer is inferred
  from documentation alone; `~/.codex/config.toml` was not written at any point.

## 3. Q2 and Q4 — invocation identity and header transmission, from one capture

*Q4 is task 3.4; Q2 is tasks 3.1–3.3.*

**Run this section per viable Q1 mechanism, and name the mechanism in every answer.** Task 2 may find
more than one. Evidence from different candidates does not compose: a scoping result from one and a
header result from another describes a mechanism that does not exist. Where more than one candidate is
viable, evaluate them in the cheapest-first order task 2.4 recorded and stop at the first that satisfies
**every** outcome-1 criterion; record which candidates were tried and why the chosen one was chosen.

**The per-candidate pass spans sections 3 and 4, not section 3 alone.** Two outcome-1 criteria are only
settled in section 4 — the record-level origin discriminator (tasks 4.1, 4.1a, 4.1b) and the encoding
(task 4.3) — so a candidate is carried through **both** sections before it is accepted or discarded, and
the stop-at-the-first decision is taken only after task 4.1a has passed or failed for that candidate.
Accepting a candidate at the end of section 3 would accept it on scoping, correlation, and header
evidence alone, which is precisely the invocation-level-only selection task 6.2 forbids.

- [x] 3.1 Attempt to carry a per-invocation correlation value — a stand-in for the ledger run's
  **existing `run_id`** — through the mechanism Q1 found, as a resource attribute, a scope attribute,
  or a header. Record whether it arrives at the listener and exactly where. A stand-in is used
  deliberately and its adequacy is recorded with it: `0032_01_agent-telemetry-tracking` is a sibling
  slice that may not be implemented yet, so no real ledger exists to mint from, and `run_id` is an
  opaque string whose transport cannot depend on its provenance. Record the two things the stand-in
  therefore does **not** establish — that the shelling-out session can mint the value *before* the
  shell-out, and that it can inject it into the constructed invocation — as read from that sibling's
  record definition (task 1.4) rather than observed, and say so.
- [x] 3.2 Record whether carrying it would require a **new field on the ledger record**. If it would,
  record that mechanism as a no-go rather than proposing the field: the baseline fixes those fields and
  this epic may not extend them.
- [x] 3.3 Apply the **same wire-versus-persisted distinction Q3 applies** (task 4.1) to the correlation
  value, because `0032_02_otel-sink-and-csv`'s `export` **re-resolves** attribution later from the
  persisted raw record — so a record that was unattributed at ingest can only be re-joined if the
  correlation value survives into that record. Compare where the value arrived (task 3.1) against that
  sibling's raw-record field set, which is **closed**: the 26 projected fields plus exactly two
  enumerated extras. Record which of these holds:
  (a) the receiver can read the value from the incoming payload and resolve it into the record's
  **existing** `run_id` field at ingest, and `export` can re-resolve it the same way from the persisted
  record — viable;
  (b) re-resolution would require persisting the value in a **new** raw-record field — a change to the
  baseline raw record, therefore a **no-go for that mechanism**, escalated and never authored here.
- [x] 3.4 Configure a custom OTLP header in the scratch configuration — the shape
  `0032_02_otel-sink-and-csv`'s `x-ptp-store-token` would take — and record from the capture whether it
  arrived, including its exact name casing.
- [x] 3.5 Record the consequence plainly: if the header does not arrive, every batch would be rejected
  by that sibling's receiver before anything is written, which is a go/no-go fact and not a degraded
  column.
- [x] 3.6 **Verify:** the correlation and header answers each cite a specific captured request; the
  correlation answer states both where the value arrived on the wire and whether it is re-resolvable
  from the persisted raw record; no credential value or captured prompt content is written into any
  artifact.

## 4. Q3 and Q5 — the record-level origin discriminator, its durability, and encoding

**Q3 is a question about what a *record* carries, not about how a process was launched.**
`0032_02_otel-sink-and-csv`'s receiver is **shared** — the same endpoint, store, raw file, and
`spans.csv` accept Claude-originated and Codex-originated records alike — so its attribution logic and
`0032_06_codex-telemetry`'s Shape R routing need something *on the record itself* that separates the two.
Q1's scoping is **invocation-level** evidence: it proves this Codex process was launched by ptp in this
repository rather than by a developer, and it puts nothing on the record a shared receiver can read.
Proving one has never proved the other, and this section is where the record-level question is settled.

- [x] 4.1 From a captured body, identify the positive attribute that identifies the emitter as Codex —
  its name, its value, and where it sits (resource attribute, scope attribute, span/log attribute) — and
  record whether it is present on **every** record of a trace group or only some. Then compare it against
  the field set `0032_02_otel-sink-and-csv` persists in its raw record and record whether `export` could
  re-derive routing from what is already persisted, without reading the stored `cli` value.
- [x] 4.1a Establish **separability against a real Claude-originated record**, not merely presence, by a
  **paired comparison** — a candidate that is present on Codex records proves nothing about whether a
  Claude record carries it too, and a shared receiver has to tell the two apart. Obtain a
  Claude-originated OTLP record by one of exactly two admissible sources, and record which was used:
  **(a)** launch a **separate, freshly started** Claude Code process whose environment carries
  `CLAUDE_CODE_ENABLE_TELEMETRY=1` plus the `OTEL_*` endpoint and protocol variables pointed at this
  spike's capture listener — the same env-var route `0032_02_otel-sink-and-csv`'s own task 1.2 spike uses
  — set **through environment variables only**, with no `settings.json` or `settings.local.json` written
  and `/ptp:telemetry setup` not run, the no-durable-write constraint binding this experiment exactly as
  it binds the Codex ones; the currently-running session cannot serve, since its exporter environment was
  fixed at its own start. The invocation SHALL be **non-interactive and self-terminating** — a headless
  run (`claude -p` with a trivial prompt) that provokes at least one model response, so the process
  completes and its exporter flushes; a bare interactive launch is not a workload and would manufacture an
  avoidable *not determined*. Run it from a shell whose environment has the **nested-session markers**
  Claude Code exports to its children (`CLAUDECODE`, `CLAUDE_CODE_ENTRYPOINT`) removed, since a spike
  driven from inside a Claude Code session inherits them and a nested launch may refuse; record the exact
  invocation and the sanitized variables. A failure to start or authenticate is recorded **separately**
  from a comparison result — it is a harness state, so it yields *not determined* under task 1.7 and must
  never be read as "Claude emits no such attribute". Or
  **(b)**, where `0032_02_otel-sink-and-csv` has shipped, read a real persisted
  Claude raw record from a store — admissible **only** where the candidate discriminator's exact key and
  value are known to survive into that persisted shape, as read from the raw-record field set collected
  in tasks 1.3 and 4.1 (task 4.2 records the resulting escalation, it does not gate this). Otherwise
  route (b) is invalid and
  route (a) is required, because absence of the candidate from a persisted Claude record would then be
  evidence that the baseline dropped the attribute rather than that Claude never carried it, and because
  the Codex side of the comparison was captured on the wire — the two sides must be like for like.
  Route (a) follows task 1.7's capture-completion protocol, so a run that
  captured nothing is *not determined* rather than a negative. The candidate qualifies as a
  **record-level discriminator** only when it is (i) present with a **stable** value on **every**
  Codex-originated record captured, (ii) **absent, or present with a provably different value**, on
  **every** Claude-originated record compared against — where the comparison set includes at least one
  Claude record of the **same OTLP signal** (trace vs log) and at the **same structural level** (resource,
  scope, or span/log attribute) as the Codex candidate, since a span attribute's absence from a Claude
  *log* proves nothing about Claude *spans*; where no structurally comparable Claude record can be
  produced, separability is *not determined* — and (iii) carried in the record's own payload
  rather than only in the invocation's configuration, environment, or command line. Where no
  Claude-originated record can be obtained at all, record the criterion as *not determined, because no
  Claude-originated record was available for comparison* — which task 6.2a then treats as **not met**.
  Never infer separability from the fact that the attribute names Codex.
- [x] 4.1b Where task 4.1 found **no** Codex-emitted attribute, or the one it found fails 4.1a, test
  whether the **selected Q1 mechanism can itself set one** — a ptp-authored OTLP resource attribute (or
  an equivalent reserved attribute key) written into the scratch configuration the mechanism points Codex
  at, so that the configuration path *becomes* record-level evidence instead of merely invocation-level
  evidence. Run it through the same viable Q1 mechanism section 3 is evaluating, name that mechanism in
  the answer, capture the result, and put the candidate through 4.1a unchanged. Record the concrete key
  and value, so `0032_06_codex-telemetry` implements a recorded mechanism rather than inventing one. If
  the mechanism offers no way to set a record-level attribute, record that as an observation with the
  command that established it — it is a real possible result, and task 6.2's criterion handles it.
- [x] 4.2 Whichever discriminator 4.1 or 4.1b established, if it is not recoverable from the persisted
  raw record, record that persisting it is a **change to the baseline raw record** requiring separate
  authorization — escalated, never authored here. Recoverability stays a **blocking prerequisite** and
  not a selection criterion (task 6.2b); what task 6.2 makes a selection criterion is the discriminator's
  **existence and separability** per 4.1a, because that is a fact about Codex and the selected mechanism
  rather than about the baseline's persistence, and no authorized baseline change can repair it.
- [x] 4.3 Record the observed OTLP encoding from the capture's `Content-Type` and body framing, and
  whether it matches the encoding `0032_02_otel-sink-and-csv` selected. Where that decision was not yet
  recorded (task 1.3), record the observation against both candidates.
- [x] 4.4 **Verify:** the discriminator answer keeps **three** questions apart rather than collapsing
  them — "observed on the wire", "separable from a real Claude-originated record obtained by one of task
  4.1a's two admissible sources" (4.1a), and "persisted by the baseline" (4.2) — since they have different
  consequences: the second is an outcome-1 selection criterion and decides whether fine-grained routing is
  viable at all; the third is a blocking prerequisite and decides whether an established discriminator
  survives into the persisted input `export` re-resolves from. Confirm the answer names the concrete discriminator key and value, states
  whether it is Codex-emitted or ptp-set through the named Q1 mechanism, and cites the **paired-comparison
  evidence** that established separability — the same-listener Claude capture (route (a)) or the
  admissible persisted Claude record (route (b)), named as whichever was used.

## 5. Q6 and Q7 — LLM columns and span-name mapping

- [x] 5.1 Define the representative run before running it, or an absence is unreadable: use a prompt that
  **demonstrably exercises both paths** — at least one model response and at least one tool call the
  read-only sandbox permits (a file read is enough) — and record the prompt's shape and the sandbox mode
  used. Then, from that run's captured trace and log bodies, record whether `input_tokens`,
  `output_tokens`, and `cost_usd` are obtainable and from which field paths, or record their absence.
- [x] 5.1a Distinguish the two absences explicitly, since they have opposite consequences: **absent
  because Codex does not emit the field** (a real answer) versus **absent because the run never exercised
  the path** (not determined). Where a path could not be elicited at all, record the answer for that path
  as *not determined, because the path was not exercised* — never as an absence.
- [x] 5.2 Catalogue the span names observed, classifying each as LLM, tool, or other, and record the
  sources of `tool_name`, `tool_class`, and `model`. State the **observable ground truth** each
  classification rests on — the emitting operation that was deliberately provoked in 5.1, or a span
  attribute naming the model or the tool — so the catalogue is checkable rather than a reading of the
  names. A span name whose classification rests on the name alone is recorded as `other` with that noted.
- [x] 5.3 Record that a Q6 or Q7 shortfall is a **scoped consequence** of the fine-grained outcome — a
  schema question for `0032_06_codex-telemetry` to route through an authorized change — and explicitly
  **not** a reason to abandon repository scoping if Q1–Q5 succeeded.
- [x] 5.4 **Verify:** the catalogue records span **names** and attribute **names** only, with no captured
  prompt content.

## 6. Write the decision record

- [x] 6.1 Write `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` with the header
  (date, Codex CLI version, host OS, the sibling encoding decision it was evaluated against) and one
  section per question: the question, the command(s) run, the observation, the conclusion.
- [x] 6.2 Select **exactly one** outcome. *Repository-scoped mechanism* when Q1 yields a per-invocation
  mechanism, Q4 confirms the header arrives, Q5 meets the encoding criterion, and foreign
  same-repository Codex traffic is excluded by Q1's scoping (task 2.5's paired capture, not an
  inspection) or by Q2's correlation — the latter counting **only** on task 3.3 outcome (a), where the
  value resolves into the record's existing `run_id` field and stays re-resolvable from the persisted
  record without any new ledger or raw-record field. A correlation value merely seen on the wire does
  not satisfy this criterion. **And a record-level origin discriminator satisfying task 4.1a SHALL have
  been identified**, with its concrete key and value persisted in the record and its provenance stated —
  Codex-emitted (4.1) or ptp-set through this same mechanism (4.1b). Invocation-level scoping SHALL NOT
  satisfy that criterion in place of it: proving ptp launched the process puts nothing on the record, and
  `0032_02_otel-sink-and-csv`'s receiver is shared, so without it a Codex-originated record and a
  Claude-originated record are indistinguishable in the one store both land in. **Every one of these criteria SHALL be satisfied by one and the same named
  mechanism** — evidence pooled across different Q1 candidates describes a mechanism that does not
  exist — and the record names that single mechanism as the configuration target
  `0032_06_codex-telemetry` is written against. *Coarse attribution* —
  no Codex OTel configuration write at all — when **no** viable candidate satisfies the complete set.
  Record the criteria that selected it, the candidates tried, and why the chosen one was chosen. The **encoding criterion**: where `0032_02_otel-sink-and-csv`'s encoding decision is already
  recorded, it is met when the observed encoding matches it; where that decision is **not yet recorded**
  (task 1.3), it is met when the observed encoding matches at least one candidate the sibling may
  select, with the matching candidate(s) named and the residual re-check carried to task 6.5 as a
  **blocking prerequisite** on outcome 1 for `0032_06_codex-telemetry` — never as an advisory
  consequence; it fails only when the observed encoding matches neither
  candidate. Do not let an unrun sibling spike select coarse attribution by default.
- [x] 6.2a Treat any selection criterion recorded as **not determined** as **not met** — the criteria
  demand positive evidence — and select coarse attribution, naming which criterion was indeterminate and
  why. Keep this distinct from 6.4: an indeterminate criterion came from a run that happened and still
  selects an outcome; an absent CLI selects none.
- [x] 6.2b State explicitly that Q3's **recoverability** was not a selection criterion, with the reason
  (it is about the baseline's persistence, not Codex's configuration scope, and is repairable by an
  authorized baseline change) — and, equally explicitly, that Q3's **existence and separability** (4.1a)
  **was** one, for the opposite reason: no baseline change can repair a discriminator that does not
  exist, and without one the shared receiver has nothing on the record to route by. Then record Q3's two
  failure states **separately**, since persistence cannot recover an attribute that was never emitted:
  (a) **present on the wire and separable, but not recoverable from the persisted raw record** — a
  **blocking prerequisite** on the selected first outcome, carried into 6.5's consequences rather than
  left as an advisory note, since `0032_06_codex-telemetry`'s routing is positive-discriminator-based and
  cannot be implemented without it;
  (b) **no record-level discriminator at all** — neither emitted by Codex (4.1) nor settable through the
  selected mechanism (4.1b), or one that exists but fails the paired separability test (4.1a). This is
  **not** a baseline-change prerequisite: there is nothing for a baseline change to persist. Record that
  no record-level discriminator was established, with the evidence, and select **coarse attribution** —
  the criterion added to 6.2 is unmet, and this failure folds into outcome 2 rather than opening a third
  outcome, since the permitted outcomes are exactly two. Do **not** keep the first outcome selectable on
  task 2.5's invocation scoping alone: that scoping excludes a *foreign* Codex session, which is a
  different job from telling a Codex record apart from a **Claude** record in the shared store, and
  leaving it to `0032_06_codex-telemetry` to find a separator is exactly the downstream gap this
  criterion closes. Never record routing by the absence of a match as an alternative, and never record a
  best-available separator the spike did not actually verify against a real Claude record.
- [x] 6.2c Record every **blocking prerequisite** as exactly that, and never as a condition on the
  outcome itself: the outcome answers the configuration-scope question and is the one binding answer,
  while a prerequisite is something `0032_06_codex-telemetry` verifies and **stops** on, re-opening the
  question through an authorized change. Do not write an outcome that is conditional on a future sibling
  decision — that is the question-conditioned shape this change exists to replace.
- [x] 6.3 Where the selected mechanism relaxes the invariant that no telemetry flag, environment
  variable, or argument is added to any `codex exec` invocation, name that invariant, state exactly what
  is added, give the argument for and against relaxing it, and record the decision taken — so
  `0032_06_codex-telemetry` inherits a decided trade rather than a silent exception.
- [x] 6.4 If the Codex CLI was unavailable, still write a **complete** `decision.md` in the 6.1 shape —
  a blocked state is a recorded answer, not a missing file. Its header carries the date, host OS, and
  the CLI version field as `unavailable` with how that was established (the command run and its
  failure); each of Q1–Q7 is recorded as *not determined — Codex CLI unavailable*; and the decision
  section selects **no** outcome. Do not default to coarse attribution: a missing tool is not evidence
  about the tool.
- [x] 6.5 Write a "Consequences for `0032_06_codex-telemetry`" section. **Where the first outcome was
  selected**, it names the configuration target,
  the join key — the qualifying Q2 correlation value where task 3.3 outcome (a) held, otherwise the
  baseline's **existing ledger-window attribution** (`start_ts` inside the `cli=codex` shell-out window),
  since outcome 1 is selectable on Q1's scoping alone and a blank join key would leave the successor
  without a join rule — the routing discriminator — by its **concrete key and value**, its provenance
  (Codex-emitted or ptp-set through the named mechanism), and, where it is ptp-set, exactly what
  `0032_06_codex-telemetry`'s `setup` must write for it to appear — and the column-mapping status that
  slice must be written against, plus anything escalated as a baseline change needing separate authorization — labelling each
  escalation either an **advisory consequence** (the successor proceeds and notes it) or a **blocking
  prerequisite** (the successor may not implement the dependent part until it is authorized), so that the
  successor honors each by the label this record gave it. State the obligation in the record imperatively
  and unambiguously — *`0032_06_codex-telemetry` SHALL stop and report before implementing the dependent
  part while this prerequisite is unmet; only an advisory consequence permits it to continue*. Then flag
  explicitly, as a named cross-slice consequence, the one place that slice's tasks currently disagree with
  this record: its **task 1.4a** admits a third origin-evidence case in which shape R is selected with
  **no** discriminator on the wire and routing falls back to a best-available span-name/attribute
  catalogue — which task 6.2's record-level-discriminator criterion forecloses, since that state selects
  coarse attribution here and shape R is therefore never reached. Record that its own plan review must
  reconcile the two rather than implementing a shape this record does not select. (Its task 1.6 already
  classifies escalations by this record's label and stops on a blocking prerequisite, so no mismatch is
  flagged there — confirm that is still so before writing, rather than assuming it.) Plus — where
  `0032_02_otel-sink-and-csv`'s encoding decision was still unrecorded — the residual encoding re-check
  that slice must perform against whichever branch the sibling ultimately recorded, labelled a **blocking
  prerequisite** on outcome 1 like the recoverability one, never an advisory consequence. **Where coarse
  attribution was selected, or no outcome was (task 6.4)**, the section is still written and still
  complete: the configuration target, join key, and routing discriminator are each recorded as an
  explicit `N/A` with the reason (which criterion was unmet, or that the CLI was unavailable), and the
  consequence stated is that `0032_06_codex-telemetry` implements the coarse shape — or, on the no-outcome
  path, that it has no selector yet and may not proceed. An omitted field is not an `N/A`.
- [x] 6.6 **Verify:** the record contains no credential value and no captured prompt content; every
  answer is an observation with its command or an explicit not-determined with a reason.

## 7. Verification (maps to `proposal.md > Success criteria`)

- [x] 7.1 Confirm **every path in task 1.2's enumerated watch set** is in its recorded before-state —
  each existing one hashing identically, each absent one still absent — and that nothing was created
  under those directories. The scratch Codex configuration is the one permitted write and lives outside
  the watch set, in the scratch directory. Report the comparison per path, not as a single assertion.
- [x] 7.2 Confirm no feature file shipped: no `[otel]` block, join, mapping-table extension, `status`
  preflight, or README change exists in the working tree from this slice.
- [x] 7.3 Confirm `skills/ptp-codex-mode/SKILL.md` and `skills/ptp-run-at-model/SKILL.md` are textually
  unchanged.
- [x] 7.4 Confirm the decision record addresses all seven questions and selects exactly one outcome — or,
  on the blocked path, that every question is recorded as *not determined — Codex CLI unavailable* and
  no outcome is selected. An unanswered question and a question answered *not determined* are different
  states; only the second is acceptable.
- [x] 7.5 Confirm the record pins the tested Codex CLI version alongside its answers — or, on the blocked
  path, records that field as `unavailable` with how that was established — so a later re-run is a
  re-test rather than a re-derivation.
- [x] 7.6 Confirm the two baseline-field outcomes are recorded **distinctly**, not merged, since they
  have opposite consequences for the selected outcome: a **Q2** correlation value needing a new ledger
  field or a new raw-record field (task 3.3(b)) is a **no-go for that mechanism**; a **Q3** discriminator
  present on the wire but needing persistence (task 4.2) is a **blocking prerequisite** on the first
  outcome, which it does not veto. Confirm neither is recorded as a proposed addition.
- [x] 7.6a Confirm that where the first outcome was selected, the record names a **record-level
  discriminator** — concrete key, value, and provenance — established against a real Claude-originated
  record by task 4.1a's paired comparison, and that the first outcome was **not** selected on
  invocation-level scoping alone. Where no such discriminator was established, confirm coarse attribution
  was selected and the record says which of 4.1 / 4.1a / 4.1b failed and how — never leaving the
  separator for `0032_06_codex-telemetry` to find.
- [x] 7.7 Confirm the record sits at the canonical path
  `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md`, and that the Q5 answer states which
  encoding criterion state (task 6.2) it was evaluated under.
- [x] 7.8 Run `npx -y openspec validate 0032_05_codex-telemetry-scope-spike --strict` and confirm it
  passes.
