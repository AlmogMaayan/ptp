# Design — `0046_04_board-setup-docs-and-migration`

This slice is mostly transcription. Four decisions are worth recording, because an implementer could
reasonably choose otherwise and the choice is not recoverable from the tasks alone.

## §0. What this slice is written against

`0046_01`, `0046_02`, and `0046_03` are **applied** before this slice runs — that is, their edits are on
the working branch. Whether they are **archived** yet is irrelevant and is deliberately *not* a
precondition: the four slices ship together, so in the normal epic flow none of them is archived until
the whole epic is. Accordingly `tasks.md`'s preflight checks the **applied surfaces** (`skills/`,
`commands/`), never the archive. Their end state, as this slice assumes it:

- The entry `status` enum has **seven** values: `backlog`, `ready`, `in-progress`, `in-review`, `done`,
  `blocked`, `cancelled`.
- The **default** board-option table maps `backlog`→`Backlog`, `ready`→`Ready`,
  `in-progress`→`In Progress`, `in-review`→`In Review`, `done`→`Done`, `blocked`→`Blocked`,
  `cancelled`→`Cancelled`/`Canceled`. **`Todo` is no longer a default name for any status.**
- The **ready set** is the entries whose `status` is `ready`.
- `/ptp:backlog-add` creates entries at `backlog`.
- `/ptp:backlog-run` moves a converged epic to `in-review` (it still never archives or deploys);
  `/ptp:backlog-continue` moves `in-review` → `done` once every prefix in `changeEpics` is settled.

**Binding rule: the default table is `0046_01`'s, not this slice's.** Wherever the README echoes it, the
implementer transcribes it from the applied `skills/ptp-backlog/SKILL.md` §*The `status` option table*.
If that section still shows five rows, `0046_01` has not been applied — **STOP and report**; do not adapt
this slice to the pre-`0046` text and do not invent the names from this document.

## §1. Where the migration note lives, and what shape it takes

**Decision: a `####`-level subsection titled *Migrating a board built before this release*, placed after
the whole *One-time board setup* material — the table **and** the paragraphs that explain it, including
the *"Two consequences follow"* one — and immediately before `### backlog.statusOptions`.**

The "whole material" boundary is deliberate and not interchangeable with "right after the table":
dropping a `####` heading between the table and its own explanatory paragraphs would orphan them under
the migration heading, where they do not belong. `tasks.md` task 2 states the same boundary.

Rationale: the reader who needs it is looking at a board that stopped working, and the page they land on
is the setup section. A top-level section would be more discoverable in a table of contents and less
discoverable at the moment of need. Placing it before `### backlog.statusOptions` also means the reader
meets the *problem* immediately before the *second remedy*, so the forward reference to that key is one
paragraph long instead of a cross-page jump.

**Required statements, all four, none hedged:**

1. **ptp still creates nothing and reorders nothing** — no project, no custom field, no `Status` option,
   no card — and this epic did not change that. The migration is entirely the user's board edit or the
   user's config key.
2. **An old board keeps working only insofar as its option names still match the new default table.**
   The names that still match are **every accepted spelling** the applied default table retains for
   `in-progress`, `done`, `blocked` and `cancelled` — which today means the lowercase spellings
   (`in-progress`, `done`, `blocked`, `cancelled`) **as well as** the display ones (`In Progress`,
   `Done`, `Blocked`, `Cancelled`/`Canceled`). Name them from the **applied** table, not from this list:
   a reader whose board carries the lowercase spelling must be able to see their own column in the
   sentence, or the note has failed the one reader it is for.
3. **`Todo` no longer maps to anything by default**, and `pending` is no longer a status value at all.
   Entries sitting on such an option are reported by `/ptp:backlog` as a defect on `status` and the ready
   set is withheld until they are settled — cited to `ptp-backlog`, whose problem vocabulary is
   authoritative, and **not** restated with a code name here.
4. **Two supported remedies, both stated in full:** rename/add the board's columns to the new names, or
   set `backlog.statusOptions` to restore the old spellings (e.g. put `Todo` back on the `backlog` row).

**Plus the consequence a pure rename does not cover**, which is the honest part and must not be omitted:
the `Backlog`/`Ready` split is a **workflow change, not a rename**. A board that renames `Todo` →
`Backlog` will find every previously-runnable epic sitting in `Backlog`, where `/ptp:backlog-run` will
**not** pick it up; those epics have to be moved to `Ready` deliberately, which is the point of the split.
A user who wants the old behavior back in one step sets `backlog.statusOptions` with `ready: "Todo"`
instead — mapping the old column onto the *runnable* status rather than the parked one.

## §2. Presenting `Blocked` and `Cancelled` against five ordered columns

The epic's headline is five columns in a stated order, but the enum has seven values and a board missing
an option for a status hits the write path's missing-option refusal. Both facts have to be on the page
without making the setup instruction read like seven columns to drag cards through.

**Decision: one instruction, two tiers.** The `Status` field gets seven options; the **first five**, in
the stated order, are the workflow columns a card moves through — Backlog → Ready → In Progress →
In Review → Done. `Blocked` and `Cancelled` are named separately as options **ptp writes** when a run
halts or an epic is cancelled, so a user understands why they must exist without expecting to use them by
hand. The order requirement applies to the five; `Blocked` and `Cancelled` may sit anywhere.

Rejected: (a) listing all seven as ordered columns — misrepresents the workflow and implies a card
travels through `Blocked`; (b) mentioning only the five and letting the missing-option refusal teach the
rest — that is exactly the "discovered rather than documented" failure this slice exists to prevent.

The row must also keep `Cancelled` / `Canceled` as two accepted spellings, so a board carrying only
`Canceled` does not read as broken.

## §3. Who owns the version bump

**Decision: this slice owns the single lockstep bump and appends exactly one version-history row covering
all four `0046` slices.**

Rationale: `plugin-docs` requires the two manifests to move in lockstep with a version-history entry, the
four slices ship together, and the `0039` slices set the precedent that *one* bump covering a
multi-slice epic satisfies it. This slice is last, so it is the only one that can describe the whole
epic accurately.

**Two guards, and the boundary between them.** First, **no row for a previously released version is
rewritten**: the README's own note above the table says rewriting history makes it false rather than
current, and that applies to this slice as much as to any other. Second, **if a sibling already added a
`0046` row and bumped the manifests**, this slice **extends that row** to cover what it left out and
leaves the manifests at the version the sibling chose — it never adds a second row for the same epic and
never bumps twice.

These do not conflict, and the distinction is the whole point: an unreleased `0046` row authored by this
epic's own sibling **is not history** — it is this epic's single row, mid-authorship. Extending it is how
the "exactly one row per epic" rule is honored; adding a second `0046` row instead would be the real
falsification. The no-rewrite invariant binds every row **below** the `0046` row (`0.2.26` and older),
absolutely and with no carve-out.

The row must lead with **BREAKING**, in the style of the `0.2.25` row, because `Todo` ceasing to map is a
breaking change for an existing board, and must point at the migration subsection by name.

## §4. How the residual front-matter sweep defers to its owners

The targeted sweep over `commands/*.md` and `skills/*/SKILL.md` `description:` front matter finds exactly
two stale strings today:

| Surface | Stale text | Owner |
|---|---|---|
| `commands/backlog-add.md` | "writes a single **pending** entry" | `0046_02` |
| `skills/ptp-backlog/SKILL.md` | "the ready-set definition — the **pending** entries in the board's creation-stamp order" | `0046_01` |

Neither is this slice's to author. **Decision: the sweep is verify-first.** Re-run the grep at apply
time; for each hit, fix it **only if** the owning slice was applied and left it stale, and make the fix
the minimal name substitution the owner's own text already implies — never a new bound, never a
re-decision. Anything that is not plainly a doc-surface leftover (a rule statement, a spec sentence, a
transition row) is **reported, not edited**.

No `Todo` occurs in any front matter today; the sweep still checks, because `0046_01`/`02` may introduce
one.

## §5. What `plugin-docs` gains, and why it gains anything

`openspec/specs/plugin-docs/spec.md` today constrains `/ptp:archive-and-deploy`, the selector grammar,
the codex config placeholder, and the telemetry surface. It constrains **none** of the backlog
documentation — which is why `0045_01` and `0045_02` could both change the board-setup table with no
delta at all.

Two requirements are added, deliberately narrow:

1. **The board-setup instructions and the default option table.** Bound to the five-column order and to
   the absence of `Todo` as a default, and explicitly bound to *not* claiming ptp creates or reorders
   anything.
2. **The migration note and the aligned command narrative.** Bound to the four required statements plus
   the `Backlog`-is-not-`Ready` consequence, and to the command catalog describing where an added epic
   lands, what the runner takes, and where a converged epic ends up.

Neither requirement **independently defines** the `status` enum, the mapping of enum key onto option
name(s), the ready-set rule, or the transition table — those are the
`backlog` / `backlog-github-projects` capabilities'. The requirements bind the README to **agree with**
them, which is the only obligation a docs capability can hold without becoming a second source of truth.
Where a requirement names one of those facts — requirement 2 names the `Ready` entries as what
`/ptp:backlog-run` takes — it does so only to make the README's obligation checkable, never as the
deciding statement: on drift the owning skill wins.

**One deliberate exception, so it is not mistaken for drift:** requirement 1 *does* name the five
workflow option names and their order (`Backlog`, `Ready`, `In Progress`, `In Review`, `Done`), plus
`Blocked` and `Cancelled`/`Canceled`. That is intentional and not a second source of truth, on two
grounds. First, the **order** is a documentation fact this capability genuinely owns — no skill states
it, because ptp neither establishes nor enforces option order (§2). Second, the requirement is
unverifiable without them: "the README instructs the reader correctly" is not checkable against an
unnamed list. The names remain **subordinate**, by the requirement's own *"SHALL agree with the default
table owned by the `ptp-backlog` skill"* clause — on any drift the skill wins and the delta is the
artifact that is wrong.
