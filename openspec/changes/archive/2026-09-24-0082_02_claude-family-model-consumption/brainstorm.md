# Brainstorm — Claude family model consumption

## Problem

Five Claude command families hard-code `opus.high` as their default target.

A user cannot change that default without typing a `model:` token on every run.

Slice `0082_01_per-command-config-registry` adds `models.<family>` entries.  Nothing reads them yet.

## Decision

Each family resolves its default target in this order:

1. A valid per-run `model:` token, only where a command wires it today.
2. The `models.<family>` entry, read through the `ptp-workspace` layered, forgiving reader.
3. The built-in `opus.high`.

The rule is written once, in a new reference file beside `ptp-run-at-model`.  Each consuming site names its family and cites that file.

`/ptp:full-apply` and `/ptp:full` Phase B read `models.apply-review` once per run.  A valid entry becomes every story's review target.  An unset entry keeps today's `effort.md` derivation.

## Alternatives rejected

- **Restate the rule at every site.**  Rejected.  It creates about twenty copies that drift.
- **Put the rule inside `ptp-run-at-model/SKILL.md`.**  Rejected.  That body has 30 words of budget left.
- **Let the entry replace only the `effort.md`-missing fallback in full-apply.**  Rejected.  The fallback almost never fires, so the entry would do nothing.
- **Rewrite every existing requirement that pins `opus.high`.**  Rejected.  About ten large requirements would be copied in full, and sibling slices edit the same specs.  One added requirement states the family default replaces those literals.

## Assumptions

- Families: `analyze`; `prompt` (prompt, prompt-fix, prompt-write, prompt-write-to-backlog); `brainstorm` (brainstorm, brainstorm-only, brainstorm-full, review-brainstorm*); `plan-review` (review-plan*); `apply-review` (review, review-loop, review-full, and the review step of full-apply and full).
- `codex-review*` commands, `plan`, `plan-multiple`, `prd*`, `review-prd*`, `backlog-*` and `review-fix` keep `opus.high`.
- The fix-work carve-out keeps its behavior.  Only its two literal references to the wrapped target change wording.
- The entry validity rule is the `model:` token's `<model>.<effort>` value grammar, reused by reference.
- Under `main=codex` the Claude entry has no effect, like the `model:` token.  Codex defaults are `0082_03`'s.
- In full-apply, an entry naming a model outside the review vocabulary (`fable`) is skipped with a note.  No floor applies to a valid entry, because the user chose it.
- The version bump is one patch level above whatever version is current at apply time.
