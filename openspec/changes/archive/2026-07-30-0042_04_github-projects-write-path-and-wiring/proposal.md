# 0042_04_github-projects-write-path-and-wiring

## Why

Slices `0042_01`–`0042_03` deleted the dependency graph, moved the backlog's configuration and
capability preflight into place, and shipped the read path — the field mapping, the membership rule,
id allocation, the problem codes, and every reader. They deliberately left **every writer refusing**.
A backlog you can read and cannot write is not a backlog.

The reason the writers were left refusing is that the store cannot honour the contract they were
written against. Verified against installed tooling: `gh project item-edit` updates **exactly one
field value per invocation**; `item-create` takes only `--title` and `--body`; and GraphQL's
`updateProjectV2ItemFieldValue` sets one field of one item per mutation, with root mutation fields
executing **serially, with no transaction and no rollback**, so a mid-document failure leaves earlier
mutations applied. **There is no whole-document write at any layer under any client.**

So the published

> "Every accepted edge, every evidence line, and the invoking writer's own primary write land in ONE
> write."

and every "in the same write" clause descended from it are unachievable, and `/ptp:backlog-edit`'s
"if any step refuses, nothing is written" now holds for **refusals** only, never for **failures**. A
naive field-for-field translation would produce silent, undefined states: `in-progress` with a null
`runBaseline` (unreconcilable — there is nothing to diff), `cancelled` with a lingering baseline (a
permanent phantom no writer could ever clear), or a `pending` entry sitting in the ready set whose
`changeEpics` never recorded the attempt that produced it. Each is silent, and silence is the failure
mode this slice exists to remove.

This slice therefore ships the write contract the store actually permits, and wires every writer to
it. It is the last of the four, and it closes epic 0042 — **subject to the blocking cross-slice defect
named first under *Risks & edge cases***, which this slice surfaces rather than resolves and which no
decision available here can unblock. Until that defect is repaired by a change that owns
`0042_02`'s preflight record (or `0042_03`'s withholding), two of the four writers refuse on every
invocation and the epic is **not** closed. Every other part of this slice is independent of it.

## What Changes

- **A new skill, `ptp-backlog-write`**, is the single source of truth for how a backlog write is
  dispatched and what a partial failure means: the deterministic ordered write sequence with `status`
  last, the status-commit invariant that replaces atomicity, the backstop refusal of any operation
  writing `status` on more than one entry, the pre-dispatch snapshot and the per-field pre-write check
  (a detector, never a lock), the write journal with six exhaustive outcomes and six terminal
  verdicts, fail-stop with no compensating writes, the ambiguous-create scan, the orphan refusal, and the
  id-less item's **report-and-manual-repair** obligation — *not* a refusal: an item with no `Backlog ID` is
  an **unmanaged item** under `0042_03`'s landed membership rule and blocks no write at all.
- **The `runBaseline`-clear dispatch order is settled** — the clear is a payload write, the settling
  `status` write is the commit, and the accepted residual (`in-progress` with a null baseline) gets a
  two-layer detection rule and a four-part report obligation. Six published requirements are MODIFIED
  to match.
- **`/ptp:backlog-add` and `/ptp:backlog-edit` each change exactly one step** — their persistence step.
- **`/ptp:backlog-run` is wired** at all three write points (the take with its `runBaseline`, the link
  record, the terminal status), and gains: the halt-before-WRITE-2 decision when the link record lands
  partially, a new `store-write halt` terminal state at rung 0 above `halted`, a fourth backlog-level
  bucket `take-failed`, the capability preflight as an aborting precondition ahead of the branch
  guard, a sixth blast-radius announcement item naming the shared-board consequence, an every-rung
  listing of entries left `in-progress`, and the rename of `file-defect halt` to `store-defect halt`.
- **`/ptp:backlog-continue`'s guarded `blocked` → `done` resume is wired**, with its
  retain-by-planning-no-write clarification, its idempotent retry shape confirmed against partial
  failure, and a hard rule that a failed resume write is never reported as a finished epic.
- **`0042_03`'s writer refusal is amended, not orphaned.** That slice installed exactly one refusal per
  writer, worded over *the write path being unshipped*, and bound its successor to **amend that
  requirement rather than add a second**. This slice ships the write path, so a fourth delta retires that
  wording while carrying the **no-fallback** guarantee and the **one refusal per command** rule forward
  unweakened.
- **Four spec deltas** — `backlog`, `backlog-run`, `backlog-continue`, `backlog-github-projects` — and a
  README and manifest version bump.

## Context

The epic backlog moves from `openspec/backlog.json` to a GitHub Project as the **only** store.
Local-files support is removed entirely: there is **no dual-backend design, no abstraction layer, no
capability flags, and no `atomic: true|false` declaration**. The store is non-atomic, full stop, so
the ordered write sequence is simply **the** write contract rather than an exception to an atomic one,
and every requirement this slice writes is **unconditional** — none is backend-scoped, none carries a
reading rule, and none is made conditional on a resolved system.

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice depends on
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path.

A previous six-slice dual-backend attempt (`0041_01`–`0041_06`) was planned and fully reviewed, then
superseded. Its write-path and runner-wiring work is valid and is carried forward here, with every
trace of the dual-backend framing removed.

## Goals

1. Every backlog write is dispatched in a **fixed, derived order** with `status` last, so an entry
   never advertises a state its supporting fields do not yet back.
2. Every partial failure is **inert and exactly reported** — the journal names which fields landed and
   which did not, and no report asserts an outcome the writer does not have.
3. The `runBaseline` question is **settled explicitly**, with the accepted residual named, detected,
   and reported rather than discovered.
4. No compensating write exists anywhere in the write path.
5. Every inherited rule — the schema, the validator, writer eligibility, the transition table and its
   guards, the recovery and change-folder reconciliation machinery — is **cited, never restated**, and
   none is weakened.

## Non-goals

- **Locking, leases, or optimistic concurrency control.** The pre-write check is a detector layered on
  the user's attestation that no human is concurrently editing the board. A one-round-trip window
  remains and is named rather than closed.
- **Restoring atomicity by any mechanism** — no scratch item and pointer swap, no two-phase commit, no
  shadow entry.
- **A delete operation.** The backlog ships none, and this slice does not smuggle one in through the
  error path.
- **Any dependency concept.** No edge, no evidence, no rejection, no detection pass, no dependency
  filter in the take step, no starvation reasoning. `0042_01` deleted them and nothing here
  compensates.
- **A call ceiling.** Cost is reported, not capped.
- **Changing the change-folder machinery.** `runBaseline`, the change-prefix set, and reconciliation
  describe local change folders under `openspec/changes/`, not the store.

## Design

The full derivation is in `design.md`. In outline:

**Four dispatch stages per operation.** W1 creates the item and captures its board node id; W2 writes
the entry's `id`; W3 writes every remaining mapped field in the schema's canonical field order; W4 is
the **single** `status` write. W1 → W2 → W3 is physics twice over — nothing can be written onto an
item that does not exist, and an item with no `id` is unaddressable by every ptp command. W4 is last
because `status` is the only field that **publishes a transition**: it is what the ready set, every
guard's *from* row, writer eligibility, and the runner's take key on to decide what state an entry is
in. The order is **checked against every operation that writes `status`**, and `status`-last is
better-or-equal in every one and strictly better in nine of the twelve, the remaining three writing nothing but `status` and so having no order to choose — the enumeration being exhaustive over the status-writing operations, creation included, whose reverse order would place an empty entry in the ready set.

**A field is the unit of planning; a carrier is the unit of dispatch.** `0042_03`'s landed mapping puts
ten entry fields on six board carriers, and `description`, `changeEpics`, `attributionWarnings`,
`runBaseline`, and `notes` all on **one** — the item body. So planned rows sharing a carrier are dispatched
as **one** write of it and share its outcome. Three of the four consequences make the guarantees
**stronger**: the merge-written collections land together or not at all (so a split between them is
unreachable and the runner's lost-warning residual is a conditional, not a live outcome); the
`runBaseline` decision is unaffected and reduces to *body before `status`*, two genuinely distinct
carriers; and the pre-write check matters more, a blind carrier write dropping a concurrent edit to every
field that carrier holds.

**The status-commit invariant replaces atomicity.** No `status` write is dispatched until every
payload row has reached its intended value. Two consequences: a partial failure never advances an
entry's status, and a committed-partial state is unreachable by construction, nothing being dispatched
after W4. The second is a **derivation**, and it holds only while there is at most one `status` write
per operation — so a **backstop refusal** pins that: an operation that would write `status` on more
than one entry is refused before anything is dispatched, as an upstream contract violation.

**Two re-reads, and deliberately no third.** A pre-dispatch snapshot re-reads every pre-existing item
the operation will write to, plus every item's `id` when allocating, plus the creation-payload match
set when creating; every decision of the operation binds to it and to no earlier one. A per-field
pre-write check re-reads the one field immediately before dispatching it, for exactly two categories:
the merge-written collections and the commit field. Every surviving schema field is accounted for in
one of four buckets, so no reviewer can find an uncategorized field on which to hang a third check.

**The journal is the partial-failure contract.** One row per planned write, six exhaustive outcomes,
six terminal verdicts, fail-stop on the first failure or unknown, and no compensating writes on three
independent grounds. Ambiguity is resolved by **re-read, never by retry** — exact for a field write,
and resolved for an ambiguous creation by a **complete** board scan compared against the snapshot's
match set, which is what stops the operation writing its freshly allocated `id` onto a card it never
created.

**The `runBaseline` decision.** The clear is a payload write and the settling `status` write is the
commit. In **planning** order it is a row placed by canonical field order after `changeEpics` and
`attributionWarnings`, the two reconciliation appends — and it is **not** last among the payload rows,
canonical order putting `notes` after it. Under the landed mapping all four ride **one** carrier, the item
body, so they are **one dispatch**: the appends, the clear, and the halt path's `notes` line **co-land**,
and none is dispatched after another in time. What the decision actually governs is therefore **the body
write before the `status` write**, two genuinely distinct carriers. The accepted residual is an entry left
`in-progress` with a null baseline. The ground that makes that residual acceptable is a **derivation, not
a preference**: the clear is planned no earlier than every reconciliation append of the same operation and
the sequence is fail-stop, so the baseline can only be discarded once everything it was evidence *for* is
already durable — which co-landing satisfies **a fortiori**, and which the canonical-order argument would
still deliver were the fields ever split across carriers. The reverse order has no such guarantee and
produces three strictly worse residuals, one of them unrecoverable.

## Risks & edge cases

- **RESOLVED (was BLOCKING as of this slice's own review): degraded scope was the *standing* state as
  the siblings landed at that time, so `/ptp:backlog-add` and `/ptp:backlog-run` would have refused on
  every invocation.** `0042_03` establishes archive reachability **only** from `0042_02`'s preflight
  **record**, only where that record publishes it as a capability fact, and never by inference from the
  result set. `0042_02`'s record was subsequently **amended** to add a seventh field,
  `archiveReachable: true | false | "unknown"`, closing this gap: it is now established once during
  preflight from the resolved tool's schema (fail-closed — `false` is the expected default; `true` only
  where an explicit include-archived affordance is present). Task 1.4b remains the STOP-gate and should
  **re-verify `0042_02`'s current record shape at apply time** rather than trust this note blindly — but
  it is expected to resolve `archiveReachable` to a known value now, and `/ptp:backlog-add` and
  `/ptp:backlog-run` are expected to proceed rather than refuse unconditionally. Everything else in this
  slice was, and remains, unaffected: `/ptp:backlog-edit` and `/ptp:backlog-continue` consume neither
  withheld thing, and the whole write contract, journal, verdicts, and `runBaseline` decision are
  independent of archive reachability.

- **Partial failure mid-sequence.** The central risk, and the reason the slice exists. Mitigated by
  the ordering (`status` last makes every partial state inert), the journal (every row's outcome named
  exactly), fail-stop (nothing built on an unverified premise), and the verdicts (`unresolved-create`
  and `unresolved-commit` exist because every alternative would be a lie). The residual honestly
  accepted: an intermediate state is now **observable** on the board, where the file backend made it
  invisible. The guarantee is downgraded from *invisible* to *inert and reported*, and this slice
  claims exactly that and no more. Task 11.1 injects a failure at **every** dispatch position of every
  operation shape and walks the result.
- **Concurrent human board edits.** Adding or dragging a card is one click, where hand-editing a JSON
  file was deliberate. Three consequences are named rather than closed. (i) The pre-write check is a
  **detector, not a lock** — a one-round-trip window remains, and invoking a backlog writer is the
  user's attestation that no human is concurrently editing the board. (ii) **The board does not
  enforce the transition table; ptp's writers do** — a human dragging a card performs a transition no
  guard saw, and ptp neither prevents it nor claims to; the check on `status` is what stops ptp
  committing a transition whose *from* row the board has since invalidated. (iii) A human creating an
  identically composed card inside the ambiguous-create window is indistinguishable from the
  operation's own create, and a human **editing** the just-created card can make a completed scan
  record `failed` for a create that in fact landed — both fall under the attestation. **The backstop is
  weaker than a refusal, and is stated at its true strength.** `0042_03`'s landed membership rule makes a
  card with no (or whitespace-only) `Backlog ID` an **unmanaged item**: not an entry, not a validation
  problem, and **blocking no backlog write whatever** — that slice carrying a scenario named *A
  whitespace-only backlog id does not lock writers out* precisely to forbid the opposite reading. So a
  stranded card does **not** refuse a later write and will **not** surface loudly by doing so. The only
  channels that surface it are the view's **unmanaged-item list** and the producing operation's own
  terminal report, and neither compels action — which is why this slice puts the weight on the report
  obligation: it names every such item by board node id and title and states both repairs. The distinct
  **`malformed-entry` on `id`** case — an id that is non-empty and malformed — *is* an entry, *is* a
  defect, and *does* refuse every backlog write until repaired; that rule is untouched, and the two
  objects are never merged.
- **API rate limits and timeouts.** One operation is now O(fields) calls instead of one write, so
  transport failure stops being rare. Only unambiguously **pre-application** classes are retried — a
  rate-limit response that performed no mutation, a connection refused, a DNS failure — with bounded
  attempts and backoff. An **ambiguous** outcome (a timeout, a 5xx, a connection closed mid-request) is
  **never retried**; it is resolved by re-reading the single field. When the verification read itself
  cannot be completed within its bounded budget, the row is `unresolved` — the honest floor — and the
  operation halts. Reads may be retried freely because a read is idempotent and cannot half-apply.
  Cost is **reported, not capped**: a ceiling refusal would make a legitimate large operation
  impossible with no safe alternative.
- **Sibling delta collision.** Slices `0042_01`–`0042_03` also emit deltas onto the `backlog`
  capability, and `0042_03` in particular leaves the very writer requirements this slice modifies in a
  refusing state. Two requirements MODIFIED by two slices archive correctly only in dependency order,
  and only if the later text is written against the earlier's post-state. Mitigated by tasks 1.1–1.8,
  which are STOP-gated preconditions that re-read every sibling's landed text and reconcile against it
  before a line is written — the same pattern the superseded `0041_05` used for its own cross-slice
  gates.
- **A premise about the board that is assumed rather than observed.** That creating an item does not
  populate the mapped `status` field is a claim about the **project**, not about the client's flags: a
  single-select default or an "item added to project" automation could populate it. If either can,
  creation itself publishes a state, the commit stage stops being the commit point, and a default
  parsing as `pending` would place an incomplete entry in the **ready set** before its payload
  landed — a failure no later stage can undo. Task 1.6 is a STOP-gate on it, and the invariant is
  claimed **given** that gate rather than derived from the create call.
- **An orphan item withholds the ready set for the whole backlog.** An item whose creation landed but
  whose `status` never did has an absent required field, which is structural. That is loud and
  fail-safe and it **stays**: no default is invented, and no compensating delete is offered. The
  mitigations are that the orphan is addressable by backlog id once its `id` landed, that the report
  names it, and that the repair is stated **in order** — restore the payload first, set `Status` last —
  because the other order reintroduces by hand precisely the state the write path refuses to create.

## Impact

- **New:** `skills/ptp-backlog-write/SKILL.md`.
- **Modified skills:** `skills/ptp-backlog-run/SKILL.md` (dispatch mapping, the three halt rules,
  `store-write halt`, `take-failed`, the `store-defect halt` rename, the five-step preconditions, the
  sixth announcement item, the every-rung listing, the widened re-read window, the shared-board
  fan-out ground); `skills/ptp-backlog-continue/SKILL.md` (the preflight precondition, the resume
  write's stage mapping, retain-by-planning-no-write, the partial-write retry, one hard rule, one
  report shape).
- **Modified commands, one step each:** `commands/backlog-add.md` (persistence),
  `commands/backlog-edit.md` (persistence), `commands/backlog-run.md` (preconditions plus the
  terminal-state/bucket/announcement citations), `commands/backlog-continue.md` (preconditions).
- **Spec deltas:** `backlog` (10 ADDED, 6 MODIFIED), `backlog-run` (7 ADDED, 8 MODIFIED),
  `backlog-continue` (3 ADDED, 2 MODIFIED), `backlog-github-projects` (1 MODIFIED) — 20 ADDED and 17
  MODIFIED requirements in all.
- **Docs and manifests:** `README.md` gains a `ptp-backlog-write` skills-table row, refusal notes on
  the four writers' quick-reference lines, and a version-history entry;
  `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` take a patch version bump and no
  other change.
- **Not touched:** `skills/ptp-parallel-fanout/SKILL.md`, `skills/ptp-branch-guard/SKILL.md`,
  `skills/ptp-codex-mode/SKILL.md`, `skills/ptp-run-at-model/SKILL.md`, and the change-folder
  reconciliation machinery — all referenced, none modified.
- **No code.** This repository ships prose contracts; there is no source file and no test runner, so
  every gate is an explicit verification step and five mandatory desk-simulations.

## Success criteria

1. Every write is dispatched in the fixed order with `status` last, and no operation writes `status`
   on more than one entry.
2. Every partial failure is reported with its journal in full and exactly one named verdict; none is
   summarized as "partially applied", and none asserts an outcome the writer does not have.
3. A settling edit's `runBaseline` clear precedes its status commit; the residual it can leave is
   detected by the two-layer rule and named by the four-part report obligation, the cleared value
   included verbatim.
4. No compensating write exists anywhere in the write path, and no case in the desk-simulations issues
   one.
5. The runner halts before the terminal write on a partial link record, reports the shape it is
   deliberately leaving, and names the clause that will surface it to a resuming invocation.
6. `store-write halt` sits above `halted` in the ladder; `take-failed` is the fourth backlog-level
   bucket; the preflight aborts ahead of the branch guard in both writer commands.
7. A user who reads only the terminal report of a failed operation knows exactly which fields landed,
   what the entry's status is, and what to do next.
8. `npx -y openspec validate 0042_04_github-projects-write-path-and-wiring --strict` passes, and the
   uniqueness and dead-model sweeps come back clean.
9. `0042_03`'s *while the write path is unshipped* refusal is **amended, not left standing**, with its
   no-fallback guarantee and its one-refusal-per-command rule carried forward unweakened, and no writer
   refusal anywhere is worded over the write path being unshipped.

**Criteria 1–7 are scoped by the blocking defect in *Risks & edge cases*.** They describe the write path
this slice specifies, and they are met for `/ptp:backlog-edit` and `/ptp:backlog-continue` outright.
For `/ptp:backlog-add` and `/ptp:backlog-run` they are met **only once** the archive-reachability blocker
is repaired: until then both refuse before dispatching, so no report of this slice may present them as
working, and no report may claim epic 0042 is closed.

## Source

`openspec/changes/0042_04_github-projects-write-path-and-wiring/brainstorm.md`.

Preserved prior work carried forward, with all dual-backend framing removed:
`openspec/superseded/0041_05_github-projects-write-path/design.md` (the ordered write sequence, the
status-commit invariant, the journal and its verdicts, the re-read rules, fail-stop, the
ambiguous-create scan, the orphan refusal) and
`openspec/superseded/0041_06_github-projects-runner-wiring/design.md` (the three runner write points,
the partial-link-record crash shape and the halt decision, the new terminal rung, the `take-failed`
bucket, and the analysis this slice settles into the `runBaseline` decision).

Part of splitting the GitHub-Projects-backlog migration into slices 0042_01_drop-dependency-graph,
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path,
0042_04_github-projects-write-path-and-wiring. This slice depends on
0042_02_github-projects-config-preflight, 0042_03_github-projects-read-path.
