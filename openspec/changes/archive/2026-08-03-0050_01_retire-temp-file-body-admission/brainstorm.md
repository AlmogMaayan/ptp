# Brainstorm — 0050_01_retire-temp-file-body-admission

*Autonomous brainstorm (no human in the loop). Every question that would normally have been asked is
recorded under **Assumptions** with the answer this slice adopts and the reason.*

---

## Context

### The live contradiction

Two live skill contracts disagree, today, about how a composed multi-line board body may be constructed
before it is dispatched to `gh`.

**`skills/ptp-github-projects-gh/SKILL.md`** — the transport contract — admits **two** body-construction
forms in its shell-invocation contract:

- rule 3 (~L1097–1110) prescribes a **single-quoted heredoc captured into a shell variable**, passed as
  `--body "$body"`, and then offers, as a peer alternative, *"— or write the body to a temp file and pass
  `--body "$(cat "$f")"`"*;
- rule 1 (~L1074–1086) writes a **named exception** into its own no-command-substitution prohibition so
  that the temp-file form is legal: *"it reads a file the caller itself just wrote, verbatim, and computes
  nothing"*;
- rule 3a (~L1152–1160) then **defends the exception a second time**, extending it to the
  `gh api graphql` passthrough so that `-f body="$(cat "$f")"` is admitted *"exactly as `--body "$(cat
  "$f")"` is, and by the same exception rather than by a new one."*

**`skills/ptp-backlog-write/SKILL.md`** — the write path, and the **one normative home** of the composed
body's five emission obligations — **rejects that same form outright** (~L681–685):

> **Rejected: a temp file plus `--body "$(cat <file>)"`.** Its advantage is genuine and is recorded rather
> than waved away — it removes delimiter collision entirely. It is rejected because it **writes composed
> backlog content to disk**, needs cleanup on every fail-stop path, and creates an artifact a reader can
> mistake for the **second store `ptp-backlog` forbids absolutely**. The nonce check of obligation 5 is
> what is adopted in its place.

The disagreement is mirrored one level down, in the specs:

- `openspec/specs/github-projects-gh/spec.md` L535–545 writes the exception into the **spec text**: *"The
  single admitted exception SHALL be **materializing an already-composed body** from a temporary file the
  caller itself wrote…"*, and L553–555 names *"a temporary file read at the call site"* as one of the two
  sanctioned non-expanding constructions;
- `openspec/specs/backlog/spec.md` L2346–2347 already states the opposite as an absolute: *"**No composed
  body SHALL be written to a file as an intermediate step**, which would create an on-disk artifact
  indistinguishable in kind from the second store the backlog contract forbids absolutely."*

So the transport contract admits, twice defends, and spec-blesses a form that the write path — the only
consumer that ever composes such a body — rejects, and that the backlog spec forbids. There is no rule
choosing between them. That is the defect.

### Why it is not merely cosmetic

The contradiction has a demonstrated failure mode. A production incident: a temp file written by a Python
process was not visible to a later Bash call, so `"$(cat "$f")"` expanded to the **empty string** and was
dispatched as a GitHub issue body mutation, briefly wiping a live issue's body. The temp-file form's
weakness is structural, not incidental — it puts a **cross-process, cross-filesystem step** between
composition and dispatch, and `$(cat …)` on a missing or unflushed file is silently the empty string, not
an error. The heredoc capture has no such gap: the bytes never leave the shell that dispatches them.

That incident is the motivation, but it is **not** what this slice fixes directly. This slice removes the
*admission*. The separate, positive obligation — verify a composed body is non-empty and intact
immediately before dispatch — is `0050_02_pre-dispatch-body-presence-guard`, which depends on this one.

### Which side should win — and why it is not a coin toss

Three independent reasons put the write path's rejection on top:

1. **Home.** `ptp-backlog-write` §*The composed body's emission obligations* is declared, in its own
   words, *"the one normative home of these obligations"*, and the transport contract **already cites it
   by reference** in rule 3a rather than restating it. The rejection sits inside that home. Retiring the
   admission is therefore the transport contract **deferring to the home it already acknowledges**, not
   one contract overruling another.
2. **Reasoning.** The write path's rejection is *reasoned* — it names the advantage it gives up
   (delimiter-collision immunity), names three costs (composed content on disk, cleanup on every fail-stop
   path, an artifact mistakable for the forbidden second store), and names its replacement (obligation 5's
   nonce check). The transport's admission is *permissive* — it says the form is safe, not that it is
   needed. Nothing depends on it.
3. **Evidence.** The incident falsifies the admission's own stated ground. The exception is justified as
   *"it reads a file the caller itself just wrote, verbatim, and computes nothing"* — but "the caller
   itself just wrote" is exactly the premise that failed in production. The admission's safety argument is
   not merely unnecessary; it is wrong.

---

## Goals

1. **One sanctioned multi-line body form**, on both routes: the single-quoted heredoc captured into a
   shell variable, passed as `--body "$body"` on `gh project item-edit` / `item-create` and as
   `-f body="$body"` on the `gh api graphql` passthrough.
2. **The transport contract and the write path stop disagreeing** — the transport contract cites
   `ptp-backlog-write`'s existing rejection as the governing rule instead of contradicting it, and states
   no rejection of its own that could later drift from it.
3. **The transport spec and the backlog spec stop disagreeing** — the exception clause leaves
   `openspec/specs/github-projects-gh/spec.md`, so `openspec/specs/backlog/spec.md`'s existing absolute
   prohibition is the only statement on the subject.
4. **Rule 1's prohibition on call-site command substitution becomes absolute**, with no
   materialize-a-just-written-file carve-out on either route.
5. **The retired form's genuine advantage is recorded as knowingly accepted-as-lost**, not silently
   dropped — the same disclosure discipline the write path already applies.
6. **Rule 1's original reconciliation problem stays solved.** The reason the exception was written in the
   first place was that rule 1 appeared to forbid rule 3's own prescribed example. That reading must still
   be excluded — but by the *correct* argument (the heredoc capture is a **statement executed before the
   call**, outside a contract call, so rule 1 never engages), which was always the argument that actually
   applied to the surviving form.

## Non-goals

- **Any new pre-dispatch verification obligation.** No non-empty check, no integrity check, no
  round-trip. That is `0050_02_pre-dispatch-body-presence-guard`, which depends on this slice. This slice
  adds **no** obligation at all — it only removes an admission and two defenses.
- **The typed-field `@file` form.** It stays deliberately deferred pending first-hand verification. It is
  neither admitted nor newly forbidden here. (One narrowly-scoped consistency sentence is added to its
  deferral note — see *Design*, edit E — but its status is unchanged.)
- **Any change to the five emission obligations** in `skills/ptp-backlog-write/SKILL.md`, their count,
  their numbering, or their normative home. In particular obligation 5's nonce check is untouched.
- **Changing `ptp-backlog-write`'s existing rejection wording.** It is kept **as-is** and becomes the
  cited authority. Editing it would move the home.
- **Any code change.** There is no executable body-construction code in this repository that implements
  the temp-file form; the contradiction is entirely in prose contracts and their specs.
- **Re-litigating the heredoc's trailing-newline caveat**, the CRLF prohibition, the argv rule, the
  exit-code rule, the `--jq` rule, the prohibited-verb list, or the mutation admission. Those are
  untouched except where a sentence's wording mechanically depended on there being *two* forms.

---

## Alternatives considered

### A1 — Keep both forms, add a cross-reference note *(rejected)*

Leave the admission in place and add a sentence to the transport contract noting that the write path
prefers the heredoc.

Rejected. It does not remove the contradiction, it **documents** it. Two forms with a stated preference
and no rule choosing between them is precisely the ambiguity a closed admission exists to avoid — the same
argument the transport contract itself already makes when it declines to admit
`updateProjectV2DraftIssue`: *"admitting a second route to the same carrier would leave two ways to write
one thing with no rule choosing between them."* It also leaves the spec-level exception clause in place,
so the two specs still disagree. And it leaves the incident's failure mode fully available to any
implementer who reads the transport contract and not the write path — which is the ordinary reading order,
since the transport contract is where quoting decisions are declared to be made.

### A2 — Retire the temp-file admission *(chosen)*

Delete the admission from rule 3, delete its defense from rule 1, delete its carry-over defense from rule
3a, and delete the exception clause from the transport spec. Cite `ptp-backlog-write`'s existing rejection
as the governing rule. Record the lost advantage.

Chosen for the three reasons in *Context* (home, reasoning, evidence), and because it is **subtractive**:
it removes text, adds no obligation, and leaves exactly one form standing on both routes — a state that
cannot drift, because there is nothing left to disagree with.

### A3 — Swap which contract wins: relax `ptp-backlog-write`'s rejection *(rejected)*

Let the transport contract's admission stand and soften the write path's rejection to a preference.

Rejected on all three grounds, inverted. It would move a rule **out of** its declared normative home into
a contract that cites that home. It would discard reasoning (three named costs, a named replacement) in
favor of permission. It would preserve, as sanctioned, the exact construction that wiped a live issue
body. And it would require a `backlog` spec delta removing an absolute prohibition — a strictly larger and
more dangerous change than the one it avoids.

### A4 — Forbid the temp-file form explicitly in the transport contract *(rejected in favor of citation)*

Rather than merely retiring the admission, write a fresh prohibition into
`skills/ptp-github-projects-gh/SKILL.md`.

Rejected as a **second home**. The write path already states the rejection, with its reasoning; a second
statement in the transport contract is a second home, and — as rule 3a itself argues about the five
obligations — *"two homes eventually disagree about what they are."* The transport contract therefore
**cites** the rejection and does not restate it. What the transport contract *does* state in its own voice
is only what is properly its own: that rule 1's call-site substitution prohibition is **absolute**, with
no exception. That is a statement about the transport's own rule, not a restatement of the write path's.

### A5 — Retire the admission *and* add the pre-dispatch guard in one change *(rejected — split)*

Rejected because the two halves have different risk profiles and different review surfaces: this one is
purely subtractive prose reconciliation across two contracts and one spec; the guard is a new positive
obligation that must be stated in the emission-obligations home, numbered against the existing five, and
given failure semantics. Splitting also makes the dependency direction explicit — the guard should be
written against a contract that already has exactly one sanctioned form, not against one with two.

---

## Design

Five prose edits across two files, plus one spec delta. Every edit is stated as final text in `design.md`;
this section states the shape and the reasoning.

### Edit A — `skills/ptp-github-projects-gh/SKILL.md` rule 1 (~L1074–1086)

The two-form reconciliation paragraph becomes a **one-form** paragraph. It keeps the half of the argument
that was always correct and that still applies (the heredoc capture is a **separate statement executed
before the call**, so it is outside a contract call and rule 1 never engages), drops the half that
justified the temp-file form, and states in the contract's own voice that **no** call-site substitution is
admitted — no exception, on either route. The retirement is attributed to
`skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations* by citation, not restated.

The final sentence of the surviving paragraph — *"Stating this reconciliation is not optional — without it
the contract reads as forbidding its own prescribed example"* — is **kept**. Goal 6: the reason the
paragraph exists at all survives the retirement.

The paragraph at ~L1084–1086 (*"No other substitution is admitted…"*) is folded into the new absolute
statement rather than left as a separate qualifier, because with the exception gone, "no **other**
substitution" no longer has an antecedent.

### Edit B — `skills/ptp-github-projects-gh/SKILL.md` rule 3 (~L1110)

The trailing *"— or write the body to a temp file and pass `--body "$(cat "$f")"`"* is **deleted**. The
heredoc bullet ends at its fenced example.

The adjacent **Never** bullet (L1111–1112) gains the retired form as a fourth entry, so the retirement is
discoverable at the point of use and not only in rule 1's reasoning. This is a **pointer**, carrying the
citation and not the reasoning — consistent with A4.

### Edit C — `skills/ptp-github-projects-gh/SKILL.md` rule 3's trailing-newline bullet (~L1117–1123)

Mechanically dependent on there having been two forms: *"because **both** admitted forms are command
substitutions"*, *"through either route"*. Rewritten in the singular. **The caveat itself does not
change** — the surviving heredoc capture is still wrapped in `$( … )`, POSIX still strips every trailing
newline, and a composed body still SHALL NOT depend on one. Only the count changes.

### Edit D — `skills/ptp-github-projects-gh/SKILL.md` rule 3a (~L1152–1160)

The *"Both of rule 3's body-construction forms carry over unchanged…"* paragraph becomes a
**single-form** carry-over. Its structure is preserved: the heredoc capture is a statement executed before
the call, so it never engages rule 1 on **either** route, and the passthrough therefore passes
`-f body="$body"` exactly as the flag route passes `--body "$body"`. The extension of the exception to
`-f body="$(cat "$f")"` is deleted.

Its closing warning is **inverted rather than dropped**. Today it warns that reading the *exception* as
bound to the `--body` spelling would leave the passthrough with only one form. The retirement needs the
mirror-image warning: reading the *retirement* as bound to the `--body` spelling would re-admit, on the
passthrough, exactly the form the write path rejects. Same insight — rule 1 turns on what a construct
**is**, not on which flag carries it — applied in the new direction. Preserving it is load-bearing:
without it, `-f body="$(cat "$f")"` is the obvious "not literally forbidden" reading.

The paragraph's final sentence (*"No other substitution becomes admissible on this route…"*) is kept and
strengthened to *"No substitution is admissible…"*, matching Edit A.

### Edit E — `skills/ptp-github-projects-gh/SKILL.md` `@file` deferral (~L1162–1166) — one sentence

**Status unchanged**: `@file` remains deferred, not forbidden, and this slice does not admit it.

One sentence is added because the retirement changes what a future admission would have to clear. Today
the deferral names **one** bar: *"whether the typed field coerces file contents was not verified
first-hand."* That reads as *verify it and it may be admitted*. But after this slice, `@file` would also
require **writing a composed body to a file** — which `openspec/specs/backlog/spec.md` now solely and
absolutely forbids, and which is the very ground this slice retires the temp-file form on. Leaving the
deferral naming only the verification bar would license a future change to re-admit, through a different
spelling, exactly what was just retired.

The added sentence therefore names the **second, independent bar** and is careful to be a statement of
consequence, not a new prohibition: verification alone would no longer suffice. This is the minimum edit
that prevents the slice from creating a fresh contradiction one paragraph below the one it fixes, and it
is called out explicitly in `proposal.md` as a deliberate, scoped extension of the stated scope.

### Edit F — `openspec/specs/github-projects-gh/spec.md`, MODIFIED delta

One MODIFIED requirement: **"Every transport call obeys one shell-invocation contract."** Restated in full
(OpenSpec MODIFIED semantics replace the requirement wholesale, so every surviving paragraph and every
existing scenario is carried through verbatim), with three changes:

1. The *"single admitted exception … materializing an already-composed body from a temporary file"*
   sentence is **removed**, and the prohibition is restated as **absolute**. The clause explaining that
   composing in a **preceding statement** is *not an exception at all* is **kept** — it is what keeps the
   contract from reading as forbidding its own prescribed construction, and it does not depend on the
   removed sentence.
2. In the multi-line-body paragraph, *"or a temporary file read at the call site"* is **removed**, leaving
   the single-quoted-heredoc-captured-into-a-variable construction as the only specified one.
3. A sentence is added stating that the contract **SHALL NOT admit** any construction that writes a
   composed body to a file, and that the **normative home** of that prohibition is the write path's own
   contract, which the transport contract cites rather than restates — the same by-reference discipline
   the requirement already applies to the five emission obligations.

One scenario is **added** to the requirement: a temp-file-plus-substitution construction is admitted on
neither the body-carrying flag route nor the GraphQL variable route. Existing scenarios are carried
through unchanged.

### Edit G — `openspec/specs/backlog/spec.md` — **no delta required**

Judged and decided rather than assumed. The `backlog` capability's requirement *"A composed multi-line
body reaches the transport as one intact argument"* already states, in force today: *"**No composed body
SHALL be written to a file as an intermediate step**, which would create an on-disk artifact
indistinguishable in kind from the second store the backlog contract forbids absolutely."*

That is exactly the rule this slice makes governing. It needs no strengthening, no scenario, and no
re-scoping: it is already absolute, already unqualified, and already the side of the disagreement that
wins. Editing it would be churn, and would risk moving the normative home. The disagreement is resolved
**entirely** by removing the clause that contradicts it from the *other* spec. `proposal.md` records this
judgment explicitly so a reviewer does not read the missing delta as an oversight.

### What is deliberately not written anywhere

- No new obligation, on either route (`0050_02`).
- No restatement of the write path's rejection or its reasoning (A4 — second home).
- No edit to `skills/ptp-backlog-write/SKILL.md` at all.
- No renumbering of the five emission obligations.

---

## Assumptions

Recorded rather than resolved by asking, this slice being planned in an autonomous run.

1. **`skills/ptp-backlog-write/SKILL.md` is untouched.** The brief says its rejection wording is kept
   as-is, and A4's second-home argument independently supports it. Any temptation to "tighten" it there is
   out of scope.
2. **The retirement is a contract retirement, not a deprecation with a grace period.** There is no
   implementation using the temp-file form (a repository-wide grep finds the construction only in the
   three transport-skill passages this slice edits and in the write path's rejection of it), so nothing
   needs a migration window. `tasks.md` re-runs that grep as a verification step rather than trusting the
   snapshot.
3. **"Retire" is realized as deletion, not as a struck-through historical note in the live skill.** The
   change's own `proposal.md` and this brainstorm are the durable record of why the form was once
   admitted and why it no longer is; the archived change folder preserves them. A live contract carrying
   its own retracted permissions gets progressively harder to read, and the repository's existing
   convention (e.g. the retired MCP transport, whose configuration key survives only as a migration note)
   is to record retirement in the change record rather than in the live rule.
4. **The lost advantage is recorded in `proposal.md`, not re-recorded in the skill.**
   `ptp-backlog-write` already records it — *"Its advantage is genuine and is recorded rather than waved
   away — it removes delimiter collision entirely"* — and obligation 5's nonce check is already named as
   its replacement. The proposal states that this slice **knowingly accepts that loss** and why; the skill
   cites the home.
5. **Edit E (the `@file` sentence) is in scope.** The brief scopes `@file` out as *"still deliberately
   deferred pending first-hand verification"* — and it stays exactly that. The added sentence changes no
   status; it prevents the retirement from being trivially reversible through a different spelling. Called
   out in `proposal.md` for a reviewer to veto cheaply if judged otherwise.
6. **The spec MODIFIED delta restates the whole requirement including all existing scenarios**, per
   OpenSpec's replace-wholesale semantics for `## MODIFIED Requirements`, matching the convention in
   `openspec/changes/archive/`.
7. **No `openspec/specs/backlog/spec.md` delta** — Edit G. If a reviewer disagrees, the remedy is
   additive (a scenario) and does not disturb anything this slice lands.
8. **"Both routes" means exactly two**: the `gh project item-edit` / `item-create` body-carrying flag and
   the `gh api graphql` `-f name=value` variable argument. No third route exists in the contract today.

---

## Risks & edge cases

| Risk | Mitigation |
|---|---|
| **A residual sentence still leans on there being two forms**, leaving the contract self-contradictory in a *new* way. | Edits C and D exist purely for this. `tasks.md` ends with a repository-wide grep for `cat "$f"`, `temp file`, `body-construction`, `both`/`either form` in the two skill files and both specs, and a full read-through of L1061–1170. |
| **The retirement is read as bound to the `--body` spelling**, re-admitting `-f body="$(cat "$f")"` on the passthrough. | Edit D's inverted warning targets exactly this reading, and Edit F's added scenario pins both routes. |
| **Rule 1 is left reading as forbidding its own prescribed heredoc.** | The surviving half of Edit A's argument (statement executed **before** the call → outside a contract call → rule 1 never engages) is kept verbatim in both the skill and the spec, including the sentence saying that stating it is not optional. |
| **Delimiter collision is now unmitigated.** | It is not: obligation 5's nonce check plus refuse-before-dispatch is the adopted replacement, in force today and untouched. The loss is real only for a body that *also* defeats a nonce — which obligation 5 handles by refusing rather than truncating. Recorded as knowingly accepted in `proposal.md`. |
| **A future change re-admits the on-disk route through `@file`.** | Edit E names the second, independent bar. |
| **Spec delta drops a scenario or a paragraph** through incomplete restatement of the MODIFIED requirement. | `design.md` carries the delta's full final text; `tasks.md` includes a paragraph-count and scenario-count check against `openspec/specs/github-projects-gh/spec.md` L529–652 before validation. |
| **`openspec validate --strict` failure.** | Run as the last task; the delta follows the format of `openspec/changes/archive/2026-08-02-0048_01_backlog-gh-content-mutation-surface/specs/github-projects-gh/spec.md`. |
| **No automated test can catch a prose regression.** | Accepted and stated: verification is `openspec validate --strict`, targeted greps, and a manual read-through. There is no test suite for prose contracts and this slice does not invent one. |

---

## Success criteria

1. `skills/ptp-github-projects-gh/SKILL.md` contains **no** admission of the temp-file body-construction
   form — not in rule 1, not in rule 3, not in rule 3a — on either route.
2. The single-quoted-heredoc capture is the **only** sanctioned multi-line body construction in that file,
   for both `--body "$body"` and `-f body="$body"`.
3. Rule 1's prohibition on call-site command substitution is stated as **absolute**, with no
   materialize-a-just-written-file exception and no "no *other* substitution" residue.
4. Rule 1's original reconciliation still holds: the heredoc capture is explicitly outside a contract
   call, so the contract does not read as forbidding its own prescribed example.
5. The transport contract **cites** `skills/ptp-backlog-write/SKILL.md`'s existing rejection as the
   governing rule and **does not restate** its reasoning.
6. `skills/ptp-backlog-write/SKILL.md` is **byte-identical** to its pre-change state.
7. `openspec/specs/github-projects-gh/spec.md`'s shell-invocation requirement, after the delta, carries no
   temporary-file exception clause and names only the non-expanding captured-variable construction, and
   every other paragraph and scenario of that requirement survives unchanged.
8. `openspec/specs/backlog/spec.md` is unchanged, and `proposal.md` states why no delta is needed there.
9. `proposal.md` records the retired form's genuine advantage (delimiter-collision immunity) as knowingly
   accepted-as-lost, with obligation 5's nonce check named as the adopted replacement.
10. No new obligation of any kind is added by this slice; the five emission obligations are unchanged in
    wording, count and numbering.
11. A repository-wide grep finds no live admission of the retired form outside the write path's rejection
    of it and this change's own record.
12. `npx -y openspec validate 0050_01_retire-temp-file-body-admission --strict` passes.
