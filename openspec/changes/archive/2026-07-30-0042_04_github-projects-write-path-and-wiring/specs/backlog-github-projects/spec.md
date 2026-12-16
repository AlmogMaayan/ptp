# Spec delta — 0042_04_github-projects-write-path-and-wiring — `backlog-github-projects`

**Capability target.** The existing **`backlog-github-projects`** capability
(`openspec/specs/backlog-github-projects/spec.md`), which `0042_03` created to own the board's field
mapping, the membership rule, id allocation over a board, the read path, and — the requirement this
delta amends — **the refusal every writer carries while the board write path is unshipped**.

**Why this delta exists.** `0042_03` installed exactly one refusal per writer, worded over *the write
path being unshipped*, and bound its successor explicitly: *"Exactly **one** refusal SHALL exist per
command: no second, divergently-worded refusal SHALL be added by any later change, **which SHALL amend
this one instead**."* This change is that later change — it ships the write path — so the refusal's
antecedent lapses and the requirement is **amended here** rather than left to contradict this slice's
own writer requirements. It is amended, not removed, because two of its clauses must **survive the
write path shipping**: the **no-fallback** guarantee and the **one refusal per command** rule.

**Every requirement below is unconditional.** There is one backlog store — a GitHub Project — and no
second backend, no store abstraction, and no capability flag.

## MODIFIED Requirements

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
path's **degraded-scope** withholding, for a writer that consumes something withheld; and an entry whose
content type offers **no path to update the carrier** a planned field rides. Each SHALL name its own
cause, and none SHALL be worded over the write path being unshipped.

**Exactly one refusal SHALL exist per command**, and no second, divergently-worded refusal SHALL be added
by any later change — that change SHALL amend the existing one instead. This rule SHALL survive the write
path shipping **unweakened and unchanged in scope**: retiring the unshipped-write-path *wording* SHALL NOT
be read as licence to add a second refusal contract to any command. The grounds enumerated above SHALL be
carried as **conditions within that one refusal contract**, each naming its own cause when it fires, and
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

#### Scenario: No fallback survives the write path shipping

- **WHEN** a write group ends in any verdict other than `complete`
- **THEN** no local backlog file is read, created, or written, no other store is substituted, no
  compensating write is issued, and the outcome is recorded only on the board and in the report
