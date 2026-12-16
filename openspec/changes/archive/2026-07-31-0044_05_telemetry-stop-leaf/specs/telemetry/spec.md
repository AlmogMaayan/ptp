# telemetry Specification Delta

## ADDED Requirements

### Requirement: The stop action's contract is owned by a dedicated leaf skill and command

The `stop` action of the OTLP receiver lifecycle SHALL be contracted in a dedicated leaf skill,
`skills/ptp-telemetry-stop/SKILL.md`, with a dedicated thin front door, `commands/telemetry-stop.md`.
Among the repository's skill and command prose, the leaf SHALL be the **single** normative statement of
the `stop` **methodology** — its verification ordering, its outcomes, and its posture. (This
requirement constrains that prose; it is not itself a second copy of the contract, and the capability
spec is not a file the invariant counts.)

The invariant is over the methodology, not over every sentence that mentions what `stop` does. One
existing surface is explicitly outside it: `commands/telemetry.md`'s **one-line subcommand-table
summary** for `stop` ("Takes the receiver down, after verifying it is the one this store recorded")
SHALL remain unchanged by this change. It is a routing surface — a reader's index entry telling them
which arm to pick — not a statement of the rule, and it is deliberately left alone so the router's
table stays byte-identical. A one-line summary in that table is the **only** such exemption **among
skill and command prose** — which is the scope this invariant has always had, and no other skill or
command may carry a `stop` rule.

`scripts/ptp-otel-sink.js` is outside that scope entirely and is **not** an exception to be justified:
its comments explain `stop` rules and SHALL be left untouched, under the same closed bundled-executable
exemption that keeps their section-number citations unedited. The implementation and its commentary
are not a second copy of the contract competing with the leaf; they are the thing the contract
describes.

`skills/ptp-telemetry/SKILL.md` SHALL NOT retain any normative statement of a `stop` rule. Two
different removals are required, and they are not the same shape:

- Its `stop` **lifecycle section** — a numbered subsection of its own — SHALL be vacated into a
  **redirect stub**: its heading, its number, its `###` depth, and its anchor sentinel SHALL all be
  retained, with the body reduced to a single pointer line naming the leaf. The section has no
  subsections, so the obligation to preserve an extracted leaf's subsection numbering is satisfied
  vacuously and the leaf SHALL NOT reproduce the monolith's heading numbers.
- The `stop` **fragments of its *Running them* section** — the `stop` CLI invocation line, the `stop`
  action vocabulary, and the still-answering outcome paragraph — are inline prose inside a section
  that is **not** vacated. They SHALL be removed and replaced by a single pointer line to the leaf,
  and that section SHALL keep its own heading, its number, and all of its shared prose. No new
  heading, stub, or anchor SHALL be created for them, and where that section carries no anchor
  sentinel of its own, none SHALL be added.

The surrounding section **numbering SHALL NOT change**, and the prose of those sections that this
change does not own — the lifecycle state diagram, the hard lifecycle rules, and the convention that
each lifecycle invocation prints one JSON object carrying `action` and, on anything other than plain
success, a `message` to relay — SHALL remain in place, because those bind every lifecycle action rather
than `stop` alone. The **CRLF self-heal step** SHALL likewise remain untouched, on the narrower ground
that it is scoped to the session's first `start` rather than to every lifecycle action: it is not
shared prose, and it is no part of the extracted `stop` contract either.

The leaf SHALL **cite, and never restate**, the contracts it depends on: the **named lockfile states**
as the substrate defines them, the receiver's lockfile self-heal, the rule that every lifecycle caller
re-reads the lockfile after any probe that may have triggered that self-heal, the identity/health wire
contract its probe uses, the shared hard lifecycle rules, and the shared invocation-envelope
convention.

The lockfile's **path** and its **field enumeration** are deliberately **not** among them. The leaf
SHALL read the lockfile by role — the recorded pid, the recorded port, the launch token, the store
identity — and SHALL neither re-enumerate the field list, nor cite it, nor cite the record's path, so
that nothing in the leaf depends on where that material is eventually re-homed. That the record exists
at all is carried by the state vocabulary the leaf does cite, a vocabulary of lockfile states
presupposing the lockfile.

Those citations SHALL name the **registered anchor id** of their target rather than a section number,
and SHALL resolve that id by the substrate's own **innermost enclosing sentinel** rule rather than by
the nearest numbered ancestor, so that a subsection carrying no sentinel of its own is cited through
the nearest preceding sentinel at the same or shallower depth. A leaf SHALL NOT cite an anchor that
does not govern the material it is relying on, even where a numerically-enclosing anchor would read
more naturally.
and the leaf SHALL open with a *Substrate dependencies* list naming those anchors — the leaf reference
contract the substrate itself states. The leaf SHALL carry the extracted section's registered anchor
into the new file as the **complete anchor sentinel** — its id, its class, and its owner unchanged —
so that citations of that section keep a stable handle across the extraction; reproducing the anchor
id alone SHALL NOT satisfy this. Neither new file SHALL contain a section-number reference.

The leaf SHALL define **no** lockfile state. Where an outcome corresponds to a named substrate state,
the leaf SHALL name that state and supply only what `stop` does about it, because a state is defined
by its condition and never by an action's response to it.

The leaf SHALL contain, at minimum:

- The **verify-before-signal ordering**: read the lockfile; probe the listener on the **recorded** port;
  **reload** the lockfile and verify against the reloaded contents; require the recorded pid live, the
  probe answered, the launch token matched, the pid the listener reports equal to the recorded pid, and
  the store identity matched; **only then** signal; and
  remove the lockfile **only after** the receiver is confirmed to have **stopped answering on the
  recorded port** within the bounded wait. That predicate SHALL be stated as shipped and SHALL NOT be
  strengthened into a claim that process exit was confirmed: what is checked before the removal is
  that the recorded port went unserved, which is the same condition the still-answering outcome
  reports on failing.
- The **absent-lockfile path**: an absent lockfile SHALL be treated as *unknown*, never as *nothing is
  running*; the configured port SHALL be probed for a listener reporting this store's telemetry root;
  nothing answering — or something answering that does not report this store — SHALL be reported as
  genuinely stopped; one answering **and reporting this store** SHALL cause the lockfile to be reloaded
  and the ordinary verification applied. A process SHALL NOT be terminated on a port answer alone.
- The **outcome vocabulary**, stated as shipped, together with what each outcome leaves behind.
- The **stated absence for the third lockfile state**: the leaf SHALL record that the port-migration
  state produces no `stop` outcome of its own, because `stop` probes the **recorded** port and so takes
  a port-migrated receiver down by the ordinary verification path. This SHALL be stated as an absence
  with its reason; it SHALL define no state and restate no state's condition. Without it the leaf would
  be silent about one of the three states the substrate names, which a file claiming to be the complete
  `stop` contract cannot be.
- The **posture**, stated as an upper bound rather than a guarantee: `stop` signals **at most** one
  process and removes **at most** one file. It removes the file only on the path where the receiver was
  confirmed to have stopped answering on the recorded port; it may reach that confirmation and still
  fail to remove the file (the lockfile-not-removed outcome); and on every outcome where it signals
  nothing it removes nothing. It touches nothing else.

The leaf SHALL name its dependency contracts in its **opening material** — after a brief purpose
statement and **before any rule, step, or outcome** — so a reader arriving through
`/ptp:telemetry-stop` without having read the monolith meets the lockfile contract before the
verification rules assume it, and so a substrate change can find its dependents by grepping for an
anchor id.

#### Scenario: The complete stop contract is readable in one file

- **WHEN** a reader opens `skills/ptp-telemetry-stop/SKILL.md`
- **THEN** they find the verify-before-signal ordering, the absent-lockfile probe path, the outcome
  vocabulary, and the posture statement, with the lockfile contract named as a dependency rather than
  reproduced

#### Scenario: The monolith no longer states a stop rule

- **WHEN** `skills/ptp-telemetry/SKILL.md` is searched for the `stop` verification rules, the `stop`
  action vocabulary, or the still-answering outcome
- **THEN** it contains none of them normatively; its `stop` lifecycle section is a redirect stub
  naming the leaf, at its unchanged number and depth and with its anchor sentinel intact, while its
  *Running them* section is **not** stubbed — it keeps its heading and its shared prose, gains no
  anchor it did not already have, and carries one inline pointer to the leaf in place of the removed
  `stop` fragments

#### Scenario: The shared lifecycle prose stays where it is

- **WHEN** the excision is reviewed against the sections it touches
- **THEN** the lifecycle state diagram, the **named lockfile states** as the substrate defines them,
  the self-heal and reload-after-probe rules, the hard lifecycle rules, and the JSON-envelope
  convention are all unchanged by this change, because each binds every lifecycle action rather than
  `stop` alone

#### Scenario: An outcome that corresponds to a substrate state

- **WHEN** the leaf documents an outcome reached because the lockfile is in one of the substrate's
  named states
- **THEN** it names that state and states only what `stop` does about it, and does not re-derive the
  condition that defines the state

#### Scenario: The leaf's citations survive the extraction

- **WHEN** a reader follows one of the leaf's substrate citations, or follows a pre-existing citation
  of the extracted section
- **THEN** both resolve: the leaf's citations name registered anchor ids, and the extracted section's
  number still resolves to the redirect stub that names the leaf

#### Scenario: A cited subsection that carries no sentinel of its own

- **WHEN** the leaf relies on material in a subsection that has no registered anchor sentinel of its
  own — the lockfile states, the hard lifecycle rules, or the invocation-envelope convention
- **THEN** it cites the nearest preceding sentinel at the same or shallower depth, which is the anchor
  that actually governs that material, and not the anchor of the numerically-enclosing section

### Requirement: Both stop front doors resolve to the one stop contract

`/ptp:telemetry stop` and `/ptp:telemetry-stop` SHALL both reach `skills/ptp-telemetry-stop/SKILL.md`
and SHALL behave identically. `commands/telemetry.md`'s dispatch SHALL route its `stop` arm to
`ptp-telemetry-stop`, and SHALL change **no other arm**: the `start` arm SHALL keep whatever leaf it
already names, and the subcommands not yet extracted SHALL continue to route to `ptp-telemetry`. The
subcommand table, the `stop` row's wording, the omitted-argument-means-`status` rule, and the
unsupported-subcommand rule SHALL be unchanged.

Neither front door SHALL be deprecated, and no third **command** front door onto the `stop` action
SHALL exist. (The underlying `node <plugin>/scripts/ptp-otel-sink.js stop --repo <repo root>` CLI
invocation is not a third front door — it is the one implementation both front doors drive, and the
leaf documents it as such.)
`commands/telemetry-stop.md` SHALL hold **no** methodology — no verification rule, no outcome name, and
no lockfile rule — so that the two front doors cannot drift: the only place a `stop` rule can be stated
is the skill. This SHALL bind the command's `description` frontmatter as well as its body: the
description names **what the command is for** so the routing surface can resolve it, and SHALL NOT
state a rule about what `stop` verifies, what it removes, or what it leaves behind.

The command's own `## Hard rules` are **not** methodology and are not covered by that prohibition:
rules about the command's argument handling, about its exemption from the branch guard, from
`openspec validate` and from any git write, and about its not starting a receiver or running the
auto-start preamble, constrain **this command** rather than the `stop` action, and are stated here in
the same shape every other ptp command front door states them.

`commands/telemetry-stop.md` SHALL take no argument and no selector, SHALL report any supplied argument
as unsupported **without stopping anything**, SHALL start no receiver and run no auto-start preamble,
and SHALL be exempt from the branch guard, from `openspec validate`, and from any git write, exactly as
`commands/telemetry.md` is.

Adding this front door SHALL NOT introduce any automatic stop: the rule that no ptp command stops the
receiver automatically remains in force, and `stop` remains reachable only by explicit invocation.

#### Scenario: The router arm reaches the leaf

- **WHEN** a user runs `/ptp:telemetry stop`
- **THEN** the router invokes the `ptp-telemetry-stop` skill, and the outcome is the same as it was
  before the split

#### Scenario: The dedicated front door reaches the same contract

- **WHEN** a user runs `/ptp:telemetry-stop`
- **THEN** it invokes the same `ptp-telemetry-stop` skill and produces the same outcome as
  `/ptp:telemetry stop`

#### Scenario: The dedicated front door rejects an argument without acting

- **WHEN** `/ptp:telemetry-stop` is invoked with any argument
- **THEN** it reports the argument as unsupported, terminates no process, removes no file, and starts
  nothing

#### Scenario: No new automatic stop is introduced

- **WHEN** any other ptp command runs after this change
- **THEN** none of them stops the receiver automatically, and the receiver is taken down only by an
  explicit `/ptp:telemetry stop` or `/ptp:telemetry-stop`

### Requirement: The stop split changes no stop behavior and no executable line

The split SHALL be a relocation of prose. The observable behavior of `stop` — its verification, its
termination, its lockfile removal, and every outcome it reports — SHALL be unchanged, and
`scripts/ptp-otel-sink.js` SHALL NOT be modified **at all**: no executable line and no comment line.
Its section-number citations of the relocated prose SHALL be left as they are, because the bundled
executables are a closed and explicitly named exemption from anchor-form citation. Those citations
SHALL keep resolving by **two different mechanisms**, matching the two shapes of removal: citations of
the vacated `stop` lifecycle section resolve through its **redirect stub**, while citations of the
`stop` fragments removed from the *Running them* section resolve through that retained section's
**inline pointer** — it is not stubbed and SHALL NOT become one.

Because the leaf claims to be the complete `stop` contract, it SHALL enumerate the three unhappy
shipped outcomes below — the first carried over from the monolith, the latter two left under-specified
there — **as shipped and without altering them**:

- The **still-answering** outcome: the recorded process verified and was signalled, but the recorded
  port was still served when the bounded wait elapsed. The outcome reports the receiver as still
  **running** and the lockfile is deliberately left **intact**, because removing it would leave a
  knowingly live receiver with no record of itself. That "still running" SHALL be stated as the
  outcome's report rather than as a re-verified fact: the bounded wait re-probes only whether the port
  is served and re-checks neither the listener's identity nor its pid — the same qualification that
  applies to the symmetric confirmed-down observation, and the leaf SHALL state it once for both rather
  than claiming process-level knowledge on either side.
- The **lockfile-not-removed** outcome: the receiver was confirmed to have stopped answering on the
  recorded port, but the lockfile could not be unlinked for a reason other than its already being
  absent. The outcome SHALL retain the shipped `stopped` action value, because the receiver was
  confirmed down, and SHALL carry a message rather than being silent, because only one half of
  stop-and-remove completed. It SHALL NOT be restated as proof that this invocation terminated the
  process: the signal's own failure is deliberately swallowed and the only subsequent check is that the
  recorded port went unserved.
- The **refusal**: a listener **reporting this store** answered, but no lockfile could be read even
  after the probe, so nothing was terminated. This outcome SHALL NOT be stated as leaving the lockfile
  absent: "could not be read" covers an unreadable or unparseable file as much as a missing one, and
  `stop` removes nothing on this path. A listener that answers but does **not** report this store is
  not this outcome — it is reported as genuinely stopped, because it is not this store's receiver.

The leaf SHALL record two asymmetries with `start`, so a reader who arrives from `start` does not assume
otherwise. First, `stop` SHALL NOT gate on `telemetry.mode`: gating it would make a live receiver
unstoppable through ptp the moment the mode was switched off, and no such gate SHALL be added by this
change. Second, `stop` SHALL NOT remove a lockfile it did not verify — a stale or mismatched lockfile is
reported and left in place, where `start` replaces a stale one — because pids are reused and killing a
stranger's process is a worse failure than leaving a stale file.

#### Scenario: The shipped implementation is untouched

- **WHEN** the change's diff is reviewed
- **THEN** `scripts/ptp-otel-sink.js` does not appear in it, and each of its comment citations of the
  relocated prose still resolves — those naming the vacated lifecycle section through its redirect
  stub, and those naming the removed *Running them* fragments through that section's inline pointer

#### Scenario: The still-answering outcome survives the move intact

- **WHEN** `stop` verifies and signals a receiver whose recorded port is still served when the bounded
  wait elapses
- **THEN** nothing is removed, the lockfile is left intact, and the leaf documents that outcome as the
  one `stop` result that leaves the receiver up — while noting that the bounded wait observed only that
  the port was still served, not the listener's identity or pid

#### Scenario: A stopped receiver whose lockfile cannot be removed is reported honestly

- **WHEN** `stop` confirms the receiver has stopped answering on the recorded port but cannot unlink
  the lockfile for a reason other than the file already being absent
- **THEN** the outcome retains the `stopped` action value and carries a message saying the lockfile
  remains, rather than reporting plain silent success

#### Scenario: Stop does not acquire a mode gate

- **WHEN** `telemetry.mode` is not `on` and a receiver for this store is live
- **THEN** `stop` still verifies and terminates it, because no `telemetry.mode` gate applies to `stop`

#### Scenario: An unverified lockfile is reported, not deleted

- **WHEN** the lockfile is stale, or otherwise fails verification against the recorded port
- **THEN** `stop` terminates nothing and removes nothing, and reports `stale-lockfile` or
  `mismatched-lockfile` as applicable — the latter being the residual outcome for every failed
  verification that is not stale, and so not equivalent to any single named lockfile state
