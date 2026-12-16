# Proposal — 0050_01_retire-temp-file-body-admission

## Why

Two live contracts disagree, today, about how a composed multi-line board body may be constructed before
it reaches `gh`.

`skills/ptp-github-projects-gh/SKILL.md` — the transport contract, and the declared *"one place"* where
quoting decisions are made — admits **two** body-construction forms. Rule 3 prescribes a single-quoted
heredoc captured into a shell variable, then offers as a peer alternative *"— or write the body to a temp
file and pass `--body "$(cat "$f")"`"*. Rule 1 writes a **named exception** into its own
no-command-substitution prohibition to make that form legal. Rule 3a then **defends it a second time**,
extending the exception to the `gh api graphql` passthrough so `-f body="$(cat "$f")"` is admitted
*"exactly as `--body "$(cat "$f")"` is."*

`skills/ptp-backlog-write/SKILL.md` — the write path, and the **one normative home** of the composed
body's five emission obligations — **rejects that same form outright**, with its reasons stated: it writes
composed backlog content to disk, it owes cleanup on every fail-stop path, and it creates an artifact a
reader can mistake for the second store `ptp-backlog` forbids absolutely.

The specs mirror the split. `openspec/specs/github-projects-gh/spec.md` writes the exception into spec
text (*"The single admitted exception SHALL be materializing an already-composed body from a temporary
file the caller itself wrote…"*, and *"a temporary file read at the call site"* as one of two sanctioned
constructions), while `openspec/specs/backlog/spec.md` already states the opposite as an absolute: *"**No
composed body SHALL be written to a file as an intermediate step**."*

So the transport contract admits, twice defends, and spec-blesses a construction that the only consumer
which ever composes such a body rejects — and no rule chooses between them.

The contradiction has a demonstrated failure mode. A temp file written by a Python process was not visible
to a later Bash call, so `"$(cat "$f")"` expanded to the **empty string** and was dispatched as a GitHub
issue body mutation, briefly wiping a live issue's body. `$(cat …)` on a missing or unflushed file is
silently the empty string, not an error. The heredoc capture has no such gap — the bytes never leave the
shell that dispatches them — and the incident falsifies the admission's own stated ground, which is that
the form *"reads a file the caller itself just wrote."*

## Context

Part of splitting the temp-file-body-empty-write-guard fix into slices
`0050_01_retire-temp-file-body-admission`, `0050_02_pre-dispatch-body-presence-guard`. This slice has no
dependencies; `0050_02_pre-dispatch-body-presence-guard` depends on this slice.

This slice removes the **admission**. The separate, positive obligation — verify a composed body is
non-empty and intact immediately before dispatch — is `0050_02`, deliberately not folded in here: the two
halves have different risk profiles, and the guard is better written against a contract that already has
exactly one sanctioned form.

**Why the write path's side wins**, and why it is not a coin toss:

1. **Home.** `ptp-backlog-write` §*The composed body's emission obligations* is declared, in its own
   words, *"the one normative home of these obligations"*, and the transport contract **already cites it
   by reference** in rule 3a. The rejection sits inside that home. Retiring the admission is the transport
   contract deferring to a home it already acknowledges, not one contract overruling another.
2. **Reasoning.** The write path's rejection names the advantage it gives up, three costs, and its
   replacement. The transport's admission is merely permissive — it says the form is safe, not that
   anything needs it. Nothing in the repository uses it.
3. **Evidence.** The incident refutes the admission's stated ground directly.

There is **no executable implementation** of the temp-file form anywhere in this repository — a
repository-wide grep finds the construction only in the three transport-skill passages this slice edits
and in the write path's rejection of it. The change is therefore purely a prose-contract and spec
reconciliation, with no code, no migration window, and no runtime behavior change.

## What Changes

Five prose edits in one skill file, plus one spec delta. Every edit is **subtractive or clarifying**; no
obligation of any kind is added.

- **`skills/ptp-github-projects-gh/SKILL.md` rule 1** — the *"Two body-construction forms are admitted"*
  reconciliation becomes a **one-form** paragraph. It keeps the half of the argument that was always
  correct and still applies (the heredoc capture is a **statement executed before the call**, so it is
  outside a contract call and rule 1 never engages, and *"stating this reconciliation is not optional"*),
  drops the half that justified the temp-file form, and states that **no** command substitution is
  admitted inside a contract call, with no exception, on either route. The retirement is attributed to
  `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations* by **citation**, never
  restated — a second statement would be a second home.
- **Rule 3** — the *"— or write the body to a temp file and pass `--body "$(cat "$f")"`"* alternative is
  **deleted**. The adjacent **Never** bullet gains the retired form as a fourth entry (a pointer carrying
  the citation, not the reasoning), so the retirement is discoverable at the point of use.
- **Rule 3's trailing-newline bullet** — rewritten in the singular. The caveat is **unchanged in
  substance**: the surviving heredoc capture is still wrapped in `$( … )`, POSIX still strips every
  trailing newline, and a composed body still SHALL NOT depend on one. Only *"both admitted forms"* /
  *"either route"* change to the singular.
- **Rule 3a's carry-over paragraph** — becomes a single-form carry-over: the heredoc capture never engages
  rule 1 on either route, so the passthrough passes `-f body="$body"` exactly as the flag route passes
  `--body "$body"`. The closing warning is **inverted rather than dropped** — reading the *retirement* as
  bound to the `--body` spelling would re-admit on the passthrough exactly the form the write path
  rejects. Same insight (rule 1 turns on what a construct **is**, not on which flag carries it), applied
  in the new direction.
- **The `@file` deferral note** — one sentence added; **status unchanged** (still deferred, still not
  admitted, still not forbidden on principle). See *Risks & edge cases* for why this narrowly exceeds the
  literal scope statement.
- **`openspec/specs/github-projects-gh/spec.md`** — a `## MODIFIED Requirements` delta on *"Every
  transport call obeys one shell-invocation contract"*, restating the requirement in full (all twelve
  surviving paragraphs and all seven existing scenarios verbatim) with three changes: the *"single
  admitted exception"* sentence removed and the prohibition restated as **absolute**; *"or a temporary
  file read at the call site"* removed, leaving exactly one specified non-expanding construction, plus a
  cite-not-restate reference to the write path's on-disk prohibition and a **binds-by-construction-not-by-
  flag-spelling** clause; and one **added** scenario pinning that the temp-file construction is admitted
  on neither route.
- **`openspec/specs/backlog/spec.md`** — **no delta**, decided rather than omitted. See *Impact*.
- **Not touched:** `skills/ptp-backlog-write/SKILL.md` (byte-identical), the five emission obligations
  (unchanged in wording, count and numbering — obligation 5's nonce check included), rule 2, rules 4–9,
  rule 3a's three numbered passthrough applications, and every source file.

## Goals

1. **One sanctioned multi-line body form on both routes** — the single-quoted heredoc captured into a
   shell variable, passed as `--body "$body"` on `gh project item-edit` / `item-create` and as
   `-f body="$body"` on the `gh api graphql` passthrough.
2. **The transport contract and the write path stop disagreeing**, with the transport citing the write
   path's existing rejection as the governing rule and stating no rejection of its own that could later
   drift from it.
3. **The transport spec and the backlog spec stop disagreeing**, the exception clause leaving
   `openspec/specs/github-projects-gh/spec.md` so that `openspec/specs/backlog/spec.md`'s existing
   absolute prohibition is the only statement on the subject.
4. **Rule 1's prohibition on call-site command substitution becomes absolute**, with no
   materialize-a-just-written-file carve-out and no *"no **other** substitution"* residue **whose
   antecedent was the removed exception** — that phrasing loses its antecedent once the exception is
   gone. The narrower rule on a statement **feeding** a call is not that residue and keeps its
   *other*: there the antecedent survives, being rule 3's heredoc capture, and it must be **named
   explicitly** rather than left to be inferred, or the feeding-statement rule reads as forbidding the
   contract's own prescribed example.
5. **The retired form's genuine advantage is recorded as knowingly accepted-as-lost**, not silently
   dropped — see *Risks & edge cases*.
6. **Rule 1's original reconciliation problem stays solved.** The exception existed because rule 1
   appeared to forbid rule 3's own prescribed example. That misreading must still be excluded — but by the
   argument that actually applies to the surviving form.

## Non-goals

- **Any new pre-dispatch verification obligation** — no non-empty check, no integrity check, no
  round-trip. That is `0050_02_pre-dispatch-body-presence-guard`, which depends on this slice.
- **The typed-field `@file` form** — deliberately deferred pending first-hand verification, and neither
  admitted nor newly forbidden here.
- **Any change to the five emission obligations**, their count, their numbering, or their normative home.
- **Changing `ptp-backlog-write`'s rejection wording** — kept as-is; it becomes the cited authority, and
  editing it would move the home.
- **Any code change.** There is no executable body-construction code implementing the temp-file form.
- **Re-litigating** the CRLF prohibition, the argv rule, the exit-code rule, the `--jq` rule, the
  prohibited-verb list, or the mutation admission.

## Assumptions

Recorded rather than resolved by asking, this slice being planned in an autonomous run.

1. **`skills/ptp-backlog-write/SKILL.md` is untouched** — its rejection is the cited authority.
2. **The retirement is a contract retirement, not a deprecation with a grace period** — nothing implements
   the form, so no migration window is owed. `tasks.md` re-runs the grep rather than trusting the
   snapshot.
3. **"Retire" is realized as deletion**, not as a struck-through historical note in the live skill. This
   change record and the archived change folder are the durable account of why the form was once admitted;
   the repository's convention (e.g. the retired MCP transport, surviving only as a migration note) is to
   record retirement in the change record rather than in the live rule.
4. **The lost advantage is recorded here, not re-recorded in the skill** — `ptp-backlog-write` already
   records it.
5. **The spec MODIFIED delta restates the whole requirement including all existing scenarios**, per
   OpenSpec's replace-wholesale semantics, matching the convention in `openspec/changes/archive/`.
6. **"Both routes" means exactly two** — the `gh project item-edit` / `item-create` body-carrying flag and
   the `gh api graphql` `-f name=value` variable argument. No third route exists in the contract today.

## Alternatives considered

- **Keep both forms, just add a note** — leave the admission and add a sentence saying the write path
  prefers the heredoc. **Rejected:** it *documents* the contradiction instead of removing it. Two forms
  with a stated preference and no rule choosing between them is exactly the ambiguity a closed admission
  exists to avoid — the argument the transport contract itself makes when declining to admit
  `updateProjectV2DraftIssue`: *"admitting a second route to the same carrier would leave two ways to
  write one thing with no rule choosing between them."* It also leaves the spec-level exception in place,
  so the two specs still disagree, and it leaves the incident's failure mode fully available to anyone who
  reads the transport contract and not the write path — the ordinary reading order, since the transport
  contract is where quoting decisions are declared to be made.
- **Retire the temp-file admission** *(chosen)* — delete the admission and both defenses, delete the
  spec-level exception clause, cite the write path's rejection as governing. Chosen on **home**,
  **reasoning** and **evidence** (see *Context*), and because it is **subtractive**: it removes text, adds
  no obligation, and leaves exactly one form standing on both routes — a state that cannot drift, because
  nothing is left to disagree with.
- **Swap which contract wins** — let the admission stand and soften `ptp-backlog-write`'s rejection to a
  preference. **Rejected** on all three grounds inverted: it would move a rule *out of* its declared
  normative home into a contract that cites that home; it would discard reasoning in favor of permission;
  it would preserve as sanctioned the exact construction that wiped a live issue body; and it would need a
  `backlog` spec delta **removing an absolute prohibition** — a strictly larger and more dangerous change
  than the one it avoids.
- **Forbid the temp-file form explicitly in the transport contract** rather than merely retiring the
  admission. **Rejected as a second home**: the write path already states the rejection with its
  reasoning, and — as rule 3a itself argues about the five obligations — *"two homes eventually disagree
  about what they are."* The transport therefore **cites**. What it states in its own voice is only what
  is properly its own: that rule 1's prohibition is absolute.
- **Retire the admission and add the pre-dispatch guard in one change.** **Rejected — split.** Different
  risk profiles and review surfaces; and the guard should be written against a contract that already has
  exactly one sanctioned form.

## Design

See `design.md` for the exact final prose of all five skill edits and the three spec-delta changes,
including the verbatim text each replaces. In summary: rule 1 keeps the outside-a-contract-call argument
and drops the exception; rule 3 loses the alternative and gains a *Never* pointer; rule 3's
trailing-newline caveat goes singular; rule 3a's carry-over goes single-form with its warning inverted;
the `@file` deferral gains one consequence sentence; and the spec requirement is restated with the
exception clause removed, one construction specified, the on-disk prohibition cited to its home, and one
scenario added.

## Risks & edge cases

- **A residual sentence still leans on there being two forms**, leaving the contract self-contradictory in
  a *new* way. This is the main risk, and it is why edits C and D exist at all. `tasks.md` §*Task 8* ends
  with a grep sweep (`cat "$f"`, `temp file`, `body-construction`, `temporary file`, and
  `both`/`either form`/`either route`/`the other form`) across the two skill files, both specs, and the
  executable trees, plus a full read-through of the shell-invocation contract in §*Task 9*.
- **The retirement is read as bound to the `--body` spelling**, re-admitting `-f body="$(cat "$f")"` on
  the passthrough. Rule 3a's inverted warning targets exactly this reading, and the added spec scenario
  plus the spec's *binds by construction, not by flag spelling* clause pin both routes.
- **Rule 1 is left reading as forbidding its own prescribed heredoc** — the very problem the exception was
  introduced to solve. The surviving half of the argument (a statement executed **before** the call is
  outside a contract call, so rule 1 never engages) is kept in both the skill and the spec, including the
  sentence saying that stating it is not optional.
- **Delimiter-collision immunity is knowingly given up.** The retired form's advantage is **genuine** and
  is accepted as lost rather than waved away: writing the body to a file removes delimiter collision
  entirely, because there is no delimiter. What is adopted in its place is **obligation 5's nonce check** —
  already in force, untouched by this slice — under which the delimiter is a nonce, its absence from the
  body is verified before dispatch, and a collision **refuses before dispatching** rather than truncating
  or re-encoding. The trade is: a residual, nonce-checked, refuse-on-collision failure mode that writes
  nothing, in exchange for removing a failure mode that silently dispatched an empty body over live
  content. The asymmetry is not close.
- **The `@file` deferral becomes a re-entry route.** Today the deferral names one bar — *"whether the
  typed field coerces file contents was not verified first-hand"* — which reads as *verify it and it may
  be admitted*. After this slice, an `@file` form would also have to put a composed body on disk, the very
  ground the retirement rests on. One sentence is therefore added naming the **second, independent bar**.
  This narrowly exceeds the literal scope statement (which lists `@file` as out of scope) and is called
  out here so a reviewer can veto it cheaply: it changes no status, adds no obligation, and is the minimum
  edit preventing this slice from creating a fresh contradiction one paragraph below the one it fixes.
- **The spec delta drops a paragraph or a scenario** through incomplete restatement of the MODIFIED
  requirement. `design.md` fixes the counts (twelve surviving paragraphs, seven existing scenarios, eight
  after the addition) and `tasks.md` checks them before validation.
- **No automated test can catch a prose regression.** Accepted and stated: verification is
  `npx -y openspec validate --strict`, targeted greps, and a manual read-through. There is no test suite
  for prose contracts, and this slice does not invent one.

## Impact

- **Skills:** `skills/ptp-github-projects-gh/SKILL.md` — five edits, all inside *The shell-invocation
  contract* (rules 1, 3, 3a and the `@file` deferral note). `skills/ptp-backlog-write/SKILL.md` —
  **byte-identical**, deliberately.
- **Spec capability `github-projects-gh`:** one **MODIFIED** requirement (*"Every transport call obeys one
  shell-invocation contract"*) — one exception sentence removed, one construction list narrowed to one
  entry plus a cite-to-home sentence and a binds-by-construction clause, one scenario added. No
  requirement added, none removed.
- **Spec capability `backlog`:** **no delta, by decision.** Its requirement *"A composed multi-line body
  reaches the transport as one intact argument"* already states, in force today, *"**No composed body
  SHALL be written to a file as an intermediate step**, which would create an on-disk artifact
  indistinguishable in kind from the second store the backlog contract forbids absolutely."* That is
  exactly the rule this slice makes governing — already absolute, already unqualified, already the winning
  side. The disagreement is resolved entirely by removing the contradicting clause from the *other* spec.
  A delta here would be churn and would risk relocating the normative home. The absent delta is a
  judgment, not an oversight.
- **Runtime behavior:** none. No code implements the retired form; no command, workflow, or script
  changes.
- **Backwards compatibility:** N/A (pre-production). A consumer that had built the temp-file form would
  have to move to the heredoc capture — none exists.
- **Docs / README:** no change. No config key, no command, no capability added.
- **Downstream:** `0050_02_pre-dispatch-body-presence-guard` is written against the post-change contract,
  in which exactly one body-construction form exists on both routes.

## Success criteria

1. `skills/ptp-github-projects-gh/SKILL.md` contains **no** admission of the temp-file body-construction
   form — not in rule 1, not in rule 3, not in rule 3a — on either route.
2. The single-quoted-heredoc capture is the **only** sanctioned multi-line body construction in that file,
   for both `--body "$body"` and `-f body="$body"`.
3. Rule 1's prohibition on call-site command substitution reads as **absolute**, with no
   materialize-a-just-written-file exception and no *"no **other** substitution"* residue left dangling
   on the removed exception. Where an *other* survives — the feeding-statement rule — its antecedent is
   rule 3's heredoc capture and is stated explicitly, on both routes.
4. Rule 1's original reconciliation still holds: the heredoc capture is explicitly outside a contract
   call, so the contract does not read as forbidding its own prescribed example.
5. The transport contract **cites** `skills/ptp-backlog-write/SKILL.md`'s existing rejection as the
   governing rule and does **not** restate its reasoning.
6. `skills/ptp-backlog-write/SKILL.md` is **byte-identical** to its pre-change state.
7. After the delta, the `github-projects-gh` shell-invocation requirement carries no temporary-file
   exception clause and names only the captured-variable construction, and every other paragraph and every
   existing scenario of that requirement survives unchanged.
8. `openspec/specs/backlog/spec.md` is unchanged, and this proposal states why no delta is needed there.
9. This proposal records the retired form's genuine advantage (delimiter-collision immunity) as knowingly
   accepted-as-lost, with obligation 5's nonce check named as the adopted replacement.
10. No new obligation of any kind is added; the five emission obligations are unchanged in wording, count
    and numbering.
11. A repository-wide grep finds no live admission of the retired form outside the write path's rejection
    of it and this change's own record.
12. `npx -y openspec validate 0050_01_retire-temp-file-body-admission --strict` passes.

## Source

- Brainstorm: `openspec/changes/0050_01_retire-temp-file-body-admission/brainstorm.md`
- Design (exact final prose): `openspec/changes/0050_01_retire-temp-file-body-admission/design.md`
- Primary sources read in full: `skills/ptp-github-projects-gh/SKILL.md` §*The shell-invocation contract*
  (L1061–1232), `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations*
  (L646–685), `openspec/specs/github-projects-gh/spec.md` L529–652, `openspec/specs/backlog/spec.md`
  L2321–2358.
- Part of splitting the temp-file-body-empty-write-guard fix into slices
  `0050_01_retire-temp-file-body-admission`, `0050_02_pre-dispatch-body-presence-guard`. This slice has no
  dependencies; `0050_02_pre-dispatch-body-presence-guard` depends on this slice.
