# backlog-run — delta for `0079_02_backlog-run-phase-token`

Adds the `phase:{plan,full}` token. Depends on `0079_01_backlog-planned-status`.

## ADDED Requirements

### Requirement: The `phase:{phase}` per-invocation token

`/ptp:backlog-run` SHALL accept an optional `phase:{phase}` token whose grammar, detect-then-validate
recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule, recognized-but-invalid
refusal, and outer-session strip-before-use ordering are defined **by reference** to
`ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

The body SHALL be an **enum**, exactly `plan` or `full`. A candidate whose body is not one of those
(`phase:apply`, `phase:PLAN`, `phase:`) SHALL be recognized-but-invalid and refuse exactly as `count:0`
does, never falling through as absent. **Absent SHALL resolve to `full`**; `phase:full` SHALL be an
explicit synonym for the default flow. The token SHALL persist nothing.

`phase:` names **which flow each taken epic runs** — `/ptp:full-plan` under `phase:plan`, `/ptp:full`
under `phase:full` — and SHALL be **freely combinable** with both `count:{count}` and `ticket:<value>`,
mutually exclusive with neither: which flow runs is orthogonal to how many epics run and which one runs.
It SHALL join the residual-argument allowlist, stripped in the same residual pass.

#### Scenario: A valid phase body is recognized and an absent token resolves to full

- **WHEN** `/ptp:backlog-run phase:plan`, `/ptp:backlog-run phase:full`, or `/ptp:backlog-run` with no
  `phase:` token is invoked
- **THEN** the resolved phase is `plan`, `full`, and `full` respectively, `phase:full` and absent both
  selecting the default `/ptp:full` flow

#### Scenario: An out-of-enum phase body refuses rather than falling back

- **WHEN** `phase:apply`, `phase:PLAN`, or `phase:` is supplied
- **THEN** the command refuses as recognized-but-invalid, exactly as `count:0` does, and no invalid
  body falls through to the default `full`

#### Scenario: The phase token combines with count and with ticket

- **WHEN** `/ptp:backlog-run count:3 phase:plan` or `/ptp:backlog-run ticket:<id> phase:plan` is invoked
- **THEN** no mutual-exclusion refusal fires and the run plans the three ready epics, or the one selected ready epic, respectively

## MODIFIED Requirements

### Requirement: The runner accepts an optional ticket selector and the `count:` token

`/ptp:backlog-run` SHALL accept the `count:{count}` token, an optional `ticket:<value>` selector token, and an optional `phase:{phase}` token (defined by *The `phase:{phase}` per-invocation token*), and nothing else.

It SHALL accept no change id, no `epic:` / `story:` selector, and no `model:`, `fast:`, or `parallel:` token.

**The `ticket:<value>` token is owned by `ptp-backlog-run`**, following the ownership precedent by which `ptp-run-at-model` owns `model:`/`fast:` and this skill owns `count:`.

Its detect-then-validate recognition, lowercase-prefix-only candidacy, at-most-one-candidate rule, and outer-session strip-before-use ordering are defined **by reference** to `ptp-run-at-model`'s `fast:` switch section and SHALL NOT be restated.

**One grammar delta from `count:` SHALL apply**: the `ticket:` body is either a single bare non-whitespace word or a **double-quoted string**, whose surrounding double quotes are stripped to yield `<value>`.  A double-quoted body is what lets a `title` containing whitespace be supplied.  The double-quoted body SHALL be consumed as a single unit before token candidacy is evaluated, so its interior text — including any substring resembling a `count:`, `ticket:`, or `phase:` prefix — is literal `<value>` data and SHALL NOT participate in candidate detection, in the at-most-one-candidate rule, or in the `count:` mutual-exclusion check.

`<value>` SHALL resolve against the **recomputed ready set**, not the whole board, with deterministic precedence: it is matched as an exact board node `id` of a ready entry first, and only if none matches is it matched as an exact `title` of a ready entry.

The "GitHub id" a user supplies SHALL be the board item node `id` — the same opaque `ProjectV2Item` node id `/ptp:backlog-edit` takes and `/ptp:backlog` displays — never a human issue or pull-request number.

A selector that matches **no** ready entry SHALL **refuse**, naming the value and stating that it is not in the ready set, and SHALL run nothing.

A selector value that matches **more than one** ready entry by `title` SHALL **refuse** as ambiguous, naming the colliding entries' node ids so the user can re-select by id, and SHALL run nothing.

**`ticket:` and `count:` SHALL be mutually exclusive.** Supplying both SHALL **refuse**, naming both tokens, because a round cap is meaningless for a single selected epic and silently ignoring it would mislead the user — the same judgment recorded for `fast:on`. **`phase:` SHALL be mutually exclusive with neither** `count:` nor `ticket:`.

When a `ticket:` selector is supplied and resolves, the runner SHALL run **exactly that one epic and then stop**.  Selector mode SHALL fix the **effective round cap at 1** with the selector as its source, so the existing loop-terminal ladder classifies a selector run **unchanged** and **no** additional loop-terminal state is introduced.

Backlog entry identifiers SHALL remain outside the `ptp-change-selector` grammar; the `ticket:` token is defined here and SHALL NOT be added to that grammar.  No artifact of this capability SHALL name a `BK-NNNN` identifier when stating this rule.

After `count:` is stripped, the residual argument text SHALL be matched against the `ticket:` and `phase:` grammars during the same residual-argument pass, and only text matching **none of** `count:`, `ticket:`, **nor** `phase:` SHALL be a **refusal** that names the residue.

When a selector is in effect, the pre-run blast-radius announcement's projected epic list SHALL be the one selected epic and its cap source SHALL be the selector; the announcement's six-item shape SHALL be otherwise unchanged, and the terminal report SHALL state that a selector was in effect.

`README.md` SHALL document the `ticket:<value>` selector in the *Per-invocation switches* section, the `/ptp:backlog-run` command-catalog entry, and its Quick-reference line, naming `ptp-backlog-run` as the owning skill and stating that the selector runs a single ready entry chosen by its board node id or exact title.

#### Scenario: A selector runs one ready entry and stops

- **WHEN** `/ptp:backlog-run ticket:<node-id-of-a-ready-entry>` is invoked
- **THEN** that one ready epic runs through `/ptp:full`, the effective round cap is 1 with the selector as its source, and the run stops after it

#### Scenario: A title selector resolves by exact title

- **WHEN** `/ptp:backlog-run ticket:"Add dark mode"` names the exact title of exactly one ready entry and matches no ready entry's node `id`
- **THEN** the quotes are stripped, the value matches no node id, it matches that entry's title, and that one epic runs

#### Scenario: A selector for a non-ready entry refuses

- **WHEN** the selector value resolves to no ready entry — because it matches neither a ready entry's node `id` nor a ready entry's `title`, whether it matches an entry whose status is not `ready` or matches no entry at all
- **THEN** the command refuses, names the value as not in the ready set, and runs nothing

#### Scenario: An ambiguous title selector refuses naming node ids

- **WHEN** the selector value matches no ready entry's node `id` but matches the `title` of more than one ready entry
- **THEN** the command refuses as ambiguous and names the colliding entries' board node ids

#### Scenario: A quoted title containing a token prefix is literal

- **WHEN** `/ptp:backlog-run ticket:"Document count:3 usage"` is invoked and that string is the exact `title` of exactly one ready entry
- **THEN** the whole quoted string is the `<value>`, the interior `count:3` is literal title text rather than a `count:` token, no `count:` mutual-exclusion refusal fires, and that one epic runs

#### Scenario: A selector and a count token together refuse

- **WHEN** `/ptp:backlog-run ticket:<id> count:3` is invoked
- **THEN** the command refuses, names both tokens, and runs nothing

#### Scenario: Unrecognized residual text still refuses

- **WHEN** argument text remains after `count:` and `ticket:` are stripped
- **THEN** that residue is a refusal that names it, and the run does not proceed

#### Scenario: The selector is documented in the README

- **WHEN** a user reads the README *Per-invocation switches* section and the `/ptp:backlog-run` catalog entry
- **THEN** the `ticket:<value>` selector is documented as running a single ready entry chosen by board node id or exact title, with `ptp-backlog-run` named as the owning skill

### Requirement: Non-convergence halts the whole run

The convergence decision SHALL be mechanical, never a judgment call, and the **gate it reads depends on the resolved `phase`**. Under **`phase:full`** (the default) the epic runs `/ptp:full`:

- **converged** — **every** slice of the epic's `/ptp:full` landed in `ptp-full-apply`'s `processed`
  bucket;
- **not converged** — anything else: any slice in `applied (review pending)`, any slice in
  `never-started`, a plan-convergence STOP that never entered the apply phase, or an empty, absent, or
  mixed report.

Under **`phase:plan`** the epic runs the **`/ptp:full-plan` flow (Phase A only, owned by `ptp-full`)** inline in place of `/ptp:full`: converged means every slice reached `/ptp:full-plan`'s plan-and-dual-review convergence gate; not converged is any slice whose plan-review did not converge, a slice that returned `NEEDS SPLIT`, or an empty, absent, or mixed plan report. `NEEDS SPLIT` SHALL introduce **no** new loop-terminal state and **no** new bucket.

The slice-to-epic collapse SHALL be **all-or-nothing**. A non-converged epic SHALL **halt the whole run**:
no further epic is taken, no ready set is recomputed, and the terminal report is emitted. Applying the next
epic on top of unreviewed code, or planning the next on top of a non-converged plan, is the hazard this gate exists to prevent.

Where the epic converged, WRITE 2's converged branch SHALL land the status defined for the resolved phase by *A converged epic lands on `in-review` and the runner writes `done` nowhere* — `in-review` under `phase:full`, `planned` under `phase:plan`. This requirement's `blocked` clauses govern the non-converged branch in **both** phases.

**The epic SHALL be marked `blocked` exactly when WRITE 2's write group completes.** Where that group ends
in a verdict that is neither `complete` nor `unresolved-commit`, the entry is left `in-progress` and the
invocation classifies as **`store-write halt`**
instead — the halt itself, the convergence decision, and the all-or-nothing collapse being unchanged. Where
that group ends **`unresolved-commit`**, the invocation likewise classifies as `store-write halt` but the
entry's status SHALL be reported as **unknown**: the `blocked` commit may or may not have landed, and no
artifact SHALL assert either. No
artifact SHALL state unconditionally that a non-converged epic is marked `blocked`.

#### Scenario: A partially-reviewed epic halts the run

- **WHEN** an epic's `/ptp:full` leaves one slice in `applied (review pending)` while the rest are
  `processed` and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, its change ids are still recorded, the run halts, and no later
  epic is started

#### Scenario: A non-converged plan halts the run under phase:plan

- **WHEN** under `phase:plan` a slice's plan-review does not converge or returns `NEEDS SPLIT`, and WRITE 2's group completes
- **THEN** the epic is marked `blocked`, the run halts, and no new loop-terminal state or bucket is introduced

#### Scenario: A non-converged epic whose settle fails is not marked blocked

- **WHEN** an epic does not converge and WRITE 2's write group ends in a verdict that is neither `complete`
  nor `unresolved-commit`
- **THEN** the entry is still `in-progress`, the terminal state is `store-write halt`, and the report names
  the non-convergence WRITE 2 was recording

#### Scenario: A non-converged epic whose settle is unresolved asserts no status

- **WHEN** an epic does not converge and WRITE 2's write group ends `unresolved-commit`
- **THEN** the terminal state is `store-write halt`, the report names the non-convergence WRITE 2 was
  recording, and the entry's status is reported as unknown with both possibilities named and neither
  asserted

### Requirement: A converged epic lands on `in-review` and the runner writes `done` nowhere

WRITE 2's **converged** branch SHALL commit, and clear `runBaseline`, the status the resolved `phase`
selects: `status: in-review` under `phase:full` (superseding the `done` branch), or `status: planned`
under `phase:plan` via the `in-progress` → `planned` row `0079_01_backlog-planned-status` added. WRITE 2's **non-converged** branch SHALL be unchanged:
`status: blocked`, the terminal-state line appended to `notes`, `runBaseline` cleared, and the run
halted. In both branches the `runBaseline` clear SHALL remain a payload write dispatched **before** the
`status` commit, and every other rule of the write protocol — the two-write split, the merge semantics
of WRITE 1, the append-never-replace rule for `notes`, and the conditional wording of the
lingering-baseline invariant — SHALL be untouched.

The runner's transition scope SHALL therefore be exactly `ready` → `in-progress` (WRITE 0),
`in-progress` → `in-review` (converged, `phase:full`), `in-progress` → `planned` (converged,
`phase:plan`), and `in-progress` → `blocked` (WRITE 2, not
converged). The runner SHALL write `done` **nowhere at all**; `done` is reachable only through the
transition table's guarded rows whose performer is `/ptp:backlog-continue`.

The never-yields-`done` check SHALL be restated in its stronger form and SHALL remain a **check**, not
a new rule: this runner writes `done` nowhere, so no write of its — partial or complete — can reach it.
The narrower prior form (a partial write can never reach `done` because `status` is the single last
dispatch of its group) SHALL be recorded as **subsumed**, and the mechanism it named SHALL be stated to
govern `in-review` and `planned`: each is WRITE 2's **commit**, so it is either fully committed or
never written, and a partial write can no more produce it than it could produce `done`.

The runner SHALL continue to cite the transition table rather than restate it, and SHALL introduce no
transition rule of its own.

#### Scenario: Convergence commits `in-review`

- **WHEN** an epic's `/ptp:full` lands every slice in `ptp-full-apply`'s `processed` bucket
- **THEN** WRITE 2's group clears `runBaseline` as a payload write and commits `status: in-review`, and
  the run continues to the next iteration

#### Scenario: Plan-convergence commits `planned` under phase:plan

- **WHEN** under `phase:plan` an epic's `/ptp:full-plan` reaches plan-and-dual-review convergence for every slice
- **THEN** WRITE 2's group clears `runBaseline` and commits `status: planned` via `in-progress` → `planned`, no code having been applied, and the run continues

#### Scenario: Non-convergence is unchanged

- **WHEN** an epic's `/ptp:full` leaves a slice in `applied (review pending)`
- **THEN** WRITE 2's group appends the terminal-state line to `notes`, clears `runBaseline`, commits
  `status: blocked`, and halts the whole run

#### Scenario: A partial WRITE 2 cannot produce `in-review`

- **WHEN** WRITE 2's body write lands but its `status` commit does not
- **THEN** the entry is still `in-progress`, `in-review` (or `planned` under `phase:plan`) having been the group's single last dispatch,
  and no `done` value is reachable by this runner on any path

### Requirement: The terminal report names `in-review` as the resting state of every processed epic

The four backlog-level buckets SHALL be unchanged in name, meaning, and count. The `processed` bucket's **entry status** SHALL be `in-review` (never `done`) under `phase:full` and `planned` under `phase:plan`. The `halted`, `take-failed`, and `never-started` rows SHALL be unchanged. The report SHALL name the **phase in effect** (a report sentence, not a tenth field; the required-field list stays **nine**).

The report SHALL state that **`processed` means the runner finished with the epic, not that the epic is finished** — its entry is `in-review` under `phase:full` or `planned` under `phase:plan`, and `/ptp:backlog-continue` settles it.

**The nested "stopped at plan convergence — the apply phase was never entered" shape SHALL be labelled by phase-and-outcome, not by the shape alone.** It is a **halt** under `phase:full` (a failure); but under `phase:plan` a plan-converged epic is `processed`/`planned` with its nested `/ptp:full-plan` report labelled a **deliberate** stop, while a plan that did not converge is `halted`/`blocked` labelled "failed to converge".

Entries already `in-review` before the invocation began SHALL sit **outside** the four buckets, and under `phase:plan` entries already `planned` SHALL likewise sit outside them, alongside those already `done`,
`cancelled`, or `blocked`: the invocation neither processed them nor could have reached them.

The restatement that nothing was committed and nothing was archived SHALL additionally state that every
epic in `processed` is therefore `in-review` (under `phase:full`) or `planned` (under `phase:plan`) rather than `done`, awaiting `/ptp:backlog-continue`. The
next-step pointers SHALL gain `/ptp:backlog-continue` as the way to settle a processed epic, alongside the existing pointers to `/ptp:backlog`, `/ptp:backlog-edit <id>`, and a re-run of
`/ptp:backlog-run`.

#### Scenario: A fully successful run reports every epic as `in-review`

- **WHEN** a three-round `phase:full` run converges all three epics
- **THEN** all three appear in `processed` with entry status `in-review`, the report restates that
  nothing was committed or archived, and it points at `/ptp:backlog-continue` as the settling command

#### Scenario: A fully successful phase:plan run reports every epic as `planned`

- **WHEN** a three-round `phase:plan` run reaches plan-convergence for all three epics
- **THEN** all three appear in `processed` with entry status `planned`, and the report names the phase in effect and labels each nested report a deliberate stop, not a failure

#### Scenario: A pre-existing `in-review` entry is outside the buckets

- **WHEN** a run begins with one entry already `in-review` (or, under `phase:plan`, already `planned`) from an earlier invocation
- **THEN** that entry appears in none of the four buckets, and the report does not classify it as
  `never-started`
