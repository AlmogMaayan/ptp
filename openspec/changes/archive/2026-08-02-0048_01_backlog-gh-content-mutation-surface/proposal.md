# 0048_01_backlog-gh-content-mutation-surface

## Why

`ptp-github-projects-gh` admits `gh api graphql` **read-only** and enumerates a `gh` surface that carries
no route for writing an existing issue's or pull request's title and body. That is why
`skills/ptp-backlog-write/SKILL.md` refuses every **title/body carrier** write on a non-draft board item,
and why the epic's widening cannot start at the write path: there is no admitted transport call for it to
dispatch. This slice admits one — and settles, at the transport layer, the two questions the widening
would otherwise have to invent per consumer: **which** mutation route, and **what the token scope story
is** when the object being written is a repository issue rather than a board draft.

## Context

Part of splitting "Widen the epic backlog's board write path so it can write body-carried fields to
non-draft board items too" into slices 0048_01_backlog-gh-content-mutation-surface,
0048_02_backlog-read-path-content-node-id, 0048_03_backlog-write-non-draft-body,
0048_04_backlog-non-draft-take-consumers. This slice has no dependencies — it is foundational.

This slice is **transport admission only**. It changes no consumer: `ptp-backlog-write`'s per-carrier
refusal still stands after this slice lands, because nothing yet dispatches the admitted call. The read
path publishing the content node id is `0048_02`; the write path actually using it is `0048_03`; the
runner and command consequences are `0048_04`.

## What Changes

- **The content-body mutation route is admitted, and it is `gh api graphql` against the content node id**
  — `updateIssue` for an issue-backed item, `updatePullRequest` for a pull-request-backed item, each
  carrying **title and body in one mutation**. Verified first-hand against the live GitHub GraphQL schema
  at `gh` 2.89.0: `UpdateIssueInput` takes its target under **`id: ID!`**, `UpdatePullRequestInput` under
  **`pullRequestId: ID!`**, and both accept `title: String` and `body: String`.
- **`gh issue edit` / `gh pr edit` stay rejected, and the rejection's grounds are re-stated honestly.**
  Their **repository coordinates** ground dissolves — that is exactly what
  `skills/ptp-backlog-write/SKILL.md` cites as unobtainable from the board read, and the node id needs
  none. Their **blast-radius** ground does **not** dissolve: the admitted mutation writes the *same real
  repository object*. The contract records that consequence in terms rather than letting the node-id route
  read as if it were board-confined.
- **The enumerated `gh` surface gains the admitted mutations without gaining a row.** The table stays one
  row per subcommand; `gh api graphql`'s existing row keeps its identity and a companion
  **admitted-mutation** table names the two mutations, their input coordinates, and the one path admitted
  to use them.
- **Prohibited-verb rule 7 and read-only rule 8 are scoped to the write path rather than loosened.** Rule
  7's fifteen-verb set is **unchanged in membership**; its exception clause is re-anchored from an
  archived slice id onto the live write-path skill. Rule 8 becomes *query everywhere; mutation only on the
  write path and only from the enumerated set*, and its explicitly-set-HTTP-method clause is stated so it
  no longer reads as forbidding its own admitted call.
- **The composed body's five emission obligations bind on a GraphQL variable argv element exactly as on
  `--body`, and no sixth obligation is added.** The body rides a **variable**, never the query document;
  the variable argument is a **raw string field**, never a typed one (a typed field reads a leading `@` as
  a file path and coerces number- and boolean-shaped values); and the `name=value` argument's value is
  everything after the **first** `=`, so a body containing `=` needs no escaping.
- **BREAKING (seam)** **The preflight record grows from eleven fields to twelve**, gaining
  **`contentScope`** — `"yes" | "no" | "indeterminate"`, never null, defined under every verdict. A body
  write on a repository issue needs the **`repo`** scope (or `public_repo`, public repositories only),
  which is **not** a Projects scope and is not what the Projects-scope mapping decides.
- **The token-scope question is settled as disclosure-plus-runtime-403, not as a new tier.**
  `contentScope` binds **inside the existing scope stage, from the same payload** — no new stage, no
  second call — and it **never changes the verdict**, never adds a fourth verdict, and never adds a
  seventh STOP label. It stops nothing on its own: with no Projects scope *no* backlog operation can run,
  whereas with no repository scope every draft write and every board field write still runs, so refusing
  would refuse a provably working configuration. Even `"yes"` is a disclosure and not an authorization
  guarantee — repository and organization permissions are not token scopes, so a 403 stays a runtime error
  of the write path.

## Non-goals

- **No consumer is wired.** No read path publishes the content node id, no write path dispatches the
  mutation, and `ptp-backlog-write`'s per-carrier refusal is not weakened, narrowed, or edited here.
- **No entry-model, read-protocol, validation-vocabulary, status-table, or ready-set statement** — those
  are `ptp-backlog`'s, and this contract states none of them (an invariant it already binds itself to).
- **No fourth verdict, no fifth stage, no seventh STOP label.**
- **No `gh` write is executed** by this change, at plan time or at apply time.

## Assumptions

Recorded rather than resolved by asking, this slice being planned autonomously:

1. **Both mutations' input shapes are verified, the argument-splitting rule is not.** The schema facts
   above were introspected live. That `gh`'s raw-string-field argument splits `name=value` at the **first**
   `=` is taken from `gh api --help` and is re-verified read-only by a task step rather than asserted.
2. **The typed-field `@file` form is deliberately not admitted**, even though it would remove the
   `$(cat …)` substitution entirely, because whether the typed field coerces *file* contents was not
   verified first-hand. Admitting an unverified form into a body path that carries the metadata fence is
   the failure mode the emission obligations exist to prevent. It stays available to a later slice.
3. **`public_repo` maps to `"indeterminate"`, not to `"yes"` or `"no"`.** Whether the item's repository is
   public is not established at preflight — no repository is read by any of the four stages — so the
   honest answer is *not established*, which fails closed without refusing.
4. **A consumer's use of `contentScope` is permitted, not mandated.** A consumer MAY pre-refuse on a
   determinate `"no"`; it SHALL NOT treat `"indeterminate"` as `"no"`. Which choice `ptp-backlog-write`
   makes is `0048_03`'s.

## Impact

- **Skill:** `skills/ptp-github-projects-gh/SKILL.md` — the `gh` surface table, the preflight pseudocode's
  init block and S3, the preflight record and its per-verdict table, a new content-mutation section, and
  shell-invocation rules 3, 7, and 8.
- **Spec capability:** `github-projects-gh` — three requirements modified, two added.
- **Downstream seam:** every consumer of the preflight record sees a twelfth field. No existing field
  changes name, type, or meaning, so a consumer that **reads fields by name** is unaffected and needs no
  edit. What the seam **does** break is any consumer that treats the record's **shape or cardinality** as
  exact — one that states the count, enumerates the field set as closed, or rejects an unrecognized key.
  That is why this is marked BREAKING rather than additive: such a consumer SHALL be corrected by the
  slice that owns it **before** it consumes the widened record, and this slice ships none of those
  corrections.
- **Not touched:** `ptp-backlog`, `ptp-backlog-write`, `ptp-backlog-run`, `ptp-backlog-continue`, the
  `backlog*` capabilities, every command file, and `README.md`.
- **Known count drift this slice deliberately does not repair:** `README.md`'s `ptp-github-projects-gh`
  row states *the **eleven-field** preflight record*, and this slice makes that eleven a twelve in the
  skill without touching the README, `README.md` being outside its file scope. The drift is recorded
  here rather than left unowned: the slice that edits `README.md` in this epic is `0048_04`, and the
  correction belongs to whichever change next edits that file. Nothing in this slice depends on the
  README's wording.
