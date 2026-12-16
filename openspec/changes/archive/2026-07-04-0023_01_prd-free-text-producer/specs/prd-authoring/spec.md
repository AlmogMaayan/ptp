# prd-authoring Specification — delta for 0023_01_prd-free-text-producer

## ADDED Requirements

### Requirement: `/ptp:prd` produces a fresh epic for a free-text argument

The `ptp-prd` projection layer SHALL treat a **free-text** argument as a description and produce a
fresh epic for it. An argument SHALL be classified as free text when **all** of the following hold:
(a) `$ARGUMENTS` is non-empty, (b) it contains no `epic:` or `story:` reserved-prefix token, and (c) it
does not exactly equal an existing active change folder name under `openspec/changes/`. When the
argument is free text, `ptp-prd` SHALL derive `<desc>` as ≤ 5 kebab-case words from the argument,
allocate a fresh single-story epic `XXXX_01_<desc>` via the `ptp-change-selector` §4 epic-allocation
algorithm (max of active + archived 4-digit epic prefixes, plus one, zero-padded to four digits),
create the change folder `openspec/changes/XXXX_01_<desc>/`, and author the PRD into
`openspec/changes/XXXX_01_<desc>/prd.md`. This makes `/ptp:prd` a producer for the free-text case,
consistent with how `/ptp:brainstorm`, `/ptp:plan`, and `/ptp:analyze` accept free text and allocate a
fresh epic.

#### Scenario: Free-text argument allocates a new epic and writes its PRD

- **WHEN** the user runs `/ptp:prd "<free text>"` on a feature branch, the argument carries no
  `epic:`/`story:` token, and no existing active change folder is named by it
- **THEN** `ptp-prd` derives `<desc>` (≤ 5 kebab words), allocates `XXXX_01_<desc>` via
  `ptp-change-selector` §4 (max active+archived epic prefix + 1, zero-padded), creates
  `openspec/changes/XXXX_01_<desc>/`, and writes the PRD to
  `openspec/changes/XXXX_01_<desc>/prd.md`

#### Scenario: The change folder does not pre-exist for free text and is created first

- **WHEN** the free-text branch is taken and `openspec/changes/XXXX_01_<desc>/` does not yet exist
- **THEN** `ptp-prd` creates the change folder before writing `prd.md`, in both the `prd:generate`
  relocation path and the inline-fallback path (the pre-existing "the change folder already exists"
  assumption applies only to the selector case, where the folder pre-exists)

#### Scenario: Context pre-load for a brand-new free-text epic is thin and not an error

- **WHEN** the free-text branch allocates a brand-new epic that has no prior `brainstorm.md`,
  `proposal.md`, or archived stories
- **THEN** the unconditional context pre-load yields little or no aggregated context, and the PRD is
  authored primarily from the free-text description itself — this thin context is expected and SHALL
  NOT be treated as a failure

### Requirement: Free-text detection is subordinate to folder-match and to selector forms

The free-text branch SHALL be evaluated only after confirming the argument matches no existing active
change folder, so that a bare id that names a real folder still resolves to that folder (the
consume/project path is preserved and unchanged). An argument that carries an `epic:` or `story:`
reserved-prefix token SHALL NOT be classified as free text, even when a bare token within it matches no
folder. The empty/omitted argument SHALL NOT be classified as free text — it continues to mean "all
active epics."

#### Scenario: A bare id that matches an existing folder still consumes

- **WHEN** the argument exactly equals an existing active change folder name
- **THEN** `ptp-prd` projects it onto that change's epic (consume path) and does NOT allocate a new
  epic, exactly as before this change

#### Scenario: An argument with a reserved-prefix token is not free text

- **WHEN** the argument contains an `epic:` or `story:` token (for example `epic:0019 add dark mode`)
- **THEN** it is not classified as free text; it falls through to the existing per-selector resolution
  and its "no change / unsupported selector" handling, and no epic is allocated from it

### Requirement: The empty-result nothing-to-do rule excludes free text

The `ptp-prd` empty-result rule SHALL fire only for genuine selector-with-no-match cases and SHALL
NEVER fire for a free-text argument. The empty-result rule reports nothing-to-do and exits without
writing when a selector resolves to no active epics (for example `epic:9999`, an all-legacy-ids
selection, or an omitted argument when there are no active changes). A free-text argument always
targets exactly one freshly-allocated epic and therefore always produces a PRD, so it MUST NOT be
swept into the nothing-to-do exit.

#### Scenario: Free text is never reported as nothing-to-do

- **WHEN** the argument is free text (non-empty, no reserved-prefix token, matches no existing folder)
- **THEN** `ptp-prd` does not report nothing-to-do; it allocates one epic and writes exactly one PRD

#### Scenario: A no-match selector still reports nothing-to-do

- **WHEN** the argument is a valid selector form that resolves to no active epics (for example
  `epic:9999`)
- **THEN** the "empty result" rule still applies: `ptp-prd` reports nothing-to-do and exits without
  writing any file (no error), unchanged by this change
