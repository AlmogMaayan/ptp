## MODIFIED Requirements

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
`/ptp:plan`, `/ptp:brainstorm`, or `/ptp:prd`, SHALL NOT archive, and SHALL NOT commit. Re-targeting or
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
  in-scope findings to fix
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
