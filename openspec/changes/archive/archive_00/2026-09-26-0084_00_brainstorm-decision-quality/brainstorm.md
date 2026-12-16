<!-- materialized from prompt.md by /ptp:full -->
# Prompt

## Understanding

Make ptp brainstorming reach better decisions for software feature work, and spend fewer opus tokens doing it. The work has two tracks.

**Track 1: decision quality**

Generation discipline in `skills/ptp-brainstorming/SKILL.md`:
- **Intent first.** Establish the desired outcome, the observable behavior, constraints, behavior that must remain, and inferred assumptions. An implementation idea never becomes a requirement before the repository is inspected.
- **Inspect the real connected flow before deciding.** Cover the entry point, existing user flow, domain owner, state changes, persistence, related UI/APIs, callers/consumers, alternate/admin/bulk/background paths, caches/indexes/derived state, permissions, similar features and downstream effects. This is focused semantic impact discovery, not an exhaustive audit.
- **Prefer existing architecture.** Choose the smallest coherent change that completely delivers the behavior, and extend an existing mechanism rather than add a parallel one. "Simple" means fewer new concepts, parallel mechanisms, state and indirection, consistent with how the app works. It does not mean fewest lines.
- **Material alternatives only.** Never manufacture alternatives to reach a count. Always ask deliberately: "is there a materially simpler or more native-to-this-codebase way?" Explore reuse vs new, extend vs parallel flow, automatic vs extra user step, existing vs new state, and localized vs cross-cutting.
- **Execute the flow mentally before choosing.** Walk entry, action, transition, persistence, downstream, reload/re-entry, alternate path, permissions, failure/retry and consumers.
- **Proportional depth.** Scale depth to the feature, with no classification framework.
- **User questions (interactive mode only).** Autonomous mode records the assumption with evidence instead of asking. Ask only when the product has materially different interpretations the repo cannot settle, or when a wrong guess is costly to reverse or changes user-facing behavior, data semantics, permissions, workflow or architecture. Resolve first through existing behavior, analogous features, architecture ownership, repo conventions and the smallest reversible assumption. Never ask about implementation details, naming, placement or obvious technical choices. Prefer one focused, decision-oriented question to an interview.

Review rubric in `skills/ptp-review-brainstorm/SKILL.md`. Keep the existing sufficiency checks: a decision exists, alternatives are material, assumptions are recorded, the brainstorm is usable by `/ptp:plan`, and it is internally consistent. Add four decision-quality checks that the reviewer, whichever model holds that role, actively runs:
- **A: missed impact.** Omitted flows, entry points, consumers, state transitions, permissions, caches, background work, parallel functionality or downstream effects.
- **B: unnecessary complexity.** New services, managers, interfaces, persistence, state, config, duplicate abstractions, extra UI steps or parallel mechanisms. Ask "why can't the existing architecture own this?" A materially simpler approach on the existing architecture that delivers the same behavior is a real defect, not a preference.
- **C: flow correctness.** Stale state, other views not updating, reload breaking, alternate paths bypassing the mechanism, wrong permissions, an unnecessary extra action, failure/retry inconsistency, or technical success without the requested product behavior.
- **D: wrong-approach counterexample.** A realistic scenario in which the architecture is consistent and implementable, yet the requested outcome is still not delivered. Ask "how could this approach still be wrong?"

Every finding is concrete: the specific problem, evidence from the repo or flow, why it matters to the requested behavior, and the minimal correction or question. Findings separate genuine defects from preferences and never churn between equivalent designs. The main agent remains the architect. The existing loop is unchanged: the main agent produces, review runs, a confirmed finding gets a minimal fix, review runs again until convergence, and then the reviewer agent's independent phase runs.

**brainstorm.md stays a compact capsule:** `## Decision`, `## Alternatives` and `## Assumptions`. It may hold at most a little compact impact/flow context inside Decision or Assumptions, under no new heading. It contains no exploration dump, plan, tasks, DoD or test planning.

**tdd-plugin boundary.** Under `tdd-plugin=superpowers`, `superpowers:brainstorming` generates the brainstorm. The dispatch sits at `skills/ptp-brainstorm-full/SKILL.md:65`, `commands/brainstorm.md:86`, `commands/brainstorm-only.md:47` and `commands/plan.md:69`, and the directive comes from `ptp-run-at-model`. Track 1 generation improvements therefore land only under `tdd-plugin=ptp`. The review rubric has no tdd-plugin swap and applies in both modes. The dispatch lines and the directive stay unchanged.

**Track 2: cost work** (chosen by the user, ordered by effect on opus-token cost)

1. **Scout.** An optional, read-only helper agent that the OUTER session spawns before Phase A, or before the brainstorm main run. That is the only legal place: Agent nesting is one level deep (the `ptp-run-at-model` Nesting caveat), and a Codex main run has no Agent tool.
   - **Input:** the request text, the resolved workspace root, the change's `prompt.md`/`analysis.md` when present, and the specs/prior-brainstorm index (item 4).
   - **Output:** an impact map capped at about 60 lines, with a word ceiling in the style of the compact artifact contract. It lists entry points, owner, state/persistence, callers/consumers, alternate/admin/bulk/background paths, permissions and similar features. Every line carries `path:line`, and the map holds no conclusions or recommendations. "Nothing beyond the named files" is a valid short answer.
   - **Hand-down:** a new optional prompt part in `ptp-run-at-model` step 5, next to part (f), under the same trust rules. The map is an INDEX, NOT EVIDENCE. The main run cites code for every capsule fact and re-scans when the map lacks something.
   - **Reuse in `/ptp:brainstorm-full`:** the outer session holds the map across phases. It hands the same map to Phase A, to Phase B's main-agent review run and to the reviewer run: one read, three consumers, which makes check A cheap.
   - **Gate, default OFF:** a `scout:on|off` token following the `fast:`/`parallel:` grammar, plus the config key `brainstorm.scout=on|off`. When the gate is off, every prompt is byte-identical to today's.
   - **Model:** a per-command model config entry `models.brainstorm-scout`, default sonnet, with no `codex.*` twin because the scout is always a Claude agent. Under `roles.main=codex` the map goes inline into `$WORK_PROMPT`.
   - **Sites:** the scout runs wherever `ptp-brainstorming` is invoked: brainstorm, brainstorm-only, brainstorm-full Phase A, plan step (a), plan-multiple decompose and brainstorm-decompose. Each site gains one referenced line. It also runs under `tdd-plugin=superpowers`: because it is a hand-down, `superpowers:brainstorming` receives the map under the same trust rule.
   - **Also:** one telemetry write-point row for the new spawn, `ptp-config` entries for the new key, and tests for three things: off means identical prompts, the output cap is enforced, and the main run rejects uncited map claims.
   - **Limits:** the scout is NOT a reviewer and makes no findings. The Phase B hand-down adds prompt context only and never alters `ptp-review-loop` mechanics.
   - **Honest cost:** one more sequential agent, about 30-60 s. Total tokens are roughly neutral, and opus tokens go down.
2. **Stopping rule and outline reads.** These go in `ptp-brainstorming` and also apply to the scout:
   - Trace outward from the entry point, using grep to find owners, callers and consumers.
   - Follow only edges that add a new owner or new state, and stop when the blast radius stops growing.
   - Read at outline level (signatures, grep hits with context) instead of reading whole files.
   - Phrase the inspection list as a bounded search, never as a checklist. This is what makes "depth proportional" mechanical.
3. **Persistent map.** Cache the scout output for repeated brainstorms in the same area. The cache is invalidated when the content hash of any cited file changes; otherwise the scout re-runs and diffs. The cache sits outside the compact artifact contract. This item has the lowest priority and is the last, deferrable story.
4. **Specs as index.** `openspec/specs`, prior brainstorms (`openspec/brainstorms` and the epic container's `brainstorm.md`) and `analysis.md` decide only WHERE to look first. They never serve as evidence: the code is the source of truth, and every capsule fact is cited from code. A spec/code mismatch is recorded as an Assumption with both citations, and the design follows the code. The reason is that `openspec/` is gitignored in this repo (`.gitignore:24`), so specs are local, unreviewed and drift, and target repos may have none. These sources are also inputs to the scout.
5. **Caller-side pass-down of the specs listing** is subsumed by the scout hand-down. It needs no separate work.

**Explicit constraint relaxation.** The original "no orchestration change, no new stages" rule is relaxed ONLY to admit the optional, default-off scout pre-step and its hand-down. Everything else stays unchanged:
- Phase A, then the brainstorm gate, then Phase B (the main-agent loop followed by the reviewer-agent loop), with role reversal.
- `roles.main` symmetry, with `roles.main=codex` valid.
- `review.maxIterations`, `review.minSeverity` and `codex.mode`.
- Model and effort routing, `ptp-run-at-model` and the `ptp-review-loop` mechanics.
- The brainstorm-full terminal states, convergence markers and tallies, the Codex fallback, artifact budgets and the existing user-facing commands.

The work adds no competing Claude/Codex solution-generation flows, no new user-facing command, no parallel review loop and no extra reviewers.

**Tests and pressure fixtures.** At minimum, nine scenarios plus the scout tests above:
1. Intent vs implementation.
2. Existing-architecture reuse, with a parallel abstraction flagged.
3. A missed impact caught by review.
4. A flow flaw caught by review.
5. An over-engineered solution revised to a simpler existing mechanism.
6. A counterexample found by the reviewer.
7. No false complexity on a small change.
8. The capsule stays compact.
9. The brainstorm-full orchestration is unchanged: Phase A, the gate, the Phase 1 main loop and the Phase 2 reviewer loop, plus role reversal, limits, terminal states and Codex-mode behavior.

**The final report at completion must list:**
- The files and mechanisms changed.
- The files deliberately left unchanged.
- How brainstorm reasoning improved.
- How the review rubric improved.
- The tests and pressure fixtures added.
- Evidence that the `/ptp:brainstorm-full` orchestration is unchanged apart from the gated scout pre-step.
- Evidence that `brainstorm.md` remains compact.

## Assumptions

- Build order differs from effect order:
  - Story 01 is the skill text: generation discipline, the rubric, the stopping rule and specs-as-index.
  - Story 02 is the scout, its hand-down, the gate and config key, `models.brainstorm-scout`, the telemetry row and the tests.
  - Story 03 is the scout cache, and it is deferrable.
- Every shipped story bumps `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` (0.19.0 now) and adds a README changelog row, as the repo CLAUDE.md requires.
- Fixture locations:
  - Generation scenarios extend `skills/ptp-brainstorming/pressure-tests.md`, from PT-B6 onward.
  - Review scenarios go in a new `tests/pressure/brainstorm-skills.json`, which `scripts/ptp-skill-behavior-tests.js` picks up.
  - "Orchestration unchanged" is a prose check over `skills/ptp-brainstorm-full/SKILL.md` and `skills/ptp-review-brainstorm-full/SKILL.md`.
  - The existing brainstorm case in `scripts/ptp-single-pass-role-tests.js` must still pass.
- `ptp-brainstorming` is under a contract cap of about 500 words and is already about 504 words. The stopping rule and specs-as-index therefore replace the current "Inspect before deciding" text (`SKILL.md:27-31`) rather than add to it. The other rules go in tightly.
- Severity for the new checks:
  - High: a materially simpler approach on the existing architecture, a missed impact that breaks the requested behavior, or a flow defect.
  - Medium: a counterexample that only raises risk. Check D is Medium by default, and High only when it shows the approach cannot deliver the outcome.
  - Preference: Low, or dropped.
- A-D join the exhaustive blocking-conditions list in `ptp-review-brainstorm`. The PASS/WARN/FAIL mechanics and `review.minSeverity` are unchanged.
- One small edit falls outside the two skills: the stale rubric parenthetical at `skills/ptp-review-loop/SKILL.md:476`. It is either widened or reduced to a pointer, and the loop logic is untouched.
- The scout map is ephemeral prompt context, not a change artifact. Only the item-3 cache persists, and it sits outside the compact artifact contract.
- Telemetry: one new row in the `ptp-telemetry` write-point table for the scout spawn.
- These stay unchanged: `ptp-brainstorm-full` beyond its one referenced scout line, `ptp-review-brainstorm-full`, role resolution and the Codex reviewer mechanics. Codex reviewers receive the new rubric automatically, because `ptp-review-loop` already carries `ptp-review-brainstorm`.

## Source

Captured via /ptp:prompt-write from a /ptp:prompt / /ptp:prompt-fix conversation on 2026-09-26.
