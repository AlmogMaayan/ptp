# Tasks — 0023_01 · /ptp:prd free-text producer

Docs/contract change only (skills + command + README). No runtime source. Order: contract owner first
(`ptp-prd`), then the shared grammar's role classification, then the command wrapper, then README,
then spec deltas, then validation.

## 1. `skills/ptp-prd/SKILL.md` — free-text branch

- [x] 1.1 In the **Selector → epic projection** section, add a **free-text branch** described *before*
  the "Empty result" rule: when `$ARGUMENTS` is non-empty, contains no `epic:` or `story:`
  reserved-prefix token, and does not exactly equal an existing active change folder name, treat the
  whole `$ARGUMENTS` string as a **free-text description** → derive `<desc>` = ≤5 kebab-case words →
  allocate a fresh single-story epic `XXXX_01_<desc>` via `ptp-change-selector` §4 → **create the
  change folder** → author the PRD into `openspec/changes/XXXX_01_<desc>/prd.md`.
- [x] 1.2 State the **precedence** explicitly: the free-text branch is evaluated only after confirming
  no existing folder matches (folder-match wins → consume/project path is preserved), it is
  evaluated **before** the "Empty result" check, and — critically — it is classified from the raw
  argument **before** base §3 resolution would STOP on an unmatched bare id (only a non-free-text
  argument is handed to §3, whose `"no change <id>"` STOP still applies to consumers).
- [x] 1.3 **Carve the "Empty result" rule:** amend its wording so it fires only for genuine
  selector-with-no-match cases (e.g. `epic:9999`, all-legacy-ids, omit-with-no-active-changes) and
  **never** for free text (free text always targets exactly one freshly-allocated epic).
- [x] 1.4 In **Relocate output** and **Inline fallback**, relax the "the change folder already exists"
  assumption: note that for the free-text case the folder was just created by the free-text branch (so
  `mkdir` it before writing), while for the selector case it pre-exists.
- [x] 1.5 Note that **context pre-load for a brand-new free-text epic is expected to be thin/empty**
  (no prior brainstorm/proposal/archived stories) — the PRD is authored primarily from the free-text
  description; this is expected, not an error.
- [x] 1.6 Add a **Hard rule**: `/ptp:prd` is a producer *only* for the free-text case (allocates
  `XXXX_01_<desc>`); for every selector form it consumes/projects and allocates nothing.

## 2. `skills/ptp-change-selector/SKILL.md` — role classification

- [x] 2.1 §4 producer line ("Producers (`/ptp:plan-multiple`, `/ptp:plan`, `/ptp:brainstorm`,
  `/ptp:analyze`) allocate…"): add `/ptp:prd` as a producer for the free-text case.
- [x] 2.2 §4 **Per-producer usage** list: add a `/ptp:prd` entry — allocates `XXXX_01_<desc>` **only**
  when the argument is free text (not a selector and matches no existing folder); for all selector
  forms it projects/consumes and allocates nothing.
- [x] 2.3 §5 **Role A — Producers**: add `/ptp:prd` and describe it as a **limited/hybrid producer**
  (producer for free text, consumer/projector for selector forms), modeled on the existing
  `/ptp:analyze` "limited producer" note. Make clear it is not a generic set-capable Role-B consumer —
  its consumer behavior is the `ptp-prd` epic projection. Also revise the Role A introductory sentence
  "They do not consume selectors — they produce ids" so it accommodates hybrid producers (both
  `/ptp:prd` and `/ptp:analyze` consume/project selectors) rather than leaving a blanket claim that the
  added `/ptp:prd` entry contradicts.

## 3. `commands/prd.md` — branch naming + argument-hint

- [x] 3.1 **Branch safety** section: for the free-text case the read-only abort-precondition runs
  before the epic exists, so derive the feature-branch name from the **free-text summary**
  (`ptp/<≤5-kebab-word summary>`) rather than `ptp/epic-XXXX`. Keep the existing `ptp/epic-XXXX` /
  `ptp/<summary>` derivation for the selector/multi/omit cases.
- [x] 3.2 **Branch safety** section: state that the wrapper must classify the free-text case from the
  **raw argument** (non-empty, no `epic:`/`story:` token, no folder match) **before** the read-only
  resolve/project step, so §3's `"no change <id>"` STOP never fires for free text; and that the
  "resolves to no active epics → nothing-to-do, exit without cutting a branch" abort-precondition does
  **not** apply to free text (free text always targets exactly one freshly-allocated epic, so the
  command proceeds and, on `master`, cuts a branch).
- [x] 3.3 Update the front-matter `argument-hint` and the **Inputs** line to include a free-text
  description form, e.g. `… | "<free-text description>" (…; omit = all active epics)`.

## 4. `README.md` — Step-0 PRD description

- [x] 4.1 In the **Step 0 — PRD** section, extend the `/ptp:prd` description to note that a free-text
  argument (not a selector, matching no existing folder) allocates a fresh epic via
  `ptp-change-selector` §4 and authors the PRD into the new change folder — i.e. `/ptp:prd` is a
  limited/hybrid producer, not only a consumer. Keep the existing selector behavior description intact.

## 5. Spec deltas

- [x] 5.1 Write `specs/prd-authoring/spec.md` (`## ADDED Requirements`) covering: free-text detection
  precedence, allocation via §4, folder creation, authoring into the new folder, and the empty-result
  carve-out — each requirement with at least one `#### Scenario:` block.
- [x] 5.2 Write `specs/change-selector/spec.md` (`## ADDED Requirements`) covering: `/ptp:prd` as a
  limited/hybrid producer and the precedence rule (folder-matching bare id still consumes; a producer
  may reinterpret an unresolvable bare id as free text while consumers still STOP).

## 6. Verification

- [x] 6.1 Cross-check internal consistency: the free-text detection condition is stated identically in
  `ptp-prd` and `commands/prd.md`; the empty-result carve-out appears in both; §4 and §5 agree on
  "producer only for free text"; README matches.
- [x] 6.2 Run `npx -y openspec validate 0023_01_prd-free-text-producer --strict` and fix any errors
  without changing the agreed direction.
- [x] 6.3 Confirm the Success criteria in `proposal.md` are all satisfiable by re-reading the edited
  contract (free-text produces a new epic; all selector forms unchanged; roles documented; empty-result
  excludes free text; argument-hint + README updated).
