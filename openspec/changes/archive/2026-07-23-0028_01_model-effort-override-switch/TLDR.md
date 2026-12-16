# TLDR — 0028_01_model-effort-override-switch

Human-facing summary. NOT a source of truth and NOT an implementation input — see proposal.md /
design.md / tasks.md / specs for the authoritative detail.

**In one sentence:** Adds an optional `model:<model>.<effort>` token (e.g. `model:fable.high`) that
users can put anywhere in a `/ptp:brainstorm` or `/ptp:prd` invocation to override that invocation's
default `opus.high` target, for that run only.

## What changes

- `/ptp:brainstorm model:fable.high <request>` runs at `fable`/`high` instead of `opus`/`high`.
- `/ptp:prd model:sonnet.medium <selector>` runs at `sonnet`/`medium` for every targeted epic instead
  of `opus`/`high`.
- Omitting the token behaves exactly as before.
- An invalid token (bad model/effort name, wrong shape, or more than one token) makes the command
  refuse and stop immediately, before doing any work.
- The rule is documented once, in `ptp-run-at-model`, and referenced by both commands.

## Surface area

- **Files:**
  - `skills/ptp-run-at-model/SKILL.md` — modified — new section documenting the `model:` override
    contract.
  - `commands/brainstorm.md` — modified — parse-and-strip step added before change-id derivation.
  - `commands/prd.md` — modified — Inputs documents the token; the Branch safety section does the outer
    parse-and-strip before its free-text classification, branch-name derivation, and branch guard.
  - `skills/ptp-prd/SKILL.md` — modified — receives token-free `$ARGUMENTS` + the resolved target from
    `commands/prd.md`; resolved target reused across every per-epic invocation (no re-parsing).
- **Classes / components:** None.
- **Methods / functions:** None.
- **Models / data:** None — no new config keys, no persisted state; the override is per-invocation only.
