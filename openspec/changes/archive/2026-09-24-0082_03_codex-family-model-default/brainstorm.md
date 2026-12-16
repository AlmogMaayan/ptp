# Brainstorm — 0082_03_codex-family-model-default

Source request: `openspec/brainstorms/0081_01_per-command-model-config-brainstorm.md` (Codex half only).
Path: architectural (changes a shared resolution contract that many call sites depend on).  Run autonomously; no questions asked.

## Decision

`ptp-codex-mode` gains one reader for the five family entries `codex.<family>` (`analyze`, `prompt`,
`brainstorm`, `plan-review`, `apply-review`).  Each entry is one string `<model>--<effort>`.  The reader
splits it on the last `--`, using the split and validity rule that `codex-model-token.md` step 2
already defines, by reference.  The reader is forgiving: an invalid entry counts as unset and never
refuses.

Model and effort then resolve **per field** through one chain:

1. the family entry (when the call site has a family),
2. `codex.judgment.model` / `codex.judgment.reasoningEffort`,
3. flat `codex.model` / `codex.reasoningEffort`,
4. the built-in `gpt-6-astra` / `high` (`gpt-6-astra--high`).

The chain always ends in a value.  So every site it governs always sends `-m <model>` and
`-c model_reasoning_effort=<effort>`.  The old contract "both unset yields bare
`codex exec -s read-only -`" is removed.

Where the chain applies:

- **Every read-only `codex exec`.** That is the Codex reviewer phases, the `main=codex` single-pass
  reviewers, and the `/ptp:codex-review*` overrides.  A site's family comes from its **review kind**:
  `code` → `apply-review`, `artifact` → `plan-review`, `brainstorm` → `brainstorm`.  The `prd` kind has
  no family, so it starts at step 2.
- **The `ptp-run-at-model` `main=codex` run for a command in one of the five families.** The family
  comes from the membership that `ptp-config` owns, added by 0082_01.  Family membership replaces the
  target-literal tier classification for these commands.
- **The Codex review target that `ptp-full` and `ptp-full-apply` resolve.** This is the review step
  inside full-apply, in the `apply-review` family.

## Alternatives

- **Keyed by command name, not review kind, at read-only sites.** Rejected.  There are many
  read-only sites.  Every one of them already knows its review kind, so keying by kind needs no new
  lookup.  Keying by name would need a second mapping that could drift.
- **Keep flat-only for reviewers (skip `codex.judgment.*`).** Rejected.  The request fixes the chain
  order, and reviewing is judgment work.
- **Give gpt-6-astra to every `main=codex` command.** Rejected as out of scope.  Mechanical, `plan`, `prd`,
  `backlog-*` and the `effort.md` apply arm keep today's sourcing.
- **Refuse an invalid family entry.** Rejected.  Config readers in ptp are forgiving (`ptp-workspace`).

## Assumptions

- 0082_01 adds the `codex.<family>` registry rows and the family-to-command membership.  This slice only
  reads them.
- The key names are `codex.analyze`, `codex.prompt`, `codex.brainstorm`, `codex.plan-review` and
  `codex.apply-review`, inside the existing `codex` object.
- `gpt-6-astra` is the literal Codex model id sent with `-m`.
- A Codex dispatch target from the workflow (0076_05) still wins over the chain.
- The `codex-model:` token and `workflows/*.js` are not changed.
- Users who set both `codex.judgment.*` and flat `codex.*` will see their reviewers switch to the
  judgment values.  This is intended.

## Handoff

Plan as one slice.  Write tests first (two role-test scripts), then the prose sites, then README and the version bump.
