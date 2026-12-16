# github-projects-gh — the content-body mutation surface

## ADDED Requirements

### Requirement: The transport admits a content-body mutation addressed by the content node id

The contract SHALL admit a route by which an existing **non-draft** board item's content **title** and
**body** are written, and that route SHALL be the CLI's **GraphQL passthrough** invoking the content
type's own update mutation addressed by the **content node id**, carrying title and body in **one**
mutation. The admitted mutations SHALL be exactly two, one per non-draft content type, and SHALL be named
by their **literal spellings** — **`updateIssue`** for an issue-backed item and **`updatePullRequest`**
for a pull-request-backed one — rather than left to a generic description, an implementation that issued
some other operation being nonconforming while appearing to satisfy the admission. The admission SHALL be
**closed**: no other mutation SHALL be issued through the passthrough.

The two mutations' **target input field names differ and SHALL NOT be assumed uniform**: the issue
mutation takes its target under `id` and the pull-request mutation under `pullRequestId`, both being a
required node identifier, and both accepting an optional title and an optional body. The contract SHALL
name both spellings, an implementation that assumed one spelling for both failing on exactly one content
type and only against the rarer one.

The issue- and pull-request-editing **porcelain subcommands SHALL NOT be admitted** for this purpose, and
the reason SHALL be stated as a decision with **two grounds that resolve differently**:

- the porcelain's **repository coordinates** ground **dissolves** — those coordinates are what the board
  read does not publish and what the write path's existing refusal cites as unobtainable, while a global
  node identifier is itself the address and needs none;
- the porcelain's **blast-radius** ground **does not dissolve and SHALL be recorded as accepted**: an
  admitted content mutation writes a **real repository issue or pull request body**, visible outside the
  board and recorded in that object's own edit history. The contract SHALL state this consequence in
  terms and SHALL NOT present the node-identifier route as removing it.

The admitted mutations SHALL write **only** a title and/or a body. They SHALL NOT set state, labels,
assignees, milestones, or project membership; SHALL NOT create, close, delete, lock, or transfer an issue
or pull request; and SHALL NOT be used to write any **board field value**, which remains the field-value
route's. The board node identifier SHALL NOT be an input to them, that requirement belonging to the
field-value route alone.

The content node identifier SHALL be a **transport dispatch coordinate and SHALL NOT be an entry
identity**: it SHALL NOT enter the entry model, any report, or any identifier comparison, and it SHALL NOT
be conflated with the board item's own node id or with the board node identifier. **This contract SHALL
NOT state how the content node identifier is obtained**, that being the read path's.

A response carrying a non-empty GraphQL error list SHALL be a **failure regardless of exit status**, and
SHALL NOT be read as a partial success or as a landed write.

#### Scenario: A non-draft content body is written through the passthrough

- **WHEN** the write path needs to write an existing issue-backed board item's title and body
- **THEN** it issues the admitted issue update mutation through the GraphQL passthrough, addressed by the
  content node identifier, carrying both the title and the body in one mutation, and passing no board
  node identifier

#### Scenario: The two mutations' target field names are not interchangeable

- **WHEN** the contract's admitted-mutation enumeration is read
- **THEN** it names the issue mutation's target field and the pull-request mutation's target field
  separately, rather than describing one target field shared by both

#### Scenario: The porcelain rejection's second ground survives the admission

- **WHEN** the contract's account of why the editing porcelain is not admitted is read
- **THEN** the repository-coordinates ground is recorded as dissolved by the node-identifier route, while
  the blast-radius ground is recorded as accepted, stating that the admitted mutation writes a real
  repository object outside the board

#### Scenario: The admission is closed rather than open-ended

- **WHEN** a consumer needs to change something other than a title or a body on a non-draft item's content
- **THEN** no mutation for it is admitted, the enumerated set carries exactly the two update mutations,
  and board field values remain written by the field-value route

#### Scenario: A mutation response carries errors alongside a zero exit

- **WHEN** an admitted mutation returns a response carrying a non-empty GraphQL error list while the call
  exits zero
- **THEN** it is treated as a failure carrying that output, and it is not reported as a landed or
  partially landed write

### Requirement: The content-write token scope is disclosed on the record and adds no stage, verdict, or label

Writing a body onto a repository issue or pull request SHALL be understood to require the **repository**
token scope — `repo`, or `public_repo` for public repositories only — which is **not** a Projects scope
and is **not** what the Projects-scope mapping decides. The contract SHALL publish that determination on
the preflight record as a **disclosure**, under the field name **`contentScope`** — that field name and
its literals SHALL be used verbatim by every consumer, this field being the seam a later write path
reads, exactly as the archive-reachability field's name and literals are.

The determination SHALL be resolved **inside the existing token-scope stage, from the authentication
stage's own output**, issuing **no second call** and making **no second observation**, so the *the scope
stage costs no call* property is preserved. It SHALL be **initialized before the first stage runs**, so
that every early return carries a defined value out with it, for the same reason the archive-reachability
fact is initialized there.

The determination SHALL be exactly one of three literals — `"yes"`, `"no"`, `"indeterminate"` — mirroring
the write-capability determination's literals, and SHALL never be null. The mapping SHALL be: the
full repository scope present resolves `"yes"`; the public-only repository scope present without the full
one resolves `"indeterminate"`, whether the target repository is public being a fact **no stage reads**;
neither present with established scopes resolves `"no"`; and scopes that could not be established resolve
`"indeterminate"`.

**It SHALL NOT change the verdict.** It SHALL NOT add a verdict to the closed set of three, SHALL NOT add
a stage to the four, SHALL NOT introduce a stopping branch of its own, and SHALL NOT add a label to the
STOP message's invariant set of six. The asymmetry against the write-capability determination SHALL be
justified in place: with neither Projects scope **no** backlog operation can reach the store at all,
whereas with no repository scope **every draft entry write and every board field-value write still
works** — so refusing on this ground would refuse a provably working configuration.

The determination SHALL be a **disclosure and SHALL NOT be an authorization guarantee**, even at `"yes"`:
repository- and organization-level permissions are not token scopes, so the contract SHALL NOT state or
imply that any particular content write will be permitted, and a permission failure SHALL remain a
**runtime error of the write path** rather than being retro-classified as a preflight failure.

A consumer **MAY** refuse a planned content write ahead of dispatch on a determinate `"no"`. A consumer
**SHALL NOT** treat `"indeterminate"` as `"no"`, sessions whose tokens report no scopes at all being
ordinary. A consumer **SHALL NOT** convert either value into a preflight stop, and SHALL NOT render such a
refusal through the six-label STOP message, which renders preflight-stopping verdicts only; a refusal a
consumer chooses to make SHALL name the refreshing command as the **user's** action, ptp running a
credential-changing command remaining prohibited with no exception.

#### Scenario: A Projects-scoped token without the repository scope

- **WHEN** all four stages pass, the token carries the write-capable Projects scope, and it carries
  neither repository scope
- **THEN** the verdict is `ready`, the record discloses the content-write determination as `"no"`, no
  stage was added, no verdict was added, and the preflight stops nothing on that ground

#### Scenario: A token reporting no scopes at all

- **WHEN** the authentication output carries no interpretable scope list
- **THEN** the content-write determination is `"indeterminate"`, and a consumer does not treat it as a
  refusal

#### Scenario: Only the public-repository scope is granted

- **WHEN** the token carries the public-only repository scope and not the full one
- **THEN** the determination is `"indeterminate"`, because no stage established whether the target
  repository is public, and neither `"yes"` nor `"no"` is reported

#### Scenario: The determination is defined on a stopping path

- **WHEN** the preflight stops at the binary or authentication stage
- **THEN** the record still carries a defined content-write determination, it being initialized before the
  first stage rather than assigned after the verdict branches

#### Scenario: A permitted-looking token is refused by the repository

- **WHEN** the determination is `"yes"` and an admitted content mutation is refused by the server for lack
  of repository permission
- **THEN** that failure is handled as a runtime error of the write path, and the preflight is not restated
  as having failed

## MODIFIED Requirements

### Requirement: The `gh` surface is enumerated and never probed

A subcommand's existence SHALL be treated as a property of the **binary**, not of the session.
The contract SHALL therefore probe **no** subcommand, SHALL publish **no** list of present capabilities,
and SHALL publish **no** list of missing capabilities.

The contract SHALL instead **enumerate** the `gh` surface its calls are built from, one row per
subcommand, each naming the preflight stage or the consuming slice that uses it. That enumeration SHALL
be documentation of the surface rather than a probe target, so that a change in the `gh` surface is a
single edit to that table rather than a per-consumer accommodation.

The **one row per subcommand** property SHALL be preserved. Where a single admitted subcommand carries
operations of materially different kinds — a query and a mutation on the GraphQL passthrough — those
**operations** SHALL be enumerated in a **companion table** naming each admitted operation, its target
input coordinate, and the one path admitted to issue it, rather than by adding a second row for the same
subcommand or by overloading the subcommand row's usage cell. The two tables answer different questions —
*which binary surface is called* versus *which operations of one surface are admitted, and to whom* — and
separating them is what lets the mutation admission be closed and enumerable while the subcommand table
stays an inventory.

The contract SHALL record the `gh` version its surface was verified against. A lower version SHALL be
**reported, never refused**: the resolved version SHALL be captured onto the preflight record and
rendered in every failure message, and the preflight SHALL NOT refuse on version alone, so that no
working configuration is refused against a version floor that was never tested.

#### Scenario: No capability list is produced

- **WHEN** the preflight completes under any verdict
- **THEN** its record carries no list of present subcommands and no list of missing subcommands, and no
  subcommand was probed for existence

#### Scenario: An older CLI is reported rather than refused

- **WHEN** the resolved `gh` binary reports a version below the one the contract was verified against
- **THEN** the preflight does not refuse on that ground, the version is carried on the record, and it is
  rendered in any failure message

#### Scenario: The passthrough's admitted mutations are enumerated without a second surface row

- **WHEN** the contract's surface enumeration is inspected after the content mutations are admitted
- **THEN** the GraphQL passthrough still occupies exactly one row of the subcommand table, and the
  admitted mutations appear in a companion table naming each mutation, its target input coordinate, and
  the path admitted to issue it

### Requirement: The preflight record is a seam whose every field is defined under every verdict

The preflight SHALL expose a record carrying the resolved CLI version, the resolved account, the resolved
host, the token source, the established scopes, the write-capability determination, the
**content-write-capability determination** defined by the requirement above, the **last stage reached**,
the resolved **board node identifier**, the verdict, the likely cause, and the archive-reachability fact
defined by the requirement below.

The record SHALL NOT carry a transport server name, a tool namespace, a list of present capabilities, or
a list of missing capabilities. The **last stage reached** SHALL serve in place of the capability lists,
naming the layer that failed and the repair that addresses it rather than a symptom.

Every field SHALL have a **defined value under every verdict**; the record SHALL define no "value not
produced" state, and no consumer SHALL be required to render one. The established scopes SHALL always be
a list and SHALL NOT be null, so a consumer iterates them without a nullity check. The write-capability
determination, the **content-write-capability determination**, the last stage reached, the verdict, and
the archive-reachability fact SHALL never be null. The likely cause SHALL be null **only** for the `ready`
verdict and SHALL be non-null for both verdicts that stop an operation. The board node identifier SHALL be
non-null exactly where the board stage passed and null otherwise.

The board node identifier SHALL be published on the record rather than re-fetched by a consumer, because
the CLI requires it on every field write against a non-draft item, and because a re-fetch could observe a
different board than the one the preflight admitted. It SHALL be a **transport dispatch coordinate and
SHALL NOT be an entry identity**: an entry's identity remains the board item's own node id, and the board
identifier SHALL NOT enter the entry model, any report, or any identifier comparison.

Consumers SHALL take the verdict, the account, the host, the board node identifier, the
**content-write-capability determination**, and the archive-reachability fact **from this record** and
SHALL NOT re-derive any of them.

**Adding the content-write-capability determination SHALL change no existing field's name, type, or
meaning**, so that a consumer reading the record's fields **by name** is unaffected by the seam growing.
A consumer that instead depends on the record's **shape or cardinality** — one that states the field
count, treats the field set as closed, or rejects an unrecognized key — SHALL be corrected by the change
that owns it **before** it consumes the widened record; the record's growth SHALL NOT be described as
breaking nothing.

#### Scenario: A consumer reads the record without nullity checks

- **WHEN** a consumer reads the record under any of the three verdicts
- **THEN** the established scopes are a list, the write-capability determination, the
  content-write-capability determination, the last stage reached, the verdict, and the
  archive-reachability fact are all non-null, and the consumer needs no special case for an absent value

#### Scenario: A stopping verdict names its failing stage

- **WHEN** the preflight stops at the authentication stage
- **THEN** the record's last-stage-reached field names authentication, the board node identifier is null,
  the cause is non-null, and no list of present or missing capabilities appears on the record

#### Scenario: The board identifier is never used as an entry identity

- **WHEN** a consumer dispatches a field write using the record's board node identifier
- **THEN** that identifier is used only as a dispatch coordinate, and the entry's own identity remains the
  board item's node id in every report and every comparison

#### Scenario: An existing consumer survives the seam growing

- **WHEN** a consumer written against the record before the content-write-capability determination existed
  reads the record afterwards
- **THEN** every field it already read carries the same name, type, and meaning, and the added field is
  the only difference

### Requirement: Every transport call obeys one shell-invocation contract

The contract SHALL define, in one place, how every CLI call it admits is constructed, executed, and
interpreted, and every consumer SHALL build its calls from that definition rather than deciding quoting,
exit-code, parsing, or error-surface behavior for itself.

**One contract call SHALL be one process.** A contract call SHALL NOT use a shell pipeline, command
chaining, or any command substitution **that produces, filters, or transforms the call's data**; the
CLI's own in-process JSON filtering SHALL be used in place of piping to an external filter, so that no
quoting crosses a pipe boundary and no second binary is required. The single admitted exception SHALL be
**materializing an already-composed body** from a temporary file the caller itself wrote, which computes
nothing and introduces no second process into the call's meaning; the prohibition SHALL be stated with
that exception rather than absolutely, so that the body-construction rule below and this rule do not
contradict each other. Composing a body in a **statement that precedes the call**, the call itself then
passing only the composed value, SHALL NOT be an exception at all, being outside a contract call rather
than within one — and the contract SHALL say so, so that its own prescribed body construction is not read
as a violation of its own prohibition.

**Every value originating in configuration, on the board, or in an entry SHALL be passed as its own
argument**, and SHALL NOT be interpolated into a single command string, so that a value containing a
quote, a dollar sign, or a brace requires no per-value escaping rule. **On the GraphQL passthrough that
same rule SHALL bind the query document**: every such value SHALL ride a **variable**, the query document
SHALL be a constant, and no value of configuration, board, or entry origin SHALL be interpolated into it.

**A multi-line body SHALL be passed without shell expansion.** The contract SHALL specify a non-expanding
construction — a single-quoted heredoc captured into a variable, or a temporary file read at the call
site — and SHALL prohibit constructions that expand or reinterpret the body's contents. A body SHALL
carry **no carriage returns**: a carriage return surviving into a body is stored on the board and then
breaks the metadata block's byte-for-byte preservation rule on the next read.

**The composed body's emission obligations SHALL bind identically on a GraphQL variable argument and on a
body-carrying flag value, and no additional obligation SHALL be added for either route.** The binding
SHALL be **by reference and SHALL NOT be a second statement of the obligations**: their single normative
home SHALL remain the write path's own statement of them, and this contract SHALL neither restate nor
renumber them. What this contract SHALL state is the **argv shape they bind to on the passthrough** —
that the whole variable argument is the one argument the obligations govern, so that each obligation has
an unambiguous subject on this route.

**The variable argument SHALL be a raw string field and SHALL NOT be a typed one**, a typed field reading
a leading `@` as a file reference and coercing number- and boolean-shaped values, either of which would
silently change a body or a title that is ordinary content. Where such an argument is spelled
`name=value`, the contract SHALL state that the value is everything after the **first** `=`, so that a
body or title containing `=` needs no escaping rule of its own.

**Only a zero exit status SHALL be success.** Every non-zero exit SHALL be a failure carrying the CLI's
own error output, and **no non-zero exit SHALL be interpreted as an empty result**. The contract SHALL
NOT branch on the CLI's authentication-specific exit status to detect an authentication problem, that
status not being the one an insufficient-scope failure actually returns; authentication SHALL be decided
at the authentication stage from its structured output.

**Every data-consuming call SHALL yield structured output**, requesting it by flag where the subcommand
takes a structured-output flag and consuming the native structured response where it does not — the
GraphQL passthrough taking no such flag, so the obligation SHALL be stated as *the response is consumed
as structured data*, never as *the flag is passed*, which would make an admitted call unconstructable.
**A zero exit whose output does not parse SHALL be a failure and SHALL NOT be interpreted as an empty
result** — an unparsed response read as an empty result would present a broken call as a board with no
entries — and that rule SHALL bind every data-consuming call identically, whichever route produced the
structured output. In-process filtering SHALL be permitted for projection only and SHALL NOT decide any
fact the record publishes.

**Diagnostics and data SHALL NOT be merged.** The contract SHALL prohibit redirecting the error stream
into the output stream, which can corrupt structured output, and a failure's reported detail SHALL be the
CLI's error output **verbatim, untruncated and unparaphrased**, because those messages are self-repairing
precisely by naming their own fix.

**The set of mutating verbs SHALL be a closed, enumerated prohibition** for every call outside the write
path, and the credential-changing commands SHALL be prohibited in **every** slice with no exception. That
prohibition's exception clause SHALL be anchored on the **write path itself** rather than on an archived
change identifier, and the enumerated verb set SHALL NOT change membership on account of the content
mutations, which add no subcommand to it.

**The GraphQL passthrough SHALL be admitted as a query everywhere, and as a mutation only on the write
path and only from the closed enumerated set of admitted mutations.** Outside the write path it SHALL be
a query and never a mutation. The prohibition on a non-idempotent HTTP method SHALL be stated as binding
an **explicitly set** method, the passthrough endpoint's own intrinsic method not being such a setting, so
that the rule does not read as forbidding the call the contract admits.

No contract call SHALL open a browser, and no contract call SHALL be interactive — every call SHALL be
fully specified on its arguments, and a call that would prompt SHALL be a contract violation.

#### Scenario: A body containing a JSON block and a dollar sign is written intact

- **WHEN** a consumer passes an entry body containing newlines, braces, double quotes, and a dollar sign
- **THEN** it is constructed without shell expansion, contains no carriage returns, and reaches the board
  byte-for-byte as composed

#### Scenario: The same body is written through the passthrough

- **WHEN** that same body is written by an admitted content mutation rather than by the project
  subcommand
- **THEN** it rides a variable rather than the query document, arrives as one raw-string argument built by
  the same non-expanding construction, carries LF line endings only, and is subject to no additional
  obligation

#### Scenario: A body or title containing an equals sign

- **WHEN** a composed body or a title contains an `=` character and is passed as a `name=value` argument
- **THEN** the value is everything after the first `=`, the content is unchanged, and no per-value
  escaping rule is applied

#### Scenario: A failing call is never read as an empty board

- **WHEN** a data-consuming call exits non-zero, or exits zero with output that does not parse
- **THEN** it is treated as a failure carrying the CLI's error output, and it is not reported as a board
  with no entries

#### Scenario: Authentication is not detected from an exit status

- **WHEN** a call fails because the token lacks a required scope
- **THEN** the failure is not classified from its exit status, and authentication and scope remain
  decided by the preflight's own stages

#### Scenario: A read path never invokes a mutating verb

- **WHEN** a read operation runs against the board
- **THEN** it invokes no verb from the enumerated mutating set, runs no credential-changing command, uses
  no mutation and no explicitly set non-idempotent method on the GraphQL passthrough, opens no browser,
  and prompts for nothing

#### Scenario: A mutation is attempted outside the write path

- **WHEN** any call outside the write path is constructed against the GraphQL passthrough
- **THEN** it is a query, it is not one of the admitted mutations, and issuing a mutation there is a
  contract violation
