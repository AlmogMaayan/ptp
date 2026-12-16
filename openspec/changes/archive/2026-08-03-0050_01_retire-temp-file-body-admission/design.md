# Design — 0050_01_retire-temp-file-body-admission

**This file carries the exact final prose.** The implementer transcribes it; every wording decision is
already made here. Where a block is marked *replaces*, the quoted "current" text is the verbatim text to
be matched in the file today (line numbers are pre-change and advisory — match on text, not on number).

Reasoning for each edit lives in `brainstorm.md` §*Design*; it is not repeated here.

---

## Edit A — `skills/ptp-github-projects-gh/SKILL.md`, rule 1

*Replaces the two paragraphs currently at ~L1074–1086* — the block beginning **"Two body-construction
forms are admitted, and they sit on opposite sides of that boundary."** and ending **"…whether at the
call site or in a statement feeding it."** (i.e. both the two-form reconciliation paragraph and the
following **"No other substitution is admitted"** paragraph).

Leave the preceding paragraph (**"1. One contract call is one `gh` process."** …) untouched.

### New text

```markdown
**Exactly one body-construction form is admitted, and it sits outside a contract call.** Rule 3's
heredoc capture, `body=$(cat <<'PTP_BODY' … )`, is a **separate statement executed before the call** —
the call itself then passes only `"$body"`, so no substitution occurs inside it and rule 1's prohibition
never engages. Stating this reconciliation is not optional — without it the contract reads as forbidding
its own prescribed example.

**The temp-file form, `--body "$(cat "$f")"`, is retired and is admitted no longer.** It was once
admitted here by name; that admission contradicted the write path, which had already rejected the same
form with its reasons stated. That rejection lives at `skills/ptp-backlog-write/SKILL.md` §*The composed
body's emission obligations*, under **Rejected: a temp file plus `--body "$(cat <file>)"`** — read its
grounds there. It is the **governing rule**, and it is **cited here, never restated**: it sits in the one
normative home of the obligations it belongs to, and a second statement of its grounds, here, would be a
second home that could later drift from it.

**No command substitution is admitted inside a contract call, and there is no exception** — not for a
just-written file, not for any other materialization, and on neither route. A statement **feeding** a
call is not itself a contract call, and rule 3's heredoc capture — the only body construction this
contract prescribes — is the **one** substitution such a statement may perform. **Any substitution other
than that one** is prohibited in a feeding statement, in particular one invoking `gh`, `jq`, `git`, or
any command whose output the call would then act on.
```

---

## Edit B — `skills/ptp-github-projects-gh/SKILL.md`, rule 3's admitted-form bullet and *Never* bullet

### B1 — delete the temp-file alternative

*Deletes the line currently at ~L1110, in its entirety, including its leading blank-line-free
continuation of the heredoc bullet:*

```markdown
  — or write the body to a temp file and pass `--body "$(cat "$f")"`.
```

The heredoc bullet then ends at the closing ` ``` ` of its fenced example. Nothing replaces the deleted
line.

### B2 — extend the *Never* bullet

*Replaces the bullet currently at ~L1111–1112:*

Current:

```markdown
- **Never** a PowerShell here-string (`@'…'@`); **never** a double-quoted heredoc (`<<EOF`, which
  expands `$`); **never** `echo -e`.
```

New:

```markdown
- **Never** a PowerShell here-string (`@'…'@`); **never** a double-quoted heredoc (`<<EOF`, which
  expands `$`); **never** `echo -e`; **never** a temp file plus `--body "$(cat "$f")"` — retired under
  rule 1, and rejected at its home in `skills/ptp-backlog-write/SKILL.md`.
```

---

## Edit C — `skills/ptp-github-projects-gh/SKILL.md`, rule 3's trailing-newline bullet

*Replaces the bullet currently at ~L1117–1123.* Only the count changes; the caveat itself is unchanged.

Current opening (for matching): **"A composed body SHALL NOT depend on a trailing newline**, because
**both** admitted forms are command substitutions and POSIX `$( … )` strips **every** trailing newline.
That is the one byte a composed body cannot carry through either route, …"

New text:

```markdown
- **A composed body SHALL NOT depend on a trailing newline**, because the one admitted form is a command
  substitution and POSIX `$( … )` strips **every** trailing newline. That is the one byte a composed body
  cannot carry through this route, so *byte-for-byte as composed* is to be read over a body with no
  trailing-newline significance: compose the body so its last byte is its last meaningful character, and
  never treat a differing trailing newline on read-back as a changed body. The sentinel-fenced region is
  unaffected — its closing sentinel is content, not a terminator — so the metadata block's preservation
  rule still binds exactly as written.
```

---

## Edit D — `skills/ptp-github-projects-gh/SKILL.md`, rule 3a's carry-over paragraph

*Replaces the paragraph currently at ~L1152–1160*, beginning **"Both of rule 3's body-construction forms
carry over unchanged…"** and ending **"…at the call site or in a statement feeding it."**

### New text

```markdown
**Rule 3's one body-construction form carries over unchanged, and rule 1's prohibition binds this route
identically.** The heredoc capture is a statement executed before the call, so it never engages rule 1 on
either route; the call then passes `-f body="$body"` exactly as the flag route passes `--body "$body"`.
The retired temp-file form is **not** admitted here either: `-f body="$(cat "$f")"` is a call-site command
substitution, which rule 1 now prohibits without exception, on this route as on the other. Reading the
retirement as bound to the `--body` **spelling** would re-admit on this route precisely the form the write
path rejects — rule 1 turns on what a construct **is**, not on which flag carries it, which is the same
property that made the extension to this route obvious while the form was still admitted. Beyond that one
heredoc capture, no substitution is admissible on this route — not at the call site, and not in a
statement feeding it.
```

---

## Edit E — `skills/ptp-github-projects-gh/SKILL.md`, the `@file` deferral note

*Replaces only the final sentence of the paragraph currently at ~L1162–1166.* The paragraph's first three
sentences are untouched, and the `@file` form's status — **deferred, not forbidden** — is unchanged.

Current final sentence:

```markdown
A later change may admit it, on verification.
```

New text in its place:

```markdown
**Verification alone would no longer suffice to admit it.** An `@file` form reads a file that something
must first have written, so it would also put a composed body on disk — the very ground the temp-file
form was retired on, and what `skills/ptp-backlog-write/SKILL.md` rejects at its home. A later change may
admit it only by clearing **both** bars, and the second is not a verification question.
```

---

## Edit F — `openspec/changes/0050_01_retire-temp-file-body-admission/specs/github-projects-gh/spec.md`

A `## MODIFIED Requirements` delta carrying **the whole** of the requirement *"Every transport call obeys
one shell-invocation contract"* — OpenSpec replaces a modified requirement wholesale, so all **twelve**
surviving paragraphs and **all seven** existing scenarios are restated verbatim, with exactly the three
text changes below plus one added scenario (eight scenarios in the delta).

The delta file's full final content is written out by Task 6 of `tasks.md`. The three substantive changes,
against `openspec/specs/github-projects-gh/spec.md` L529–652, are:

### F1 — the one-process paragraph

*Replaces the sentence beginning* **"The single admitted exception SHALL be…"** *and running to*
**"…do not contradict each other."** Everything before and after it in that paragraph survives verbatim.

New sentence in its place:

```markdown
That prohibition SHALL be **absolute** and SHALL admit **no exception** — in particular no exception
for materializing an already-composed body from a temporary file the caller itself wrote, that
construction having been retired, so that the body-construction rule below and this rule agree by there
being only one admitted construction rather than by a carve-out.
```

### F2 — the multi-line-body paragraph

*Replaces* **"The contract SHALL specify a non-expanding construction — a single-quoted heredoc captured
into a variable, or a temporary file read at the call site — and SHALL prohibit constructions that expand
or reinterpret the body's contents."*

New text in its place:

```markdown
The contract SHALL specify **exactly one** non-expanding construction — a single-quoted heredoc
captured into a variable, the call then passing only that variable — and SHALL prohibit constructions
that expand or reinterpret the body's contents. That single construction SHALL be the whole of what
this contract admits, so a construction that writes a composed body to a file as an intermediate step
is outside it; **whether such a construction is permissible at all SHALL NOT be settled here**, that
question's **normative home** being the write path's own contract, which this contract SHALL **cite and
SHALL NOT restate**. The specification SHALL bind **by construction and not by flag spelling**, binding
a body-carrying flag value and a GraphQL variable argument identically.
```

The restatement-avoidance here mirrors the surviving obligations paragraph immediately below it, which
already names the write path's contract as a **home** without naming a file path — the spec's
established idiom. Naming `skills/ptp-backlog-write/SKILL.md` in spec text would break that idiom; the
file-path citation belongs in the skill (Edit A), not here.

The paragraph's remaining sentence (**"A body SHALL carry no carriage returns: …"**) survives verbatim.

### F3 — one added scenario

Placed immediately after the existing scenario *"The same body is written through the passthrough"*:

```markdown
#### Scenario: A body written to a file and read back at the call site is admitted on no route

- **WHEN** a body construction that writes the composed body to a temporary file and reads it back with a
  command substitution at the call site is considered, on the body-carrying flag route or on the GraphQL
  variable route
- **THEN** it is admitted on neither, the single non-expanding construction is the only one specified,
  and that binding is read by construction rather than by flag spelling
```

Every other paragraph, and each of the seven existing scenarios, is carried through **verbatim**.

---

## Edit G — `openspec/specs/backlog/spec.md`

**No delta.** Decided, not omitted.

The `backlog` capability's requirement *"A composed multi-line body reaches the transport as one intact
argument"* already carries, in force today:

> **No composed body SHALL be written to a file as an intermediate step**, which would create an on-disk
> artifact indistinguishable in kind from the second store the backlog contract forbids absolutely.

That is precisely the rule this slice makes governing. It is already absolute and already unqualified; the
disagreement is resolved entirely by removing the contradicting clause from the *other* spec (Edit F).
Adding a delta here would be churn and would risk relocating the normative home. `proposal.md` records
this judgment so the absent delta is not read as an oversight.

---

## Files not touched

- `skills/ptp-backlog-write/SKILL.md` — **byte-identical** after this change. Its rejection is the cited
  authority; editing it would move the home.
- `openspec/specs/backlog/spec.md` — see Edit G.
- Every other paragraph of the shell-invocation contract: rule 2, rules 4–9, and the whole of rule 3a's
  three numbered passthrough applications.
- No source file. There is no executable implementation of the temp-file form in this repository.
