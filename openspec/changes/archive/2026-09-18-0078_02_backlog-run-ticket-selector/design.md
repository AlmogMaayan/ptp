# Design — the `ticket:` selector for `/ptp:backlog-run`

## The token grammar

`ticket:<value>` is a new per-invocation token **owned by `ptp-backlog-run`**.

It follows the ownership precedent already recorded in the skill: `ptp-parallel-fanout` owns `parallel:`, `ptp-run-at-model` owns `model:`/`fast:`, and `ptp-backlog-run` owns `count:`.

The token is **not** added to `ptp-change-selector`'s grammar.  Backlog entry identifiers are deliberately outside that grammar (`skills/ptp-backlog/SKILL.md` *Identity*), so this defines a separate token here rather than extending that skill.

Detection reuses `ptp-run-at-model`'s detect-then-validate recognition, lowercase-prefix-only candidacy, and at-most-one-candidate rule **by reference**, exactly as `count:` does.  None of that machinery is restated.

### The one grammar delta from `count:`: a quoted body

A `count:` body is a bare integer.  A `ticket:` value may be a title containing whitespace, which the whitespace-delimited candidate rule cannot hold.

So `ticket:` documents **one delta**: its body is either a single bare word or a **double-quoted string** (`ticket:"Add dark mode"`), whose surrounding quotes are stripped to yield the value.  A bare body is a single whitespace-delimited word (a node id, or a single-word title).

The quoted body is consumed as a single unit *before* token candidacy runs, so a `count:` or `ticket:` prefix appearing **inside** the quotes (`ticket:"Document count:3 usage"`) is literal title data — it is not a second candidate token and never trips the at-most-one-candidate rule or the `count:` mutual exclusion.

## Resolution: id first, then title, against the ready set

The value resolves against the **recomputed ready set** at the top of the (single) iteration, not against the whole board.

Precedence is deterministic: match the value as an exact board node `id` of a ready entry first; if none matches, match it as an exact `title` of a ready entry.

Node ids are opaque and a human title colliding with one is not a practical case, so id-first needs no escape hatch.

Two failure modes both **refuse and run nothing**, naming the cause:

- the value matches no ready entry at all (absent, or present but not `ready` — e.g. `backlog`, `in-progress`, `done`);
- the value matches more than one ready entry by title (duplicate titles are legal on the board), which is reported as ambiguous, naming the colliding entries' node ids so the user can re-select by id.

The selected-ticket-not-ready refusal is why the selector never bypasses readiness: the runner's first act on a taken epic is a write, and it must only take a `ready` entry.

## Interaction with `count:` — mutual exclusion

`ticket:` and `count:` are **mutually exclusive**.  Supplying both **refuses**, naming both tokens.

A single selected epic runs exactly one epic, so a round cap has no meaning.  Silently ignoring `count:` would leave the user believing a cap was requested, which is the same wrong-mental-model cost the `fast:on` judgment already rejected.

## Reusing the loop-terminal ladder — no sixth state

A selector run is a **degenerate single-iteration loop** with the effective round cap fixed at 1 (source: the selector).

This is deliberate so the existing five-state ladder is reused unchanged.  A converged selected epic exits **rounds exhausted** with an effective cap of 1; a non-converged one is **`halted`**; a failed write group is **`store-write halt`**; a failed take lands in the **`take-failed`** bucket.

Adding a sixth loop-terminal state would force edits to the skill body, its frontmatter `description`, the command file, and the spec, all of which must enumerate the identical set (`0078_01` delta, "No artifact asserts a stale closed count").  Reusing cap-1 avoids that ripple.

The one-epic-at-a-time and no-fan-out invariants are satisfied trivially: one selected epic is one epic.

## Where the parse slots into the preconditions

The ordered preconditions requirement's step 2 already reads "parse and strip `count:`, then apply the residual-argument refusal."

Selector detection joins that same residual pass, after `count:` is stripped: the residual is matched against the `ticket:` grammar first, and only refused if it matches neither `count:` nor `ticket:`.

Because a quoted `ticket:` body is recognized as one unit before either token's candidacy runs (see the grammar delta above), the `count:` pass never sees a `count:`-looking substring sitting inside a quoted title.  "Strip `count:` first, then match `ticket:`" and "protect the quoted body before token candidacy" therefore describe the ordering *within one pass*, not competing passes: quoted-body recognition is the first act, and the `count:`-then-`ticket:` candidacy order runs over the resulting token stream in which a quoted `ticket:` body is already a single token.

The precondition requirement's step wording still holds, so it is not modified; the reversed residual behavior is owned by the new selector requirement.

## Announcement and terminal report in selector mode

The pre-run blast-radius announcement's projected epic list is the **one** selected epic, and item 1's cap source is the selector (effective cap 1).

The terminal report states that a selector was in effect.  No announcement item is added or removed; the six-item shape is unchanged.

## Build ordering — GREEN, applied after 0078_01

The spec delta is self-contained and validates independently via `openspec validate --strict`.

At apply time this slice edits `skills/ptp-backlog-run/SKILL.md`, whose new selector prose references the renamed `count:` token.  So it is applied after `0078_01_rename-rounds-token-to-count`.

Applied in that dependency order it leaves every artifact internally consistent, so the build state is **GREEN**, not RED: this slice breaks nothing awaiting a later change; it is simply gated behind its prerequisite.
