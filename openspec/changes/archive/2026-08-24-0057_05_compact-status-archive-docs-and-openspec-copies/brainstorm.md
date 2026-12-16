# Brainstorm — 0057_05_compact-status-archive-docs-and-openspec-copies

## Decision

Finish rolling the compact artifact contract across the surfaces slices 02–04 do not own: the
`/ptp:status` plan-row derivation, the archive flow's compatibility guarantees, `/ptp:apply` and the
two agents' artifact loading, `plan-multiple`'s monolith read, the prose docs (`README.md`,
`skills/ptp/SKILL.md`), and the OpenSpec skill layer. Single-source the three vendored OpenSpec skill
copies behind one generator script (`scripts/sync-openspec-skills.js`) with a `--check` mode, and
compact `openspec-propose` / `openspec-explore` / `openspec-apply-change` in the one source copy so
every distributed copy inherits the change.

## Material alternatives

**Vendored-copy mechanism.**

- *Generator script + `--check`* (chosen). One source (`skills/openspec-*/`), a dependency-free Node
  script that regenerates `.claude/skills/` and `.codex/skills/` and can verify instead of write.
  Matches the repo's existing `scripts/*.js` convention, already LF-pinned by `.gitattributes`, and
  gives a deterministic verification command the plan and any future review can run.
- *Symlinks.* Rejected: Windows is the primary platform here and `core.symlinks` is unreliable; a
  plugin install that materialises symlinks as text stubs would silently ship broken skills.
- *Delete the two vendored copies.* Rejected: the copies are the discovery surface for the Claude and
  Codex skill loaders. Removing them is a behaviour change this slice has no evidence to justify.
- *Generated-file banner in each copy.* Rejected: a banner makes hand-edits self-announcing but
  breaks byte-identity, so the drift check would need a strip rule. Exact copies keep the check
  trivial and the failure unambiguous. Residual risk (a hand-edit of a copy is silent until
  `--check` runs) is accepted and recorded in `design.md`.

**Where `design.md`'s conditionality lands in `/ptp:status`.**

- *Drop `design.md` from the plan-row derivation and disclose its presence in the Signal/Notes cell*
  (chosen). Keeps the spec'd nine-row table intact and makes a mechanical change with no design
  render as plan-done rather than plan-incomplete.
- *Add a tenth "design" row.* Rejected: widens the blast radius across the status spec's row-order
  requirement and its scenarios for no behavioural gain.

## Assumptions (autonomous mode — no user questions asked)

1. Slices 02–04 own the artifact schema, the plan/brainstorm/effort **writers**, and the review
   **rubrics**. This slice touches none of `commands/plan.md`, `commands/brainstorm*.md`,
   `commands/effort.md`, `commands/review-plan*.md`, `commands/codex-review-plan*.md`, or
   `skills/ptp-review-loop/SKILL.md`.
2. `openspec/specs/run-at-model/spec.md`'s "required outputs … /TLDR for `plan`" clause is part of
   the `/ptp:plan` **writer** contract and is therefore 0057_03's to retire. This slice's TLDR sweep
   allow-lists it rather than editing it, so two active changes cannot both `MODIFIED` it.
3. `openspec/specs/telemetry/spec.md`'s TLDR mention is a historical, one-time instruction to an
   already-shipped change (`0032_05`). Rewriting it would rewrite history, which the programme
   forbids; it stays.
4. The vendored copies gaining `skills/openspec-apply-change/SKILL.md`'s ptp agent-neutrality
   paragraph (today's real drift) is the intended outcome of single-sourcing, not a regression.
