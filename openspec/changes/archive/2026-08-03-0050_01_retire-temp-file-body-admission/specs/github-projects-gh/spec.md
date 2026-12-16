# github-projects-gh — retiring the temp-file body-construction admission

## MODIFIED Requirements

### Requirement: Every transport call obeys one shell-invocation contract

The contract SHALL define, in one place, how every CLI call it admits is constructed, executed, and
interpreted, and every consumer SHALL build its calls from that definition rather than deciding quoting,
exit-code, parsing, or error-surface behavior for itself.

**One contract call SHALL be one process.** A contract call SHALL NOT use a shell pipeline, command
chaining, or any command substitution **that produces, filters, or transforms the call's data**; the
CLI's own in-process JSON filtering SHALL be used in place of piping to an external filter, so that no
quoting crosses a pipe boundary and no second binary is required. That prohibition SHALL be **absolute**
and SHALL admit **no exception** — in particular no exception for materializing an already-composed body
from a temporary file the caller itself wrote, that construction having been retired, so that the
body-construction rule below and this rule agree by there being only one admitted construction rather than
by a carve-out. Composing a body in a **statement that precedes the call**, the call itself then
passing only the composed value, SHALL NOT be an exception at all, being outside a contract call rather
than within one — and the contract SHALL say so, so that its own prescribed body construction is not read
as a violation of its own prohibition.

**Every value originating in configuration, on the board, or in an entry SHALL be passed as its own
argument**, and SHALL NOT be interpolated into a single command string, so that a value containing a
quote, a dollar sign, or a brace requires no per-value escaping rule. **On the GraphQL passthrough that
same rule SHALL bind the query document**: every such value SHALL ride a **variable**, the query document
SHALL be a constant, and no value of configuration, board, or entry origin SHALL be interpolated into it.

**A multi-line body SHALL be passed without shell expansion.** The contract SHALL specify **exactly one**
non-expanding construction — a single-quoted heredoc captured into a variable, the call then passing only
that variable — and SHALL prohibit constructions that expand or reinterpret the body's contents. That
single construction SHALL be the whole of what this contract admits, so a construction that writes a
composed body to a file as an intermediate step is outside it; **whether such a construction is
permissible at all SHALL NOT be settled here**, that question's **normative home** being the write path's
own contract, which this contract SHALL **cite and SHALL NOT restate**. The specification SHALL bind **by
construction and not by flag spelling**, binding a body-carrying flag value and a GraphQL variable
argument identically. A body SHALL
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

#### Scenario: A body written to a file and read back at the call site is admitted on no route

- **WHEN** a body construction that writes the composed body to a temporary file and reads it back with a
  command substitution at the call site is considered, on the body-carrying flag route or on the GraphQL
  variable route
- **THEN** it is admitted on neither, the single non-expanding construction is the only one specified,
  and that binding is read by construction rather than by flag spelling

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
