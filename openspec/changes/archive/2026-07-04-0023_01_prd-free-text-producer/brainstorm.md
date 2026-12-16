# Brainstorm — 0023_01 · Promote /ptp:prd to a producer for the free-text case

> Autonomous brainstorm (run from `/ptp:plan-multiple` → `/ptp:plan`, no clarifying questions —
> assumptions documented inline). Source request: promote `/ptp:prd` to a producer for the free-text
> case — when the argument doesn't parse as any known selector form (`epic:`, `story:`, or an existing
> folder name), treat it as a description and allocate a fresh epic via the existing
> `ptp-change-selector` §4 algorithm (the same one `/ptp:brainstorm` uses), then author the PRD into
> that new `openspec/changes/<id>/prd.md`.

## Context / current state

`/ptp:prd` today is a pure **consumer/projector**: it resolves its argument through
`ptp-change-selector` (base grammar, `skills/ptp-change-selector/SKILL.md` §2/§3), then `ptp-prd`
(`skills/ptp-prd/SKILL.md`) projects the resolved target onto a set of **existing** epics and authors
one PRD per epic into each epic's already-existing change folder. `/ptp:prd` is listed in **neither**
role list in `ptp-change-selector` §5 (it is neither a producer nor a set-capable consumer — it is a
special epic-projecting consumer described only inside `ptp-prd`).

The gap: an argument that is **not** a recognized selector (`epic:…`, `story:…`, `epic:all`) and does
**not** match an existing change folder falls through the base grammar to the **bare-id** class (§2
priority 3), whose resolution (§3) STOPs with `"no change <id>"`. So `/ptp:prd add dark mode toggle`
today just **errors** — it produces nothing, even though the natural intent is "there is no epic yet;
make one and write its PRD." Every other upstream entry point (`/ptp:brainstorm`, `/ptp:plan`,
`/ptp:analyze`) already accepts free text and allocates a fresh epic via `ptp-change-selector` §4;
`/ptp:prd` is the one PRD-stage door that cannot start an epic from a raw idea.

## What the change must do

When `/ptp:prd`'s argument is free text (not a reserved-prefix selector and matching no existing
folder), treat the whole argument as a **description**, allocate a fresh single-story epic
`XXXX_01_<desc>` via `ptp-change-selector` §4 (max active+archived epic prefix + 1, zero-padded), create
the new change folder, and author the PRD into `openspec/changes/XXXX_01_<desc>/prd.md`. All existing
selector behavior (consume/project onto existing epics) is unchanged.

## Alternatives considered

### A. Free-text branch inside `ptp-prd`'s projection layer (CHOSEN)

`ptp-prd` already owns an **additive projection layer on top of** the base `ptp-change-selector`
grammar. Add a free-text branch there: after base resolution, if the argument is not `epic:`/`story:`/
`epic:all` and matches no existing folder, treat it as a description → allocate (§4) → create folder →
author. The base grammar's resolution behavior is **untouched**, so every *consumer* (review, apply,
archive, …) still STOPs on a non-existent bare id exactly as before — only `/ptp:prd`, which owns this
projection layer, reinterprets the unresolved bare-id as free text.

- **Tradeoff:** blast radius is confined to `ptp-prd` + a role-classification note in
  `ptp-change-selector` §4/§5 + the command's argument-hint/branch-naming + README. No base-grammar
  resolution change → zero risk to the ~18 set-capable consumers.
- **Reversibility:** high — it is a docs/contract change; deleting the free-text branch restores the
  prior "errors on free text" behavior.
- **Why it wins:** minimal new surface, reuses the §4 algorithm verbatim (no new algorithm), and keeps
  the producer/consumer contract honest by classifying `/ptp:prd` as a *limited/hybrid* producer
  exactly the way `/ptp:analyze` is documented as a limited producer.

### B. Add "free-text" as a first-class classification in the base `ptp-change-selector` grammar (§2/§3)

Teach the shared resolution algorithm to return a "free-text" verdict instead of STOPping on an
unresolvable bare id.

- **Rejected:** this changes resolution for **every** consumer. A consumer (e.g. `/ptp:apply`,
  `/ptp:archive`) receiving a non-existent bare id must still STOP — it cannot allocate. Making
  free-text a base verdict would force each consumer to re-handle it, expanding blast radius across
  ~18 commands for zero benefit to any of them. Producer intent belongs in the producer, not the
  shared grammar.

### C. Require an explicit flag/prefix (e.g. `/ptp:prd new:"…"`) to opt into producing

Introduce a new reserved selector form for the free-text/produce case.

- **Rejected:** adds new grammar surface and a new user-facing form to learn, contradicting "minimal
  new surface / reuse an algorithm that already exists." The whole point is that free text is the
  *natural* fall-through — `/ptp:brainstorm "…"` and `/ptp:plan "…"` already read bare free text as a
  description with no special prefix; `/ptp:prd` should match that ergonomics.

**Only Alternative A satisfies the "minimal new surface, reuse §4" constraint.** B and C both grow
surface area; A confines the change to the one skill that already owns the projection seam.

## Design decisions (assumptions documented)

1. **Detection sits after the folder-match / consume path (precedence).** Free text is entered iff:
   (a) `$ARGUMENTS` is non-empty, (b) it contains **no** `epic:` or `story:` reserved-prefix token, and
   (c) it does **not** exactly equal an existing active change folder name. A bare token that *does*
   match a folder still resolves to that folder (consume path preserved) — folder-match always wins.
   *Assumption:* a mixed argument containing a reserved-prefix token alongside non-matching bare tokens
   (e.g. `epic:0019 add dark mode`) is **not** free text — it falls through to the existing
   per-selector "no change / unsupported" handling. Free text requires the whole argument to carry no
   reserved-prefix token.

2. **The entire `$ARGUMENTS` string is the description.** A multi-word phrase (`add dark mode toggle`)
   is one description, not three selectors. `<desc>` = ≤5 kebab-case words derived from it (same rule
   §4 producers already use). *Assumption:* whitespace-separated multi-selector parsing only applies to
   *recognized* selectors; once the free-text condition holds, the whole string is one description →
   exactly one freshly-allocated epic.

3. **Allocation + folder creation + authoring all happen in the `opus.high` subagent; the outer
   session stays read-only.** The outer command (`commands/prd.md`) only *classifies* (read-only) that
   the argument is free text so it can (a) skip the "empty result → nothing-to-do" abort (free text is
   never nothing-to-do) and (b) derive the feature-branch name. The epic id does **not** exist until
   the subagent allocates it, so for free text the branch name derives from the **free-text summary**
   (`ptp/<≤5-kebab-word summary>`), not `ptp/epic-XXXX`. Branch names and folder names are independent
   namespaces, so the branch slug need not equal the final folder desc (they derive from the same free
   text by the same rule, so they coincide anyway).

4. **The change folder does not pre-exist for free text.** Existing `ptp-prd` relocation/inline both
   assume "the change folder already exists." For free text the subagent must `mkdir` the new
   `openspec/changes/XXXX_01_<desc>/` before writing `prd.md` (both the `prd:generate` relocation
   target and the inline-fallback target).

5. **"Empty result" rule is carved, not removed.** It still fires for genuine
   selector-with-no-match cases (`epic:9999`, all-legacy-ids, omit-with-no-active-changes). Only the
   bare-id-no-folder path is redirected to free-text production.

6. **Role classification.** `/ptp:prd` becomes a **limited/hybrid producer** in `ptp-change-selector`
   §4/§5 — producer *only* for the free-text case (allocates `XXXX_01_<desc>`), consumer/projector for
   every selector form. Modeled on the existing `/ptp:analyze` "limited producer" note.

## Risks & edge cases

- **A free-text slug colliding with an existing folder desc** — harmless: §4 always allocates
  max-epic+1, so the new folder's epic prefix is unique even if the desc slug repeats.
- **Argument that is a valid kebab id but names no folder** — becomes free text (allocates a new epic
  using it as the desc source). This is the intended behavior, not a bug.
- **Second free-text `/ptp:prd` in one session** — §4 re-scans and sees the first run's new folder, so
  the second allocates the next epic. No collision.
- **Free text while on `master`** — the branch guard cuts `ptp/<free-text-slug>` before any write, per
  the existing `ptp-branch-guard` contract; on a feature branch it is a no-op.

## Success criteria

- `/ptp:prd "<free text>"` on a feature branch allocates `XXXX_01_<desc>` (max active+archived epic
  prefix + 1), creates the folder, and writes `openspec/changes/XXXX_01_<desc>/prd.md`.
- `/ptp:prd <existing-folder-id>` and all `epic:`/`story:`/`epic:all`/omit forms behave exactly as
  before (no folder match is *not* triggered when a folder exists).
- `/ptp:prd` is classified as a limited/hybrid producer in `ptp-change-selector` §4 and §5.
- The "empty result → nothing-to-do" abort still fires for genuine no-match selectors and never for
  free text.
- No base-grammar resolution change; no consumer behavior changes.
