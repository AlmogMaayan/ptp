## RENAMED Requirements

- FROM: `### Requirement: Fix re-targeting covers all three review-loop kinds`
- TO: `### Requirement: Fix re-targeting covers every review-loop kind`

## MODIFIED Requirements

### Requirement: Review-loop writes a per-kind review-convergence marker at its terminal states

The `ptp-review-loop` skill SHALL, at each of its terminal states, write a small durable JSON marker
recording the review's convergence outcome, for the kinds `brainstorm`, `artifact`, and
`code`.  For `kind = prompt` loop and orchestrator SHALL write none.

The marker SHALL be written under
`openspec/changes/<change-id>/stages/`, a subfolder sibling to `specs/`, with one file per review
kind: `kind = brainstorm` → `stages/brainstorm.json`, `kind = artifact` → `stages/plan.json`,
`kind = code` → `stages/code.json`. No `/ptp:status` column is required to
exist for the `code` marker to be written.

At the `DONE` terminal state the marker's `terminalState` SHALL be `"converged"`; at the
`ITERATION CAP REACHED` terminal state it SHALL be `"cap-reached"`. The marker SHALL record: `kind`
(`"brainstorm"`, `"plan"`, or `"code"`), `terminalState` (`"converged"` or `"cap-reached"`),
`reviewers` (the reviewer(s) that actually ran, a subset of `["ptp","codex"]`), `iterations` (the
iteration count of the last phase that ran), `minSeverity` (the effective resolved severity threshold of
the run that produced the marker — one of `"low"`, `"medium"`, `"high"`, `"critical"`, in lowercase
canonical form, never the raw config text), and `timestamp` (an ISO-8601 UTC instant). A `kind = code`
marker SHALL additionally record `gateState` and, when it can be computed, `fingerprint` — both defined
by the code-marker fingerprint requirement below and neither written for any other kind. The
`minSeverity` field SHALL be purely additive: **any** reader that consumes it SHALL read an absent field
as `"low"`, so pre-existing markers remain valid and require no migration. No reader is required to
*start* consuming the field: the `/ptp:status` review columns key only on `kind`, `terminalState`,
`reviewers`, and `iterations`, and SHALL continue to work unchanged against markers both with and
without `minSeverity` — their existing optional-field tolerance already ignores fields they do not key
on, and their existing rule that a marker's `kind` must match the row being read means a
`kind: "code"` marker SHALL NOT be rendered by any existing `/ptp:status` row. A re-review SHALL, on a
successful write, overwrite the same per-kind file (last-write-wins); if a re-review's write fails the
prior marker SHALL remain intact (the accepted staleness case). To guarantee that intact-on-failure
property, the marker SHALL be written atomically — serialized to a uniquely named temporary file in the
SAME `stages/` directory and, only after the complete write succeeds, used to replace the live marker
file via a replace-if-exists rename (the existing destination SHALL NOT cause the replace to fail). On
any write or replace failure the temporary file SHALL be cleaned up and the live marker left untouched,
so a partial or failed write never truncates or corrupts the existing marker.

`reviewers` names the review **phases** that ran, each by the skill set that governs it — not the agent
that filled the role — which is why its members are the same in either `roles.main` direction. The main
phase's identity is the literal `"ptp"`. A reader SHALL accept the legacy literal `"superpowers"` as
naming that same main-phase identity wherever `"ptp"` is specified here, so a marker written before the
Superpowers migration is read exactly as an equivalent `"ptp"` marker; a writer SHALL emit `"ptp"` only
and SHALL NOT rewrite a stored legacy value. The alias is owned by the `superpowers-migration` capability
and is restated here because a reader that missed it would fail silently rather than error.

When the loop runs as a phase of a `-full` orchestrator it SHALL be invoked with a `deferMarker` signal
and SHALL NOT write the marker itself — it SHALL instead return its terminal outcome (`terminalState`,
reviewer, `iterations`, `minSeverity`) to the orchestrator, which performs exactly one combined marker
write after the whole `-full` run resolves (so a `-full` run never leaves a provisional single-reviewer
marker on disk). This SHALL apply to `kind = code` under `/ptp:review-full` exactly as it applies to
`kind = artifact` under `/ptp:review-plan-full`. The `ptp-review` workflow agent SHALL reach the same
end state — no per-phase marker, exactly one combined write at its terminal point — but by construction
rather than by signal: it inlines its two phase loops instead of invoking this skill, so it receives no
`deferMarker` input and none is required of it. The combined
marker's `minSeverity` SHALL be the threshold used by the last phase that ran, the same rule already
applied to `iterations`.
A standalone `-loop` run writes its single-reviewer marker directly. Every writer of the marker — the
standalone `-loop` run, the `-full` orchestrator's single combined write, and `/ptp:review-fix` — SHALL
use the same atomic write-temp-then-rename protocol so that a failed write never truncates or corrupts
an existing marker. The marker SHALL be the loop's only durable on-disk side effect beyond the artifact
edits it already makes; the existing rule that loop control state (`iteration`, `rejected_findings`,
`per_iteration_summary`) is NEVER persisted SHALL remain in force and SHALL NOT be read as forbidding
this terminal marker. The marker placement SHALL NOT break `openspec validate --strict` or
`openspec archive`, and `openspec archive` SHALL carry the `openspec/changes/<change-id>/stages/`
folder and its marker files along with the archived change. A failure to write the
marker SHALL be reported but
SHALL NOT change the terminal state the loop already reached. The existing `artifact` and `brainstorm`
kind behaviors (dispatch, fix pass, verification, stable key, iteration cap) SHALL be unchanged,
the `code` kind's dispatch, fix pass, verification, stable key, and iteration cap SHALL be unchanged
apart from the marker write added here, and convergence semantics SHALL be unchanged except for the
severity-threshold scoping defined by the `review.minSeverity` requirement.

`/ptp:review-fix` does NOT drive this loop — it performs a single confirm→fix→verify pass over a frozen
finding set — but it SHALL stamp the same per-kind marker using the same schema and location, mapped to
its loop-less pass: `kind` from the frozen review (a frozen **code** review SHALL still write NO marker,
because a single frozen-set fix pass is not a convergence proof); `reviewers` = the frozen review's
reviewer(s) (never a synthesized combined set), normalized to the current literals before writing — a
frozen pre-migration review whose reviewer set carries `"superpowers"` SHALL be written out as `"ptp"`,
the writer-emits-`ptp`-only rule binding `/ptp:review-fix` exactly as it binds the loop, while the frozen
input itself SHALL NOT be rewritten; `terminalState` = `"converged"` ONLY when the post-fix
verification is fully clean (including the all-findings-`REJECTED` no-op outcome) and `"cap-reached"` in
every other (non-clean) post-fix outcome — whether CONFIRMED findings remain unfixed OR all findings were
applied but the post-fix verification is still not clean; `iterations` = `1`; `minSeverity` = `"low"`,
because `/ptp:review-fix` fixes every CONFIRMED finding in its frozen set without applying a severity
floor. `/ptp:review-fix` runs no loop and hits no iteration cap.

#### Scenario: DONE writes a converged marker

- **WHEN** the loop reaches the `DONE` terminal state for `kind = brainstorm`
- **THEN** it writes `openspec/changes/<change-id>/stages/brainstorm.json` with `terminalState: "converged"`, `reviewers` set to the reviewer(s) that ran, `iterations` set to the final iteration count, `minSeverity` set to the effective resolved threshold, and an ISO-8601 UTC `timestamp`

#### Scenario: ITERATION CAP REACHED writes a cap-reached marker

- **WHEN** the loop reaches the `ITERATION CAP REACHED` terminal state for `kind = artifact`
- **THEN** it writes `openspec/changes/<change-id>/stages/plan.json` with `terminalState: "cap-reached"` and the same `kind` / `reviewers` / `iterations` / `minSeverity` / `timestamp` fields

#### Scenario: Marker records the effective severity threshold

- **WHEN** a loop run resolves `review.minSeverity` to `high` and terminates for `kind = artifact`
- **THEN** the written `stages/plan.json` carries `"minSeverity": "high"`, so a later reader of the change (including an archived one) can tell that `converged` meant "clean at High and above" rather than "clean at every severity"

#### Scenario: A marker without minSeverity reads as low

- **WHEN** a reader encounters a `stages/<kind>.json` marker written before this change, with no `minSeverity` field
- **THEN** the absent field is read as `"low"` and the marker remains valid — no migration, rewrite, or version bump is required; and `/ptp:status`, which does not key on `minSeverity` at all, renders such a marker exactly as it does today

#### Scenario: Code kind writes a code marker

- **WHEN** the loop reaches either terminal state for `kind = code`
- **THEN** it writes `openspec/changes/<change-id>/stages/code.json` with `kind: "code"`, the terminal state, a `gateState`, the reviewer(s) that ran, the iteration count, the effective `minSeverity`, an ISO-8601 UTC timestamp, and — when it can be computed — a `fingerprint`, using the same atomic write-temp-then-rename protocol, and its existing terminal report is otherwise unchanged

#### Scenario: An existing status row ignores a code marker

- **WHEN** `/ptp:status` reads the brainstorm-review or plan-review row for a change whose folder contains `stages/code.json`
- **THEN** the `kind: "code"` marker matches no row being read and is not rendered by any existing row, and no `/ptp:status` column is added by this change

#### Scenario: Dual-reviewer combined marker records both reviewers

- **WHEN** a dual-reviewer `-full` run completes with Phase 1 (`ptp`) converged and Phase 2 (`codex`) having run
- **THEN** the per-kind marker's `reviewers` is `["ptp","codex"]`, its `terminalState` reflects the last phase that ran, and `iterations` and `minSeverity` are that last phase's count and threshold; **WHEN** Phase 2 did not run (Phase 1 capped, or Codex skipped by mode) the marker's `reviewers` is `["ptp"]`

#### Scenario: Combined marker is written once by the orchestrator, never under-reporting reviewers

- **WHEN** a dual-reviewer `-full` run drives its phase loops with `deferMarker = true`
- **THEN** no phase writes the marker itself; the orchestrator performs exactly one marker write after the run resolves, recording `reviewers` as the union of phases that ran (`["ptp","codex"]` when Phase 2 ran) and `minSeverity` as the last phase's threshold; because there is never a provisional per-phase marker on disk, a failure of that single write — on a first review — leaves no marker (the consumer falls back) rather than a fabricated single-reviewer marker

#### Scenario: A code -full run defers to one combined write

- **WHEN** `/ptp:review-full` or the `ptp-review` workflow agent runs its two `kind = code` phases
- **THEN** no phase writes the marker — `/ptp:review-full` achieving this by driving each `ptp-review-loop` phase with `deferMarker = true`, and the `ptp-review` workflow agent, which inlines its phase loops rather than invoking the skill, simply by writing only at its own terminal point — and exactly one combined `stages/code.json` write happens at every terminal outcome of the run, recording `gateState` as the run's own overall verdict (`BOTH_PHASES_DONE`, `PHASE1_DONE_CODEX_SKIPPED`, `PHASE1_CAP`, or `PHASE2_CAP`)

#### Scenario: Re-review overwrites the prior marker on a successful write

- **WHEN** a loop terminates for a `kind` whose marker file already exists and the marker write succeeds
- **THEN** the file is overwritten with the latest marker (last-write-wins), so it reflects the most recent terminal state and the most recently resolved threshold

#### Scenario: A failed re-review overwrite leaves the prior marker intact

- **WHEN** a loop (or `-full` orchestrator) terminates for a `kind` whose marker file already exists but the marker write fails (e.g. read-only FS)
- **THEN** the failure is reported and does not change the terminal state the loop reached, and the prior run's marker remains on disk unchanged (the accepted staleness case; there is no freshness/expiry mechanism)

#### Scenario: review-fix stamps a marker for its single pass

- **WHEN** `/ptp:review-fix` finishes fixing the frozen findings of a latest **artifact** review by `codex` and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `stages/plan.json` with `terminalState: "converged"`, `reviewers: ["codex"]`, `iterations: 1`, `minSeverity: "low"`, and a `timestamp`; **WHEN** instead one or more CONFIRMED findings remained unfixed, OR all findings were applied but the post-fix verification is still not clean, it writes `terminalState: "cap-reached"`; **WHEN** the frozen review was a **code** review it writes NO marker

#### Scenario: review-fix all-REJECTED no-op stamps converged

- **WHEN** `/ptp:review-fix` processes a frozen **artifact** review whose findings are ALL `REJECTED` (it fixes nothing) and the post-fix `npx -y openspec validate <id> --strict` is clean
- **THEN** it writes `stages/plan.json` with `terminalState: "converged"`, `reviewers` set to the frozen review's reviewer(s), `iterations: 1`, and `minSeverity: "low"` — the artifact is clean as-reviewed, so the no-op is a converged outcome

#### Scenario: Marker placement does not break OpenSpec

- **WHEN** a `stages/<kind>.json` marker exists under a change folder
- **THEN** `npx -y openspec validate <change-id> --strict` still passes and `openspec archive <change-id>` still succeeds AND carries the `stages/` folder and its marker files along with the archived change (it does not drop or reject them), because `stages/` is a sibling of `specs/` and is not an OpenSpec artifact

#### Scenario: A legacy marker is read as its renamed equivalent

- **WHEN** a `stages/code.json` written before the Superpowers migration carries `reviewers: ["superpowers","codex"]`
- **THEN** every reader treats it exactly as `["ptp","codex"]`, no reader rewrites the stored value, and the next marker this loop writes for that change carries `["ptp","codex"]`

### Requirement: Fix dispatch mode resolves the run-at-model nesting caveat

The `ptp-review-loop` skill SHALL accept a `fixDispatch` input with the domain `dispatched` | `inline`,
supplied by the calling command, which decides how step (g2) carries out the fix at `fixTarget`. This input
is the loop's resolution of `ptp-run-at-model`'s **Nesting caveat**: evaluation happens where the frozen
finding set lives, and dispatch happens only where an Agent-nesting level is unspent, and those need not be
the same party.

The skill SHALL additionally accept a `runningTarget` input — the `{model}.{effort}` the **caller's own main
run** is executing at — supplied by the same calling command, in the same lowercase dot-joined form
`fixTarget` uses. It exists solely so the fix pass can detect the model divergence the reporting requirement
below obliges it to surface, and SHALL NOT influence which findings are fixed, how they are fixed, the step
(f) exit check, or any terminal state. When `runningTarget` is absent or is not a parseable
`{model}.{effort}`, the loop SHALL NOT throw, SHALL NOT stop, and SHALL NOT fabricate a running model:
it SHALL record the running model as **unknown** and SHALL emit the divergence line naming the evaluated
model and `unknown`, because an undeterminable comparison is reported as undeterminable rather than silently
resolved to "fully honored".

#### Scenario: The caller supplies the target its own run is executing at

- **WHEN** a wrapped loop caller running at `opus.high` invokes the loop
- **THEN** it passes `runningTarget = opus.high`, and the loop uses that value only to decide whether a
  divergence line is owed — never to change which findings are fixed or how

#### Scenario: An absent or unparseable runningTarget is reported as unknown

- **WHEN** the loop reaches step (g) under `fixDispatch = inline` and `runningTarget` was not supplied, or
  is not a parseable `{model}.{effort}`
- **THEN** the loop records the running model as `unknown`, emits the divergence line naming the evaluated
  model and `unknown`, and continues — it does not throw, does not stop, and does not report the target as
  fully honored

**`fixDispatch = dispatched`** SHALL be passed **only** by a caller that runs the loop — or an equivalent
freeze-then-fix pass — in the **outer session**, with its one Agent-nesting level unspent. In this mode step
(g2) SHALL invoke `ptp-run-at-model` once per fix pass at `fixTarget`, over the frozen CONFIRMED in-scope
finding set, and SHALL relay that run's terminal result (`completed` / `refused` / `needs-human-action`) into
the iteration record without downgrading a refusal to success.

Both halves of the target — model and effort — are honored in the `roles.main = claude` direction only, where
`ptp-run-at-model` spawns a subagent at the named model with the effort injected as a prompt directive.
Under `roles.main = codex` the dispatched run is a `codex exec` shell-out whose model and reasoning effort
are sourced **solely** from `codex.model` and `codex.reasoningEffort`; there `fixTarget` SHALL be treated as
**advisory** — evaluated and reported as usual, optionally carried as a natural-language prompt hint, and
recorded as **not fully honored** by the same reporting requirement that covers an `inline` model
divergence. This SHALL NOT be read as authorizing a `codex exec` invocation to be introduced for the purpose
of re-targeting a fix pass in any other direction.

**`fixDispatch = inline`** SHALL be the **default** when the caller supplies no value, and SHALL be the mode
for every caller that already runs the loop inside a `ptp-run-at-model` main run. In this mode step (g2)
SHALL NOT invoke `ptp-run-at-model`, SHALL NOT spawn a Claude Agent, and SHALL NOT launch a Workflow — a
second Agent-nesting level throws. How the fix is performed under `inline` is **role-aware**, resolved from
`roles.main` per `ptp-agent-roles`:

- Under `roles.main = claude` (the default) step (g2) SHALL perform the fix **in the running Claude
  session**, restating `fixTarget`'s **effort directive verbatim** — the directive `ptp-run-at-model`'s
  effort-directive table maps that effort token to — at the head of the fix pass, so the effort half of the
  target is honored by the same prompt-directive mechanism `ptp-run-at-model` uses in the `claude`
  direction. This SHALL be **byte-identical** to the behavior before this change.
- Under `roles.main = codex` the Claude reviewer holding the loop context SHALL edit **nothing** — neither
  code nor artifacts — and the fix SHALL be performed by the **Codex main** via the write-capable
  `codex exec` (`-s workspace-write`) shell-out that `ptp-run-at-model` owns for its `main = codex`
  direction. That shell-out is a **Bash shell-out, not a Claude Agent-tool nesting level**, so it never
  throws and consumes no nesting budget, preserving `inline`'s non-throwing guarantee in this direction too.
  Its model and reasoning effort come **solely** from `codex.model` / `codex.reasoningEffort` (resolved by
  `ptp-codex-mode`), reusing that existing mechanism and adding no new config key; the read-only Codex
  **reviewer** rule `ptp-codex-mode` owns SHALL remain untouched. There `fixTarget` SHALL be **advisory** —
  evaluated and reported as usual, optionally a soft prompt hint, and recorded as **not fully honored** by
  the reporting requirement below, exactly as the `dispatched` + `roles.main = codex` case above.
  `kind = prompt` instead uses the read-only call of *A prompt fix edits only the passed text*.

The default SHALL be `inline` because it is the mode that cannot throw: a caller that omits the input gets
the fail-safe direction rather than a runtime failure at the moment the loop has confirmed findings to fix.

Under `inline` at `roles.main = claude` the **model** half of `fixTarget` SHALL NOT be honored when it
differs from the running model — a running agent cannot change its model — and under `inline` at
`roles.main = codex` `fixTarget` is advisory because the shell-out takes `codex.model` /
`codex.reasoningEffort`; in **both** cases the outcome SHALL be surfaced per the fix-target reporting
requirement rather than silently absorbed — that requirement, not this paragraph, decides fully-honored
versus not, recording a matching-model `inline` fix at `roles.main = claude` as fully honored and every
other `inline` fix — a model-diverging `claude` fix, or any `codex` fix, which stays advisory even when
the models happen to match — as not.

A dispatched fix run, and a `roles.main = codex` inline fix performed by the Codex main, SHALL each be bound
by every prohibition an in-session inline fix pass is bound by, and those prohibitions SHALL be carried
explicitly in the fixing run's prompt: it SHALL NOT invoke `/ptp:apply`, SHALL NOT regenerate artifacts via
`/ptp:plan` or `/ptp:brainstorm`, SHALL NOT archive, and SHALL NOT commit. Re-targeting or
re-routing changes which party performs the edit, never what an edit is permitted to be.

Verification — step (h) — SHALL remain in the loop's own context and SHALL run after step (g) returns in
every mode and direction. The dispatched run, and the Codex-main inline fix, perform edits and report; they
SHALL NOT decide convergence, evaluate the step (f) exit check, reach a terminal state, or write the
review-convergence marker.

#### Scenario: An outer-session caller dispatches the fix at the evaluated target

- **WHEN** a caller that runs its freeze-then-fix pass in the outer session passes `fixDispatch = dispatched`
  and step (g1) evaluates `fixTarget = sonnet.medium`
- **THEN** step (g2) invokes `ptp-run-at-model` once at `sonnet.medium` over the frozen CONFIRMED in-scope
  finding set, and that run's terminal result is relayed into the iteration record — a refusal never
  reported as success

#### Scenario: A loop already inside a main run fixes inline and never spawns

- **WHEN** the loop is driven by a caller whose whole orchestration already runs inside one
  `ptp-run-at-model` main run, so `fixDispatch = inline`, at `roles.main = claude`
- **THEN** step (g2) performs the fix in the running Claude session, restates `fixTarget`'s effort directive
  verbatim at the head of the fix pass, and invokes no `ptp-run-at-model`, spawns no Agent, and launches no
  Workflow — so no second nesting level is ever reached

#### Scenario: An inline fix under roles.main=codex is performed by the Codex main, not the Claude reviewer

- **WHEN** the loop reaches step (g) under `fixDispatch = inline` while `roles.main = codex`, with CONFIRMED
  in-scope findings to fix, for any kind but `prompt`
- **THEN** the Claude reviewer edits nothing, and the fix is performed by the Codex main via the
  write-capable `codex exec` (`-s workspace-write`) shell-out `ptp-run-at-model` owns for its `main = codex`
  direction — a Bash shell-out that consumes no Agent-nesting level and never throws — taking its model and
  effort from `codex.model` / `codex.reasoningEffort`, with `fixTarget` advisory and recorded not fully
  honored

#### Scenario: An absent fixDispatch defaults to inline

- **WHEN** a caller invokes the loop without supplying `fixDispatch`
- **THEN** the loop resolves `fixDispatch = inline` and performs no Agent spawn in either direction, so a
  caller that omits the input gets the mode that cannot throw rather than a runtime failure

#### Scenario: A dispatched or codex-main fix run inherits every prohibition

- **WHEN** step (g2) dispatches a fix run for `kind = artifact`, or performs a `roles.main = codex` inline
  fix via the Codex main
- **THEN** the fixing run's prompt carries the prohibitions explicitly — never regenerate the artifacts
  via `/ptp:plan`, never invoke `/ptp:apply`, never archive, never commit — so the fixing party is bound by
  the same rules an in-session inline fix pass is bound by

#### Scenario: Verification and convergence stay with the loop

- **WHEN** a dispatched fix run, or a `roles.main = codex` Codex-main inline fix, returns
- **THEN** the loop itself runs step (h) verification, evaluates the step (f) exit check on the next
  iteration, owns the terminal states, and writes the review-convergence marker — the fixing run does
  none of these

### Requirement: Fix re-targeting covers every review-loop kind

The fix-target contract SHALL apply to every loop kind, above step (g)'s per-kind branch, not replacing it. What varies per kind is
only the artifact surface the step (g1) evaluation reads alongside the frozen finding set, and the fix
surface step (g2) edits:

- `code` — evaluation reads the change artifacts plus the cited source locations; the fix edits source files;
  it SHALL NOT invoke `/ptp:apply`.
- `artifact` — evaluation reads `proposal.md`, `design.md`, `tasks.md`, and `specs/**`; the fix makes minimal
  targeted edits to the affected artifacts; it SHALL NOT regenerate them via `/ptp:plan`.
- `brainstorm` — evaluation reads `brainstorm.md`; the fix makes minimal targeted edits to `brainstorm.md`;
  it SHALL NOT regenerate it via `/ptp:brainstorm`.
- `prompt` — evaluation reads the passed text; the fix edits that text only.

Each kind's existing corrections-only posture and its never-regenerate rule SHALL be preserved verbatim in
meaning under both `fixDispatch` modes. A finding the loop cannot fix — such as the missing-`brainstorm.md`
Critical — SHALL remain unfixed with the iteration cap as the backstop, and SHALL NOT cause a
fix dispatch to be attempted over an absent file.

#### Scenario: Every kind's fix pass gets its own evaluated target

- **WHEN** the loop reaches step (g) for `kind = code`, `artifact`, `brainstorm`, or `prompt`
- **THEN** step (g1) evaluates a `fixTarget` for that pass, reading the artifact surface named for that kind
  alongside the frozen finding set, and step (g2) carries out that kind's existing corrections-only fix at
  that target

#### Scenario: Never-regenerate rules survive re-targeting in every kind

- **WHEN** a fix pass for `kind = brainstorm` runs at a re-evaluated `fixTarget`, in either
  dispatch mode
- **THEN** the fix is still minimal targeted edits to `brainstorm.md`, and the artifact is
  still never regenerated via `/ptp:brainstorm`

#### Scenario: An unfixable finding triggers no dispatch over an absent file

- **WHEN** the only CONFIRMED in-scope finding is the missing-`brainstorm.md` Critical
- **THEN** no fix dispatch is attempted over the absent file, the finding stays unfixed, and the iteration
  cap remains the backstop — exactly as before this change

### Requirement: The last allowed pass ends with a fix check limited to the fix

On the pass where `iteration` equals the resolved cap, after the fix step and the verify step, the loop SHALL run a final-pass fix check in place of looping back.  Earlier passes SHALL loop exactly as before.  The check SHALL NOT run when that pass confirmed zero in-scope findings, or when the artifact budget check ended the run.

The reviewer that raised the findings SHALL perform the check: in session for `reviewer = ptp`, and as a second `codex exec -s read-only` call for `reviewer = codex`.  The Codex payload SHALL be only the fixed confirmed findings and the fix diff, not the review pass's required set.  The fix diff SHALL be each edit's own before and after text, recorded by the party that made the edit, and SHALL NOT be taken from `git diff`.  A fixed finding with no complete record or no verdict, and every fixed finding of a failed check, SHALL count as unresolved.

The check SHALL return one verdict per fixed finding, `resolved` or `unresolved`, plus any defect inside the fix's own hunks.  Each unresolved verdict and each new defect SHALL pass the loop's filter, carry-over and confirm steps before it counts.  A finding the fix step could not fix, and a failed verify, SHALL count as open.  A `kind = brainstorm` verify is `N/A` and SHALL never count as failed.

The loop SHALL terminate at `DONE` when nothing is open, and at `ITERATION CAP REACHED` with the open items reported otherwise.  A fixed finding left open SHALL lose its fixed-candidate key.  The check SHALL fix nothing, SHALL start no further pass, and SHALL NOT count as a review cycle.  This SHALL hold for every kind and for both reviewers, and each `-full` phase SHALL keep its own cap.

Neither terminal state SHALL be reported as a sign that the change is too large.

#### Scenario: A passed fix check ends in DONE

- **WHEN** the last allowed pass fixes two confirmed findings, its verify passes, and the fix check returns `resolved` for both with no new defect
- **THEN** the run terminates at `DONE` carrying `Fix check passed on the final round (N of N)`, and recommends no split

#### Scenario: A failed fix check ends in ITERATION CAP REACHED

- **WHEN** the fix check returns `unresolved` for one fixed finding and the confirm step confirms it
- **THEN** the run terminates at `ITERATION CAP REACHED` with that finding open, its fixed-candidate key removed, and no statement that the change is too large

#### Scenario: A failed verify keeps the run open

- **WHEN** the fix check resolves every fixed finding but the last pass's verify step failed
- **THEN** the run terminates at `ITERATION CAP REACHED` and lists the failed verify as an open item

#### Scenario: Earlier passes are unchanged

- **WHEN** pass 2 of 5 fixes confirmed findings
- **THEN** no fix check runs and the loop starts review pass 3

#### Scenario: The Codex check carries only the fixes

- **WHEN** the last allowed pass with `reviewer = codex` reaches its loop-back step
- **THEN** the check is a second `codex exec -s read-only` call whose prompt carries only the fixed findings and the fix diff

#### Scenario: A clean final round is not a split signal

- **WHEN** a change's review returns clean on round 5 of 5
- **THEN** the run terminates at `DONE` carrying `Converged on the final round (5 of 5)`, runs no fix check, and recommends no split

## ADDED Requirements

### Requirement: Review-loop supports a prompt kind

The `ptp-review-loop` skill SHALL accept `kind = prompt`, whose subject is text the caller passes in.  The caller SHALL supply `promptText`, `requestContext` and `reviewRubric`.

The loop SHALL need no change folder and no change id, and SHALL name no rubric owner.

When one of the three inputs is missing or empty, the loop SHALL refuse before iteration 1 and name it.

#### Scenario: A prompt review runs with no change folder

- **WHEN** a caller drives `kind = prompt` with the three inputs and no change id
- **THEN** the loop runs

#### Scenario: A missing rubric is refused

- **WHEN** a caller drives `kind = prompt` without `reviewRubric`
- **THEN** the loop refuses before iteration 1 and names `reviewRubric`

#### Scenario: The other kinds are unaffected

- **WHEN** the loop runs with `kind = code`, `artifact` or `brainstorm`
- **THEN** its behavior is unchanged

### Requirement: A prompt review pass applies the caller's rubric to the current text

Each pass SHALL apply `reviewRubric` and the acceptance criterion to the current `promptText`, checked against `requestContext`.

With `reviewer = ptp` the pass SHALL run in session.  With `reviewer = codex` it SHALL pipe one closed-book prompt to `codex exec -s read-only` over stdin, holding the payload the `prompt-compaction` capability fixes for this kind.

#### Scenario: Codex reviews the latest text

- **WHEN** a Codex review follows a fix
- **THEN** its prompt carries the fixed text

### Requirement: A prompt fix edits only the passed text

The fix step SHALL make minimal edits to `promptText`, and SHALL change no file, `requestContext` or `reviewRubric`.  A `dispatched` value SHALL resolve to `inline`.

At `roles.main = claude` the running session SHALL edit the text.  At `roles.main = codex` the Claude context SHALL edit nothing, and the Codex main SHALL return the whole fixed text and each edit's before and after text from a `codex exec -s read-only` call.

#### Scenario: A Codex main fixes without write access

- **WHEN** a pass confirms two findings at `roles.main = codex`
- **THEN** one `codex exec -s read-only` call returns the whole fixed text, the loop holds that text, and no file changes

#### Scenario: An unusable Codex fix changes nothing

- **WHEN** that call fails, returns no whole text, or returns text its listed edits do not produce
- **THEN** the held text stays as it was and the confirmed findings stay unfixed

### Requirement: A prompt iteration needs no file

The verify step SHALL be `N/A` for `kind = prompt` and SHALL never count as failed.  The loop SHALL measure no artifact size for it and SHALL never reach `ARTIFACT BUDGET EXCEEDED`.

The stable finding key SHALL be the artifact-style key with `artifact_filename = "<prompt text>"`, the nearest enclosing heading or bold label as `section_heading`, or `"<no heading>"` when there is none, and the truncated summary.

#### Scenario: A rejected prompt finding is not confirmed again

- **WHEN** iteration 1 rejects a finding under `Key assumptions` and iteration 2 raises it with the same summary
- **THEN** both keys match and it is marked `REJECTED (carry-over)`

### Requirement: A prompt run returns its text and writes no marker

At `DONE` and at `ITERATION CAP REACHED` the terminal outcome SHALL carry the latest `promptText` beside `terminalState`, `reviewer`, `iterations`, `minSeverity` and `reviewTally`.

The loop SHALL write no marker and no other file in either `deferMarker` mode.  It SHALL leave the next command to the caller.

#### Scenario: A capped run still returns the fixed text

- **WHEN** the last allowed pass fixes one finding and leaves another open
- **THEN** the run ends at `ITERATION CAP REACHED` and returns the text with that fix, and the tally

#### Scenario: A standalone run writes nothing

- **WHEN** a `kind = prompt` run with `deferMarker = false` reaches `DONE`
- **THEN** no `stages/` file is written and the report names no next command
