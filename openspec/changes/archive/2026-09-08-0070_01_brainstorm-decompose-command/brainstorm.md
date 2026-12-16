<!-- materialized from prompt.md by /ptp:full, deepened by /ptp:plan step 2(a) -->
# Brainstorm — /ptp:brainstorm-decompose

## Decision

Add a new **self-owning** command `commands/brainstorm-decompose.md` that reuses
`/ptp:plan-multiple`'s three-beat decompose machinery — beat-1 branch guard + epic allocation, a
beat-2 `opus.high` `ptp-run-at-model` decompose run returning a parseable slice list, and beat-3
outer-session members — but swaps each per-slice `/ptp:plan` member for a `/ptp:brainstorm` member,
so every slice folder is born holding only `brainstorm.md`. It is registered self-owning in the
router (`skills/ptp/SKILL.md` maps `commands/brainstorm-decompose.md → commands/brainstorm-decompose.md`,
exactly as `commands/plan-multiple.md` is) and fills the real gap that `/ptp:plan-multiple` couples
decompose with a full per-slice plan and no "decompose + brainstorm-only" path exists.

## Alternatives

- **Thin command + owning `skills/ptp-brainstorm-decompose/SKILL.md`** (the wording the original
  prompt.md used) — rejected: `scripts/check-prompt-budgets.js:544` enforces a `SKILL_BODY_MAX`
  budget that is **not** in `EXEMPTIBLE_RULES` (`:79`), so the full beat/sentinel/member contract
  cannot live in a skill body without an un-suppressible `skill-body` finding. Every sibling
  beat-driven command (`plan-multiple`, `plan`, `brainstorm`, `brainstorm-only`) is self-owning with
  an *exemptible* `ordinary-command-body` allowlist entry (`:88`–`:107`). Self-owning is the only
  shape the tooling permits and the one the direct sibling uses.
- **A flag on `/ptp:plan-multiple`** (e.g. a `brainstorm-only:` token) rather than a new command —
  rejected: `plan-multiple.md` already carries re-cut mode, preserve/delete, the fan-out contract,
  and cross-reference machinery; a mode switch would thread a second per-slice writer through all of
  it and grow an already-large owner command. A separate, simpler command is cleaner and discoverable.
- **Drop parallel fan-out to stay minimal** — rejected: each `/ptp:brainstorm` member writes only its
  own `openspec/changes/<slice-id>/brainstorm.md`, which is provably disjoint by construction — the
  same condition-1 basis `plan-multiple` uses — so the change consumes the existing
  `ptp-parallel-fanout` contract (cite, never restate) rather than inventing a second, divergent
  serial-only story. The serial path stays the shipped default.

## Assumptions

- Slices land as per-slice `openspec/changes/<id>/brainstorm.md` (never the shared
  `openspec/brainstorms/`), one fresh epic allocated once via `ptp-change-selector` §4, ids
  `XXXX_01`, `XXXX_02`, … in dependency order — evidence: `brainstorm.md` step 7 co-locates a
  change-scoped capsule; `ptp-change-selector` §4 owns the once-per-run epic allocation.
- Only fresh decomposition is supported — no re-cut mode. An existing change id/folder is read as
  decompose input only, never modified or deleted, so there is **no** step-4 preserve/delete and
  **no** guaranteed-abort "implementation already started" STOP (nothing can be orphaned) — evidence:
  a brainstorm-only decomposition is exploratory; `plan-multiple.md` steps 1/4 exist only to protect
  a folder this command never destroys.
- No per-slice cross-reference/verify-append step (no `proposal.md` exists to carry it); the split's
  rationale and dependency edges appear in the terminal report and each slice's own scoped
  brainstorm, with the durable cross-reference deferred to the later `/ptp:plan <slice-id>` —
  evidence: `plan-multiple.md` step 5f writes the cross-ref into `proposal.md`, which is absent here.
- Members run at the fixed `opus.high` target and the command gains **no** `model:` override token,
  matching `plan-multiple.md:34` ("does not gain the `model:` override token"); `/ptp:brainstorm`'s
  own `model:` token is not parsed by this command.
- The outer session MAY supply its beat-1 `openspec list` / `openspec list --specs` capture as
  `ptp-run-at-model` part (f) to pre-write members, making this command the first realized consumer
  of the "uniform-contract groundwork" already wired into `commands/brainstorm.md` step 2 — no beat-3
  re-capture is needed because nothing between capture and spawn is deleted (no monolith deletion).
- The branch guard runs at beat 1 (brainstorm.md files are tracked under `openspec/changes/`), and
  the next step per slice is `/ptp:plan <slice-id>`.
