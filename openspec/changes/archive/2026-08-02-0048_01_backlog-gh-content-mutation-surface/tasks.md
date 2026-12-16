# Tasks — 0048_01_backlog-gh-content-mutation-surface

> **For agentic workers:** implement task-by-task in the order given. Source of truth: `proposal.md`,
> `design.md`, and `specs/` in this folder.

**Goal:** admit a content-body mutation route in `skills/ptp-github-projects-gh/SKILL.md` — the GraphQL
passthrough against the content node id — enumerate it, re-scope the two rules that forbid it, bind the
composed body's emission obligations to a GraphQL variable argument, and disclose the repository token
scope on the preflight record as a twelfth field that stops nothing.

**Architecture:** prose only. **One** skill file changes. The spec delta in this folder is synced by
`/ptp:archive`, not by these tasks.

**Tech stack:** Markdown prose contracts. This repository ships **no test framework**, so every task's
verification is a `grep` / `Read` assertion, and task 8 runs the whole set plus `openspec validate`.
Run every command from the repository root, `E:\git\AlmogMaayan\ptp`.

## Global constraints

Every task's requirements implicitly include all of these.

- **Edit exactly one file:** `E:\git\AlmogMaayan\ptp\skills\ptp-github-projects-gh\SKILL.md`. **Never**
  edit `~/.claude/plugins/cache/ptp/...` — that is a mirror overwritten on plugin update.
- **Wire no consumer.** Do not edit `skills/ptp-backlog-write/SKILL.md`, `skills/ptp-backlog/SKILL.md`,
  any `commands/*.md`, or `README.md`. `ptp-backlog-write`'s per-carrier refusal is **not** weakened,
  narrowed, or removed by this slice.
- **Never commit, push, stage, merge, archive, or deploy.**
- **NEVER run a `gh` command that writes.** Read-only verification is fine (`gh --version`,
  `gh api graphql` **query** and introspection calls, `gh … --help`). Forbidden without exception:
  `updateIssue`, `updatePullRequest`, or any other mutation; every `gh project` write verb; and
  `gh auth refresh` / `login` / `switch` / `logout`.
- **Add no fourth verdict, no fifth stage, and no seventh STOP label.** The verdict set stays
  `ready | read-only | unavailable`, the ladder stays S1–S4, and the STOP label set stays invariant at six.
- **State no backlog contract.** The skill's standing prohibition holds: no entry model, no read protocol,
  no validation vocabulary, no transition table, no status option table, no ready-set rule.
- **Never restate the composed body's five emission obligations.** Their one normative home is
  `skills/ptp-backlog-write/SKILL.md` §*The composed body's emission obligations*; this slice **binds
  their application** and **cites** them, never copies or renumbers them.

---

## 1. Add the content-mutation section

- [x] Add a new top-level section to `skills/ptp-github-projects-gh/SKILL.md`, placed **after**
      *The gh surface* and **before** *Capability preflight*, titled for the content-body mutation route.
- [x] State the admission: an existing **non-draft** item's content title and body are written by
      `gh api graphql` invoking the content type's own update mutation against the **content node id**,
      carrying **title and body in one mutation**.
- [x] Name both mutations and both target input fields explicitly — `updateIssue` takes `id`,
      `updatePullRequest` takes `pullRequestId`, both `ID!`, both accepting `title: String` and
      `body: String` — and state in terms that the two spellings **differ and are not interchangeable**,
      with the failure mode (an implementation assuming one spelling fails on exactly one content type,
      and only against the rarer one).
- [x] Record the verification provenance: introspected first-hand against the live GitHub GraphQL schema
      at `gh` **2.89.0**, the same version the rest of the surface was verified at.
- [x] State that `updateProjectV2DraftIssue` is **deliberately not admitted** — drafts already have a
      working in-board route through `gh project item-edit`, and two routes to one carrier with no rule
      choosing between them is the ambiguity this admission avoids.
- [x] State the closed scope: **title and/or body only**. No state, labels, assignees, milestones, or
      project membership; no create, close, delete, lock, or transfer; and **no board field value**, which
      stays on the field-value route. State that the board node identifier is **not** an input to these
      mutations.
- [x] State that the content node id is a **dispatch coordinate, never an entry identity** — never in the
      entry model, never in a report, never in an identifier comparison — and that it is **not** the board
      item node id and **not** the board node id. State explicitly that **this contract does not say how
      it is obtained**; the read path does.
- [x] State the error rule: a response carrying a **non-empty GraphQL `errors` list is a failure
      regardless of exit status**, never a partial success and never a landed write.

**Verification**

- [x] `grep -n "updatePullRequest" skills/ptp-github-projects-gh/SKILL.md` finds the mutation and its
      `pullRequestId` target named together.
- [x] The section states no entry-model, read-protocol, or status fact (re-read against the standing
      prohibition in *Ownership split for `backlog.statusOptions`*).

## 2. Record the porcelain rejection's two grounds, resolving differently

- [x] In the same section, state why `gh issue edit` / `gh pr edit` remain **not admitted**, as a decision
      with **two grounds**:
      - **repository coordinates — dissolves.** They are what the board read does not publish and what
        `skills/ptp-backlog-write/SKILL.md` cites as unobtainable; a global node id is itself the address.
      - **blast radius — accepted, not dissolved.** The admitted mutation writes the **same real
        repository issue or pull request body**, visible outside the board and recorded in that object's
        own edit history.
- [x] State the blast-radius consequence **in terms**, and state that the node-id route **does not** make
      the write board-confined — so that a later reader cannot infer board confinement from the fact that
      the porcelain was rejected and this route admitted.

**Verification**

- [x] The section nowhere implies the admitted mutation is confined to the board.
- [x] `skills/ptp-backlog-write/SKILL.md` is unmodified (`git diff --name-only` names one file only).

## 3. Enumerate the admitted mutations without adding a surface row

- [x] Leave the surface table at **one row per subcommand**. Extend the existing `gh api graphql` row's
      *Used by* cell to name the **write path's content-body write** alongside its existing uses — the
      *path*, not the mutation names, which live in the companion table below and are deliberately kept
      out of the cell (design D2: overloading the cell with per-operation detail is what the companion
      table exists to avoid).
- [x] Add a **companion admitted-mutation table** immediately beneath the surface table, one row per
      admitted mutation, with columns for the mutation name, its target input field, what it carries, and
      the one path admitted to issue it.
- [x] State why the companion table exists rather than a second surface row: the two tables answer
      different questions — *which binary surface is called* versus *which operations of one surface are
      admitted, and to whom* — and separating them keeps the mutation admission **closed and enumerable**
      while the subcommand table stays an inventory.
- [x] Leave the *this table is documentation of the surface, not a probe target* rule and the version rule
      untouched.

**Verification**

- [x] The surface table still contains exactly one `gh api graphql` row.
- [x] The companion table contains exactly two rows.

## 4. Re-scope shell-invocation rules 7 and 8

- [x] **Rule 7:** leave the fifteen-verb set **unchanged in membership** — the admission adds no
      `gh project` verb. Re-anchor its exception clause from the archived slice id
      `0047_07_backlog-gh-write-path` onto the **write-path skill** (`ptp-backlog-write`), keeping the
      slice id as provenance. Leave the credential-changing limb (`gh auth refresh` / `login` / `switch` /
      `logout`, **no exception at all and in no slice**) **verbatim and untouched**.
- [x] **Rule 8:** rewrite as *query everywhere; mutation only on the write path and only from the closed
      enumerated set of admitted mutations*. State explicitly that outside the write path the passthrough
      is a query and **never** a mutation.
- [x] In rule 8, state that the non-`GET` prohibition binds an **explicitly set** `--method` / `-X`, the
      GraphQL endpoint's own intrinsic method not being such a setting — so the rule no longer reads as
      forbidding the call the contract admits. State that this is a clarification of what the rule always
      meant, **not** a new permission: a `gh api` call setting a non-`GET` method by flag is still
      prohibited outside the write path.

**Verification**

- [x] The fifteen prohibited verbs are byte-identical to their pre-change spelling and count.
- [x] The credential-changing prohibition still reads with **no exception at all and in no slice**.

## 5. Bind the emission obligations to a GraphQL variable argument

- [x] Extend shell-invocation rule 3 (or add an adjacent clause under it) stating that the composed body's
      **five** emission obligations bind **identically** whether the body arrives as a body-carrying flag
      value on `gh project item-edit` or as a **GraphQL variable argument** on `gh api graphql`, and that
      **no sixth obligation is added**. **Cite** their normative home in `skills/ptp-backlog-write/SKILL.md`
      rather than restating or renumbering them.
- [x] State the three passthrough-specific **applications**, each as an application of an existing rule:
      1. the body rides a **variable**; the query document is a **constant** carrying no value of
         configuration, board, or entry origin — rule 2's argv-element rule applied to the document;
      2. the variable argument is a **raw string field (`-f`)**, never a typed one (`-F`), a typed field
         reading a leading `@` as a file path and coercing number- and boolean-shaped values, either of
         which silently changes ordinary content;
      3. a `name=value` argument's value is everything after the **first** `=`, so a body or title
         containing `=` needs no escaping rule of its own.
- [x] State that the typed field's `@file` form is **deliberately deferred, not forbidden on principle** —
      it would remove the `$(cat …)` substitution entirely, but whether the typed field coerces file
      contents was not verified first-hand, and an unverified form has no place on the carrier holding the
      metadata fence.

**Verification**

- [x] Read-only check that a raw string field carries an `=` unchanged, e.g.
      `gh api graphql -f query='query($s:String!){__type(name:$s){name}}' -f s='Not=AType'` — the call
      must be accepted and the variable must reach the server as the whole string after the first `=`
      (a `null` type in the response is the expected, correct outcome).
- [x] The five obligations appear **nowhere** in this skill as a restated list.

## 6. Add `contentScope` to the preflight pseudocode

- [x] In the preflight's **init block**, initialize `contentScope = "indeterminate"` alongside
      `writeScope` and `archiveReachable`, and extend the existing init-block comment so it covers the new
      field by the same reason: every stage returns, so a field first assigned after the verdict branches
      is assigned on **no** stopping path.
- [x] In **S3**, bind `contentScope` from the **same S2 payload** — no second call, no second observation
      — with the mapping: `"repo"` present → `"yes"`; `"public_repo"` present without `"repo"` →
      `"indeterminate"`; neither present with `scopes` non-empty → `"no"`; `scopes` empty →
      `"indeterminate"`.
- [x] State explicitly that `contentScope` introduces **no stopping branch**: unlike `writeScope`'s
      absent-both case, it never sets a verdict and never returns.
- [x] Add the asymmetry justification in place: with neither Projects scope **no** backlog operation can
      reach the store at all, whereas with no repository scope **every draft entry write and every board
      field-value write still works**, so refusing on this ground would refuse a provably working
      configuration.
- [x] State that `contentScope` is an input to **no branch** — the same property `archiveReachable`
      already carries — and that it changes no verdict, adds no verdict, adds no stage, and adds no STOP
      label.

**Verification**

- [x] The verdict block is unchanged: three verdicts, mapped from `writeScope` alone.
- [x] The STOP message's label set still reads *invariant at six*, and the ladder still has eight rows.

## 7. Publish `contentScope` on the preflight record

- [x] Update the record's JSONC block from **eleven** fields to **twelve**, adding
      `"contentScope": "yes" | "no" | "indeterminate"` with a `// never null` annotation, and update the
      section's stated field count.
- [x] Add a `contentScope` column to the **per-verdict field table**, defined under all three verdicts:
      `"yes"` / `"no"` / `"indeterminate"` under `ready` and `read-only`; under `unavailable`,
      `"indeterminate"` unless S3 ran (S3's own value there) — the same shape `writeScope`'s cell already
      uses.
- [x] Add `contentScope` to *Invariants a consumer may rely on* (never null) and to *Consumer
      obligations*' take-it-from-the-record list.
- [x] State the disclosure rule: `contentScope` is a **disclosure, not an authorization guarantee**, even
      at `"yes"` — repository and organization permissions are not token scopes — and a 403 remains a
      **runtime error of the write path**, never retro-classified as a preflight failure. Anchor this to
      the existing *It is not an authorization guarantee* bullet rather than writing a competing one.
- [x] State the consumer direction: a consumer **MAY** refuse a planned content write ahead of dispatch on
      a determinate `"no"`; **SHALL NOT** treat `"indeterminate"` as `"no"` (a token reporting no scopes at
      all is ordinary); **SHALL NOT** convert either into a preflight stop; and **SHALL NOT** render such a
      refusal through the six-label STOP message, which renders preflight-stopping verdicts only. A
      consumer's own refusal names `gh auth refresh -s repo` as the **user's** action, ptp running it
      remaining prohibited with no exception.
- [x] State that adding the field changes **no existing field's** name, type, or meaning.
- [x] Update the skill's YAML front-matter `description` where it enumerates the record's field count.

**Verification**

- [x] `grep -ni "eleven" skills/ptp-github-projects-gh/SKILL.md` returns nothing stale — the check is
      **case-insensitive** on purpose, the section's own count line reading `Eleven fields:` with a capital
      `E` while the front-matter reads `eleven-field`, so a case-sensitive grep would miss one of the two.
- [x] Every one of the twelve fields appears in the JSONC block, in the per-verdict table, and with a
      defined value under all three verdicts.

## 8. Full verification pass

- [x] `git diff --name-only` names exactly one file:
      `skills/ptp-github-projects-gh/SKILL.md`.
- [x] `npx -y openspec validate 0048_01_backlog-gh-content-mutation-surface --strict` passes.
- [x] Re-read the changed skill end to end and confirm: three verdicts, four stages, six STOP labels,
      fifteen prohibited verbs, one `gh api graphql` surface row, two admitted mutations, twelve record
      fields, and **no** restatement of the five emission obligations.
- [x] Confirm no `gh` write was executed at any point during implementation.
