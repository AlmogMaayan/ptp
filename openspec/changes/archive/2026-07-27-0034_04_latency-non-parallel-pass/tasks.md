# Tasks — 0034_04_latency-non-parallel-pass

Sequential. Each task is independently verifiable. This slice adds **no** config key, changes **no**
gate, and alters **no** command's decisions — if a task appears to require any of those, stop and
re-read the scope.

## 1. Lever 1 — batch independent tool calls

- [x] 1.1 In `skills/ptp-run-at-model/SKILL.md` step 5's `main == claude` branch, add mandated prompt
      part **(e)**: issue independent tool calls in one message — when several reads, greps, or other
      calls do not depend on one another's results, batch them rather than serializing them.
      **Verify:** the part appears in the same lettered list as (a)-(d).
- [x] 1.2 Confirm the wording is scoped to **independent** calls and is not phrasable as "batch
      everything", and that it concerns tool-call shape only — never "do less work" or "read fewer
      files". **Verify:** read the sentence back against both constraints.
- [x] 1.3 Confirm no command file duplicates the instruction. **Verify:** grep `commands/` for
      batching language; there should be no hits.

## 2. Lever 2 — context pass-down

- [x] 2.1 Add mandated prompt part **(f)** to the same list — which is the `main == claude` branch of
      step 5, so this and every task in section 2 is scoped to that direction: optional, caller-supplied,
      already-derived context (notably `npx -y openspec list` and `npx -y openspec list --specs`
      output) inlined verbatim, with an instruction to use the snapshot rather than re-running the
      command. **Verify:** the part is explicitly marked optional.
- [x] 2.2 State the staleness rule with exactly its two triggers: (1) the subagent has itself created,
      moved, or deleted anything under `openspec/changes/` during this run; (2) it needs information
      the snapshot does not carry. **Verify:** both triggers are present and no TTL, timestamp, or
      fingerprint check is introduced.
- [x] 2.2a State the **supplier-side** half of the contract: a caller must not hand down a capture its
      own flow already invalidated, because the consumer triggers are self-scoped and cannot see a
      sibling run's writes. The caller re-captures, or supplies nothing.
      **Verify:** the text names the sibling-run case explicitly and does not rely on trigger 1 for it.
- [x] 2.3 State that a supplied-but-empty snapshot is a value distinct from an absent one, so a
      zero-change listing is honored rather than treated as missing. **Verify:** the distinction is
      explicit in the prompt-construction text.
- [x] 2.4 State that `ptp-run-at-model` never runs `openspec list` itself — pass-down is opt-in per
      caller — and that a caller supplying nothing gets a prompt unchanged **as regards part (f)**,
      which is not a claim of byte-identity: part (e) is added regardless.
      **Verify:** the skill contains no instruction for itself to query the repository, and the
      "unchanged" wording cannot be read as contradicting part (e)'s universality.
- [x] 2.5 Wire the **passing-down** side in `commands/plan-multiple.md`, for the `main=claude`
      direction only (the `main=codex` shell-out has no part (f) and takes no pass-down) — the only caller whose
      **outer** session runs the listings (step-1 gather-and-gate). Hand the beat-1 capture into the
      decompose run; then, **on the split path only** — where that run deletes the monolithic change
      folder — **re-capture once** in the outer session before supplying the per-slice planning runs
      (or supply them nothing). On the fall-back-to-a-single-`/ptp:plan` path nothing is deleted and
      no per-slice run is started, so no second capture is taken.
      **Verify:** no per-slice planning run receives a pre-deletion capture; the split path performs
      **two captures** and the fallback path exactly **one**, where a capture is the pair
      (`openspec list`, `openspec list --specs`) — so at most four command invocations for the whole
      flow regardless of slice count, rather than a capture per planning run.
- [x] 2.6 Wire the **consuming** side in `commands/plan.md` and `commands/brainstorm.md`. These run
      the listings *inside* their spawned main run, not in their outer session, so they hand nothing
      down: where their work currently re-runs the listings, instruct it to use an inlined snapshot
      when one was supplied and to run them when one was not. Preserve each command's existing
      posture — `brainstorm.md` step 2 loads unconditionally, `plan.md`'s brainstorming only **MAY**
      load — so the snapshot substitutes for a listing the run would have executed and never converts
      that `MAY` into a `SHALL`. Record that `/ptp:brainstorm` has **no supplier today** — a
      `/ptp:plan-multiple` member is a `/ptp:plan` run — so its wiring is uniform-contract groundwork,
      not a realized saving.
      **Verify:** both files describe the snapshot-first, run-as-fallback order; `commands/plan.md`
      still reads as discretionary; no artifact claims `/ptp:brainstorm` runs as a
      `/ptp:plan-multiple` member; the wiring is scoped to `main=claude`; and **neither** gains
      an outer-session `openspec list` call — adding one would introduce the `npx` cold start this
      slice removes and would charge it to every standalone invocation.
- [x] 2.7 Confirm the role split is stated consistently wherever it appears: `plan-multiple` passes
      down; `plan` and `brainstorm` consume; a standalone `/ptp:plan` or `/ptp:brainstorm` is
      unchanged. **Verify:** no artifact or command file describes `plan` or `brainstorm` as passing
      context down.

## 3. Lever 3 — target-selection rule and audit

- [x] 3.1 Add a short **"Choosing a target"** subsection to `skills/ptp-run-at-model/SKILL.md` near
      its target resolution: cheapest model that suffices for the work, not for the command's
      importance; the mechanical test (fully specified, no design judgment, single verifiable correct
      outcome); the `ptp-branch-prep`-at-`haiku` precedent cited to `skills/ptp-branch-guard/SKILL.md`.
      **Verify:** the subsection sits beside target resolution, not in the token sections.
- [x] 3.2 Add the prohibition: never downgrade a step that carries judgment — planning, decomposition,
      review, or any step whose output another step trusts without re-checking. **Verify:** the
      prohibition names those categories explicitly.
- [x] 3.3 **Audit the spawn sites.** Enumerate every site that names a target (commands and skills),
      assess each against the mechanical test, and record the assessment. Expected findings:
      `ptp-branch-prep` already `haiku` and pinned; `ptp-workflow-cache-heal` is a Bash step with no
      model; `plan-multiple`'s cross-reference verification runs in the outer session with no model.
      **Verify:** the enumeration is complete and each site has a recorded verdict.
- [x] 3.4 Change only the sites the audit shows qualify. **Verify:** if none qualifies, record the nil
      result and change nothing — do not manufacture a downgrade.

## 4. Documentation

- [x] 4.1 Add a README version-history entry citing `(0034_04)` and bump
      `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` together.
      **Verify:** both JSON files carry the same new version.
- [x] 4.2 Confirm the README `## Configuration` section is **unchanged** — this slice adds no key.
      **Verify:** a diff shows no configuration edits.

## 5. Verification

- [x] 5.1 Run `npx -y openspec validate 0034_04_latency-non-parallel-pass --strict`. **Verify:** exits
      clean.
- [x] 5.2 **Reach check.** Confirm parts (e) and (f) live only in `skills/ptp-run-at-model/SKILL.md`'s
      prompt-construction list, so every wrapped command inherits them without per-command
      duplication.
- [x] 5.3 **No-behavior-change proof.** Confirm no gate, safety condition, config key, or command
      decision was altered: grep the diff for `parallel.`, gate vocabulary, and any `config.json`
      path. **Verify:** no hits outside documentation prose.
- [x] 5.4 **Staleness-rule walkthrough.** Trace `/ptp:plan-multiple`: outer captures the listings,
      supplies them to the decompose run, beat 2 deletes the monolith, the outer session re-captures,
      and only the fresh capture reaches the per-slice planning runs.
      **Verify:** no per-slice run can observe the deleted monolith, and the trace does **not** depend
      on a beat-3 member's self-scoped trigger 1 firing — it never would.
- [x] 5.5 **Standalone-unchanged proof.** Invoke-trace `/ptp:plan` and `/ptp:brainstorm` with no
      snapshot supplied. **Verify:** `/ptp:brainstorm` still runs both listings unconditionally in its
      main run; `/ptp:plan` is still merely permitted to load that context and is not obliged to;
      neither outer session runs a listing; and both prompts are identical to today's **except** for
      the universally mandated part (e) batching sentence, which is not part of this lever.
- [x] 5.6 **Untouched-files proof.** Verify `skills/ptp-parallel-fanout/SKILL.md`,
      `skills/ptp-branch-guard/SKILL.md`, `workflows/ptp-full-apply.js`, and `commands/apply.md` are
      unmodified.
- [x] 5.7 **Success-criteria walk.** Re-read `proposal.md > Success criteria` and confirm each bullet
      is demonstrably satisfied, citing the task that establishes it.
