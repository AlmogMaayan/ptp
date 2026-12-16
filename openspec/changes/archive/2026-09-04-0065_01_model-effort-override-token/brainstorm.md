## Decision

Opt `/ptp:analyze` into the already-generalized, single-sourced `model:<model>.<effort>` override
token so a user can run `/ptp:analyze model:fable.high "<subject>"` and have that one invocation's
main run use the override instead of the hardcoded `opus.high`. The token's grammar, two-stage
detect-then-validate recognition, refusal contract, and strip-before-use ordering already live in
exactly one place — `skills/ptp-run-at-model/SKILL.md` "## Optional caller-side `model:` override
token" (lines 288-364) — and `/ptp:brainstorm`, `/ptp:prd`, `/ptp:brainstorm-full`, `/ptp:prd-full`
already opt in; analyze is the remaining `opus.high` main-run caller that does not. The wiring is
carried in `skills/ptp-analyze/SKILL.md`'s `## Run at model` section (the outer-session dispatch
owner), **not** in `commands/analyze.md`, because the analyze spec (`openspec/specs/analyze/spec.md`
"Analyze runs its investigation and doc write at opus.high" requirement, lines 86-93) binds the
command file to exactly `## Arguments` / `## Owner` / `## Report` and forbids it restating any
model-dispatch policy — unlike `commands/brainstorm.md`, which carries its own steps and hosts its
own parse-and-strip.

## Alternatives

- Parse-and-strip in `commands/analyze.md` (mirroring `commands/brainstorm.md`) — rejected: the
  analyze spec keeps that command a thin front door whose dispatch policy lives in the owning skill;
  putting the parse there would restate model-dispatch policy the spec forbids there.
- Parse inside the spawned main run rather than the outer session — rejected: `ptp-run-at-model`'s
  "Strip-before-use ordering" requires the parse to run in the outer session **before** the branch
  guard, so an invalid token STOPs before any branch is cut; the main run starts only after the guard.
- Add a persisted default-target config key — rejected: out of scope and contrary to the established
  per-invocation, no-persisted-config design; the request is exactly the existing token.

## Assumptions

- Scope reconciled against the live tree: `git log master..HEAD` is empty (branch `epic-0065` equals
  master), the generalized token section and `/ptp:brainstorm` support are already on master, and
  `commands/analyze.md` has no `model:` reference — so the only remaining delta the request needs is
  the analyze opt-in. Brainstorm is already done; no brainstorm edit is planned.
- `commands/analyze.md` gets only a non-normative advertisement (frontmatter `argument-hint` plus a
  one-line `## Arguments` pointer to the owning skill), not the grammar, to respect the thin-front-door
  rule while keeping the token discoverable. This is the one genuinely non-obvious call — design.md
  records it.
- effort.md target is `sonnet.low`, matching the `0030_01`/`0064_01` doc-wiring precedent.
