## ADDED Requirements

### Requirement: The start lifecycle action is defined in exactly one dedicated skill

The `start` lifecycle action SHALL be defined in exactly one file,
`skills/ptp-telemetry-start/SKILL.md`, and SHALL be reachable through two entry points that behave
identically: the `start` arm of `/ptp:telemetry`, and a dedicated `/ptp:telemetry-start` command whose
file restates none of the skill's contract. Adding the second entry point SHALL NOT change the
behavior of the first.

That skill SHALL carry the start action and nothing else: the `telemetry.mode` refusal, the
port-migration refusal, the identity-based idempotent no-op, the stale-lockfile replacement **step**,
the managed `.gitignore` reconciliation ordering, the launch, the post-launch lockfile write, the
bind-failure report, and the four terminal outcomes. For the stale-lockfile replacement, what the
start skill carries is that `start` is the actor and where the replacement sits in its fixed order;
that a stale lockfile is one which may be replaced rather than one which blocks is part of the
`stale` **state's** meaning and SHALL remain in the shared skill, which `stop`, `status`, and the
auto-start preamble also read. The reconciliation SHALL precede the lockfile's
creation, as the sink-lifecycle requirement already demands, and the lockfile write SHALL follow the
launch, because the shared skill's lockfile field contract requires process metadata that does not
exist until the receiver process does — a dependency the start skill SHALL state without restating the
field set. The start skill SHALL NOT carry the identity/health wire contract, the auto-start
preamble, the `stop` path, the `status` path, the lockfile path and field enumeration, or the rule for
where the receiver script is resolved from and what happens when it cannot be located — each of which
more than one consumer reads, and each of which therefore stays in the shared `ptp-telemetry` skill.
A start-naming sentence SHALL stay in the shared skill whenever a shared-skill consumer also needs it;
being reachable only through the start action is necessary but not sufficient for relocation.

Because the shared skill is loaded by the receiver executable's contract, the auto-start preamble,
`ptp-run-at-model`, and every sibling subcommand skill, the shared skill SHALL NOT depend on the start
skill for any **definition**. Naming the start skill as the **performer** of the start action is
permitted; relying on it for a rule, a state, a field set, or a wire format is not. Otherwise every
consumer of the shared skill would transitively load a leaf and the split would buy nothing.

To make that separation expressible, the lockfile states SHALL be a closed, **named** vocabulary in the
shared skill, and SHALL comprise three states rather than two: `stale` (the recorded process is not
live and the recorded port is unserved), `live-non-matching` (the recorded port is served by a listener
that does not verify), and `migration-conflict` (the lockfile verifies a live, identity-matching
receiver for this store on a port other than the resolved `telemetry.port`). The third state SHALL be a
relocation and naming of the existing port-migration rule and SHALL NOT change its substance. Naming it
in the shared skill is what allows the auto-start preamble, `stop`, `status`, and the start skill each
to cite one shared definition instead of citing one another.

The relocation SHALL obey the shared skill's own substrate/leaf reference contract. The start skill
SHALL open with a **Substrate dependencies** list naming, by **anchor id**, every shared-skill region
it relies on, and SHALL cite the shared skill by that anchor id rather than by section number or
section title; a section number MAY accompany an anchor only as a parenthetical gloss. The start
skill SHALL restate no shared-skill normative statement it cites, and each reference the shared skill
retains to the start skill SHALL be a non-normative pointer naming it as the performer.

The shared skill's section numbering SHALL be unchanged by this relocation and no section number SHALL
be vacated or reused: the start subsection's heading and number SHALL be retained as a stub. Because
that subsection also carries the lockfile **path** and **field enumeration** — shared contract text
the auto-start preamble's process-identity check and the receiver's lockfile self-heal both depend on
— the stub SHALL be a **shared** one, retaining that contract text verbatim alongside a single pointer
line, and its classification SHALL be updated from leaf-owned to shared accordingly. The relocation
SHALL add, delete, and rename no anchor id, so the shared skill's anchor registry remains in exact
bijection with its sentinels.

Every start behavior specified by the sink-lifecycle requirement SHALL survive this relocation and
SHALL be stated **exactly once** across the shared skill and the start skill — neither duplicated,
because two copies of a safety contract drift silently, nor dropped.

#### Scenario: Both entry points produce the same behavior

- **WHEN** a user runs `/ptp:telemetry start` and, separately, `/ptp:telemetry-start`, with no
  argument, in the same repository and configuration
- **THEN** both resolve to the same start action defined in `skills/ptp-telemetry-start/SKILL.md`,
  perform the same ordered sequence, and report the same terminal outcome
- **AND** neither command file restates the skill's contract

#### Scenario: The shared skill never depends on the start skill for a definition

- **WHEN** the shared `ptp-telemetry` skill is read on its own, without the start skill
- **THEN** every rule, lockfile state, field set, and wire format it references resolves within the
  shared skill or another shared-skill section
- **AND** any reference it makes to `ptp-telemetry-start` names it only as the performer of the start
  action

#### Scenario: The auto-start preamble cites the shared migration state, not the start skill

- **WHEN** the auto-start preamble performs its port-migration check
- **THEN** it resolves the `migration-conflict` state from the shared skill's named lockfile-state
  vocabulary
- **AND** it acquires no dependency on `skills/ptp-telemetry-start/SKILL.md`

#### Scenario: A start rule appears in exactly one file

- **WHEN** the repository is searched for the start action's distinctive rules — the mode refusal, the
  port-migration refusal, the identity-based no-op, the stale-lockfile replacement step, the
  `.gitignore` ordering, the bind-failure report, and the four terminal outcomes
- **THEN** each is defined in `skills/ptp-telemetry-start/SKILL.md` and in no other file, with the
  `stale` state's own meaning remaining in the shared skill and restated in neither
- **AND** the shared skill retains the lockfile states, the self-heal, the reload-after-probe rule, the
  hard lifecycle rules, the wire contract, the auto-start preamble, the lockfile path and field
  enumeration, and the receiver-script location rule
- **AND** the instruction to run the CRLF cache self-heal before the session's first receiver launch is
  present for both launch paths as a reference to the heal skill, which defines it, rather than being
  restated in either file

#### Scenario: The start skill declares and cites its substrate dependencies by anchor

- **WHEN** the start skill is read
- **THEN** it opens with a *Substrate dependencies* list naming, by anchor id, each shared-skill
  region it relies on
- **AND** every citation it makes of the shared skill names that anchor id rather than a section
  number or title, and restates none of the cited text

#### Scenario: A citation made before the extraction still resolves after it

- **WHEN** any file that cited the shared skill's start subsection by section number before the
  extraction — including the bundled receiver and analyze executables, which are never edited — is
  resolved afterwards
- **THEN** that section number still exists in the shared skill as a retained stub, is not reused for
  other content, and no other section has been renumbered
- **AND** the stub still carries the lockfile path and field enumeration, is classified as shared
  rather than leaf-owned, and names the start skill only as the performer of the action

#### Scenario: A cold start with no lockfile

- **WHEN** the start action runs in a store that has no lockfile
- **THEN** the port-migration check is skipped, because a migration conflict is defined over a
  recorded port and none is recorded, and only the configured port is probed
- **AND** an unserved configured port proceeds to the managed `.gitignore` reconciliation, the launch,
  and the first lockfile write
- **AND** a configured port that answers is not treated as "nothing is running": the lockfile is
  re-read after the probe, because the receiver repairs its own lockfile before answering, and the
  ordinary identity verification decides between a no-op and a reported conflict — no receiver is
  launched on an absent lockfile plus a served port

#### Scenario: The dedicated command takes no argument and writes nothing when given one

- **WHEN** `/ptp:telemetry-start` is invoked with an unexpected argument
- **THEN** it reports the argument as unsupported and writes nothing — no lockfile, no managed
  `.gitignore` line, and no configuration or settings file
- **AND** it starts no receiver, stops nothing, and runs no auto-start preamble

#### Scenario: The extraction changes no executable and no observable behavior

- **WHEN** the start action is relocated into its own skill and the router arm is rewired
- **THEN** `scripts/ptp-otel-sink.js` is unchanged, its four `start` action values are unchanged, and
  the start skill documents those values rather than redefining them
- **AND** no configuration key, store file, or lockfile format changes
