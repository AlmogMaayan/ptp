# Proposal — 0023_01 · Promote /ptp:prd to a producer for the free-text case

## Why

`/ptp:prd "<free text>"` currently **errors** — an argument that is not a recognized selector and
matches no existing change folder falls through to the bare-id class and STOPs with `"no change <id>"`,
so the one PRD-stage door cannot start a fresh epic from a raw idea the way `/ptp:brainstorm`,
`/ptp:plan`, and `/ptp:analyze` already can.

## What Changes

- `ptp-prd` gains a **free-text branch** in its projection layer: when the argument is not
  `epic:`/`story:`/`epic:all` and matches no existing folder, treat the whole argument as a
  description, allocate a fresh single-story epic `XXXX_01_<desc>` via `ptp-change-selector` §4, create
  the change folder, and author the PRD into `openspec/changes/XXXX_01_<desc>/prd.md`.
- `ptp-change-selector` §4 and §5 classify `/ptp:prd` as a **limited/hybrid producer** (producer only
  for the free-text case; consumer/projector for every selector form), mirroring `/ptp:analyze`.
- `commands/prd.md` derives the feature-branch name from the **free-text summary**
  (`ptp/<≤5-kebab-word summary>`) for the free-text case (the epic id doesn't exist until the subagent
  allocates it), special-cases the "empty result" abort-precondition so it never fires on free text,
  and updates its `argument-hint` to mention free-text description input.
- `README.md` describes `/ptp:prd`'s new hybrid-producer capability in the Step-0 PRD section.
- No base-grammar resolution change; **no consumer behavior changes**.

## Context

`/ptp:prd` is today a pure consumer/projector. Its argument is resolved by the base grammar in
`skills/ptp-change-selector/SKILL.md` (§2 classification, §3 resolution), then the additive projection
layer in `skills/ptp-prd/SKILL.md` maps the resolved target onto a set of **existing** epics and
authors one PRD per epic into each epic's already-existing change folder (`openspec/changes/<id>/prd.md`,
`<id>` = the epic's lowest-numbered story). The thin wrapper `commands/prd.md` runs the branch guard
and delegates everything else to `ptp-prd`.

The gap is in the fall-through. A non-selector argument that matches no folder is classified as a
bare id (§2 priority 3), and §3 resolution STOPs `"no change <id>"`. So `/ptp:prd add dark mode toggle`
errors instead of doing the natural thing — allocate an epic and write its PRD. `/ptp:prd` also appears
in **neither** role list in `ptp-change-selector` §5, leaving its role in the producer/consumer contract
undocumented.

The fix is confined to the seam that already owns "map inputs to epics": the `ptp-prd` projection
layer. The base grammar's resolution is deliberately left unchanged so the ~18 set-capable consumers
keep STOPping on non-existent bare ids exactly as before.

## Goals

- `/ptp:prd "<free text>"` on a feature branch allocates `XXXX_01_<desc>` (max active+archived epic
  prefix + 1, zero-padded via §4), creates the folder, and writes
  `openspec/changes/XXXX_01_<desc>/prd.md`.
- Free-text detection is precise: entered iff `$ARGUMENTS` is non-empty, carries no `epic:`/`story:`
  reserved-prefix token, and does not exactly match an existing active change folder name.
- A bare-id argument that *does* match an existing folder still consumes/projects onto that folder
  (folder-match wins) — no regression.
- `/ptp:prd` is documented as a limited/hybrid producer in `ptp-change-selector` §4 and §5.
- The "empty result → nothing-to-do" abort still fires for genuine no-match selectors and never for
  free text.

## Non-goals

- No change to the base `ptp-change-selector` §2/§3 resolution behavior for consumers (a non-existent
  bare id still STOPs for every consumer).
- No new reserved selector form or flag (e.g. `new:"…"`) — free text is the natural fall-through.
- No multi-epic free-text initiative and no combined multi-epic PRD (free text always yields exactly
  one epic; the v1 one-PRD-per-epic rule is unchanged).
- No change to `prd:generate` invocation, backend detection (Phase 0), or the inline-fallback schema
  beyond making the target folder be created first for free text.
- No change to `/ptp:prd-full`, `/ptp:review-prd`, or other PRD-family commands (they inherit the
  projection via `ptp-prd`, but their own contracts are untouched here).

## Alternatives considered

- **A — free-text branch inside `ptp-prd`'s projection layer (CHOSEN).** Confines blast radius to the
  one skill that already owns the projection seam plus a role-classification note. Base grammar
  untouched → zero risk to consumers. Reuses §4 verbatim. Reversible (docs/contract change). Wins on
  minimal surface and honest role classification.
- **B — add "free-text" as a first-class base-grammar verdict (§2/§3).** Rejected: changes resolution
  for every consumer, each of which must still STOP on a non-existent bare id (they cannot allocate).
  Expands blast radius across ~18 commands for zero benefit. Producer intent belongs in the producer.
- **C — require an explicit prefix/flag (`new:"…"`).** Rejected: adds new grammar and a user-facing
  form to learn, contradicting "minimal new surface." `/ptp:brainstorm`/`/ptp:plan` already read bare
  free text with no prefix; `/ptp:prd` should match that ergonomics.

Full tradeoff table (risk / effort / reversibility / blast radius) is in the brainstorm doc; only A
satisfies the "minimal new surface, reuse §4" constraint.

## Design

**Detection (precedence).** In `ptp-prd`'s projection layer, free-text is classified directly from the
raw `$ARGUMENTS` — **before** base §3 resolution would STOP on an unmatched bare id, and before the
"empty result" check. Base §2 classification and the folder-match check run first; only a non-free-text
argument is handed to §3 resolution (where a genuinely unmatched bare id still STOPs for consumers).
Enter the free-text branch iff: (a) `$ARGUMENTS` is non-empty, (b) it contains no
`epic:` or `story:` reserved-prefix token, and (c) it does not exactly equal an existing active change
folder name. Folder-match always wins (consume path preserved). A mixed argument carrying a
reserved-prefix token is not free text — it falls through to the existing per-selector handling.

**Description → epic.** The entire `$ARGUMENTS` string is one description. Derive `<desc>` = ≤5
kebab-case words (the same rule §4 producers use). Allocate the epic via `ptp-change-selector` §4
(scan active `openspec/changes/` + archived `openspec/changes/archive/` for 4-digit epic prefixes, take
max+1, zero-pad to 4), yielding `XXXX_01_<desc>`.

**Where allocation happens.** The outer session (`commands/prd.md`) stays read-only: it only
*classifies* that the argument is free text so it can skip the empty-result abort and name the branch.
Allocation, folder creation (`mkdir openspec/changes/XXXX_01_<desc>/`), and authoring all happen inside
the `opus.high` `ptp-run-at-model` subagent. Because the epic id does not exist until the subagent
allocates it, the feature-branch name for free text derives from the free-text summary
(`ptp/<≤5-kebab-word summary>`), not `ptp/epic-XXXX`.

**Authoring.** Once the folder exists, the existing `ptp-prd` authoring paths apply unchanged: Phase-0
backend detection, epic-context pre-load (for a brand-new epic this is minimal/empty — documented as an
expected thin-context case), `prd:generate` + relocation, or the inline-fallback schema. The only delta
is that the target folder is created first (existing paths assumed it pre-existed).

Cite: `skills/ptp-prd/SKILL.md` (Selector→epic projection, Empty result, Relocate output, Inline
fallback, Hard rules), `skills/ptp-change-selector/SKILL.md` (§2, §3, §4, §5),
`commands/prd.md` (Branch safety, Inputs, Steps), `README.md` (Step 0 — PRD).

## Risks & edge cases

- **Free-text slug colliding with an existing folder desc** — harmless: §4 allocates max-epic+1, so the
  new folder's epic prefix is unique even if the desc slug repeats.
- **Argument that is a valid kebab id but names no folder** — intended: becomes free text and allocates
  a new epic using it as the desc source.
- **Second free-text `/ptp:prd` in one session** — §4 re-scans and sees the first run's new folder;
  the second allocates the next epic. No collision.
- **Free text on `master`** — the branch guard cuts `ptp/<free-text-slug>` before any write; on a
  feature branch it is a no-op.
- **Empty/omitted argument** — unchanged: still means "all active epics" (never free text; free text
  requires a non-empty argument).
- **Mixed selector + free text** (`epic:0019 add dark mode`) — not free text; falls through to existing
  per-selector "no change / unsupported" handling. Documented as an accepted non-goal (no special
  handling added).

## Impact

- **Affected spec capabilities:** `prd-authoring` (`openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md`
  is the active base; this change adds requirements) and `change-selector`
  (`openspec/specs/change-selector/spec.md`) — new ADDED requirements for the free-text producer branch
  and the `/ptp:prd` limited-producer role.
- **Backwards compatibility:** N/A — pre-production plugin. All existing selector behavior is preserved;
  the only behavioral delta converts a prior *error* (free text) into a useful *produce*.
- **Docs:** `README.md` Step-0 PRD section updated. No telemetry. No migration.

## Success criteria

- Running `/ptp:prd "<free text>"` on a feature branch produces `openspec/changes/XXXX_01_<desc>/prd.md`
  under a freshly-allocated epic, with the epic number = max active+archived prefix + 1.
- Running `/ptp:prd <existing-folder-id>` / `epic:XXXX` / `story:NN` / `epic:all` / omit behaves
  identically to before (verified by re-reading the unchanged consume/project paths).
- `ptp-change-selector` §4 producer list and §5 role section name `/ptp:prd` as a limited/hybrid
  producer.
- The "empty result → nothing-to-do" wording in `ptp-prd` and the abort-precondition in `commands/prd.md`
  explicitly exclude free text.
- `commands/prd.md` `argument-hint` mentions free-text description input; README Step-0 PRD describes the
  producer capability.
- `openspec validate 0023_01_prd-free-text-producer --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0023_01_prd-free-text-producer\brainstorm.md`
- Grounding files read during planning: `skills/ptp-change-selector/SKILL.md`,
  `skills/ptp-prd/SKILL.md`, `commands/prd.md`, `README.md`.
