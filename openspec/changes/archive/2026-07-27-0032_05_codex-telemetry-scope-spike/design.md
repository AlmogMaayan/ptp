# Design — 0032_05_codex-telemetry-scope-spike

Drill-down behind `proposal.md > Design`. The slice is small in output — one document — but the
experiment design is what makes that document trustworthy, so it is specified rather than left to the
implementer.

## 1. What is actually unknown

```
ptp session (repo A)                       ptp session (repo B)
   │ writes ledger run (run_id, window)       │
   │ shells out ──▶ codex exec ──┐            │ shells out ──▶ codex exec ──┐
   └──────────────────────────────┼───────────┴──────────────────────────────┼──▶ ???
                                  │                                          │
                     reads WHICH config?  ~/.codex/config.toml is ONE file.
                     carries WHAT identity? "Codex" ≠ "the codex ptp launched".
```

Everything `0032_06_codex-telemetry` will need to specify — the configuration target, the join key, the
routing discriminator, the column mapping — is downstream of those two question marks. The predecessor
tried to specify them anyway, which is why it could not converge.

## 2. The capture harness

A throwaway loopback HTTP listener, **not** `0032_02_otel-sink-and-csv`'s sink, for two reasons that
both matter. The spike must observe what Codex sends *including* bodies that sink would reject — a
rejected body is a finding, not a failure — and the spike must not require that sink to be running,
since it is a sibling slice that may not be implemented yet.

Requirements on the harness:

- Accepts `POST /v1/traces` and `POST /v1/logs`; answers `200` to everything so Codex does not retry or
  suppress.
- Records, per request: method, path, **all** request headers, `Content-Type`, and the raw body bytes.
- Writes captures to a scratch directory outside the repository tree.
- Is deleted, or simply left in the scratch directory, at the end. It is never committed and never
  referenced by any shipped file.

The listener binds a scratch port distinct from any resolved `telemetry.port`, so the experiment cannot
be confused with — or interfere with — a real receiver.

**A negative observation needs a completion protocol, or it is not an observation.** Most of this
spike's answers can come back negative — no request, no header, no attribute, no field — and each of
those is only evidence if "nothing more was coming" is established rather than assumed. So every
experiment follows the same bounded protocol:

1. **Reset** the capture directory before the run, so the captures read afterwards belong to exactly one
   invocation.
2. **Run to completion** and record the `codex exec` exit status. A run that failed or was interrupted
   produces *not determined*, never a negative.
3. **Wait for the exporter**, by whichever of these the build supports: an observed final export, the
   process having exited (which should flush), or otherwise a fixed grace period recorded alongside the
   result — a stated number, so a later re-run can reproduce the same window.
4. **Classify the negative**, because the two kinds are different answers: **zero requests captured**
   (the mechanism did not point Codex at the listener, or Codex exported nothing) versus **requests
   captured but the field, header, or attribute absent** (Codex exported, and does not carry it). Only
   the second is evidence about the field.

A negative recorded without its exit status and its wait basis is recorded as *not determined*.

## 3. Isolation, which is the one safety property

Every experiment points Codex at a **scratch** configuration home or scratch configuration file. The
user's `~/.codex/config.toml` is read for its precedence behavior and never written. The spike hashes it
before the first experiment and re-checks the hash after the last, and records the comparison. A spike
whose subject is "can we avoid touching the user-global file?" cannot be allowed to touch it.

## 4. The seven questions, and how each is answered

| # | Question | Method | What is recorded |
|---|---|---|---|
| Q1 | Repository-scoped configuration | Read the installed CLI's own help/config surface, then test each candidate mechanism (configuration-home environment variable, `-c` / `--config` key override, named profile) by pointing it at a scratch config and confirming from the harness capture that the *scratch* endpoint was used | Precedence order; which mechanisms exist on this version; the cost of each (environment variable, argument, or neither) |
| Q2 | Per-invocation correlation | Attempt to inject a per-invocation value — the ledger run's **existing `run_id`** — through the mechanism Q1 found, as a resource attribute or header; observe whether it arrives; then apply the same wire-versus-persisted test Q3 applies, against the sibling's **closed** raw-record field set | Whether the value arrives, where it arrives (resource attribute / scope attribute / header), whether it is re-resolvable from the persisted raw record into the existing `run_id` field, and whether it requires a new field on the ledger record or the raw record (either is a no-go) |
| Q3 | Record-level origin discriminator + durability | Read the captured body for a positive attribute identifying the emitter as Codex; where none exists, test whether the selected Q1 mechanism can **set** one (a ptp-authored resource attribute in the scratch config); either way, run a **paired comparison against a real Claude-originated record** — captured at the same listener, or read from the baseline's persisted store where that has shipped and the candidate is known to survive persistence (§5) — then compare against the field set `0032_02_otel-sink-and-csv` persists in its raw record | Attribute key, value, position, and provenance (Codex-emitted or ptp-set); whether it is present-and-stable on every Codex record and absent-or-different on every Claude record; whether it survives into the persisted raw record; if not, that persisting it is a baseline change needing separate authorization |
| Q4 | Header transmission | Configure a custom header in the scratch config; read the harness's recorded request headers | Whether the header arrived, verbatim name casing included |
| Q5 | Encoding | Read the captured `Content-Type` and body framing; compare with the encoding `0032_02_otel-sink-and-csv`'s spike selected | Observed encoding; match or mismatch; if that sibling's decision is not yet recorded, the answer against **both** candidates |
| Q6 | LLM columns | Read the captured trace and log bodies for token counts and cost | Presence and field path of `input_tokens`, `output_tokens`, `cost_usd`, or their absence |
| Q7 | Span-name mapping | Catalogue the span names observed across one representative `codex exec` run | Each name classified LLM / tool / other, with the sources of `tool_name`, `tool_class`, `model` |

**One mechanism carries all the criteria, or there is no mechanism.** Q1 may find more than one viable
candidate. Q2 and Q4 are therefore run *per candidate* — as is Q3's ptp-set-attribute branch, which is a
property of the mechanism rather than of Codex — and outcome 1 requires a **single named**
mechanism to satisfy every criterion: header, encoding, record-level discriminator, and
foreign-session exclusion through **either** the mechanism's scoping **or** a qualifying correlation
value (not both). Pooling evidence across
candidates would describe a configuration target that does not exist, and the target is exactly what
`0032_06_codex-telemetry` is written against. Candidates are tried cheapest-first in the order §4's Q1
row establishes, stopping at the first that satisfies the whole set; outcome 2 follows only when none
does.

Q1 is first because every later experiment needs *some* configuration mechanism to point Codex at the
harness. Q2 and Q4 are answered from the same captured request. Q3, Q5, Q6, and Q7 are all read out of
captured bodies, so one good capture answers four questions.

**Q2 and Q3 share one trap, so they share one test.** Both ask about a value that must survive from the
wire into `0032_02_otel-sink-and-csv`'s persisted raw record, whose field set is **closed** — the 26
projected fields plus exactly two enumerated extras. "It arrives at the listener" is not the answer to
either: that sibling's `export` **re-resolves** attribution later from the persisted record, so a group
that was unattributed at ingest is re-joinable only if the value is still there. Q2 is viable when the
receiver can read the correlation value from the incoming payload and resolve it into the record's
**existing** `run_id` field, and `export` can re-resolve it the same way; it is a no-go when
re-resolution needs a **new** raw-record field, exactly as Q3 is escalated in that case.

**Nothing is recorded as "expected".** Every row of the decision record is either an observation with
the command that produced it, or an explicit "not determined, because …". A plausible-sounding answer
with no capture behind it is what this slice exists to eliminate.

## 5. The decision, and why it is binary

Two outcomes, and the criteria are stated so that the implementer does not get to invent a third:

**Outcome 1 — repository-scoped mechanism.** Selected when Q1 yields a per-invocation mechanism, Q4
confirms the credential reaches the receiver, Q5 meets the encoding criterion below, **Q3 establishes a
record-level origin discriminator**, and foreign
same-repository Codex traffic is excluded either by Q1's mechanism being scoped to ptp-launched
invocations or by Q2's correlation value. Binds `0032_06_codex-telemetry` to the fine-grained slice with
the recorded mechanism as its configuration target.

**Two different exclusions, both required.** The foreign-traffic criterion and the discriminator
criterion are not substitutes and the record never treats one as covering the other. Q1's scoping is
**invocation-level**: it separates *ptp's Codex* from *someone else's Codex*, and it leaves nothing on a
record. The discriminator is **record-level**: it separates *a Codex record* from *a Claude record* once
both have flowed through `0032_02_otel-sink-and-csv`'s **shared** receiver into one store, one raw file,
and one `spans.csv`. `0032_06_codex-telemetry` needs both — the first to refuse a foreign session, the
second to route at all — and its own contract forbids the negative predicate ("whatever matches no
ledger run is Codex"), so a missing discriminator leaves it with no lawful rule.

**The Q5 encoding criterion has two states, because the sibling decision has two.** If
`0032_02_otel-sink-and-csv` has already recorded its encoding, the criterion is met when the observed
encoding matches it. If it has not — the state §4's Q5 row and task 1.3 both anticipate, since that
decision is itself a sibling spike's outcome — the criterion is met when the observed encoding matches
**at least one** candidate the sibling may select, the record names which, and the residual re-check
passes to `0032_06_codex-telemetry` as a **blocking prerequisite** — one it verifies and stops on, not a
licence to re-select the other outcome later. Only an observed encoding matching **neither** candidate
fails the criterion. Letting an unrun sibling spike select coarse attribution
would be the mirror of the unavailable-CLI mistake below: a missing answer masquerading as a negative
one.

**Outcome 2 — coarse attribution.** Selected when any of those fails. Binds `0032_06_codex-telemetry`
to writing **no** Codex OTel configuration at all: Codex time stays ledger wall time, documented as
such, with no user-global file written and therefore no cross-repository hazard introduced.

**An indeterminate criterion is not a met one.** Every criterion above is phrased as positive evidence,
so "not determined" resolves to *not met* and selects outcome 2, with the record naming the
indeterminate criterion and its reason so a re-run knows what to re-test. This is not the
unavailable-CLI case: in the indeterminate case a run happened but did not establish the criterion, and
an outcome is still selected; in the unavailable-CLI case no experimental run happened at all, and the
record selects nothing.

**Q3 splits into two questions with opposite handling, and the record states which is which.** Its
**existence and separability** is a selection criterion, alongside Q1/Q4/Q5, and for the same reason
they are: nothing downstream repairs it. No authorized baseline change can persist an attribute that was
never emitted or set, and no successor can separate two record kinds that carry nothing distinguishing.
Its **recoverability** is not a criterion, for the opposite reason: it asks whether the baseline *keeps*
what Codex sent, which a separately authorized baseline change can repair. So a discriminator
established on the wire but not persisted does not veto outcome 1 — it is recorded as a **blocking
prerequisite** on it, not as an advisory note, because `0032_06_codex-telemetry`'s routing is
positive-discriminator-based by design and cannot be implemented without it. Leaving it as a note is how
the successor would end up falling back to "matches no Claude run", which its own design forbids.

**Separability is tested, never inferred.** An attribute observed on every Codex record says nothing
about whether a Claude record carries it too, and the receiver's whole problem is telling those two
apart. So the test is a **pairing**: a real Claude-originated record — from a scratch Claude Code session
pointed at the same listener by environment variable, or a persisted Claude raw record where
`0032_02_otel-sink-and-csv` has shipped — is captured and compared. The persisted-record route is
admissible **only** where the candidate is known to survive into that persisted shape; otherwise the
comparison is wire-against-persisted, and the candidate's absence there would evidence a baseline drop
rather than a Claude omission. No Claude record obtainable means
the criterion is *not determined*, which the indeterminate rule above already resolves to *not met*.

**Q3's two failure states are not the same failure, and conflating them would prescribe an impossible
repair.** Persistence cannot recover an attribute that was never emitted, so:

| Q3 state | What it is | What the record does |
|---|---|---|
| Established and separable, but not in the persisted raw record | A baseline persistence gap | Blocking prerequisite on outcome 1; the successor stops until the authorized baseline change lands |
| No record-level discriminator at all — none emitted, none settable through the mechanism, or one that failed the paired comparison | Nothing exists to persist, and nothing downstream can create it | **Not** a baseline-change prerequisite. The record-level-discriminator criterion is unmet, so **outcome 2 is selected** — folded into it rather than opening a third outcome. Outcome 1 does **not** stay selectable on Q1's invocation scoping alone: that scoping excludes a foreign *Codex* session and says nothing about separating a Codex record from a *Claude* record in the shared store |

Routing by the *absence* of a match is not an alternative in either row.

**A blocking prerequisite is not a deferred second decision.** The outcome answers the
configuration-scope question and stays the one binding answer; a prerequisite is something
`0032_06_codex-telemetry` verifies and **stops** on, re-opening the question through an authorized
change. Recording an outcome as conditional on a future sibling decision would be the
question-conditioned shape this change exists to replace.

Q6 and Q7 are deliberately **not** selection criteria. They shape the fine-grained slice's column
mapping, and a failure there is a scoped consequence — a schema question `0032_06_codex-telemetry` must
route through an authorized change — rather than a reason to abandon repository scoping that was just
proven to work. Conflating "we cannot map the columns" with "we cannot scope the config" would throw
away the answer to the harder question.

**No outcome is selected when the CLI is unavailable.** That state is recorded with its environment
detail and the spike stops. Selecting the coarse outcome there would let a missing tool masquerade as
evidence about the tool, and would silently kill a feature on a laptop-configuration accident.

## 6. Invariant accounting

`0032_03_codex-telemetry` carried an invariant that no telemetry flag, environment variable, or argument
is added to any `codex exec` invocation, so a constructed command line is byte-identical with telemetry
on or off. A configuration-home environment variable or a `-c` override would relax it.

The record therefore states, in one place: whether the selected mechanism relaxes that invariant; what
exactly it adds; the argument for relaxing it (a configuration-home variable changes where Codex reads
settings, not how the model behaves) and against (the invariant exists so telemetry can never alter
agent behavior, and "arguably does not" is not "does not"); and the decision taken. `0032_06_codex-telemetry`
then inherits a **decided** trade instead of a silent exception — which is precisely the failure mode
that made the predecessor unreviewable.

Note that deciding a future slice may add an environment variable is not the same as adding one. This
slice changes no call site and leaves `skills/ptp-codex-mode/SKILL.md` and
`skills/ptp-run-at-model/SKILL.md` textually unchanged.

## 7. The decision record

Written to `openspec/changes/0032_05_codex-telemetry-scope-spike/decision.md` — the single canonical
path `0032_06_codex-telemetry` cites. The record travels with the change folder, so after this change is
archived the same file is read from
`openspec/changes/archive/<archive-date>-0032_05_codex-telemetry-scope-spike/decision.md`. A consumer
resolves the active path first and the archived path second, and concludes "absent" only when neither
exists — otherwise the successor's absent-record STOP fires on a record that merely moved. Structured
as:

1. **Header** — date, Codex CLI version string as reported by the binary, host OS, and the
   `0032_02_otel-sink-and-csv` encoding decision it was evaluated against (or a note that it was not yet
   recorded).
2. **Q1–Q7** — one section each: the question, the command(s) run, the observation, and the conclusion.
3. **Decision** — the selected outcome, the criteria that selected it, and the invariant accounting.
4. **Consequences for `0032_06_codex-telemetry`** — the configuration target, the join key, the routing
   discriminator, and the column-mapping status the successor slice must be written against; plus
   anything explicitly escalated as a baseline change needing separate authorization. The join key is the
   qualifying Q2 correlation value where there was one, and otherwise the baseline's existing
   ledger-window attribution — outcome 1 being selectable on Q1's scoping alone, the record names which of
   the two applies rather than leaving the field empty.

It quotes attribute names, span names, header names, and shapes — never captured prompt content, and
never a credential value.

## 8. Testing approach

The spike's "tests" are verifications on the artifact and on the environment, since it ships no code:

1. **Isolation:** every path in the enumerated watch set — `~/.codex/config.toml`, anything else
   directly under `~/.codex/`, `~/.claude/ptp/config.json`, and `<repo>/.claude/ptp/config.json` — is in
   its recorded before-state: each existing one hashing identically, each absent one still absent.
2. **No writes:** nothing was created or modified under those paths, the scratch configuration living
   outside them in the scratch directory; `git status` shows no feature-file change. The claim is scoped
   to an enumerated set on purpose — "no configuration file anywhere on the machine" reads stronger and
   is not checkable, so it would be an assertion rather than a verification.
3. **Completeness:** the record answers all seven questions, each either an observation with its command
   or an explicit not-determined with a reason.
4. **Exactly one decision:** the record selects one outcome, or explicitly none with the CLI-unavailable
   reason — never two, never a partial hybrid.
5. **Version pinning:** the record names the tested CLI version, so a later re-run is a re-test rather
   than a re-derivation.
6. **Escalation:** any need to extend the baseline raw record or the ledger record is escalated, never
   authored — and recorded under the label its own value carries (§5): a **Q2 correlation** value needing
   a new ledger or raw-record field is a **no-go for that mechanism**; a **Q3 discriminator** established
   and separable on the wire but not recoverable from the persisted raw record is a **blocking
   prerequisite** on outcome 1 and does not change the selection.
7. **Invariant statement:** if the selected mechanism relaxes the untouched-invocation invariant, the
   record names it and states the trade.
8. **No secrets:** the record contains no credential value and no captured prompt content.

## 9. Rollback

Delete the decision record. There is nothing else — no durable configuration written (the scratch one is
discarded with its scratch directory), no code shipped, no call
site touched, no schema changed. The only durable effect of this slice is a document, which is why it is
safe to run before the question is answered.
