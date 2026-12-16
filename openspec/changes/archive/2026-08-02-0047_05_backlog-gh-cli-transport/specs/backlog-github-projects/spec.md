## MODIFIED Requirements

### Requirement: The backlog store is read whole and read-only

A backlog read SHALL resolve the `backlog.*` configuration and evaluate its **completeness verdict
first**, before the capability preflight and before any board call. On an **incomplete** verdict the
read SHALL refuse non-silently, naming the missing required keys, and SHALL make no board call at all.
This step SHALL NOT be folded into the preflight: the preflight establishes that the transport is
reachable and says nothing about whether a board was named, so without this step an unset
`projectOwner` or `projectNumber` reaches the transport and returns as a project-not-found
`unreachable-store` — a transport error standing in for a configuration the user can actually fix.

**That verdict SHALL be evaluated by the invoking command as its own first action, ahead of consulting
this capability's read protocol.** Specifying the gate only as step 0 *of* the read protocol SHALL NOT
satisfy this requirement: the preflight is step 1 of that same protocol, so a gate reachable only from
inside the protocol is a gate the preflight can be reached without. The refusal SHALL therefore be
stated in the command's own numbered steps or preconditions, naming the grounds and citing this
capability for their content.

**"Own first action" SHALL carry the definition given in the backlog capability's gate requirement and
SHALL NOT be read literally.** It means the first action that reaches the **store**, the **transport**,
or the **worktree**. A command's own local checks that reach none of those three — argument parsing and
argument validity, and any mode, posture, count-token or invocation classification it already performs —
SHALL be permitted to precede the gate and SHALL NOT be reordered behind it, so that a malformed
argument is still reported as itself rather than masked by a configuration refusal. This definition
governs every use of the phrase in this requirement, its scenarios included.

The refusal SHALL have exactly **two** grounds, and the read SHALL take them in a fixed order: an
**incomplete** `backlog.*` configuration naming the missing required keys; and a **colliding resolved
status-option table**. Both SHALL be decidable from configuration alone, so both SHALL precede the
preflight and precede every board call, and **no transport call SHALL be made on either**.

**The ground count SHALL be two rather than three because the third ground's subject was retired, not
because a live ground was dropped.** The former invalid-transport-server ground was decidable only from
a configuration key that no longer exists; retiring the key retires the ground, and no configuration
state that previously reached it is now reachable by any other path. Because board identity is the only
required configuration, the missing-key set SHALL contain only `backlog.projectOwner` and/or
`backlog.projectNumber`.

A backlog read SHALL then run the capability preflight and, on a verdict that does not admit reading,
SHALL terminate through the preflight's own non-silent STOP rather than through any problem code or
outcome of this capability.

On a verdict that admits reading, the read SHALL fetch every item page to exhaustion, apply the
membership rule, map the carriers, apply the version gate, validate, and return.

The read SHALL create nothing — no project, no custom field, no `Status` option, no item, and no version
marker — SHALL modify nothing, and SHALL delete nothing. A defect SHALL be **reported**, never repaired,
never overwritten, and never worked around.

This capability SHALL define **no** write path. A write to the board is out of scope for this capability
and is specified separately.

#### Scenario: An incomplete configuration refuses before any board call

- **WHEN** `/ptp:backlog` runs with `backlog.projectNumber` unset in every configuration layer, while the
  transport is otherwise fully reachable
- **THEN** the read refuses non-silently naming `backlog.projectNumber` as missing, makes no transport
  call, and does **not** report the failure as `unreachable-store` or as a project that could not be
  found

#### Scenario: The gate is taken before the read protocol is entered

- **WHEN** `/ptp:backlog` runs with no `backlog.*` key set in any configuration layer
- **THEN** the command refuses on its own first action, naming `backlog.projectOwner` and
  `backlog.projectNumber`, without entering the read protocol, without running the capability preflight,
  and without invoking any transport command

#### Scenario: The refusal enumerates exactly two grounds

- **WHEN** the read protocol's configuration gate is inspected in any artifact that states it
- **THEN** it enumerates exactly two grounds — an incomplete configuration and a colliding resolved
  status-option table — and no artifact states a third ground or names a transport-server configuration
  key among the grounds

#### Scenario: A read against a defective board changes nothing on it

- **WHEN** `/ptp:backlog` runs against a board with a missing required custom field and a card whose
  metadata block does not parse
- **THEN** both defects are reported, and the read issues no mutating operation at all: no field
  created, no option created, no item created, and no body edited

### Requirement: The read path installs every writer's refusal

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL each
refuse **non-silently and up front** whenever they cannot write, naming the specific reason. The
**unshipped-write-path** wording SHALL be retired by the change that ships the board write path, that
refusal's antecedent having lapsed the moment the write path landed.

**Retiring that wording SHALL retire no other refusal.** The grounds on which a writer still refuses
SHALL be the ones their owning contracts define, cited and not restated here: the store contract's
**writer-eligibility** rule; the capability preflight's **read-only** and **unavailable** verdicts; the
read path's **degraded-scope** withholding, for a writer that consumes something withheld; an entry whose
content type offers **no path to update the carrier** a planned field rides; and the read path's **two
configuration grounds** — an incomplete `backlog.*` configuration and a colliding resolved status-option
table. Each SHALL name its own cause, and none SHALL be worded over the write path being unshipped.

**The two configuration grounds SHALL be enumerated in each writer's refusal contract.** A
closed-looking enumeration that omits a live ground reads as a statement that the ground does not exist.
Where a writer previously enumerated a third, transport-server ground, that ground SHALL be **removed
together with the configuration key that defined it**, and its removal SHALL NOT be read as licence to
weaken either surviving ground.

**Every writer SHALL take the configuration grounds as an aborting precondition ordered before its
branch guard**, so that an invocation that provably cannot write — decided from configuration alone, at
no transport cost — SHALL NOT cause a stash, a checkout, a pull, or a branch to be cut. A writer whose
first configuration read occurs inside a spawned main run SHALL NOT satisfy this clause. Where a writer
carries a combined "resolve the configuration and evaluate the preflight verdict" precondition, that
precondition SHALL be expressed as an **ordered pair** — the configuration grounds first, the preflight
verdict second and reachable only when the first passed — because a conjunction cannot express that a
failing first gate precludes the second, and because the configuration resolver is contractually
forbidden from stopping anything itself.

**Exactly one refusal SHALL exist per command**, and no second, divergently-worded refusal SHALL be added
by any later change — that change SHALL amend the existing one instead. This rule SHALL survive both the
write path shipping and the transport changing, **unweakened and unchanged in scope**: neither retiring
the unshipped-write-path wording, nor adding the configuration grounds, nor removing a ground whose
configuration key was retired SHALL be read as licence to add a second refusal contract to any command.
The grounds enumerated above SHALL be carried as **conditions within that one refusal contract**, each
naming its own cause when it fires.

**No writer SHALL fall back to a local backlog file, to any other store, or to any other recovery path,
under any verdict, any problem, any refusal, or any write outcome.** A fallback would split one backlog
across two stores. This prohibition SHALL survive both the write path shipping and the transport changing
**unchanged and unweakened**, and SHALL bind the **error path** as well as the refusal path: a failed,
partial, or unresolved write SHALL NOT be compensated, mirrored, or recorded anywhere but the board and
the operation's own report.

**The precedence clause SHALL lapse with the refusal it served.** No artifact SHALL retain a clause
asserting that a writer's file-shaped description is merely unreachable, and none SHALL read any
surviving text as permission to touch a local backlog file.

#### Scenario: The unshipped-write-path refusal is retired when the write path lands

- **WHEN** the board write path has shipped and `/ptp:backlog-run` is invoked against a readable board
  with a `ready` preflight verdict and a writer-eligible store
- **THEN** it does not refuse, no refusal names an unshipped write path, and it proceeds through the
  ordered write sequence

#### Scenario: Retiring the wording retires no other refusal

- **WHEN** the write path has shipped and a writer meets writer-ineligibility, a read-only preflight
  verdict, or degraded scope on something it consumes
- **THEN** it still refuses non-silently, naming that specific cause rather than the write path, through
  that command's **single** refusal contract rather than a second one added for the ground

#### Scenario: A writer names the two configuration grounds in its one refusal contract

- **WHEN** any of the four writer command files is read
- **THEN** its single refusal contract enumerates the incomplete-configuration and
  colliding-status-option-table grounds among its conditions, citing the owning contract for each, names
  no transport-server ground, and the file carries exactly one refusal contract

#### Scenario: A combined configuration-and-preflight precondition is split into an ordered pair

- **WHEN** `/ptp:backlog-run` or `/ptp:backlog-continue` evaluates its transport preconditions
- **THEN** the configuration grounds are taken first as their own precondition, the preflight verdict is
  evaluated only if that precondition passed, and no transport call is made when the configuration
  precondition refuses

#### Scenario: Removing a retired ground adds no second refusal

- **WHEN** the change that retires the transport-server configuration key edits each writer's refusal
  grounds
- **THEN** each writer still carries exactly one refusal contract, the surviving grounds are unweakened,
  and no ground is restated as a separately worded refusal of its own

#### Scenario: No fallback survives the write path shipping

- **WHEN** a write group ends in any verdict other than `complete`
- **THEN** no local backlog file is read, created, or written, no other store is substituted, no
  compensating write is issued, and the outcome is recorded only on the board and in the report

### Requirement: A rendered board identity names the provenance of every value it carries

Every surface that renders the board identity SHALL render each of its values **together with that
value's provenance**, and the values SHALL be exactly three: the board's **owner**, the board's **project
number**, and the **identity the transport acts as**.

For the **owner** and the **project number**, the provenance SHALL be the **configuration layer** that
supplied the value. A configuration layer SHALL be rendered by its **role** — the global layer or the
project layer — and SHALL NOT be rendered as a resolved absolute filesystem path, which would place a
username in command output and make the rendering machine-dependent.

For the **acting identity** — the resolved account and host — the provenance SHALL be that the value was
**resolved by the transport CLI itself**. **No configuration key SHALL be named as its source**, no key
supplying it, and it SHALL NOT be rendered as a contract constant, no constant supplying it either. It
SHALL be rendered on every surface that renders a board identity and in every transport failure message,
because more than one account MAY be authenticated at once and acting as the wrong one must be visible
rather than silent.

Where the transport failed **before** it resolved an identity, that surface SHALL **disclose that the
identity was not established**, naming the stage that did not pass, and SHALL render no value in its
place. The no-legal-rendering rule below binds the **value**, not the disclosure: a message that omits
the acting identity entirely reads as a message about a board reached under some identity, which is the
ambiguity this requirement exists to remove.

A value that **no** configuration layer and **no** transport resolution supplied SHALL have **no legal
rendering**. It SHALL NOT be rendered as a bare value, SHALL NOT be rendered as `unavailable`, and SHALL
NOT be inferred, guessed, or taken from any observed source, so that a board identity or an acting
identity that nothing supplied cannot appear in any output.

Provenance SHALL NOT attach to the **project title** or the **URL**. Those come from a board call rather
than from configuration or transport resolution, and their existing `unavailable` rendering already
discloses that they were not obtained.

This obligation SHALL require **no** change to the configuration resolver, **no** new configuration key,
and **no** change to the `backlog.*` schema: the layered resolver already determines which layer last
supplied each key as it walks the layers, and the acting identity is read from the transport's own
resolution.

#### Scenario: A configured board renders where each value came from

- **WHEN** `/ptp:backlog` renders its header for a board whose owner comes from the global layer and
  whose project number comes from the project layer
- **THEN** the header names the owner with the global layer as its source and the project number with
  the project layer as its source, each layer named by role rather than by resolved path

#### Scenario: The acting identity is rendered as transport-resolved, sourced to no key

- **WHEN** the board identity is rendered on any surface
- **THEN** the acting account and host are rendered together with the disclosure that the transport CLI
  resolved them, no configuration key is named as their source, and they are not presented as a
  configured value or as a contract constant

#### Scenario: An unsourced value has no rendering

- **WHEN** a rendering surface holds an owner, project number, or acting identity that no configuration
  layer and no transport resolution supplied
- **THEN** the value is not rendered at all, and no header naming that board is emitted

#### Scenario: More than one account is authenticated

- **WHEN** the transport resolves its acting identity while several accounts are authenticated
- **THEN** the resolved account and host are rendered in the header and in any failure message, so that
  acting as an unintended account is visible in the output rather than silent

#### Scenario: The transport failed before an identity was resolved

- **WHEN** a transport failure message is emitted for a failure that occurred before an account was
  resolved
- **THEN** the message discloses that the acting identity was not established and names the stage that
  did not pass, and it renders no account, host, or placeholder in its place
