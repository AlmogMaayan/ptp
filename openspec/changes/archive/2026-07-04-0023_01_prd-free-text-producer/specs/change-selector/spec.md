# change-selector Specification — delta for 0023_01_prd-free-text-producer

## ADDED Requirements

### Requirement: `/ptp:prd` is a limited/hybrid producer for the free-text case

The `ptp-change-selector` role contract SHALL classify `/ptp:prd` as a **limited/hybrid producer**:
a producer **only** for the free-text case, and a consumer/projector for every selector form. For the
free-text case (an argument that is not a reserved-prefix selector and does not match an existing
change folder) `/ptp:prd` SHALL allocate a fresh single-story epic `XXXX_01_<desc>` via the §4
epic-allocation algorithm; for every selector form (`epic:XXXX`, `epic:XXXX story:NN`, `story:NN`,
`epic:all`, a folder-matching bare id, or omitted) it SHALL project/consume and allocate nothing. This
classification SHALL appear in both the §4 producer list (with a per-producer usage note) and the §5
Role A producer section, modeled on the existing `/ptp:analyze` limited-producer note. `/ptp:prd` is
not a generic set-capable Role-B consumer — its consumer behavior is the `ptp-prd` epic projection.

#### Scenario: `/ptp:prd` allocates only in the free-text case

- **WHEN** `/ptp:prd` receives a free-text argument (not a reserved-prefix selector, matching no
  existing folder)
- **THEN** it allocates a fresh epic `XXXX_01_<desc>` via §4, and this is the only case in which
  `/ptp:prd` allocates an epic

#### Scenario: `/ptp:prd` allocates nothing for selector forms

- **WHEN** `/ptp:prd` receives any selector form (`epic:XXXX`, `epic:XXXX story:NN`, `story:NN`,
  `epic:all`, a folder-matching bare id, or an omitted argument)
- **THEN** it projects/consumes the resolved target(s) and allocates no new epic

### Requirement: The base grammar's bare-id resolution is unchanged for consumers

This change SHALL NOT modify the base `ptp-change-selector` §2 classification or §3 resolution behavior
for consumers. A bare-id selector that matches no existing folder SHALL still STOP with `"no change
<id>"` for every consumer. The free-text reinterpretation is an additive producer-side behavior in the
`ptp-prd` projection layer only: a producer MAY — **before** base §3 resolution STOPs — classify an
argument that would otherwise be an unresolvable bare id as a free-text description, while consumers
hand the same argument to §3 and continue to STOP. Folder-match SHALL always win over free-text
reinterpretation, preserving the consume path.

#### Scenario: A consumer still STOPs on a non-existent bare id

- **WHEN** a set-capable consumer (for example review, apply, or archive) receives a bare-id selector
  that matches no existing change folder
- **THEN** resolution STOPs with `"no change <id>"` exactly as before — the free-text producer behavior
  is confined to `/ptp:prd` via `ptp-prd` and does not change consumer resolution

#### Scenario: Folder-match wins over free-text reinterpretation

- **WHEN** a producer that supports free text (`/ptp:prd`) receives a bare id that exactly matches an
  existing change folder
- **THEN** it resolves to that folder (consume) and does NOT reinterpret the argument as free text
