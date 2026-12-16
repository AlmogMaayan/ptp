# Rename the `rounds:` token to `count:`

## Decision

Rename the `/ptp:backlog-run` per-invocation token from `rounds:{count}` to `count:{count}`.

This is a pure vocabulary rename.  It changes the token spelling only.  It changes no runner behavior, no grammar mechanic, and no default.

The rename touches every file that names the token: `skills/ptp-backlog-run/SKILL.md`, `commands/backlog-run.md`, `README.md`, the `backlog-run` spec (via delta), and the cross-references in `skills/ptp-backlog/SKILL.md:403`, `skills/ptp-backlog-continue/SKILL.md:78`, `skills/ptp-backlog/references/read-protocol.md:296`, and `skills/ptp-backlog/references/slice-0036_01-scope-note.md:20`.

## Alternatives

- **Keep a `rounds:` alias alongside `count:` (back-compat shim)** — rejected.  This repo's `CLAUDE.md` forbids backwards-compatibility hacks for internal tooling.  The token is this plugin's own internal contract with no external consumer, so a hard rename is correct.  A residual `rounds:…` argument simply refuses under the existing residual-argument rule.

- **Rename the whole "round" concept vocabulary too** (`round cap`, `rounds exhausted`, `one round is one epic`) — rejected as out of scope.  The task is to rename the parameter, not the unit-of-work noun.  `rounds exhausted` and `store-write halt` are named loop-terminal-state literals the spec requires every artifact to print verbatim, so renaming them would be a contract change, not a token rename.

## Assumptions

- **Hard rename, no alias.**  `rounds:` is removed entirely.  Basis: repo `CLAUDE.md` no-back-compat rule; the token is internal with no external consumer.

- **Token-only scope.**  Only the literal argument-grammar string renames: `rounds:{count}` → `count:{count}`, every `rounds:<body>` worked example, the hypothetical config key `backlog.rounds` → `backlog.count`, the SKILL's "read `rounds:` for `fast:`" pointer, the capitalized non-candidate example `Rounds:3` → `Count:3`, and the substring non-candidate example `backgrounds:3` → `account:3` (a word that contains `count` so it still illustrates the inside-a-larger-word case).  The behavioral nouns `round`, `round cap`, and the `rounds exhausted` terminal-state literal stay unchanged.  Evidence: `skills/ptp-backlog-run/SKILL.md:77-135`; `openspec/specs/backlog-run/spec.md:49-70,342,394`.

- **`count:` is free.**  A repo grep finds no existing caller-side `count:` invocation token; every `count:` hit is a JS object key or an unrelated label.  So the new prefix collides with nothing.

- **Complete rename, repo-wide.**  Cross-reference files that name the token in other skills are renamed too, so no artifact is left pointing at a token that no longer exists.

- **Delta convention.**  Follows the rename precedent `0029_01`: each spec requirement that names the token is reproduced in full with the token substituted; the one requirement whose header names the token is removed and re-added under its new name.

- **Version.**  A user-facing token rename takes a minor bump (`0.15.1` → `0.16.0`), matching the `0029_01` user-facing-rename precedent.
