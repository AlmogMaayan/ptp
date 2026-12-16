## Decision
The multi-run sites run the 0084_03 *Brainstorm scout pre-step* once, in the outer session, and hand the checked map to every run that needs it as part (i). Each site names § *The scout gate* from 0084_04_01, and that is its whole parse rule.

- **`/ptp:brainstorm-full`.**
  - `commands/brainstorm-full.md` `## Arguments` parses and strips `scout:` beside `model:` (`:8`).
  - `skills/ptp-brainstorm-full/SKILL.md` gains a `scout` Inputs row (`:26-31`) and one `## Scout pre-step (gated)` section before `## Phase A` (`:52`).
  - The pre-step runs on the Phase A `ptp-run-at-model` call only. The same map goes as part (i) to Phase A and, unchanged, to the Phase B call (`:109`). The scout never runs a second time.
  - The Phase B map is dropped, with the pre-step's one `scout map omitted: <reason>` line, when a map line cites a path inside `openspec/changes/<change-id>/` or its epic container. Phase A writes there (`:73`), and 0084_03 forbids handing down a map whose cited file the flow has since changed.
- **The reviewer run.** One sentence after the `brainstorm` first-iteration payload (`skills/ptp-review-loop/SKILL.md:478`). When the running prompt carries part (i), a `codex`/`brainstorm` payload inlines that map verbatim, on every iteration. The map sits outside the required set, as index context and never as a source of findings. A `ptp` dispatch already holds the map in its own context.

  This gives one map and three consumers: Phase A, the Phase 1 main loop, and the Phase 2 reviewer.
- **`/ptp:plan-multiple` and `/ptp:brainstorm-decompose`.**
  - Beat 1 parses `scout:` next to `parallel:` (`commands/plan-multiple.md:28`, `commands/brainstorm-decompose.md:21-25`), on every path.
  - The outer session runs the pre-step on beat 2's `ptp-run-at-model` call (`plan-multiple.md:99-111`, `brainstorm-decompose.md:73-80`), and the map goes to beat 2 as part (i). Under `roles.main=codex` it goes inline in `$WORK_PROMPT`, even though part (f) does not apply there.
  - Beat-3 members carry no part (i).
  - A fallback `/ptp:plan` or `/ptp:brainstorm` (`plan-multiple.md:205`) gets the stripped token appended again, so its own 0084_04_01 site honors the token.
- **Tests.** `skills/ptp-brainstorm-full/behavior-tests.md` (created, or merged with 0084_02's) and `skills/ptp-review-loop/behavior-tests.md` pin three things: the pre-step placement, the byte-identical gate-off clauses, and the unchanged orchestration and superpowers dispatch (`:65`).

## Alternatives
- **Scout in beat 1 proper**: rejected. Beat 1 "spawns nothing" and carries a guaranteed abort that must never spawn (`plan-multiple.md:79,95`). The beat-2 call is still the outer session.
- **Re-run the scout for Phase B**: rejected. It spends a second scout on the same area, which defeats "one read, three consumers".
- **Forward the map by editing `ptp-review-brainstorm-full`**: rejected. The payload is built in `ptp-review-loop` (`:477-478`), so a sentence there reaches both phases and changes no loop mechanic.
- **Reuse beat 2's map in the fallback `/ptp:plan`**: rejected. It would need a new `/ptp:plan` input, and fallback is rare.

## Assumptions
- The site lines reference 0084_04_01's § *The scout gate* and 0084_03's pre-step and part (i) and restate neither. If § *The scout gate* lists the commands that parse the token, these three are added to that list.
- Orchestrators (`/ptp:full-plan`, `ptp-full`) do not parse `scout:`. A token left in the text they hand down is parsed by `/ptp:plan-multiple`. Otherwise `brainstorm.scout` decides.
- Off-identity is proven by the 0084_04_01 technique (a snapshot is an ordered line subsequence of the edited file), never by `git diff`, because the branch is shared.
- Commands have no behavior-test harness (`scripts/ptp-skill-behavior-tests.js:116`), so the command lines are checked with `grep`. The skill lines are pinned by durable fixtures.
- Version: if the version still reads 0.19.0, bump it to 0.20.0. Otherwise add a "(0084_04_02)" sentence to the current row.
