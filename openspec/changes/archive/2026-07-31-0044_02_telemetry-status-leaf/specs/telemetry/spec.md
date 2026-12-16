# telemetry Specification Delta

## MODIFIED Requirements

### Requirement: A /ptp:telemetry command exposes a read-only status subcommand

ptp SHALL provide a `/ptp:telemetry` command in `commands/telemetry.md` as a thin wrapper that carries
no methodology of its own and delegates every subcommand to a skill — `ptp-telemetry` at
`skills/ptp-telemetry/SKILL.md` for six of them and `ptp-telemetry-status` for `status` — following the
established command shape:
frontmatter carrying `description` and `argument-hint`, a framing paragraph, a `## Steps` section whose
first step invokes a skill via the Skill tool and whose last step STOPs at the skill's terminal
state, and a `## Hard rules` section. The command SHALL NOT restate any skill's methodology.

The command SHALL dispatch the `status` subcommand — **including the omitted-argument default, which is
`status`** — to the dedicated leaf skill `ptp-telemetry-status` at
`skills/ptp-telemetry-status/SKILL.md`, and SHALL continue to dispatch every other subcommand it
accepts to the `ptp-telemetry` skill. Rewiring the `status` arm SHALL change no other arm's delegate,
and SHALL change nothing the command reports.

`status` SHALL report the resolved `telemetry.mode`, the resolved store root, the per-epic total run
count, the closed run count, and the unclosed run count. Rows written under
`<telemetry.root>/_unattributed/` SHALL be reported as their own bucket alongside the epics, so the
unattributed count stays visible as the health signal this capability treats it as, rather than being
silently folded into an epic or omitted.

`status` SHALL be strictly read-only: it SHALL create no directory and no file — including when the
store does not yet exist, in which case it SHALL report the store's absence — and SHALL run no git
command, no `ptp-branch-guard`, and no `openspec validate`.

#### Scenario: Status on a repository with no store reports absence without creating one

- **WHEN** `/ptp:telemetry status` runs in a repository where no telemetry has ever been written
- **THEN** it reports the resolved mode and that no telemetry store exists, and afterwards no telemetry
  directory or file has been created

#### Scenario: Status surfaces unclosed runs

- **WHEN** `/ptp:telemetry status` runs against a store containing one open line with no matching close
  line
- **THEN** the report includes an unclosed run count of one, distinguished from the closed run count

#### Scenario: The command delegates rather than restating

- **WHEN** `commands/telemetry.md` is read
- **THEN** it invokes a skill for each subcommand and does not duplicate the store layout, the ledger
  record shape, the CSV rules, the gate ordering, or the `status` report's steps, three-states table,
  and environment / receiver / lockfile reporting list, all of which live in the skills — its existing
  hard rules asserting `status` invariants are unaffected

#### Scenario: The status arm is dispatched to the leaf skill

- **WHEN** `/ptp:telemetry status` is invoked, or `/ptp:telemetry` is invoked with no argument
- **THEN** the command invokes the `ptp-telemetry-status` skill rather than the `ptp-telemetry` skill

#### Scenario: The other subcommand arms are unaffected

- **WHEN** any subcommand other than `status` is invoked through `/ptp:telemetry`
- **THEN** the command invokes the `ptp-telemetry` skill exactly as it did before the `status` arm was
  rewired

## ADDED Requirements

### Requirement: The status methodology lives in a dedicated leaf skill

The `/ptp:telemetry status` **methodology** SHALL be stated in exactly one skill,
`skills/ptp-telemetry-status/SKILL.md`, and SHALL NOT be stated in any other skill. *Methodology* here
means the report's steps, its strictly-read-only posture, and its three states — the content of the
`ptp-telemetry` skill's `status-methodology` region.

*Methodology* SHALL NOT be read to include the `status`-facing contracts the `ptp-telemetry` skill
classifies as **substrate**. The environment / receiver / lockfile reporting list
(`lifecycle-status-read`) and the four read-only Codex preflight checks (`codex-status-preflight`) are
substrate: other substrate regions depend on both, and the first of them also delimits the `stop`
subcommand's leaf region. They SHALL remain in `skills/ptp-telemetry/SKILL.md` unchanged, and the leaf
skill SHALL cite them rather than hold them.

This constrains where the *methodology* lives, not where `status` **invariants** may be asserted. The
short posture and honesty rules already carried by `commands/telemetry.md`'s `## Hard rules` (the
read-only posture, the never-creates-the-store rule, and the preflight's *configured; delivery not
verified* scoping) and by this capability's own requirements — including
*Shape R status reports a read-only Codex preflight* — are constraints on behavior rather than
procedure, and SHALL be left as they are by this change.

That skill SHALL hold: the read-only report and its three states (mode `off`; mode `on` with no store;
mode `on` with unclosed runs); the per-epic total / closed / unclosed counting with `_unattributed/`
reported as its own bucket; and the strictly-read-only posture. It SHALL name, by citation only, where
the environment / receiver / lockfile reporting and the Codex preflight are specified, so a reader of
the leaf can reach the whole contract without the leaf restating any of it.

The skill SHALL **cite** the `ptp-telemetry` skill for every substrate contract it depends on — config
resolution, the store layout, the reader reduction that classifies a run as closed or unclosed, the
gate and failure ordering, the identity/health wire contract, the shared lifecycle identity rule and
the receiver-owned lockfile self-heal, the environment-agreement gate, the Codex wiring rendering and
consent record, and the two `status`-facing substrate regions above — and SHALL restate none of them.

Every such citation SHALL name the cited region's **anchor id** rather than its section number, and the
skill SHALL open with a *Substrate dependencies* list naming those anchors, as the `ptp-telemetry`
skill's leaf reference contract requires of an extracted leaf. The skill SHALL NOT cite any region the
`ptp-telemetry` skill classifies as belonging to another subcommand's leaf.

Relocating this methodology SHALL change nothing `status` reports, and SHALL NOT weaken its read-only
posture: `status` SHALL still create no directory and no file, delete nothing, start and stop nothing,
run no git command, no `ptp-branch-guard`, and no `openspec validate`, and run no auto-start preamble.

These are constraints on **behavior**, and they SHALL NOT be read as licence to duplicate their prose.
Only the subset stated by the relocated region — creating no directory or file, and running no git
command, no `ptp-branch-guard`, and no `openspec validate` — SHALL be stated in the leaf skill. The
lifecycle guarantees stated by the retained substrate region — starting and stopping nothing, changing
no lifecycle state, and running no auto-start preamble — SHALL be **cited** from the leaf by anchor and
SHALL NOT be restated there.

The single qualification to that posture is defined by the substrate, not by this leaf. The leaf SHALL
**cite** the substrate anchors that define it and SHALL NOT restate it, and the qualification's
substance SHALL remain unchanged in `skills/ptp-telemetry/SKILL.md`. This keeps one statement of the
qualification in the repository rather than two that can drift.

#### Scenario: The methodology is stated once

- **WHEN** the `skills/` tree is searched for the `status` report methodology — the five report steps,
  the strictly-read-only posture, and the three-states table
- **THEN** it is found in `skills/ptp-telemetry-status/SKILL.md` and in no other skill file

#### Scenario: The status-facing substrate stays in the substrate skill

- **WHEN** the environment / receiver / lockfile reporting list and the four Codex preflight checks are
  looked for after the extraction
- **THEN** both are still stated in `skills/ptp-telemetry/SKILL.md`, unchanged and not replaced by a
  pointer, and `skills/ptp-telemetry-status/SKILL.md` cites them without restating either

#### Scenario: The leaf cites the substrate rather than copying it

- **WHEN** `skills/ptp-telemetry-status/SKILL.md` is read
- **THEN** each substrate contract it depends on is referenced by anchor id into
  `skills/ptp-telemetry/SKILL.md`, none of those contracts is restated there, and no reference uses a
  section number

#### Scenario: The leaf declares its substrate dependencies up front

- **WHEN** `skills/ptp-telemetry-status/SKILL.md` is opened
- **THEN** a *Substrate dependencies* list appears before the methodology and names every anchor the
  skill relies on, so a change to a substrate region can find this dependent by searching for its anchor

#### Scenario: Every citation resolves

- **WHEN** each anchor id `skills/ptp-telemetry-status/SKILL.md` cites is looked up in
  `skills/ptp-telemetry/SKILL.md`
- **THEN** it matches exactly one anchor sentinel there and appears in that file's anchor registry

#### Scenario: The leaf does not cite another subcommand's leaf

- **WHEN** the anchors cited by `skills/ptp-telemetry-status/SKILL.md` are classified
- **THEN** every one of them is `substrate`, and none belongs to another subcommand's leaf region

#### Scenario: The extraction changes nothing status reports

- **WHEN** `/ptp:telemetry status` runs before and after the extraction against the same store
- **THEN** the same figures, verdicts, and posture statements are reported

### Requirement: A /ptp:telemetry-status command is a second front door onto one methodology

ptp SHALL provide a `/ptp:telemetry-status` command in `commands/telemetry-status.md` as a thin wrapper
over the `ptp-telemetry-status` skill, following the established command shape: frontmatter carrying
`description` and `argument-hint`, a framing paragraph, a `## Steps` section whose first step invokes
the skill via the Skill tool and whose last step STOPs at the skill's terminal state, and a
`## Hard rules` section.

`/ptp:telemetry-status` and `/ptp:telemetry status` SHALL be two front doors onto the **same** skill and
SHALL produce the same report. Neither command SHALL carry any methodology of its own, so the two can
never disagree.

`/ptp:telemetry-status` SHALL take no argument and SHALL resolve no change selector; any argument SHALL
be reported as unsupported **without writing anything**. It SHALL run no branch guard, no
`openspec validate`, and no git write, and SHALL run no auto-start preamble and not use
`ptp-run-at-model`, which is what keeps it read-only.

This change SHALL NOT deprecate `/ptp:telemetry status` and SHALL make no front-door routing policy
decision.

`/ptp:telemetry-status` SHALL be distinguished from the unrelated `/ptp:status` command in both new
files: `/ptp:telemetry-status` reports on the telemetry store, while `/ptp:status` reports the OpenSpec
change lifecycle. They collide by name and nothing else.

#### Scenario: Both front doors reach the same skill

- **WHEN** `/ptp:telemetry-status` is invoked and when `/ptp:telemetry status` is invoked
- **THEN** both invoke the `ptp-telemetry-status` skill and report the same result

#### Scenario: An argument to the leaf command is rejected without writing

- **WHEN** `/ptp:telemetry-status` is invoked with any argument
- **THEN** it reports the argument as unsupported and writes nothing

#### Scenario: The leaf command carries no methodology

- **WHEN** `commands/telemetry-status.md` is read
- **THEN** it invokes the skill and does not restate the report steps, the three states, the receiver
  and lockfile reporting, or the Codex preflight checks

#### Scenario: The two similarly-named commands are disambiguated

- **WHEN** `commands/telemetry-status.md` and `skills/ptp-telemetry-status/SKILL.md` are read
- **THEN** each states that `/ptp:status` is the unrelated OpenSpec lifecycle command

### Requirement: The status extraction takes exactly one region and leaves the rest untouched

The `status` extraction SHALL relocate exactly one region of `skills/ptp-telemetry/SKILL.md` — the one
that skill classifies as the `status` subcommand's leaf, holding the report steps, the read-only
posture, and the three states. Every other region of that file, numbered or unnumbered, SHALL be left
unchanged by this change, including its frontmatter `description` and its `## Hard rules` section.

The relocated region SHALL be handled by this capability's existing frozen-numbering requirement, which
already governs the retained heading, the retained number, the single-line redirect body, and the
extracted skill's preservation of the region's numbering. This requirement SHALL NOT restate, extend,
or narrow any of that, and adds exactly one obligation that requirement does not cover: the region's
**anchor sentinel** SHALL be present in **both** files after the extraction — retained unmodified above
the retained heading in `skills/ptp-telemetry/SKILL.md`, so the region keeps its classification and the
begin-only region rule is unbroken, **and** carried unmodified into the extracted leaf skill above the
heading that now holds the methodology, so the anchor id resolves to the content it names. Neither copy
SHALL have its id, its class, or its owner changed.

This change SHALL NOT broaden the redirect's prescribed form — in particular it SHALL NOT permit the
redirect to carry an inventory of the relocated content.

Because the two `status`-facing substrate regions do not move, the statements elsewhere in
`skills/ptp-telemetry/SKILL.md` that reference them SHALL NOT be repointed: the `## Hard rules` `status`
bullet SHALL retain both its invariant text and its section reference, which still resolves.

#### Scenario: The relocated region retains its heading, number, and sentinel

- **WHEN** `skills/ptp-telemetry/SKILL.md` is read after the extraction
- **THEN** the `status` methodology heading is still present with its original number, still preceded by
  its unmodified anchor sentinel classifying it as the `status` leaf, and carries a redirect to
  `skills/ptp-telemetry-status/SKILL.md` and no methodology

#### Scenario: The anchor survives the extraction in both files

- **WHEN** the extracted region's anchor id is searched for after the extraction
- **THEN** it appears as an unmodified anchor sentinel above the redirect stub in
  `skills/ptp-telemetry/SKILL.md` and as the same unmodified sentinel above the corresponding heading in
  the extracted leaf skill, with identical id, class, and owner in both

#### Scenario: Only one region of the substrate skill changes

- **WHEN** the diff of `skills/ptp-telemetry/SKILL.md` for this change is inspected
- **THEN** it contains exactly one changed region — the relocated leaf's body — and no change to any
  region classified `substrate`, to the frontmatter, or to `## Hard rules`

#### Scenario: An existing cross-reference to the relocated section still resolves

- **WHEN** the reference `(§8)` in the `report` posture section is followed
- **THEN** it lands on the retained §8 heading, which names the skill now holding the methodology and
  points at the substrate regions that stayed

#### Scenario: The hard-rule reference to the retained substrate is left alone

- **WHEN** `skills/ptp-telemetry/SKILL.md`'s `## Hard rules` `status` bullet is read after the extraction
- **THEN** its invariant text and its reference to the retained `status` lifecycle-read subsection are
  both unchanged, and that reference still resolves within the same file
