# 0046_02_ready-split-consumer-alignment

## Why

`0046_01_status-enum-and-default-columns` splits the old `pending` status into **`backlog`** (parked) and
**`ready`** (runnable) and redefines the ready set as the `ready` entries. It owns the schema, the default
board-option table, the ready-set definition, and the transition table — and **nothing else**. Every other
surface in the plugin still says `pending`: the runner's take, the view's empty-ready-set sentence, the
adder's committed status, the editor's legal-transition summary, the write path's worked example and its
orphan repair, and nine places in the `backlog-run` capability spec.

Left un-aligned, the plugin contradicts itself on the one field that decides what runs. `/ptp:backlog-add`
would still commit a status the schema no longer has; the runner would still describe its take as
`pending → in-progress` while the table says `ready → in-progress`; and the write path's rule for *which
board option a commit writes* would still be justified by a `Todo` example the default table no longer
contains. A rename whose owner lands without its consumers is worse than no rename: it produces a store
whose entries no writer can legally transition.

## What Changes

- **`skills/ptp-backlog-write/SKILL.md`** — the commit-target selection rule (*Which `Status` option the
  commit writes*) is restated over the new rows, its five-value enum reference made count-neutral, and its
  `pending`/`Todo` worked example replaced by a `ready`/`Ready` one with the `/ptp:backlog-add` case
  (`backlog`/`Backlog`) named alongside it. The **orphan repair** re-targets to the intended **`backlog`**
  (see *Assumptions*), and the `runBaseline`-clear grounds 3 and 4 re-target their `pending` residuals to
  **`ready`**, the take now consuming only `ready` entries.
- **`skills/ptp-backlog-run/SKILL.md`** — the ready set it consumes, its two "the ready set **is** the
  `pending` entries" derivations, its under-supply condition, its runner-only transition row
  (`ready → in-progress`), its WRITE-0 stranded-baseline statements, and its `take-failed` /
  `never-started` bucket status cells all move to `ready`.
- **`skills/ptp-backlog-continue/SKILL.md`** — its statement that `ptp-backlog`'s table permits only
  `blocked → pending` out of `blocked`, and its zero-candidate refusal's "already reset to `pending`"
  aside, move to `ready`. Its report shape 1 additionally stops claiming the `blocked → done` transition
  **made** other epics ready — the wording the `backlog-continue` delta forbids — and points at the ready
  set the store already holds. Its four **positional** citations of the transition table (*row 8 under
  guard 3*) name the `blocked → done` transition instead, a form no row insertion can invalidate
  (`design.md` §7).
- **`commands/backlog-add.md`** — the behavioral heart of this slice. A freshly added epic commits
  **`status: backlog`**, not `ready`: it is recorded, not scheduled. The frontmatter `description`, the
  commit-is-the-status paragraph, *Entry composition*, and the report's status assertion (including the
  `unresolved-commit` "SHALL NOT assert `pending`" clause) all change accordingly.
- **`commands/backlog-edit.md`** — its delegated-methodology guard summary names the guards it is subject
  to by their new rows and gains the split's two new user-performed transitions, `backlog → ready` and
  `ready → backlog`, as this command's own.
- **`commands/backlog.md`** — the empty-ready-set sentence stops meaning "no `pending` entry remains", and
  the withheld-advisory paragraph's "would name **all five** statuses" becomes count-neutral.
- **`commands/backlog-run.md`** — its ready-set prose already delegates and needs no status value; the
  edit is a verification that it introduces none.
- **Spec deltas** — seven MODIFIED requirements in `backlog-run`, one in `backlog-continue`, and five in
  `backlog` (added at code review — see *Design*). No ADDED and no REMOVED requirement in any of the
  three: this slice creates no obligation, it re-points existing ones.

## Context

Part of splitting "refactor the plugin to use default GitHub Projects columns Backlog / Ready / In
Progress / In Review / Done, with ready-to-run defined by the Ready column" into slices
`0046_01_status-enum-and-default-columns`, `0046_02_ready-split-consumer-alignment`,
`0046_03_in-review-stage-transitions`, `0046_04_board-setup-docs-and-migration`. This slice depends on
`0046_01`.

The backlog store is one GitHub Projects v2 board per repository. `skills/ptp-backlog/SKILL.md` owns the
entry model, the status transition table with its guards, the recovery-and-reconciliation machinery, and
the ready-set definition; `skills/ptp-backlog-write/SKILL.md` owns how a write is dispatched onto the
board and which `Status` option a commit selects; `skills/ptp-backlog-run/SKILL.md` and
`skills/ptp-backlog-continue/SKILL.md` own the runner and the resume path; and the four `commands/backlog*`
files are their front doors. Every one of those consumes `status` and none of them owns it.

`0046_01` is being planned concurrently. This slice is written against its **fixed contract** — the seven
values `backlog`, `ready`, `in-progress`, `in-review`, `done`, `blocked`, `cancelled`; the default table
`backlog → Backlog`, `ready → Ready`, `in-progress → In Progress`, `in-review → In Review`, `done → Done`,
`blocked → Blocked`, `cancelled → Cancelled`/`Canceled`; the ready set as the `ready` entries in unchanged
canonical order; and the rewritten transition table in which the take is `ready → in-progress` and
`backlog ↔ ready` are user rows performed through `/ptp:backlog-edit`.

## Goals

- **No surface in this slice's scope** names `pending` as a `status` value. The only surviving *pending* in
  those files is `ptp-full-apply`'s per-slice bucket `applied (review pending)` and `/ptp:backlog`'s
  English "a pending run baseline", neither of which is a status. The goal is scoped deliberately: three
  further shipped surfaces name `pending` as a status and are **not** this slice's —
  `skills/ptp-github-projects-mcp/SKILL.md` and `skills/ptp-config/SKILL.md` carry the
  `backlog.statusOptions` member set, which `0046_01` widens to all seven keys (`design.md` §0), and
  `README.md` is `0046_04`'s. This slice reports them, never edits them.
- `/ptp:backlog-add` produces an entry `/ptp:backlog-run` will **not** take, and its report says so.
- `/ptp:backlog-run`'s take, `/ptp:backlog-edit`'s legal transitions, and `ptp-backlog`'s table agree on
  every row, with the table cited and never copied.
- The write path's option-selection rule is justified by an example the **new** default table actually
  produces.
- The `backlog-run` and `backlog-continue` capability specs contain no `pending` status value — measured on
  the **normative requirement bodies**, the text `/ptp:archive` syncs into `openspec/specs/`. The deltas'
  explanatory preambles quote the old value on purpose, to say what is being re-pointed and what is
  deliberately not; they are not part of the capability and are not swept.

## Non-goals

- **No ownership is moved.** The schema, the enum and its count, the default option table, the ready-set
  definition, and the transition table stay `0046_01`'s. This slice cites them and restates none.
- **No `in-review` behavior.** `0046_01` leaves `in-review` with no performer; giving it one is
  `0046_03`'s. No surface here writes, reads, or transitions through it, and none claims it is unreachable
  — it is a documented gap, not a defect.
- **No README and no migration note** — `0046_04`'s.
- **No new status, no new guard, no new problem code, no new refusal, no new terminal state, no new
  bucket.** Every edit is a re-pointing of an existing rule.
- **No change to canonical order, to the write sequence and its stages, to the status-commit invariant, to
  the journal's outcomes or verdicts, or to the recovery machinery's shape.**
- **No repair of the stale `openspec/backlog.json` references** the `backlog-run` capability spec still
  carries from before the `0042` board migration. Known, recorded, deliberately out of scope.

## Assumptions

Recorded rather than asked, per the decomposition. Each is a settling destination that used to be
`pending` and now has two candidates.

1. **Recovery and reset destinations settle to `ready`, not `backlog`.** `ptp-backlog`'s row 4
   (`disown` / `rerun anyway`), row 5 (the gated `blocked` reset) and row 7 (the `cancelled` revival) all
   act on an epic a human has **already deemed runnable** — the reset and the revival are explicit user
   acts of putting work back in flight, and `rerun anyway` is a user accepting duplication in order to run
   it again. Settling them to `backlog` would silently park work the user just asked to resume. The rows
   themselves are `0046_01`'s to write; this slice only assumes that value where its own surfaces
   **reference** those outcomes.
2. **The orphan repair settles to `backlog`, not `ready` — a deliberate divergence from assumption 1, and
   the reason is the slice's own behavioral heart.** The orphan is a **creation** residual: W1 landed and
   the commit did not, and the only creating writer is `/ptp:backlog-add`, whose intended commit is now
   `backlog`. `ptp-backlog-write` already words the repair as *the intended `pending`* — *intended* by the
   operation that produced the orphan — so re-pointing it to `backlog` is following the existing wording,
   not overriding it. Repairing to `ready` would make a **half-failed** add runnable while a **successful**
   add is not, inverting the one behavior this slice exists to establish.
3. **The runner's residual states settle to `ready`.** A stranded WRITE-0 baseline sits on an entry the
   runner took from the ready set, so it sits on a `ready` entry; a `never-started` entry is one the
   invocation never reached out of that same set.

## Alternatives considered

**Fold this into `0046_01`.** One diff, no cross-slice contract to honor. Rejected: it would put the owner
of the enum and every consumer of it in one review, and the two have genuinely different failure modes —
an owner bug is a wrong contract, a consumer bug is a drifted citation. The decomposition's whole premise
is that the consumer sweep is reviewable on its own.

**Make `/ptp:backlog-add` commit `ready`** and keep `backlog` as a status only `/ptp:backlog-edit` can set.
Smallest possible behavior delta, and no add ever "disappears". Rejected outright: it contradicts the
user's second sentence, under which items in Backlog are explicitly **not yet ready**, and it would leave
`backlog` reachable only by a demotion nobody would perform.

**Add a `ready:` token to `/ptp:backlog-add`** so a caller can opt into an immediately-runnable add.
Tempting, and cheap. Rejected as scope: it is a new user-facing surface with its own grammar, refusal, and
report obligations, in a slice whose whole claim is that it adds nothing. `/ptp:backlog-edit` already
performs `backlog → ready`, so the capability exists; only its ergonomics do not, and that is a separate
proposal.

**Sweep `pending` mechanically to `ready` everywhere.** Fast, and wrong three times over: it would rename
`applied (review pending)`, rewrite `/ptp:backlog`'s English "a pending run baseline", and — worst — make
`/ptp:backlog-add` produce runnable entries, which is precisely the behavior being removed. The sweep is
recorded as a **forbidden** implementation strategy in `tasks.md` rather than left as an obvious shortcut.

**MODIFY every requirement in `backlog-run` that mentions the ready set**, including *Ready-set computation
and ordering are consumed from `ptp-backlog`, never redefined*. Rejected: that requirement names no status
and its content is *cite the owner*; modifying it would restate `0046_01`'s definition inside a consumer
capability, which is the exact drift it exists to prevent.

**ADD a single "terminology alignment" requirement** to `backlog-run` instead of seven MODIFYs. Much
smaller delta. Rejected because the old requirement bodies survive verbatim into the main spec at archive
time, so the capability would then carry both `pending` and `ready` as normative, with a meta-requirement
telling a reader which to believe.

## Design

The full reasoning is `design.md`; this is its summary, and on any divergence `design.md` wins.

**One substitution table, no implementer judgment (`design.md` §1).** Every `pending` in scope resolves
through a fixed row: the ready set's membership, the take, `never-started` / `take-failed` statuses, the
stranded WRITE-0 host entry, the recovery and reset destinations, and the `runBaseline`-clear grounds all
become **`ready`**; `/ptp:backlog-add`'s committed status and the orphan repair's target become
**`backlog`**; `applied (review pending)` and `/ptp:backlog`'s "a pending run baseline" are **unchanged**,
being English rather than statuses; and every statement of the enum's **size** is removed rather than
renumbered. An occurrence no row covers is a **STOP**, not a choice.

**The two `backlog` destinations are the design (`design.md` §§2–3).** `/ptp:backlog-add` commits
`backlog` because an added epic is *recorded, not scheduled*; the orphan repair follows it because an
orphan is a half-finished **creation** and `/ptp:backlog-add` is the only creating writer, so repairing to
`ready` would make a failed add runnable while a successful one is not. Everything else settles to `ready`
because it acts on work a human has already asked to run.

**Count neutrality (`design.md` §4).** A consumer refers to *the schema's `status` enum* and never to how
many values it holds; the count survives only in `0046_01`'s owner text. Counts these files genuinely own
— journal outcomes, terminal verdicts, write groups, buckets, loop-terminal states — are untouched.

**The write path's worked example is rebuilt, not renamed (`design.md` §5).** The old `pending`/`Todo`
example has no rows left under the new default table, so the `ready` row (resolving to `Ready` on a
documented board, which is what rejects *always write the row's first name*) replaces it, with the
`backlog` row named beside it as `/ptp:backlog-add`'s commit.

**Delta shape (`design.md` §6).** Seven MODIFIED requirements in `backlog-run` and one in
`backlog-continue`; no ADDED and no REMOVED. Each modified body is reproduced verbatim except for §1's
substitutions, and *Ready-set computation and ordering are consumed from `ptp-backlog`, never redefined*
is deliberately **not** modified — it names no status and its content is the citation that keeps the
definition `0046_01`'s.

**`backlog` capability delta (added at code review — see `reviews/full.json`).** `0046_01`'s `backlog`
delta explicitly deferred four requirements to this slice: `/ptp:backlog-add`'s creation, the
creation-orphan repair, the status commit's option selection, and the `runBaseline`-clear grounds. This
slice's own code-review pass (Phase 1, `PHASE1_CAP`) found that no `backlog` delta had actually been
authored to close that gap, leaving `openspec/specs/backlog/spec.md` still requiring `status: pending`
after archive — a value the widened enum no longer has. `specs/backlog/spec.md` now carries **five**
MODIFIED requirements: those four, plus the `runBaseline`-clear requirement, whose two `pending` grounds
`0046_01` did not enumerate but which this slice re-points in `skills/ptp-backlog-write/SKILL.md` all the
same. Each body reproduces the current spec verbatim except for the pending-to-backlog/ready substitutions
the shipped surfaces already carry, plus the scenarios documenting behavior this slice added (the "not yet
ready to run" report line, the `backlog` row's identical resolution behavior, and the settled-`ready`
entry's baseline). **No scenario is removed**: every scenario the current spec carries on those five
requirements survives, so the delta narrows no obligation.

## Impact

- **Spec capabilities:** `openspec/specs/backlog-run/spec.md` (seven MODIFIED requirements),
  `openspec/specs/backlog-continue/spec.md` (one MODIFIED requirement), `openspec/specs/backlog/spec.md`
  (five MODIFIED requirements — added at code review, closing `0046_01`'s deferred gap). Deltas ship under
  `specs/` in this change folder.
- **Shipped surfaces:** `skills/ptp-backlog-write/SKILL.md`, `skills/ptp-backlog-run/SKILL.md`,
  `skills/ptp-backlog-continue/SKILL.md`, `commands/backlog-add.md`, `commands/backlog-edit.md`,
  `commands/backlog.md`, `commands/backlog-run.md`, and `commands/backlog-continue.md` — the last for its
  two positional row citations only (`design.md` §7).
- **Deliberately not this slice's:** `skills/ptp-github-projects-mcp/SKILL.md` and
  `skills/ptp-config/SKILL.md` (the `backlog.statusOptions` member set, `0046_01`'s) and `README.md`
  (`0046_04`'s). Each still names `pending`; the sweep reports them and edits neither.
- **Backwards compatibility: breaking, inherited.** The break is `0046_01`'s — the enum widens and `Todo`
  stops being a default option name. This slice adds **one** behavior change of its own: a
  newly-added epic is no longer taken by the next `/ptp:backlog-run`. That is the requested behavior, and
  the recovery is one `/ptp:backlog-edit` performing `backlog → ready`.
- **Store migration:** none performed here. Entries already carrying the board's old `Todo` option are
  `0046_04`'s migration note.
- **Telemetry:** none. No write point, record shape, or span attribute changes.
- **Upstream:** depends on `0046_01_status-enum-and-default-columns` and MUST be applied after it.
- **Downstream:** `0046_03` and `0046_04` both depend on this slice.

## Risks & edge cases

- **`0046_01` lands with different wording than its fixed contract.** The mitigation is that every task
  here **cites** `0046_01`'s text rather than copying it, and `tasks.md` opens with a STOP: if the applied
  `0046_01` does not carry the seven values, the `ready` ready set, and the `ready → in-progress` take,
  this slice stops rather than adapting.
- **`0046_01` may not re-target the recovery-disposition destination cells inside
  `skills/ptp-backlog/SKILL.md`** (`disown` → `pending`, the guard-1 reset, the `cancelled` revival). Those
  cells sit in the transition table and the disposition table, which are `0046_01`'s files and sections —
  this slice must **not** edit them. If they still read `pending` when this slice applies, its own
  references would cite a value the owner no longer defines. `tasks.md` makes this a **verification step
  with a STOP**, not a silent fix.
- **A `pending` sweep would never surface a stale *row 8*.** Several consumers cite the transition table by
  **position**, and `0046_01` inserts two rows into it. A number that silently comes to name a different
  transition is a wrong citation with no renamed value to catch it, so `design.md` §7 makes the citation
  transition-named and `tasks.md` task 0 reads the applied ordering before either consumer is touched.
- **The two non-status senses of *pending* are easy to lose to a global replace.** Guarded explicitly by a
  hard rule in `tasks.md` and by a final `rg` assertion that both survive.
- **`/ptp:backlog-run` over a board of freshly-added epics reports an empty ready set.** Correct, and it is
  the visible face of the change; `/ptp:backlog`'s empty-ready-set sentence must therefore say *no entry
  carries the `ready` status* rather than *the backlog is empty*, and point at `/ptp:backlog-edit`.
- **An `in-review` entry is inert after this slice.** Nothing writes it and nothing takes it, so it is
  neither ready nor stale. No surface here claims it cannot occur — a human can drag a card into that
  column — and none of them treats it as a defect; it simply is not in the ready set.
- **The `backlog-run` spec's stale `openspec/backlog.json` wording is re-affirmed by being copied into a
  MODIFIED requirement.** Accepted and stated in the delta preamble; repairing it would turn a status
  rename into a store rename.

## Success criteria

- `npx -y openspec validate 0046_02_ready-split-consumer-alignment --strict` passes.
- `rg -n '\bpending\b' skills/ptp-backlog-write/SKILL.md skills/ptp-backlog-run/SKILL.md
  skills/ptp-backlog-continue/SKILL.md commands/backlog*.md` returns only `applied (review pending)` and
  `/ptp:backlog`'s "a pending run baseline".
- `commands/backlog-add.md` states `status: backlog` as the commit in its frontmatter `description`, its
  commit paragraph, *Entry composition*, and its report obligation, and its `unresolved-commit` clause
  forbids asserting `backlog`.
- `commands/backlog-edit.md` names `backlog → ready` and `ready → backlog` among the transitions it
  performs, and still copies no transition table.
- `skills/ptp-backlog-run/SKILL.md`'s runner-transition list reads `ready → in-progress`,
  `in-progress → done`, `in-progress → blocked`.
- `skills/ptp-backlog-write/SKILL.md`'s option-selection example resolves the `ready` row to the board's
  `Ready` option, and its orphan repair directs setting `Status` to the intended `backlog`.
- `skills/ptp-backlog-continue/SKILL.md` no longer states that the `blocked → done` transition **made**
  other epics ready — neither in report shape 1 nor in the ready-set-mention aside that describes it —
  matching the `backlog-continue` delta.
- No file this slice edits states a **count** of `status` enum values, `commands/backlog.md`'s
  withheld-advisory paragraph included.
- No file this slice edits cites a transition-table row by **position alone**:
  `rg -n 'row 8' skills/ptp-backlog-continue/SKILL.md commands/backlog-continue.md` shows every hit naming
  the `blocked → done` transition beside (or instead of) the number.

## Source

- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog\SKILL.md` — the owner of the enum, the ready set, the
  transition table, and the recovery machinery; cited throughout, edited by `0046_01` and never here.
- `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-write\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-run\SKILL.md`,
  `E:\git\AlmogMaayan\ptp\skills\ptp-backlog-continue\SKILL.md` — the three contracts being aligned.
- `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-run\spec.md`,
  `E:\git\AlmogMaayan\ptp\openspec\specs\backlog-continue\spec.md` — the capabilities this change deltas.
- `E:\git\AlmogMaayan\ptp\openspec\changes\archive\2026-08-01-0045_02_configurable-status-options\` — the
  precedent for a status-table change split across an owner and its consumers.
