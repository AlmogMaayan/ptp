# Design — 0065_01_model-effort-override-token

## Decisions

**The parse-and-strip lives in the skill, not the command.** The reference implementation
(`commands/brainstorm.md`) hosts its own `model:` parse-and-strip in the command file because
brainstorm is a *combined* command carrying its own steps. `/ptp:analyze` is the opposite: the
`analyze` spec's "opus.high via ptp-run-at-model" requirement (`openspec/specs/analyze/spec.md:86`)
binds `commands/analyze.md` to **exactly** `## Arguments` / `## Owner` / `## Report` and forbids it
restating any model-dispatch policy; the dispatch — branch guard plus the `ptp-run-at-model`
invocation — is carried by `skills/ptp-analyze/SKILL.md`'s `## Run at model` section, whose body
executes in the command's outer session. So the parse-and-strip is added to that section, and
`commands/analyze.md` only *advertises* the token (a frontmatter `argument-hint` plus one
`## Arguments` pointer naming the owning skill) — metadata, not a restatement of grammar or policy.

**Outer-session precondition ordering.** `/ptp:analyze` today declares the branch guard its **only**
outer-session precondition and states it "has no abort-guaranteeing precondition." The `model:` parse
is a cheap, read-only step that can itself STOP (an invalid or duplicate token), and
`ptp-run-at-model`'s "Strip-before-use ordering" requires it **before** the branch guard so an invalid
token never cuts a throwaway branch and never contaminates the subject-derived branch name. Ordering
becomes: (1) `model:` parse-and-strip → (2) `ptp-branch-guard` → (3) invoke `ptp-run-at-model` at the
resolved target. Unlike `/ptp:brainstorm-full`, whose first precondition is a `codex.mode`
guaranteed-abort that stays outermost, `/ptp:analyze` has no such predecessor, so the `model:` parse
becomes its **first** outer-session step. The spec requirement is MODIFIED to say the branch guard is
no longer the *only* outer-session precondition.

**Subject handed to the main run.** The current requirement says the main run receives "the raw
subject text (unmodified)." With the token stripped in the outer session, it receives the
**token-stripped** subject. Classification, routing, and change-folder allocation are unaffected — the
token was never part of the subject's meaning; stripping removes only a dispatch directive.

## Alternatives

- **Parse in `commands/analyze.md`** (mirroring brainstorm literally) — rejected: it would restate
  model-dispatch policy the `analyze` spec forbids in that thin-front-door file.
- **Parse inside the spawned main run** — rejected: "Strip-before-use ordering" requires the parse in
  the outer session before the branch guard; the main run starts only after the guard.
- **A persisted default-target config key** — rejected: out of scope and contrary to the established
  per-invocation, no-persisted-config design; the request is exactly the existing token.

## Invariants

Grammar, validation, and the refusal contract stay single-sourced in `skills/ptp-run-at-model/SKILL.md`
"## Optional caller-side `model:` override token"; analyze's skill and command **reference** it and
restate nothing. Analyze inherits the caller-agnostic core requirement once enumerated among the
supporting callers, so the new `run-at-model` ADDED requirement declares only analyze's opt-in, its
parse site, and the enumeration — inventing no grammar. `main=codex` is unchanged and already covered
by `ptp-run-at-model` ("Interaction with `main=codex`"): the token selects only among the four Claude
Agent-tool models and is inert under `main=codex`. No config key is added; nothing persists.

## Risks

- **Restating the grammar.** The temptation is to re-explain the token rules in the skill or command.
  Mitigated by the reference-only discipline both surfaces already follow for other `ptp-run-at-model`
  contracts.
- **Precondition ordering.** Placing the parse after the branch guard would let an invalid token cut a
  throwaway branch or contaminate the derived branch name. Mitigated by inserting it as the first
  outer-session step, ahead of the guard.
