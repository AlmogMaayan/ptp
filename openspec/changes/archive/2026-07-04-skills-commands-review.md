# ptp skills & commands review — 2026-07-04

**Scope:** all 42 `commands/*.md`, all 27 `skills/*/SKILL.md`, `agents/ptp-apply.md`, `agents/ptp-review.md`, `workflows/ptp-branch-prep.js`, `workflows/ptp-full-run.js`, `.claude-plugin/plugin.json`. Repo @ `eeb59ff` (v0.1.33; installed cache `~/.claude/plugins/cache/ptp/ptp/0.1.33` matches).

**Method:** three parallel review agents (commands / shared-core skills / orchestrator skills), headline findings independently re-verified against the files and the live plugin cache.

**Verdict:** the architecture is fundamentally sound — the parameterized `ptp-review-loop` covers all 8 kind×reviewer combinations coherently, the orchestrator gates (plan-convergence, brainstorm-gate, prd-gate) are concretely specified, config keys (`codex.mode`, `review.maxIterations`) are consistently named everywhere, and the safety claims ("never commits / archives / self-approves") are internally consistent with `ptp-deploy` as the sole documented exception. The dominant problem is **copy-drift**: the plugin grew stage-by-stage (plan → brainstorm → PRD) by re-pasting the previous stage's shell, and the "single source of truth" skills have not kept up.

---

## 1. Verified bugs (fix first)

### 1.1 HIGH — Preserved brainstorms land in a folder nothing reads
`commands/plan-multiple.md:81`, `:82`, `:105` move a monolithic change's `brainstorm.md` to **`openspec/brainstorm/`** (singular). Every reader looks in **`openspec/brainstorms/`** (plural): `plan.md:26,31`, `brainstorm-only.md:29,51,52`, `review-plan.md:52`, `skills/ptp/SKILL.md:33,97,145`. The brainstorm-preservation feature from PR #23 (`44ed5b9`) effectively hides the file from `/ptp:plan`.
**Corroboration:** this repo itself contains an empty `openspec/brainstorm/` (singular) directory — the wrong path has already been created at least once.
**Fix:** change the three occurrences to `openspec/brainstorms/`; delete the stray empty folder.

### 1.2 HIGH — The CRLF cache self-heal (PR #24) is a silent no-op
The canonical glob `~/.claude/plugins/cache/ptp/*/workflows/*.js` appears in `skills/ptp-workflow-cache-heal/SKILL.md:3,25,45`, `skills/ptp-branch-guard/SKILL.md:44`, `skills/ptp-full-run/SKILL.md:28,68`. The real installed layout is `~/.claude/plugins/cache/ptp/ptp/<version>/workflows/*.js` (verified locally: `cache/ptp/ptp/0.1.20 … 0.1.33`) — one directory level deeper than the glob reaches. The `[ -f ]` guard makes the miss silent, so the heal loop iterates zero files.
**Fix:** `~/.claude/plugins/cache/ptp/*/*/workflows/*.js` (or pin `ptp/ptp/*/workflows/*.js`) in all four places — ideally stated once in `ptp-workflow-cache-heal` and referenced elsewhere.

### 1.3 HIGH — `/ptp:full-run` ignores a user-configured iteration cap
`agents/ptp-review.md:59`: "Cap is 5 per phase, **not configurable**." This contradicts `skills/ptp-review-loop/SKILL.md:46-68`, `commands/review-full.md:88`, `commands/review-plan-full.md:102` (layered `review.maxIterations`, default 5). Both sides claim to implement the same review-full protocol, so a user with `maxIterations: 8` gets 8 iterations interactively but 5 in the flagship automated path (`/ptp:full`, `/ptp:full-run`). Found independently by two reviewers.
**Fix:** have `agents/ptp-review.md` resolve `review.maxIterations` — or, if the fixed cap is deliberate for the workflow path, document the divergence explicitly in both places.

### 1.4 MEDIUM-HIGH — Branch guard is `master`-literal; `main`-default repos get no write protection
`skills/ptp-branch-guard/SKILL.md:49-50` and the ~18 command restatements trigger only on the literal branch name `master`; on a `main`-default repo, HEAD=`main` takes the "anything other than master → proceed as-is" path and every write-capable step writes directly to the default branch. The deploy trio already handles `master`/`main` (`deploy.md:34`, guard skill `:29`) — the guard itself doesn't.
**Fix:** compare against the repo's detected default branch (or at minimum `master|main`), stated once in `ptp-branch-guard`.

### 1.5 MEDIUM — Wrong-stage redirect in review-brainstorm-full
`commands/review-brainstorm-full.md:52-53` (echoed at `skills/ptp-review-loop/SKILL.md:41`): missing `openspec/changes/<id>/` folder → "run `/ptp:plan` first". Backwards at the brainstorm stage — the folder is created by `/ptp:brainstorm`, which precedes plan.
**Fix:** redirect to `/ptp:brainstorm`.

### 1.6 MEDIUM — `review.md` contradicts its own read-only contract
`commands/review.md:57` instructs "fix inline (edit the code directly)" on user request, while the same command declares itself read-only (`:22-24,55`, no branch guard) and its siblings route all fixing to `/ptp:review-fix` (`codex-review.md:71`, `codex-review-uncommitted.md:71`). An inline fix there would also write with no branch guard run.
**Fix:** align line 57 with the siblings: route to `/ptp:review-fix`.

---

## 2. Systemic: copy-drift across the stage pipelines

### 2.1 The two-phase "-full" orchestration shell exists in ~5 diverging copies
The "Phase 1 Superpowers loop → gate → Phase 2 Codex loop → combined marker" shell is restated in `commands/review-full.md:41-77`, `commands/review-plan-full.md:43-89`, `skills/ptp-review-brainstorm-full/SKILL.md:35-178`, `skills/ptp-review-prd-full/SKILL.md:50-198`, plus a compressed rendering in `agents/ptp-review.md:22-53`. The copies already disagree:

- **deferMarker:** `ptp-review-prd-full` lists `deferMarker = true` in both loop-invocation blocks (`:58,113`); `ptp-review-brainstorm-full` omits it from both invocation blocks (`:38-42`, `:90-93`) while its own marker section (`:151`) asserts both loops run with it; `review-plan-full.md` mentions it only in the marker section (`:83`).
- **Terminal-state vocabulary:** `review-full.md:73` and `review-plan-full.md:75` enumerate 3 combined verdicts (omitting the Phase-1-cap state); the brainstorm/PRD skills carry the 4-state table (`ptp-review-brainstorm-full:114-119`, `ptp-review-prd-full:132-137`) — and `skills/ptp-full/SKILL.md:40` gates on the 4-state vocabulary from review-plan-full.
- **Cap wording:** the §1.3 contradiction above.
- **design.md citations:** present in older copies, dropped in the newest (`ptp-review-prd-full`) — see §3.6.

**Recommendation (the single biggest improvement):** extract a shared `ptp-dual-review-full` orchestration skill parameterized by `kind` — mirroring how `ptp-review-loop` is parameterized — leaving per-stage files to state only their divergences (validate/no-validate, marker filename, next-step commands).

### 2.2 Stage-analog asymmetries that look accidental
- `skills/ptp-brainstorm-full/SKILL.md:50-73` re-transcribes `/ptp:brainstorm` steps 2–7 by number/paraphrase (there is no `ptp-brainstorm` skill), while its self-declared analog `ptp-prd-full` cleanly delegates Phase A to the `ptp-prd` skill (`:53-57`). Extract a `ptp-brainstorm` skill.
- No `skills/ptp-review-plan-full/` or `skills/ptp-review-full/` exists — the plan-stage `-full` orchestrators are fat commands, while the brainstorm/PRD analogs use the thin-command+skill split. `skills/ptp-review-brainstorm-full/SKILL.md:24-25` even claims to mirror "the `review-plan-full.md → ptp-review-plan-full → ptp-review-loop` chain exactly" — a chain whose middle skill **does not exist**.
- No `ptp-full-plan` skill: the full-plan flow is normatively stated twice — `commands/full-plan.md` and again as Phase A of `skills/ptp-full/SKILL.md:34-42`. Drift already present: `full-plan.md:48` names only `PHASE 2 ITERATION CAP REACHED` as blocking while `full-plan.md:32` and `ptp-full:40,75` treat Phase-1 cap as equally blocking.
- Standalone loop coverage is uneven: plan has both superpowers+codex loop commands; PRD has only `/ptp:codex-review-prd-loop` (no `/ptp:review-prd-loop`); brainstorm has no standalone loop at all. Flag as deliberate or fill in.
- `ptp-brainstorm-full`'s Phase B description omits the `reviews/brainstorm.json` marker its delegate writes (`:104-106`), while `ptp-prd-full` names its marker explicitly (`:97-98`).

### 2.3 Inverted dependencies: skills cite command files as protocol sources
- The Codex closed-book protocol lives in `commands/codex-review.md` / `codex-review-plan.md` and is referenced as the definition by `review-full.md:63`, `review-plan-full.md:65`, `codex-review-loop.md:42`, and `ptp-review-loop` — with the closed-book preamble restated near-verbatim across 4 codex-* commands. Extract a `ptp-codex-exec` protocol skill.
- The artifact rubric lives in `commands/review-plan.md:43-57`, referenced by `review-plan-loop.md:40` and `review-plan-full.md:51` as "the review-plan.md rubric inline".
- The effort rubric exists **twice with different wording**: `commands/plan.md:108-127` vs `commands/effort.md:31-62`, despite `plan.md:99` claiming "same rubric, same signals". Additionally `review-plan.md:56` hardcodes the allowlist regex `^(haiku|sonnet|opus)\.(low|medium|high|xhigh)$` and the "line 1 = {model}.{effort}, default opus.high" parse rule is restated in 5 more files. Extract a `ptp-effort` skill.

### 2.4 Thin-command migration is half done
Fat commands with no backing skill (exactly the files >100 lines): `plan.md` (138), `status.md` (122), `codex-review-prd.md` (125), `plan-multiple.md` (112), plus `archive.md`, `review.md`, `review-plan.md`, `review-fix.md`, `effort.md`, `codex-review.md`, `codex-review-plan.md`, `codex-review-uncommitted.md`. Newer commands are thin delegators. Either finish the migration or document which commands are deliberately self-contained.

---

## 3. Stale "single source of truth" enumerations & dead text

1. **Router skill (`skills/ptp/SKILL.md`) omits entire command families** — zero mention of `prd`, `prd-full`, `review-prd*`, `brainstorm-full`, `review-brainstorm*`, `full`, `full-plan`, `full-run`, `effort`, `merge-to-master`, `archive-and-deploy`. A session routed via the entry-point skill cannot discover the PRD stage or the orchestrators. Its selector quick-reference (`:119-129`) also omits `epic:all` (canonical: `ptp-change-selector:40-48`, priority 0).
2. **`ptp-branch-guard` step lists stale** (`SKILL.md:16,20`): write-capable list omits `analyze`, `prd`, `prd-full`, `brainstorm-full`, `review-brainstorm-full`, `review-prd-full`, `codex-review-prd-loop`; read-only list omits `review-brainstorm`, `review-prd`, `codex-review-prd`, `version`, `config`, `update`.
3. **`ptp-codex-mode` enumerations stale** (`SKILL.md:23-30,71-72,93`): consumer list omits `review-brainstorm-full`, `review-prd-full`, `brainstorm-full`, `prd-full`; override list omits `/ptp:codex-review-prd` and `/ptp:codex-review-prd-loop`; mode-skip section names only the two original `-full` reviews.
4. **`ptp-run-at-model` ships its planning scaffolding** (`SKILL.md:26-47,95,149,157-161`): "this slice wires only archive/archive-force/master", slice-id roadmap 0005_01…0007_01, forward references — contradicted by current adoption (`review-loop.md:24-27`, `review-full.md:27-34` already invoke it).
5. **`ptp-version` calls `/ptp:update` "later / slice 02"** (`SKILL.md:3,13-14`) though `commands/update.md` ships and delegates to it.
6. **Unresolvable `design.md §N` citations in shipped runtime docs:** `ptp-review-brainstorm-full/SKILL.md:166,171,175`, `ptp-review-loop/SKILL.md:160`, `review-plan-full.md:89`, `review-fix.md:63,80` — change-folder design docs don't ship with the plugin; a consuming session cannot resolve them. The newest copy (`ptp-review-prd-full`) already dropped them.
7. **Stale namespaces:** `skills/ptp/SKILL.md:140` and `plan.md:131`, `brainstorm.md:61`, `brainstorm-only.md:56` forbid `/openspec:propose` / `/openspec:explore`; the actual entry points are `/opsx:*` and the vendored `ptp:openspec-*` skills.
8. **Selector-resolution rule violated by callers:** `ptp-change-selector:93` mandates passing the *resolved id*, never the raw selector, into inner skills — but `review-full.md:47,61,75-77` and `review-loop.md:36` pass `change-id = $ARGUMENTS`.
9. **`ptp-review-loop:10`** says "the five /ptp:*-loop commands" while its own mapping enumerates six-plus callers.
10. **Legacy-migration prose:** `full-run.md:6` ("former full-run-effort"), `deploy.md:72` / `merge-to-master.md:73` ("old soft model/effort prompt") — dead text to new users.
11. **`/ptp:full` missing from `ptp-change-selector` §5 roles** (`:122-146` covers full-plan and brainstorm-only but is silent on `full`).

---

## 4. Robustness & contract gaps

- **Gates check file presence, not content:** an empty `brainstorm.md`/`prd.md` from a failed Phase A passes the brainstorm-gate/prd-gate. Gate on non-empty.
- **`ptp-full` has no zero-slices clause:** behavior unspecified when `plan-multiple` fails or captures zero ids (`skills/ptp-full/SKILL.md:38`). Add "zero slices captured → STOP".
- **`PHASE1_CAP` overloaded:** `agents/ptp-review.md:18-19` + `workflows/ptp-full-run.js:37` return `required`+codex-missing as `terminalState: "PHASE1_CAP"`, which elsewhere means "iterated to cap". Add a distinct state or a mandated `notes` convention.
- **Four terminal-state vocabularies** (loop `DONE`/`ITERATION CAP REACHED`; -full `BOTH PHASES DONE`/…; workflow `BOTH_PHASES_DONE`/`PHASE1_CAP`/`PHASE2_CAP`; marker `converged`/`cap-reached`) are each internally mapped but the crosswalk is scattered — add one table in `ptp-review-loop`.
- **`ptp-archive-and-deploy` uncommitted-state ownership:** Phase A's archive moves ride as uncommitted working-tree changes into deploy's `git add -A`; if deploy STOPs (approval gate, fix-cap), archived-but-uncommitted state lingers with no stated owner (`skills/ptp-archive-and-deploy/SKILL.md:3` vs `ptp-deploy:123-125`). One sentence fixes it.
- **`ptp-full:73`** claims the run workflow's agents "re-run the guard as a no-op"; the agents contain no guard step (they simply never touch git). Reword.

---

## 5. Frontmatter & hygiene

- **No command uses `disable-model-invocation: true`** — `deploy`, `merge-to-master`, `archive-force`, `archive-and-deploy`, `update`, and `review-fix` all say "runs only on explicit user invocation" in prose but remain auto-invocable via the SlashCommand tool. Adding the field makes the contract mechanical.
- **`allowed-tools` absent everywhere** — read-only commands (`status`, `version`, `review`, `review-plan`, `review-prd`, `review-brainstorm`) could declare read-only tool sets as defense-in-depth for their "edits nothing" claims.
- **5 skill descriptions are strictly-invalid YAML** (unquoted `": "` inside the plain scalar; PyYAML rejects, Claude Code is currently forgiving): `ptp-master/SKILL.md:3`, `ptp-review-brainstorm:3`, `ptp-review-brainstorm-full:3`, `ptp-review-prd:3`, `ptp-review-prd-full:3`. Quote them.
- **EOL renormalization never ran:** 34 files are `i/lf w/crlf` per `git ls-files --eol` despite the PR #24 `.gitattributes`. One-time `git add --renormalize .`.
- **argument-hint drift:** `plan.md:3` / `plan-multiple.md:3` still say "kebab-case id" (stale vs the mandated `XXXX_NN_` format); `archive.md:3` shows `<change-selector>` as required though the body supports empty; `epic:all` is hinted in 7 commands but accepted-unhinted in others.
- **Library-skill descriptions aren't trigger-phrased** (`ptp-change-selector`, `ptp-branch-guard`, `ptp-review-loop`, `ptp-run-at-model`, `ptp-workflow-cache-heal`) — defensible for referenced-by-name protocol skills, but inconsistent with `ptp-config`/`ptp-master`.
- The three "which reviewer am I" comparison tables (`review-plan.md:10-13`, `review-brainstorm.md:16-19`, `review-prd.md:18`) use different column sets — normalize.

---

## 6. Vendored openspec-* skills

- **Different CLI surface than the ptp-* skills:** vendored skills use `openspec new change`, `openspec status --change --json`, `openspec instructions`, `.openspec.yaml`, manual `mv` archive (`openspec-propose:38,40,46,59`, `openspec-apply-change:29,38`, `openspec-archive-change:31,75-83,111`); ptp-* skills use `openspec validate <id> --strict`, `openspec archive`, `openspec list`. Two divergent models in one plugin; if the installed CLI lacks the experimental subcommands, the vendored skills dead-end.
- **`openspec-propose` mints plain kebab ids** (`:34`) that `ptp-change-selector:18-34` treats as legacy-only — a user invoking `ptp:openspec-propose` creates changes the selector semi-orphans. Fence or document.
- **Dangling references:** `openspec-apply-change:48` → `openspec-continue-change`; `openspec-archive-change:66,113` → `openspec-sync-specs`. Neither ships.

---

## 7. Non-findings (checked, clean)

- **Blank command descriptions seen in-session are harness-side, not repo-side.** All 42 command files verified byte-level clean (keys uniform, no BOM, no multiline scalars, no colon-space); descriptions exist verbatim in every cached version back to 0.1.20; length/EOL don't correlate; the same file surfaces with and without its description in one session depending on namespace. Nothing to fix in the files. (Optional insurance: shorten the five 330–409-char descriptions — `review-prd-full`, `prd-full`, `archive-and-deploy`, `deploy`, `brainstorm-full`.)
- All "delegates to X skill" references resolve to existing directories; workflows/agents exist; spot-checked contract pairs (review-full ↔ ptp-review-loop, deploy ↔ ptp-deploy, prd ↔ ptp-prd) match.
- Model naming is consistently short-form (`opus`/`sonnet`/`haiku`); no full-model-id leakage.
- `workflows/ptp-branch-prep.js` matches `ptp-branch-guard` exactly (return schema, haiku model, stash `-u`, pull-failure-continues, never commits). `workflows/ptp-full-run.js` matches `ptp-full-run`/`ptp-run-at-model` (effort directive table byte-equivalent, review pinned opus, halt gates).
- Config keys `codex.mode` / `review.maxIterations` consistently named across all 150+ occurrences; resolver semantics match the `ptp-config` writer registry.
- Safety claims internally consistent; archive/deploy family cross-references are clear.

---

## 8. Recommended action plan

**Now (small, localized fixes):**
1. §1.1 brainstorms path (3 lines + delete stray dir)
2. §1.2 cache-heal glob depth (4 files)
3. §1.3 iteration-cap contradiction (`agents/ptp-review.md`)
4. §1.4 master|main branch guard (guard skill + boilerplate sentence)
5. §1.5 + §1.6 wrong-stage redirect and review.md:57
6. §5 quote the 5 YAML descriptions; `git add --renormalize .`

**Next (one structural change, via /ptp:plan):**
7. Extract `ptp-dual-review-full` (kind-parameterized two-phase shell) — resolves §2.1 and most of §2.2 in one refactor; fold in the deferMarker/terminal-state divergences.

**Then (incremental hygiene):**
8. Refresh the stale enumerations (§3: router flow, branch-guard lists, codex-mode lists, run-at-model scaffolding).
9. Extract `ptp-codex-exec`, `ptp-effort`, `ptp-brainstorm` skills (§2.3, §2.2); continue the thin-command migration (§2.4).
10. Frontmatter hardening: `disable-model-invocation` on destructive commands, `allowed-tools` on read-only ones (§5).
11. Decide the vendored openspec-* skills' fate (§6).
