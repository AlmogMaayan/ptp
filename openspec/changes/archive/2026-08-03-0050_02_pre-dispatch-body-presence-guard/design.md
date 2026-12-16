# Design — 0050_02_pre-dispatch-body-presence-guard

*This file holds the **exact prose** to be added, and the exact citations to be updated. `tasks.md`
transcribes from here; it does not re-derive. Where a passage below is marked **verbatim**, it is to be
inserted as written, modulo whatever whitespace reflow the surrounding file uses (100-column wrap, LF
only).*

**Anchor discipline.** Every edit below is anchored on a **quoted sentence**, never on a line number. The
sibling slice `0050_01_retire-temp-file-body-admission` is editing both of the same files concurrently, so
line numbers cited anywhere in this folder are **orientation only** and the live file is authoritative.

---

## Edit 1 — `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations*

### 1a — the list header

Anchor: the line reading

```
**Five obligations, and all five bind together:**
```

Replace with:

```
**Six obligations, and all six bind together:**
```

### 1b — obligation 6, appended to the list

Anchor: the end of numbered item **5**, the sentence ending *"…rather than truncate or re-encode."*

Append, **verbatim**, as item 6:

```markdown
6. **immediately before the dispatch that carries it, the composed value SHALL be verified to be the
   value that was composed** — **present** rather than absent, unbound or unreadable, and
   **byte-identical to what was composed**, which where a **non-empty** value was composed makes it
   **non-empty** as well. A value that cannot be so verified SHALL cause a **refusal before dispatch**,
   never a dispatch of the unverified value. **A value that is empty because it could not be read SHALL
   NEVER be treated as an intentionally empty one.**
```

**The byte-match limb is UNCONDITIONAL, and that is deliberate.** Conditioning it on *a non-empty value
was composed* would leave a **composed-empty** value with nothing but the presence limb guarding it — so
an empty composed body clobbered to arbitrary non-empty text between composition and dispatch would be
**present**, would satisfy every limb that applied, and would be written to a live record. That is
*post-composition clobbering*, which the chosen alternative claims to catch. The non-empty limb is
therefore not a third independent test but the **consequence** of byte-matching a non-empty composed
value, and naming it separately buys only the report's ability to say **which** limb failed.

### 1c — the realization paragraph's citation

Anchor: within the paragraph beginning *"**The realization is the transport's, not this contract's.**"*,
the clause

```
that supersedes this realization
while obligations 1–5 still bind
```

Replace `1–5` with `1–6`. The clause is **strengthened rather than merely updated**: a dispatch that does
not pass through a shell at all removes obligations 4 and 5's shell hazards but removes **nothing** of
obligation 6, whose subject is the value rather than the shell.

**The OTHER `1–5` in that same paragraph is deliberately left alone, and this is not an oversight.** The
paragraph opens *"Under a POSIX shell the form that satisfies **1–5** is a single-quoted heredoc inside a
command substitution"*. That sentence is about a **construction form**, and a construction form cannot
satisfy obligation 6: obligation 6 is a **verification performed at dispatch**, not a property a quoting
form can have. Promoting it to `1–6` would assert that choosing the right heredoc discharges the guard —
the exact misreading this change exists to prevent. **It stays `1–5`.** So the change's three count
citations are: the list header (1a), this paragraph's *still bind* clause (1c), and rule 3a's heading
paragraph (2a) — and the *form that satisfies* clause is a fourth occurrence of the digits that is
**correct as it stands**.

### 1d — the new supporting subsection

Anchor: insert **immediately after** the paragraph beginning *"**The realization is the transport's, not
this contract's.**"* and its closing sentence, and **before** whatever passage follows it in the live file.

Insert, **verbatim**:

```markdown
#### Obligation 6 — the presence guard, and where it sits

**What obligation 6 adds that 1–5 did not is a SUBJECT, not more rigour.** Obligations 1–4 govern how a
value that **exists** is **encoded** on its way to `gh`; obligation 5 governs one construction form's
**delimiter**. **None of them asks whether the value is there.** An **empty string satisfies 1–4
vacuously** — it is exactly one argument, it is byte-identical to itself, it contains no `\r`, and no
expansion was applied to any of its zero bytes — and it falls outside obligation 5, which is scoped to a
body *carried by a delimited construct*. Obligation 6 is the only obligation whose subject is the value's
**existence and integrity** rather than its **encoding**.

**It is deliberately construction-form-agnostic.** It names no heredoc, no file, no substitution, and no
shell. Whatever composed the value — an admitted form, a form a later change admits, or a form nobody has
thought of — the value is checked at the same moment, against the same standard. **A contract that
enumerated safe forms would have to be re-opened for every new one; this one does not.**

**It also VERIFIES obligation 2, which nothing previously did.** Obligation 2 already requires the
dispatched body to be **byte-identical to the composed value**, which means the operation must already
hold that composed value. It states the requirement and **nothing anywhere checks it**. Obligation 6 is
that check, plus the presence question obligation 2 does not ask — an absent value being trivially not
byte-identical to a non-empty composed one, so presence falls out of the same comparison rather than
needing a second one.

**It binds the TITLE carrier too, on every route.** *One dispatch carries both the item's content title
carrier and the item body carrier, on every content type* — so a guard covering only the body would leave
the **other carrier of the same dispatch** unguarded, and an empty title blanks a live issue's title
exactly as an empty body blanks its body. The guard's subject is therefore **every composed carrier value
the dispatch carries**. This section keeps its name because the `gh` transport contract cites it **by
name**; the extension is stated here rather than by renaming it.

**Emptiness is admissible only when it was COMPOSED — an empty value is never self-certifying.** The
operation must hold, **from the composition step**, the fact that the value it composed was empty. Given
that fact an empty value at dispatch **is** byte-identical to what was composed and is dispatched
normally — and a **non-empty** value at dispatch is not, and refuses, the byte-match limb binding in
that direction too. **Absent** that fact an empty value at dispatch is an **unverifiable** value and
refuses. That is the whole of *never conflate empty-because-unreadable with
intentionally empty*, and it is what keeps obligation 6 from degenerating into a blanket *no empty bodies*
prohibition — which would be **wrong**. An entry whose `description` and every block-carried field are
empty is a legitimate state the store must be able to hold, and the **inherited** body grammar writes the
sentinel pair only when a block-carried field is non-empty or an unrecognized key is preserved — so for
such an entry there is **no block at all** and the composed body is genuinely empty. (Cited, not
restated: the grammar is `ptp-backlog`'s.)

Two consequences, stated so neither is discovered the hard way:

- **The mandatory `runBaseline` clear is untouched.** That clear is a **block key emitted with its empty
  value inside the composed body**; the **body** is not empty, and the guard's subject is the **carrier
  value**, never a constituent of it. No settling edit and no `/ptp:backlog-continue` resume write is
  affected by obligation 6.
- **An empty composed TITLE always refuses, on every route.** `ptp-backlog`'s schema makes `title`
  non-empty, so *a non-empty value was composed* holds unconditionally for that carrier and the byte-match
  limb always applies. This **strengthens** — and does not contradict — the note above that `gh`'s own
  `--title` requirement on `item-create` *adds no new refusal*: that note is about the **creation** path
  and about a **composition rule upstream of this contract**, while obligation 6 is a different check at a
  different moment on **all** routes. It is the first thing anywhere that would notice an **edit**
  composing an empty title, which a create-only flag requirement cannot reach.

**Where it sits among the pre-dispatch machinery — four steps, FOUR DIFFERENT SUBJECTS, never merged:**

| # | Pre-dispatch step | Its subject |
|---|---|---|
| 1 | the **pre-dispatch snapshot**, and every state-derived refusal computed on it | the **board's** state |
| 2 | the **pre-write field check** — two categories, and no third | the **board's** value of a checked field, against the snapshot's |
| 3 | the **compose read** — three purposes, and explicitly not a check | the **board's** current carrier contents |
| 4 | **obligation 6's presence guard** | **ptp's OWN composed value** |

**It is strictly last, and necessarily so** — the composed value does not exist until the compose read has
produced the constituents it is composed from — so there is no ordering to negotiate and no rule above it
moves.

**It reads no board state and adds no round trip.** It compares ptp's composed value against itself.
**It is therefore not a third check in the sense *Why there is no third check* forecloses**: that claim is
about **which board fields are COMPARED** to decide a halt, and its four-bucket table is **unchanged** —
no field becomes checked, and `title`, `description` and `notes` remain in the written-but-excluded bucket
for the reason recorded there. **It does not weaken the snapshot rule** either: every *decision* still
binds to the snapshot, and this guard makes no decision about board state and consults none. **And it is
not a lock** — the one-round-trip residual is unchanged in kind, the guard narrowing the window between
*value composed* and *value dispatched* while claiming nothing whatever about the board.

**It does not duplicate the compose read's failure path; the two are DISJOINT BY TRIGGER.** Where the
compose read **could not be completed**, that path has already halted and reported and the guard is never
reached — so that fact is reported **once**. Where the compose read **succeeded** and the composed value
nevertheless did not arrive intact at the dispatch, the compose-read path is silent **by construction**
and the guard is the only thing that speaks.

**Obligation 5 and obligation 6 do not overlap either**, both saying *verified before dispatch*: 5 asks
whether the **body contains** a chosen delimiter and is scoped to delimited constructs; 6 asks whether the
**value is the composed one** and is scoped to none.

**A guard refusal is an ORDINARY pre-dispatch halt and adds no machinery.** Nothing is sent, so **every
non-`skipped-identical` row of that dispatch — both carriers' rows — is `not-dispatched`**, by the
backwards-halt rule read at **dispatch** granularity exactly as every such rule in this contract is; and
the verdict is **`refused`** where nothing had been dispatched and **`uncommitted-partial`** otherwise.
The report names **the carrier whose composed value could not be verified** and **which limb failed** —
absent, empty where a non-empty value was composed, or differing from the composed value — and reports it
as a **composition defect**: never as a board problem, never as a configuration problem, and **never as a
difference**, no board value having been observed to differ. **No new outcome, verdict, stage, carrier or
journal column is added**, exactly as the two fail-closed route/address leaves add none.
```

---

## Edit 2 — `skills/ptp-github-projects-gh/SKILL.md` rule 3a

### 2a — the count and the no-per-route-addition clause

Anchor: the rule-3a heading paragraph, currently

```
**3a. The same body on a GraphQL variable argument — the same five obligations, and no sixth.** The
composed body's **five** emission obligations bind **identically** whether the body arrives as a
body-carrying flag value on `gh project item-edit` or as a **GraphQL variable argument** on
`gh api graphql`, and **no sixth obligation is added** for either route.
```

Replace, **verbatim**:

```markdown
**3a. The same body on a GraphQL variable argument — the same six obligations, and none added per route.**
The composed body's **six** emission obligations bind **identically** whether the body arrives as a
body-carrying flag value on `gh project item-edit` or as a **GraphQL variable argument** on
`gh api graphql`, and **no obligation is added for either route beyond the six the home states**.

**That last clause is a PER-ROUTE prohibition, and it survives the home gaining a sixth obligation.** What
it forbids is one route acquiring an obligation the other does not have; it has never forbidden the
**home** from stating more of them. Obligation 6 was added in the home and binds both routes identically,
exactly as 1–5 do, so this contract still adds none.
```

### 2b — the value-subject sentence, the one substantive edit

Anchor: the paragraph **in full** — note that it does not end at *"…on this route."*; it closes with two
further sentences that **introduce the numbered applications list immediately below it**, and the
replacement **retains those two sentences verbatim** as its own closing paragraph. Deleting them would
leave applications 1–3 unintroduced and would remove the *none is a new obligation* sentence this change's
own inserted text cross-references.

```
What this contract states is the **argv shape they bind to on the passthrough**: the whole `name=value`
field argument is the **one argument** those obligations govern, so each of them has an unambiguous
subject on this route. Three passthrough-specific **applications** follow. Each is an application of a
rule that already exists; **none is a new obligation**.
```

Replace, **verbatim**:

```markdown
What this contract states is the **argv shape they bind to on the passthrough**: the whole `name=value`
field argument is the **one argument** those obligations govern, so each of them has an unambiguous
subject on this route.

**With one qualification, and it is load-bearing rather than pedantic.** That sentence is right for the
obligations whose subject **is** the argv encoding. It is **wrong** for any obligation whose subject is
the composed **value**, and wrong in the one direction that matters:

> **Where an obligation's subject is the composed VALUE rather than its argv encoding, its subject on this
> route is the VALUE PORTION AFTER THE FIRST `=`, never the whole `name=value` element.**

An argument spelled `body=` is a **present, non-empty argument whose VALUE is empty** — *empty* and not
*absent*, the two being distinguished everywhere the obligations speak of a failed limb. Reading a
presence-or-integrity obligation over the **element** would therefore satisfy it on **precisely the input
it exists to reject**, the element being non-empty exactly when the value it carries is not. **This fixes
the obligation's SUBJECT and decides no outcome** — an empty value portion is not refused *by this rule*,
a value composed empty passing here exactly as it does on any other route. This is a **further application of the rule stated below as application 3** — *a
`name=value` argument's value is everything after the first `=`* — and, exactly like the three
applications that follow, it is an application of an existing rule and **not a new obligation**.

Three passthrough-specific **applications** follow. Each is an application of a rule that already exists;
**none is a new obligation**.
```

*(The final paragraph above is the live file's own closing sentences, carried through unchanged so the
numbered list stays introduced — it is retained, not authored.)*

*(If the live file's numbering of the three applications has shifted under the sibling slice, keep the
cross-reference pointing at the *everything after the first `=`* application by its wording rather than by
its number, and drop the number. The qualification is deliberately **not** added to the numbered list: it
is stated above it precisely so the list's count of three, which rule 3a's own closing sentences assert,
does not change.)*

---

## Edit 3 — `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/backlog/spec.md`

A `## MODIFIED Requirements` block restating **A composed multi-line body reaches the transport as one
intact argument** in full, with the guard's obligations added and **three** new scenarios — a refusal on
an unverifiable value, a legitimately empty body being dispatched, and an empty composed title refusing —
carried alongside the requirement's **two** pre-existing scenarios, for **five** in that delta. The full
text is in that file; the substantive additions are:

- the presence / non-empty-where-non-empty-was-composed / byte-identical obligation, verified
  **immediately before** the dispatch that carries the value;
- the **refusal before dispatch**, never a dispatch of an unverified value;
- **an empty-because-unreadable value SHALL NEVER be treated as an intentionally empty one**, and
  emptiness admissible **only** when composed;
- the obligation binding the **title** carrier as well as the body, on **every** route;
- the guard's **subject** being ptp's own composed value, so it reads no store state, adds no round trip,
  and adds **no** new checked field, outcome, verdict, stage or journal column;
- the refusal landing on the existing pre-dispatch halt machinery.

**Why `MODIFIED` and not `ADDED`.** The guard is a new obligation **inside** the obligation set this
requirement already carries. This repo's archived deltas (`0048_03`, `0046_01`, `0045_01`) use `MODIFIED`
with a full restatement when extending an existing requirement's obligation set, reserving `ADDED` for a
new subject. Splitting the guard into its own requirement would put the sixth obligation in a different
requirement from the five it binds with — the same *second home* failure the transport contract's
by-reference design exists to prevent, one layer up.

---

## Edit 4 — `openspec/changes/0050_02_pre-dispatch-body-presence-guard/specs/github-projects-gh/spec.md`

An `## ADDED Requirements` block introducing **An obligation whose subject is the composed value binds the
value and not the whole argument**, with **three** scenarios — the incident's empty value portion refusing
on the obligation's own terms, a **composed-empty** value **not** refused by this rule, and the count of
obligations changing without a per-route obligation being added. The middle scenario is load-bearing: the
rule fixes the obligation's **subject** and decides no **outcome**, and without it the delta would read as
making *every* empty value portion fail — contradicting edit 3's legitimately-empty-body requirement in
the other capability's spec.

**Why a delta here at all, given the spec carries no count.** The requirement *Every transport call obeys
one shell-invocation contract* says *"The composed body's emission obligations SHALL bind identically … and
no additional obligation SHALL be added for either route"* — **count-free**, so the count staleness that
forces edit 2a does **not** reach the spec. What does reach it is that same requirement's **subject**
clause, *"the whole variable argument is the one argument the obligations govern"*, which is the
spec-level statement of exactly the reading that would let `body=` pass the guard. Leaving it unqualified
would leave the specification asserting the reading the skill has to forbid.

**Why `ADDED` rather than `MODIFIED`, and this is a deliberate divergence from edit 3's verb.** Two
reasons, either sufficient:

1. **The subject is genuinely new.** *Which part of an argv element an obligation's subject resolves to* is
   a mapping rule, not one of the shell-invocation contract's construction, exit-code, parsing or
   error-surface concerns. It stands on its own and reads better as its own requirement.
2. **Collision avoidance, and this is the decisive one.** The shell-invocation requirement is ~70 lines,
   and the sibling slice `0050_01_retire-temp-file-body-admission` is concurrently modifying it — the
   temp-file exception sentence lives inside it. **A `MODIFIED` restatement silently reverts everything it
   omits**, so two concurrent restatements of one 70-line requirement is a real hazard with a silent
   failure mode. An `ADDED` requirement touches none of that text and cannot revert any of it.

The new requirement is worded to **qualify** the existing clause explicitly rather than to contradict it —
*"That statement SHALL be read as binding the obligations whose subject **is the argv encoding**, and SHALL
NOT be read as binding an obligation whose subject is the composed **value** itself"* — so the two
requirements stand together after both slices archive, in either order.

**Note on the requirement heading.** The heading is *"…binds the value and not the whole argument"*, with
`and not` rather than a comma. The requirement's first sentence carries a `SHALL`, which the OpenSpec
strict validator requires of a requirement's own body text.
