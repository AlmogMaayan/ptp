# Brainstorm — 0012_01_review-brainstorm-full

> Superpowers brainstorm for the change `0012_01_review-brainstorm-full`. Produced
> **non-interactively** (no clarifying questions); autonomous choices are captured in
> **Assumptions** below. Co-located with the change folder — not a full OpenSpec artifact set; it is
> the source `/ptp:plan` transcribes.

## What we're building

A new ptp **command** `/ptp:review-brainstorm-full` **and** a backing **skill**
`skills/ptp-review-brainstorm-full/SKILL.md` (the request named the target twice — treated as one
command + one skill), plus the plugin version bump `0.1.22 → 0.1.23` in both manifests.

`/ptp:review-brainstorm-full` is the **dual-reviewer (Superpowers + Codex) variant** of the
just-shipped `/ptp:review-brainstorm`, exactly parallel to how `/ptp:review-plan-full` is the
dual-reviewer variant of `/ptp:review-plan` and `/ptp:review-full` of `/ptp:review`. It reviews a
change's **`brainstorm.md`** — the same target as `/ptp:review-brainstorm`.

## Context (grounded in the repo)

Read first, and used as the design substrate:

- `commands/review-brainstorm.md` + `skills/ptp-review-brainstorm/SKILL.md` — the just-shipped
  single-reviewer brainstorm gate. It is **deliberately report-only**: it locates the brainstorm
  (change-scoped `openspec/changes/<id>/brainstorm.md` preferred; deterministic general
  `openspec/brainstorms/*-brainstorm.md` fallback), applies a brainstorm-specific rubric, classifies
  Critical/High/Medium/Low, assigns **PASS/WARN/FAIL**, runs **no `openspec validate`** (a brainstorm
  precedes any proposal/spec — stated explicitly so a maintainer does not "restore" a validate call),
  and on WARN/FAIL recommends **re-running `/ptp:brainstorm`** — it never hand-edits the brainstorm.
- `commands/review-plan-full.md` + `commands/review-full.md` — the structural template for a `-full`
  orchestrator: a **two-phase** flow (Phase 1 Superpowers loop → gate on Phase 1 `DONE` → Phase 2
  Codex loop), **mode-gated per `ptp-codex-mode`**, the **whole** orchestration run via
  `ptp-run-at-model` at **`opus.high`** in one foreground subagent, with terminal states
  `BOTH PHASES DONE` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` / `ITERATION CAP REACHED` /
  `PHASE 2 ITERATION CAP REACHED`. **But both of these are inline-fixing convergence loops.**
- `skills/ptp-review-loop/SKILL.md` — the shared loop protocol (`kind ∈ {code, artifact}`,
  `reviewer ∈ {superpowers, codex}`). It iterates review → confirm → **fix inline** → verify until
  zero confirmed findings or the iteration cap. **It has no `brainstorm` kind, and its whole
  premise is inline fixing** — step (g) edits the artifact/code, step (h) verifies.
- `commands/codex-review-plan.md` — the Codex **closed-book** artifact-review protocol: the *caller*
  reads all the text, the caller (optionally) runs validate, the caller inlines everything into one
  self-contained prompt piped to `codex exec -s read-only` over **stdin**; **Codex runs no
  commands**. This is directly reusable for reviewing a brainstorm (a brainstorm is just more text to
  inline) — minus the validate step, which the brainstorm gate omits.
- `commands/config.md` + `skills/ptp-config/SKILL.md` — the thin-command ↔ dedicated-skill split.
  The user wants BOTH a command and a skill, so: a **thin command** front door delegating to
  `skills/ptp-review-brainstorm-full/SKILL.md`, which holds the dual-reviewer brainstorm-review
  contract.
- `skills/ptp-codex-mode/SKILL.md` — the single source of truth for resolving `codex.mode` and the
  three-mode decision contract (`required`+missing → STOP; `auto`+missing or `off` → skip + report
  the non-silent `Codex phase skipped (mode=…)` line; the green-class `PHASE 1 DONE — CODEX SKIPPED
  (mode=…)` terminal state).
- `README.md` — the review family is registered in several places: **Step 1** (`/ptp:review-brainstorm`
  entry), **Step 4** prose (the review-family blurb that counts "**the six read-only reviewers**, the
  four `-loop` commands, **the two `-full` orchestrators**"), the **Quick-reference card**, and the
  **Skills table**.
- `.claude-plugin/plugin.json` + `.claude-plugin/marketplace.json` — both currently `0.1.22`.
- `openspec/specs/review-brainstorm/spec.md` — the capability the archive just synced (two
  requirements: the command, and the shared skill). The closest archived template is
  `2026-06-21-0011_01_review-brainstorm-command/`.

## The central tension

`-full` in this repo means **"run both reviewers as convergence loops that FIX inline"**
(`review-full`, `review-plan-full`). But brainstorm review is **report-only by deliberate design** —
it never hand-edits the brainstorm; on a non-pass it tells the user to **re-run `/ptp:brainstorm`**.
A loop that mechanically counts "open confirmed findings" to converge to zero **presupposes inline
fixing**: it edits, re-reviews, and the count drops. A report-only dual review has nothing to drive
the count to zero, so "loop to convergence" is structurally meaningless for it.

So the design must pick a posture and stay **internally consistent with the already-shipped
`/ptp:review-brainstorm`** (do not silently change its report-only contract — that would be a
separate change) while reusing the `-full` family's vocabulary **where it actually applies**.

---

## Options considered

### Option A — Report-only dual-reviewer (two sequential review passes + combined verdict) — RECOMMENDED

Mirror the `-full` *structure* (two phases, Phase-1-gates-Phase-2, mode-gated Codex, whole thing via
`ptp-run-at-model` at `opus.high`) but **drop the fix loop entirely**. Each phase runs the
brainstorm rubric **once** and emits a per-reviewer verdict; nobody edits the brainstorm.

- **Phase 1 — Superpowers brainstorm review.** Run the `ptp-review-brainstorm` skill's rubric over
  the resolved scope (locate → rubric → classify → **PASS/WARN/FAIL**). Report-only.
- **Gate.** Phase 1 must produce a **usable verdict** (the brainstorm was located/reviewed, not an
  internal error). A located-but-thin brainstorm that yields WARN/FAIL is *still a usable verdict* —
  it does **not** block Phase 2 (Codex is an independent second opinion on the same brainstorm; we
  want both verdicts even when Superpowers says WARN). The gate only stops Phase 2 on an actual
  inability to review (which in practice does not arise for a located brainstorm).
- **Phase 2 — Codex brainstorm review.** Mode-gated per `ptp-codex-mode`. Closed-book: the caller
  reads the brainstorm (+ existing specs/changes for context), inlines it into one self-contained
  prompt with the **brainstorm rubric** as the audit instructions, pipes to `codex exec -s read-only`
  over stdin; Codex emits its own `VERDICT: PASS|WARN|FAIL`. **No `openspec validate`** in the prompt
  (deliberate — brainstorm precedes any spec; stated explicitly so a maintainer does not add it).
- **Combined verdict.** Fold the two per-reviewer verdicts into one terminal state:
  - `BOTH REVIEWERS PASS` — both PASS (green).
  - `PHASE 1 DONE — CODEX SKIPPED (mode=…)` — Superpowers produced a verdict, Codex skipped by mode
    (green-class success, reusing the exact `-full` mode-skip terminal vocabulary + the non-silent
    `Codex phase skipped (mode=…)` summary line).
  - `REVIEW FINDINGS — REVISE BRAINSTORM` — at least one reviewer returned WARN/FAIL. Recommend
    **`/ptp:brainstorm <id>`** to revise, then re-run `/ptp:review-brainstorm-full <id>`. (One label
    covers both WARN and FAIL because the remedy is identical — regenerate via `/ptp:brainstorm` —
    and brainstorm review, being advisory and report-only, draws no apply/archive gate off the
    distinction. The per-reviewer PASS/WARN/FAIL detail is still reported under it.)

  *Trade-offs.* What it changes: adds one command + one skill; reuses the `ptp-review-brainstorm`
  rubric verbatim and the `codex-review-plan` closed-book mechanics minus validate; **no change** to
  `ptp-review-loop`, `ptp-review-brainstorm`, or any existing command. Risk/blast-radius: **lowest** —
  purely additive, read-only, no fix path to get wrong, no risk of silently mutating a brainstorm.
  Effort: low-moderate (one skill authored carefully, one thin command, README in 4 places, version
  bump, spec delta). Reversibility: trivially reversible (delete two files, revert README + manifests
  + spec delta). Interaction-with-existing-specs: extends the `review-brainstorm` capability with a
  new requirement for the `-full` command (sibling-to-sibling, like the existing two requirements);
  it does **not** touch the existing `review-brainstorm` command/skill requirements, so the shipped
  report-only contract is preserved.

### Option B — Inline-fix dual-reviewer loop (force brainstorm review into the `-full` loop mold) — REJECTED

Add a `brainstorm` kind to `ptp-review-loop` and make `/ptp:review-brainstorm-full` an inline-fixing
convergence loop exactly like `review-plan-full`: review → confirm → **hand-edit the brainstorm** →
re-review → repeat until zero findings or the cap, twice (Superpowers then Codex).

- *Trade-offs.* What it changes: a new `kind=brainstorm` branch in `ptp-review-loop` (its step (g)
  fix pass and step (h) verify both need brainstorm-specific behavior), plus the command/skill.
  Risk/blast-radius: **high** — it **directly contradicts the shipped `/ptp:review-brainstorm`
  contract** ("never hand-edit the brainstorm; revise via `/ptp:brainstorm`"). Shipping a sibling
  `-full` that *does* hand-edit the brainstorm makes the two commands philosophically inconsistent,
  and the orchestrator brief explicitly says: if `/ptp:review-brainstorm`'s report-only contract
  needs changing, that is a **separate** change — keep this one additive and consistent. Effort:
  higher (touches the shared loop skill — blast radius into the other three `-loop` commands' shared
  protocol). Reversibility: harder (a shared-skill change is entangled). Interaction-with-existing-specs:
  would force a MODIFIED requirement on the shipped report-only contract — exactly what we must not do
  here. **Rejected:** it breaks the cross-command consistency invariant and over-reaches the request.

### Option C — Thin alias: `/ptp:review-brainstorm-full` just calls `/ptp:review-brainstorm` then `/ptp:codex-review-plan`-style Codex on the brainstorm, with no dedicated skill — REJECTED

Make the `-full` command a thin shim that sequentially triggers the existing single-reviewer
brainstorm command and a Codex pass, with **no** dedicated `ptp-review-brainstorm-full` skill.

- *Trade-offs.* What it changes: minimal new files (just the command). Risk/blast-radius: moderate —
  but it **violates two repo invariants**: (1) the user explicitly asked for BOTH a command and a
  skill, and (2) ptp commands **do not trigger other ptp commands** (the shipped
  `/ptp:review-brainstorm` hard rule: "trigger no other ptp command"; the `-full` orchestrators
  *invoke shared skills*, they don't chain commands). Effort: low. Reversibility: easy.
  Interaction-with-existing-specs: thin, but there'd be no skill to own the dual-reviewer contract,
  breaking the thin-command ↔ dedicated-skill convention every sibling pair follows. **Rejected:**
  no dedicated skill (against the request and the house convention) and command-chaining (against the
  family's structure).

---

## Recommendation

**Option A — report-only dual-reviewer.** It is the only option that (1) honors the request (one
command + one dedicated skill + version bump), (2) preserves the shipped `/ptp:review-brainstorm`
report-only contract instead of silently rewriting it, (3) reuses the `-full` family's structure
(two phases, Phase-1-gates-Phase-2, `ptp-codex-mode` gating, `ptp-run-at-model` at `opus.high`, the
mode-skip terminal vocabulary) and the `codex-review-plan` closed-book mechanics, and (4) keeps the
change purely additive and read-only — the lowest-risk shape. The only thing it deliberately drops
from the `-full` template is the inline-fix loop, because brainstorm review does not hand-edit; that
omission is **stated explicitly** in the skill (paralleling how `/ptp:review-brainstorm` explicitly
states the no-`openspec validate` omission) so a maintainer does not "restore" a fix loop that would
contradict the sibling command.

## Resolved design (the shape `/ptp:plan` transcribes)

**`commands/review-brainstorm-full.md` (new, thin).** Frontmatter `description` (dual-reviewer
report-only brainstorm review; Superpowers then Codex per `codex.mode`; no inline fixing, no
`openspec validate`) + `argument-hint` (change selector). Body: a short read-only / no-branch-guard
statement; the outer abort-preconditions run in the outer session — selector disambiguation that must
STOP and ask, and the `codex.mode` resolution per `ptp-codex-mode` **including the `required`+missing
STOP**; then it invokes `ptp-run-at-model` at `opus.high` with the work being "run the
`ptp-review-brainstorm-full` skill over the resolved scope," passing the already-resolved
`codex.mode` decision. `## Hard rules`: read-only (no edits/git/branch-guard/validate), triggers no
other ptp command, runs Codex only via `codex exec -s read-only` over stdin (never `--full-auto` /
writable / bypassed sandbox), Codex runs no commands.

**`skills/ptp-review-brainstorm-full/SKILL.md` (new, the substance).** Owns the dual-reviewer
brainstorm-review contract:
- **Phase 1 — Superpowers brainstorm review.** Defer the locate-the-brainstorm rule, the rubric, the
  Critical/High/Medium/Low classification, and the PASS/WARN/FAIL verdict to the existing
  `ptp-review-brainstorm` skill (compose, don't re-author). Report-only.
- **Phase-1-gates-Phase-2 gate.** Phase 1 must yield a usable verdict; a located brainstorm always
  does, so Phase 2 proceeds (a thin brainstorm's WARN/FAIL does not block the second opinion).
- **Phase 2 — Codex brainstorm review.** Mode-gated per `ptp-codex-mode`. Closed-book per
  `codex-review-plan.md` mechanics, retargeted: caller inlines the brainstorm (+ context) and the
  brainstorm rubric as audit instructions into one stdin prompt; **no `openspec validate`** (stated
  explicitly as the deliberate difference). Codex emits `VERDICT: PASS|WARN|FAIL`.
- **Combined verdict + report.** Per-reviewer verdicts → combined terminal state (`BOTH REVIEWERS
  PASS` / `PHASE 1 DONE — CODEX SKIPPED (mode=…)` / `REVIEW FINDINGS — REVISE BRAINSTORM`), the
  non-silent `Codex phase skipped (mode=…)` line on a skip, next-step recommendation
  (`/ptp:plan <id>` on both-pass; `/ptp:brainstorm <id>` to revise then re-run on findings). Never
  hand-edits the brainstorm. Single-change report = per-reviewer findings + combined verdict +
  next step; multi-change/empty-arg = summary table then per-non-PASS detail (mirroring
  `ptp-review-brainstorm`).
- **Hard rules:** read-only; no `openspec validate`; no inline fixing; no other ptp command
  triggered; Codex read-only over stdin only.

**`README.md` (4 places).**
1. **Step 1 — Brainstorm:** add a `/ptp:review-brainstorm-full` entry next to `/ptp:review-brainstorm`
   (the dual-reviewer report-only variant).
2. **Step 4 — Review family blurb:** the count sentence currently reads "the six read-only reviewers,
   the four `-loop` commands, **the two `-full` orchestrators**." `/ptp:review-brainstorm-full` is a
   **read-only** `-full` orchestrator (it never fixes), so it is a **third** `-full` orchestrator and
   is **also** read-only. Update consistently: "the two `-full` orchestrators" → "the three `-full`
   orchestrators," and — because this new `-full` is itself read-only, unlike the existing two which
   write — adjust the read-only-reviewer framing so it remains accurate (the existing two `-full`
   orchestrators are write-capable code/artifact loops; the new brainstorm `-full` is read-only).
   See **Assumptions** for the exact wording posture; `/ptp:plan` will pin the precise edit against
   the live sentence.
3. **Quick-reference card:** add a `/ptp:review-brainstorm-full <sel>` line near
   `/ptp:review-brainstorm`.
4. **Skills table:** add a `ptp-review-brainstorm-full` row.

**Manifests.** `0.1.22 → 0.1.23` in `.claude-plugin/plugin.json` (`.version`) and
`.claude-plugin/marketplace.json` (`.plugins[0].version`), in lockstep.

**Spec delta.** Extend the existing **`review-brainstorm`** capability
(`specs/review-brainstorm/spec.md`) with **ADDED** requirements for the `-full` command and its
backing skill — mirroring how the repo specs sibling command/skill pairs in one capability (the
shipped capability already holds two requirements: the command and the shared skill). This keeps the
brainstorm-review family in one capability and avoids a near-duplicate `review-brainstorm-full`
capability. The delta is **ADDED only** — it does not MODIFY the shipped report-only requirements, so
the existing contract is preserved verbatim.

## Assumptions (autonomous, documented)

1. **Report-only posture (Option A).** Resolved the central tension in favor of report-only to stay
   consistent with the shipped `/ptp:review-brainstorm`. Changing that contract is explicitly a
   separate change.
2. **Combined terminal vocabulary.** Reuse `PHASE 1 DONE — CODEX SKIPPED (mode=…)` verbatim (it is
   accurate for a report-only flow too). Introduce `BOTH REVIEWERS PASS` (not `BOTH PHASES DONE`,
   which in the existing family connotes *both fix-loops converged* — wrong for a non-looping flow)
   and `REVIEW FINDINGS — REVISE BRAINSTORM` for any non-pass. Per-reviewer PASS/WARN/FAIL detail is
   always reported under the combined state.
3. **No iteration cap / no `review.maxIterations`.** A report-only flow does not loop, so there is no
   cap and no `ITERATION CAP REACHED` / `PHASE 2 ITERATION CAP REACHED` state — stated explicitly so a
   maintainer does not wire one in. (This is the principled divergence from the inline-fix `-full`
   siblings.)
4. **Compose, don't re-author the rubric.** Phase 1 defers the locate/rubric/classify/verdict to the
   existing `ptp-review-brainstorm` skill; the new skill only adds the second (Codex) reviewer and
   the combined verdict. Avoids rubric duplication/drift.
5. **Spec lives in the existing `review-brainstorm` capability** (ADDED requirements), not a new
   `review-brainstorm-full` capability — matches how the repo keeps a command+skill family in one
   capability and is additive.
6. **README read-only-count nuance.** The new `-full` is read-only; `/ptp:plan` pins the exact
   sentence edit so both "the three `-full` orchestrators" and the read-only framing stay accurate
   against the live wording (the existing two `-full` orchestrators write; this one does not).
7. **Codex on the brainstorm is closed-book, no validate.** Reuse `codex-review-plan` mechanics
   (caller inlines text, stdin, `-s read-only`, Codex runs nothing) minus the `openspec validate`
   step, consistent with the brainstorm gate's deliberate no-validate omission.
8. **Effort `opus.high`.** Matches the sibling `0011_01` brainstorm-gate slice and the `-full`
   orchestrators' own `opus.high` posture; the load-bearing work is authoring a consistent
   dual-reviewer contract that composes the existing rubric without contradicting the shipped
   report-only command.
