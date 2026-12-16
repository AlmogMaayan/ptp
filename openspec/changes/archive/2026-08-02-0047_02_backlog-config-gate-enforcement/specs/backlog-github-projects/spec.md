## MODIFIED Requirements

### Requirement: The backlog store is read whole and read-only

A backlog read SHALL resolve the `backlog.*` configuration and evaluate its **completeness verdict
first**, before the capability preflight and before any board call. On an **incomplete** verdict the
read SHALL refuse non-silently, naming the missing required keys, and SHALL make no board call at all.
This step SHALL NOT be folded into the preflight: the preflight establishes that the required tools are
callable and says nothing about whether a board was named, so without this step an unset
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

The refusal SHALL have exactly **three** grounds, and the read SHALL take them in a fixed order: an
**incomplete** `backlog.*` configuration naming the missing required keys; an **invalid**
`backlog.mcpServer`; and a **colliding resolved status-option table**. All three SHALL be decidable from
configuration alone, so all three SHALL precede the preflight and precede every board call, and **no
Projects tool SHALL be called on any of them**. Because `backlog.mcpServer` is never required, the
missing-key set SHALL contain only `backlog.projectOwner` and/or `backlog.projectNumber` and SHALL NOT
name `backlog.mcpServer`.

A backlog read SHALL then run the capability preflight and, on a verdict that does not admit reading,
SHALL terminate through the preflight's own non-silent STOP rather than through any problem code or
outcome of this capability.

On a verdict that admits reading, the read SHALL fetch every item page to cursor exhaustion, apply the
membership rule, map the carriers, apply the version gate, validate, and return.

The read SHALL create nothing — no project, no custom field, no `Status` option, no item, and no version
marker — SHALL modify nothing, and SHALL delete nothing. A defect SHALL be **reported**, never repaired,
never overwritten, and never worked around.

This capability SHALL define **no** write path. A write to the board is out of scope for this capability
and is specified separately.

#### Scenario: An incomplete configuration refuses before any board call

- **WHEN** `/ptp:backlog` runs with `backlog.projectNumber` unset in every configuration layer, while the
  required Projects tools are all callable
- **THEN** the read refuses non-silently naming `backlog.projectNumber` as missing, makes no Projects
  tool call, and does **not** report the failure as `unreachable-store` or as a project that could not
  be found

#### Scenario: The gate is taken before the read protocol is entered

- **WHEN** `/ptp:backlog` runs with no `backlog.*` key set in any configuration layer
- **THEN** the command refuses on its own first action, naming `backlog.projectOwner` and
  `backlog.projectNumber`, without entering the read protocol, without running the capability preflight,
  and without deriving or probing any tool namespace

#### Scenario: A read against a defective board changes nothing on it

- **WHEN** `/ptp:backlog` runs against a board with a missing required custom field and a card whose
  metadata block does not parse
- **THEN** both defects are reported, and the read issues no mutating operation at all: no field
  created, no option created, no item created, and no body edited

### Requirement: The read path installs every writer's refusal

`/ptp:backlog-add`, `/ptp:backlog-edit`, `/ptp:backlog-run`, and `/ptp:backlog-continue` SHALL each
refuse **non-silently and up front** whenever they cannot write, naming the specific reason. The
**unshipped-write-path** wording SHALL be retired by the change that ships the board write path, that
refusal's antecedent having lapsed the moment the write path landed — exactly as this requirement's own
successor clause directs, and by the same reasoning that retired the transport capability's inertness
requirement rather than leaving a lapsed claim to contradict the contract that replaced it.

**Retiring that wording SHALL retire no other refusal.** The grounds on which a writer still refuses
SHALL be the ones their owning contracts define, cited and not restated here: the store contract's
**writer-eligibility** rule; the capability preflight's **read-only** and **unusable** verdicts; the read
path's **degraded-scope** withholding, for a writer that consumes something withheld; an entry whose
content type offers **no path to update the carrier** a planned field rides; and the read path's **three
configuration grounds** — an incomplete `backlog.*` configuration, an invalid `backlog.mcpServer`, and a
colliding resolved status-option table. Each SHALL name its own cause, and none SHALL be worded over the
write path being unshipped.

**The three configuration grounds SHALL be enumerated in each writer's refusal contract**, none of the
four having previously named any of them. A closed-looking enumeration that omits a live ground reads as
a statement that the ground does not exist, which is precisely the defect this clause repairs.

**Every writer SHALL take the configuration grounds as an aborting precondition ordered before its
branch guard**, so that an invocation that provably cannot write — decided from configuration alone, at
no transport cost — SHALL NOT cause a stash, a checkout, a pull, or a branch to be cut. A writer whose
first configuration read occurs inside a spawned main run SHALL NOT satisfy this clause. Where a writer
already carries a combined "resolve the configuration and evaluate the preflight verdict" precondition,
that precondition SHALL be expressed as an **ordered pair** — the configuration grounds first, the
preflight verdict second and reachable only when the first passed — because a conjunction cannot express
that a failing first gate precludes the second, and because the configuration resolver is contractually
forbidden from stopping anything itself.

**Exactly one refusal SHALL exist per command**, and no second, divergently-worded refusal SHALL be added
by any later change — that change SHALL amend the existing one instead. This rule SHALL survive the write
path shipping **unweakened and unchanged in scope**: retiring the unshipped-write-path *wording* SHALL NOT
be read as licence to add a second refusal contract to any command, and **adding the three configuration
grounds SHALL NOT be read as licence either**. The grounds enumerated above SHALL be carried as
**conditions within that one refusal contract**, each naming its own cause when it fires, and
SHALL NOT become separately worded refusals of their own.

**No writer SHALL fall back to a local backlog file, to any other store, or to any other recovery path,
under any verdict, any problem, any refusal, or any write outcome.** A fallback would split one backlog
across two stores. This prohibition SHALL survive the write path shipping **unchanged and unweakened**,
and SHALL bind the **error path** as well as the refusal path: a failed, partial, or unresolved write
SHALL NOT be compensated, mirrored, or recorded anywhere but the board and the operation's own report.

**The precedence clause SHALL lapse with the refusal it served.** While every writer refused, the
published writer and runner requirements still described a whole-file read-modify-write and were made
unreachable by the refusal governing over them. This change **rewrites** those requirements instead, so
from this change onward no surviving file-shaped writer clause remains for a precedence rule to govern.
No artifact SHALL retain a clause asserting that a writer's file-shaped description is merely
unreachable, and none SHALL read any surviving text as permission to touch a local backlog file.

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

#### Scenario: A writer names the configuration grounds in its one refusal contract

- **WHEN** any of the four writer command files is read
- **THEN** its single refusal contract enumerates the incomplete-configuration, invalid-`mcpServer`, and
  colliding-status-option-table grounds among its conditions, citing the owning contract for each, and
  the file carries exactly one refusal contract

#### Scenario: A combined configuration-and-preflight precondition is split into an ordered pair

- **WHEN** `/ptp:backlog-run` or `/ptp:backlog-continue` evaluates its transport preconditions
- **THEN** the configuration grounds are taken first as their own precondition, the preflight verdict is
  evaluated only if that precondition passed, and no Projects tool is called when the configuration
  precondition refuses

#### Scenario: No fallback survives the write path shipping

- **WHEN** a write group ends in any verdict other than `complete`
- **THEN** no local backlog file is read, created, or written, no other store is substituted, no
  compensating write is issued, and the outcome is recorded only on the board and in the report

## ADDED Requirements

### Requirement: A rendered board identity names the provenance of every value it carries

Every **user-facing** surface that renders the board identity SHALL render each of its
configuration-sourced values — the **owner**, the **project number**, and the **server name** —
**together with that value's provenance**: the configuration layer that supplied it, or, for a server
name whose `backlog.mcpServer` key is unset in every layer, that the name is the transport contract's
fixed constant.

The obligation SHALL bind **rendered output**, not internal seams. The transport's **preflight record**
is a machine-facing seam with a fixed, fully-defined field set that this requirement does not widen: it
SHALL NOT be required to carry provenance, and no new field SHALL be added to it. The surfaces this
requirement binds are the ones a user reads — the board-identity header and the preflight STOP message's
`server:` label, which already carries exactly this discipline for one value.

A value that **no** configuration layer and **no** contract constant supplied SHALL have **no legal
rendering**. It SHALL NOT be rendered as a bare value, SHALL NOT be rendered as `unavailable`, and SHALL
NOT be inferred, guessed, or taken from any live tool namespace, so that a board identity no
configuration named cannot appear in any output.

A configuration layer SHALL be rendered by its **role** — the global layer or the project layer — and
SHALL NOT be rendered as a resolved absolute filesystem path, which would place a username in command
output and make the rendering machine-dependent.

Provenance SHALL NOT attach to the **project title** or the **URL**. Those come from a board call rather
than from configuration, and their existing `unavailable` rendering already discloses that they were not
obtained.

This obligation SHALL require **no** change to the configuration resolver, **no** new configuration key,
and **no** change to the `backlog.*` schema: the layered resolver already determines which layer last
supplied each key as it walks the layers, so the fact is recovered rather than introduced.

The surface that resolved the configuration SHALL **retain** that per-key supplying layer and SHALL
render from what it retained. Provenance SHALL NOT be re-derived by re-reading configuration files at
the rendering site, and SHALL NOT be inferred from the value itself — a rendered source that was
reconstructed rather than observed could disagree with the resolution it claims to describe, which is
the failure this requirement exists to prevent.

Provenance SHALL NOT be added as a field of the configuration **completeness verdict**, and that seam's
published field set SHALL be left unchanged. It does not need to travel, because **every surface that
renders has itself resolved**: a command that gates in its outer session and later performs its work in
a spawned run SHALL NOT be required to hand provenance across that boundary, the spawned run re-resolving
the configuration at the read protocol's step 0 before any rendering position inside it is reached.

The prohibition on re-deriving provenance SHALL be read as a prohibition on **reconstruction**, not on
resolving more than once. A surface performing its own resolution and reading provenance out of it
satisfies this requirement; what SHALL NOT happen is a surface inferring the source of a value that a
different surface resolved, or back-computing a source from the value.

Where the configuration refusal's ground is an **invalid `backlog.mcpServer`**, the server SHALL be
rendered as invalid together with the layer that supplied it, and SHALL **NOT** be rendered as the fixed
constant — the resolved value in that state being unset, so rendering the constant would display the
very substituted server the invalid-server carve-out exists to prevent.

#### Scenario: A configured board renders where each value came from

- **WHEN** `/ptp:backlog` renders its header for a board whose owner comes from the global layer and
  whose project number comes from the project layer
- **THEN** the header names the owner with the global layer as its source and the project number with
  the project layer as its source, each layer named by role rather than by resolved path

#### Scenario: An unset server name is rendered as the constant, sourced to no key

- **WHEN** the board identity is rendered while `backlog.mcpServer` is unset in every configuration layer
- **THEN** the server name is rendered as the transport contract's fixed constant, no configuration key
  is named as its source, and the rendering does not present the constant as a configured value

#### Scenario: An unsourced board identity has no rendering

- **WHEN** a rendering surface holds an owner, project number, or server name that no configuration layer
  and no contract constant supplied
- **THEN** the value is not rendered at all, and no header naming that board is emitted

#### Scenario: A set-but-invalid server is never shown as the constant

- **WHEN** some configuration layer supplies `backlog.mcpServer` with an invalid value and no layer
  supplies a valid one
- **THEN** the refusal renders the server as invalid together with the layer that supplied it, and does
  not render the fixed constant in its place
