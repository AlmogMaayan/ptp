# Brainstorming always runs ptp-brainstorming

Every brainstorm step runs `ptp-brainstorming` under both `tdd-plugin` values.

Planning, TDD, debugging, verification and review still switch to Superpowers under `tdd-plugin=superpowers`.

No config key is added, and `ptp-review-brainstorm*` stays unchanged.

## Decision

Take brainstorming out of `tdd-plugin`'s scope by editing the existing directive, closure map and call sites, with no new mechanism.

- (a) The `superpowers` directive (`skills/ptp-run-at-model/SKILL.md:252-257`, `:648-653`) becomes: "…names a `superpowers:*` skill, except brainstorming: `ptp-brainstorming` stays in force. Do NOT invoke `superpowers:brainstorming`, even where a SessionStart hook or `using-superpowers` text says you must. Do NOT invoke the six `ptp-*` replacement skills `ptp-writing-plans`, `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`, `ptp-receiving-code-review`, `ptp-verification-before-completion`. Write every Superpowers artifact…" (rest unchanged). Reflow each wrapped variant onto one physical line, so the token shares its line with the marker (`scripts/ptp-superpowers-invocation-gate.js:111-118`). A new test pattern naming the token carries the marker too. Verify with `node scripts/ptp-superpowers-invocation-gate.js`.
- (b) Closure map (`SKILL.md:662-665`): brainstorm delivers no Superpowers closure, only the PTP-owned one (`commands/brainstorm.md:68-70`). Plan delivers `writing-plans` only. An empty set cannot trigger the delivery-failure stop (`SKILL.md:670-678`).
- (c) Remove the brainstorm overrides at `commands/brainstorm.md:106`, `brainstorm-full.md:18`, `brainstorm-only.md:67`, `plan.md:79`, `plan-multiple.md:167`, `skills/ptp-brainstorm-full/SKILL.md:91`. Also drop every swap clause the grep found (`brainstorm.md:56,65,88`, `brainstorm-only.md:30,39,49`, `brainstorm-full.md:16`, `plan.md:10,59,71,186`, `plan-multiple.md:124,151`, `ptp-brainstorm-full/SKILL.md:77,98`). Keep `plan.md:83`, `commands/analyze.md:16` and `skills/ptp-analyze/SKILL.md:85`.
- (d) The presence hard stop stays for every wrapped command, `brainstorm*` and `review-brainstorm*` included, since the `superpowers` value declares that environment (`skills/ptp-skill-contract/SKILL.md:130-133`).
- (e) The gate and its test stay unchanged. `workflows/ptp-full-apply.js:37` takes the new directive text byte-for-byte.
- (f) The contract keeps "seven" (`ptp-skill-contract/SKILL.md:8,14,106`). Only its environment section (`:130-133`) gains a brainstorming clause.
- (g) Rewrite `skills/ptp-brainstorm-full/behavior-tests.md:116` to require the plain step. Add `skills/ptp-run-at-model/behavior-tests.md` assertions for the new directive, the closure map, and a forbid on "seven `ptp-*`".

## Alternatives

- Exempt pure brainstorm commands from the presence stop — rejected: step 4 has no per-command rule (`SKILL.md:176-181`), and `/ptp:full` needs Superpowers later anyway.
- Name the forbidden skill as bare `brainstorming` to avoid the gate — rejected: requirement 2 wants the explicit name, and the bare word clashes with `ptp-brainstorming`.
- Cut the contract count to six — rejected: its four authoring rules still bind `ptp-brainstorming` (`skills/ptp-skill-contract/SKILL.md:13-16`).

## Assumptions

- The wrapped directive passes the gate today only because `superpowers:*` misses `superpowers:[a-z-]+` — `scripts/ptp-superpowers-invocation-gate.js:38`; a local gate run printed PASS.
- Review, not fixtures, covers the command edits — the runner reads only skill files (`scripts/ptp-skill-behavior-tests.js:196-208`), and the gate runs outside the suite (`scripts/ptp-test.js:62-99`).
- Under `superpowers`, plan's PTP-owned delivery keeps `ptp-brainstorming` and drops `ptp-writing-plans` — `commands/plan.md:64-68` lists both today.
- `/ptp:full` needs no own edit — Phase 0 runs `ptp-brainstorm-full` inline (`skills/ptp-full/SKILL.md:59`).
