## MODIFIED Requirements

### Requirement: A composed multi-line body reaches the transport as one intact argument

A composed item body SHALL reach the transport as **exactly one argument**, byte-identical to the composed
value except for **trailing** newlines, which the store does not carry.

The body carries free prose, a blank line, two literal HTML-comment sentinels, a fenced JSON block and any
preserved post-sentinel text, so backtick, `$`, backslash and newline characters SHALL be treated as
**ordinary content**, never as syntax.

Line endings SHALL be **LF only**. A carriage return does not break the sentinel match, whose line's
leading and trailing whitespace the read ignores, but it **does** persist into `description` prose and
into the fenced block's contents and accumulates on every rewrite.

**No shell expansion SHALL be applied to any byte of the body** — no command substitution, no parameter
expansion, no backslash processing, and no globbing.

Where the body is carried by a delimited construct, the delimiter SHALL be a **nonce**, its **absence from
the body SHALL be verified before dispatch**, and a collision SHALL **refuse before dispatching** rather
than truncate or re-encode the body.

**Immediately before the dispatch that carries it, a composed value SHALL be verified to be the value that
was composed.** The verification SHALL establish that the value is **present** — rather than absent,
unbound, or unreadable — and that it is **byte-identical to what was composed**; **where a non-empty value
was composed** it SHALL therefore also be **non-empty**. The byte-identity limb SHALL be
**unconditional** and SHALL NOT be conditioned on a non-empty value having been composed, a composed-empty
value clobbered to non-empty text between composition and dispatch otherwise passing on presence alone. A
value that cannot be so verified SHALL cause a **refusal before dispatch**, and an unverified value SHALL
NOT be dispatched. **A value that is empty because it could not be read SHALL NEVER be treated as an
intentionally empty one.**

**Emptiness SHALL be admissible only when it was composed.** The operation SHALL hold, from the
composition step, the fact that the value it composed was empty; given that fact an empty value at
dispatch SHALL be byte-identical to what was composed and SHALL be dispatched normally, a **non-empty**
value at dispatch SHALL fail the byte-identity limb and SHALL refuse, and absent that fact an empty value
at dispatch SHALL be treated as unverifiable and SHALL refuse. **An empty value SHALL NOT be self-certifying**, and this requirement SHALL NOT be stated as
a prohibition on empty bodies, an entry whose description is empty and whose block-carried fields are all
empty — for which the inherited body grammar writes **no sentinel block at all**, so the composed body is
genuinely empty — being a state the store must be able to hold. A **cleared field carried as an empty value inside a non-empty
body** SHALL be unaffected, the verification's subject being the **carrier value** and never a constituent
of it.

**The verification SHALL bind the title carrier as well as the body carrier, on every route**, one
dispatch carrying both carriers on every content type; a verification covering only the body would leave
the other carrier of the same dispatch unguarded. Because the schema requires a **non-empty title**, a
composed title SHALL always be subject to the non-empty and byte-identical limbs, so an **empty composed
title SHALL always refuse** — including on an edit, which a create-only non-empty-title requirement of the
transport cannot reach.

**The verification's subject SHALL be the operation's own composed value**, never the store's state. It
SHALL read no store state, SHALL add no round trip, and SHALL make no decision about the store. It SHALL
therefore add **no checked field** and SHALL leave the pre-write field check's categories, the enumeration
of fields never checked, the pre-dispatch snapshot rule and every decision's binding to that snapshot
**unchanged**. It SHALL be evaluated **after** the compose read, the composed value not existing before
it, and it SHALL be **disjoint by trigger** from the compose read's own failure path: an incompletable
compose read halts on that path and SHALL be reported once, while a compose read that succeeded and a
value that nevertheless did not arrive intact SHALL be reported by this verification alone.

**The verification SHALL be independent of how the value was constructed.** It SHALL name no construction
form and SHALL bind whichever forms the transport contract admits, so that admitting or retiring a form
changes nothing about it.

**A refusal on this verification SHALL be an ordinary pre-dispatch halt and SHALL add no machinery.**
Nothing having been sent, every non-`skipped-identical` planned row of that dispatch — on **both**
carriers — SHALL be `not-dispatched`, and the verdict SHALL be `refused` where nothing had been dispatched
and `uncommitted-partial` otherwise. The report SHALL name the **carrier** whose composed value could not
be verified and **which limb failed** — absent, empty where a non-empty value was composed, or differing
from the composed value — and SHALL report it as a **composition defect**, never as a store problem, never
as a configuration problem, and **never as a difference**, no store value having been observed to differ.
**No new outcome, verdict, stage, carrier or journal column SHALL be added.**

These obligations SHALL bind the **existence** stage's body and the **payload** stage's body
**identically**. The concrete quoting realization SHALL be the transport contract's, cited and not
restated; where that contract offers a dispatch that does not pass through a shell, it supersedes the
realization while these obligations still bind — the verification obligation binding **unchanged** there,
its subject being the value rather than the shell.

**No composed body SHALL be written to a file as an intermediate step**, which would create an on-disk
artifact indistinguishable in kind from the second store the backlog contract forbids absolutely.

#### Scenario: A body containing a fenced JSON block survives unaltered

- **WHEN** an entry's composed body contains a fenced JSON block, backticks and `$` characters
- **THEN** the dispatched body is byte-identical to the composed value except for trailing newlines, no
  expansion has been applied to any byte, and the next read parses the sentinel block successfully

#### Scenario: A delimiter collision refuses rather than truncating

- **WHEN** the composed body contains a line equal to the chosen delimiter
- **THEN** the operation refuses before dispatching, names the collision, and writes nothing

#### Scenario: A composed body that arrives empty refuses before dispatch

- **WHEN** an operation composed a non-empty body and, at the moment of dispatch, the value carrying it is
  empty or cannot be read — whatever construction form produced it
- **THEN** the operation refuses **before** the dispatch, nothing is sent, every non-`skipped-identical`
  planned row of that dispatch on both the title and the body carrier is `not-dispatched`, the verdict is
  `refused` where nothing had been dispatched and `uncommitted-partial` otherwise, and the report names
  the carrier and the failed limb as a composition defect rather than as a difference, a store problem or
  a configuration problem

#### Scenario: A legitimately empty body is dispatched

- **WHEN** an operation composes an empty body for an entry whose description and every block-carried
  field are empty — the inherited grammar writing no sentinel block for such an entry — and holds from the
  composition step the fact that the composed value is empty
- **THEN** the verification passes on the strength of that fact, the dispatch proceeds normally, and the
  empty body is written — the emptiness never being inferred from the value alone

#### Scenario: An edit composing an empty title refuses

- **WHEN** an edit's composed title is empty at the moment of dispatch
- **THEN** the operation refuses before dispatch, the schema's non-empty title making the non-empty and
  byte-identical limbs unconditional for that carrier, and both carriers' planned rows of that dispatch
  are `not-dispatched`
