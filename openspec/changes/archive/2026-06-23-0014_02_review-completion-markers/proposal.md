# Proposal — durable per-kind review-convergence markers

> Slice 2 of 2 in epic `0014`. DEPENDS ON sibling slice `0014_01_status-step-table`, which established
> the two review columns (brainstorm review, plan review) this slice fills with a durable marker. Shipping
> order: `0014_01` then `0014_02`. `0014_01` ships first and alone by tolerating these markers' absence;
> this slice makes those columns authoritative.

## Why

`/ptp:status`'s brainstorm-review and plan-review columns (added by `0014_01`) can only ever show "inferred / not-tracked" because the review loops leave no durable record on disk. This slice has the write-capable review loops stamp a small durable marker at their terminal states so those two columns become authoritative.

## What Changes

- Have the shared `ptp-review-loop` skill write a small durable marker file, one per review kind, at its two terminal states — `DONE` (converged) and `ITERATION CAP REACHED` (cap-reached) — recording terminal state, the reviewer(s) that ran (superpowers / codex / both), iteration count, and a timestamp.
- Place the markers under `openspec/changes/<id>/reviews/` (e.g. `reviews/brainstorm.json`, `reviews/plan.json`) — a subfolder sibling to `specs/` so it is not mistaken for an OpenSpec artifact and does not break `openspec validate --strict` or archive.
- Wire the marker write into the write-capable review families that already run the branch guard and edit the change folder: the `-full` commands (`/ptp:review-brainstorm-full`, `/ptp:review-plan-full`), the `-loop` commands (`/ptp:review-loop`, `/ptp:review-plan-loop`, `/ptp:codex-review-loop`, `/ptp:codex-review-plan-loop`), and `/ptp:review-fix`.
- Keep the two read-only audit-only commands (`/ptp:review-brainstorm`, `/ptp:review-plan`) editing nothing — a read-only PASS does NOT stamp a marker (documented limitation; the inferred value still covers it).
- Update `/ptp:status` to PREFER the marker for the brainstorm-review and plan-review columns, FALLING BACK to `0014_01`'s inferred / not-tracked value when the marker is absent — preserving `0014_01`'s tolerant, non-erroring contract verbatim.

## Context

The shared review loop lives in `skills/ptp-review-loop/SKILL.md`. It iterates review→confirm→fix→verify and ends at exactly two terminal states: `DONE` (zero confirmed findings — converged) and `ITERATION CAP REACHED` (the resolved cap was hit with findings still open). It takes a `kind` in `{code, artifact, brainstorm}` and a `reviewer` in `{superpowers, codex}`, processing exactly one resolved change id per invocation. Those two terminal states are the loop's natural stamping points. There are three marker write paths that all share one schema and one atomic write protocol (see design.md §1–§4a): (1) a standalone `-loop` run writes its single-reviewer marker directly at its terminal state in the shared skill; (2) a `-full` orchestrator drives its phase loops with `deferMarker = true` and performs exactly one combined write after the run resolves; (3) `/ptp:review-fix` writes its marker independently on completion (it does not drive the loop). The shared skill defines the schema/location/protocol that all three reuse.

The write-capable review commands already run the `ptp-branch-guard` preamble and edit the change folder: `commands/review-brainstorm-full.md`, `commands/review-plan-full.md`, `commands/review-loop.md`, `commands/review-plan-loop.md`, `commands/codex-review-loop.md`, `commands/codex-review-plan-loop.md`, and `commands/review-fix.md`. By contrast, `commands/review-brainstorm.md` and `commands/review-plan.md` are strictly read-only audit-only gates ("Do not edit any file") — they must remain unable to write, so they will never stamp a marker.

`commands/status.md` is the read-only consumer. `0014_01` (see `openspec/changes/0014_01_status-step-table/proposal.md` and `openspec/changes/0014_01_status-step-table/specs/status/spec.md`) rewrote it into a per-step table whose two review rows render `inferred / not-tracked` and tolerate the absence of any marker. This slice upgrades those two rows to read the marker when present and fall back to that same inferred value when absent — status stays strictly read-only (it READS the marker, never writes it).

## Goals

- The `ptp-review-loop` skill writes one durable marker per review kind at both terminal states (`DONE` → `converged`, `ITERATION CAP REACHED` → `cap-reached`), recording terminal state, reviewer(s), iteration count, and timestamp.
- Markers live under `openspec/changes/<id>/reviews/` (sibling to `specs/`) and do NOT break `openspec validate --strict` or `openspec archive`.
- The write-capable `-full` / `-loop` commands and `/ptp:review-fix` surface/wire the marker; the two read-only audit commands stamp nothing.
- For dual-reviewer `-full` commands the marker reflects the combined outcome (Phase 2 runs only if Phase 1 converged).
- `/ptp:status` prefers the marker for the two review columns and falls back to `0014_01`'s inferred value when the marker is absent or malformed — never erroring.
- `npx -y openspec validate 0014_02_review-completion-markers --strict` passes.

## Non-goals

- **Not** stamping a marker from the read-only audit commands `/ptp:review-brainstorm` / `/ptp:review-plan` (Option B-variant, rejected) — they stay read-only; the inferred value covers a read-only PASS.
- **Not** a single per-change cross-cutting state file every command must maintain (Option C, rejected) — same over-engineering `0014_01` rejected.
- **Not** embedding the marker inside the reviewed artifact (e.g. an HTML comment in `brainstorm.md` / `proposal.md`) (Option B from the brainstorm, rejected) — pollutes the artifact and is brittle to parse.
- **Not** changing `0014_01`'s table shape, recommendation ladder, or any non-review column — this slice only fills the two review columns' contract.
- **Not** making `/ptp:status` write the marker — status stays strictly read-only.
- **Not** introducing a marker-removal / staleness-expiry mechanism beyond overwrite-on-re-review (markers are re-stamped each loop termination).

## Alternatives considered

- **Option A — `reviews/<kind>.json` markers written by the write-capable loops (CHOSEN).** The `ptp-review-loop` terminal states (`DONE` / `ITERATION CAP REACHED`) write a small JSON marker per kind under `reviews/`; the `-full` / `-loop` commands and `/ptp:review-fix` wire it; status reads it and falls back. Pros: authoritative; distinguishes converged from cap-reached; records the reviewer set and iteration count; cheap; lives in one shared skill (single wiring point); preserves the read-only audit commands; preserves `0014_01`'s fallback. Cons: a read-only audit-only PASS still does not stamp (acceptable, documented).
- **Option B — append a marker line to the reviewed artifact itself (e.g. an HTML comment in `brainstorm.md` / `proposal.md`).** Rejected: pollutes the artifact, is brittle to parse, risks confusing other readers and the review loops themselves, and muddies the artifact's authority.
- **Option C — a single per-change state file covering all lifecycle steps.** Rejected: the same over-engineering `0014_01` rejected — it couples reviews to a cross-cutting state machine every write command must maintain (large blast radius, a new format to keep consistent, violates YAGNI). Out of scope.

## Design

- **Terminal states are the write points.** `skills/ptp-review-loop/SKILL.md` defines exactly two terminal states: `DONE` (step (f) found zero CONFIRMED findings — converged) and `ITERATION CAP REACHED` (step (a) incremented past the resolved `MAX_ITERATIONS` — cap-reached). The marker write is added to both terminal-state report sections, after the existing report is produced. `DONE` writes `terminalState: "converged"`; `ITERATION CAP REACHED` writes `terminalState: "cap-reached"`.
- **Marker schema** (JSON, written under `openspec/changes/<id>/reviews/<kind-file>`):
  ```json
  {
    "kind": "brainstorm | plan",
    "terminalState": "converged | cap-reached",
    "reviewers": ["superpowers"],
    "iterations": 2,
    "timestamp": "2026-06-23T00:00:00Z"
  }
  ```
  `kind` maps the loop's `kind` to a status column: `brainstorm` → `reviews/brainstorm.json`; `artifact` → `reviews/plan.json` (the "plan review" column reads artifact-review markers). `code`-kind loops do NOT write a review-column marker (there is no code-review column in the `0014_01` table); this is stated as a requirement clause and a dedicated scenario in the spec delta. `reviewers` is the set that actually ran: `["superpowers"]`, `["codex"]`, or `["superpowers","codex"]` (both) for a dual-reviewer `-full` run.
- **Per-kind file naming.** One file per review column: `reviews/brainstorm.json` and `reviews/plan.json`. A successful re-review overwrites the same file (last-write-wins) so the marker reflects the most recent terminal state; if a re-review's write fails, the prior run's marker remains (the accepted staleness case — see Risks).
- **Marker location keeps validate/archive intact.** `reviews/` is a sibling of `specs/` under the change folder. OpenSpec only treats `proposal.md`, `design.md`, `tasks.md`, and `specs/**/spec.md` as artifacts; an unrecognized sibling subfolder is ignored by `openspec validate --strict` and carried along by `openspec archive`. The plan verifies this empirically before relying on it.
- **Which commands wire it.** The shared `ptp-review-loop` skill defines the schema/location/atomic protocol; the three write paths reuse it. The `-loop` commands (`review-loop`, `review-plan-loop`, `codex-review-loop`, `codex-review-plan-loop`) drive a single-reviewer loop that writes its marker directly, recording `reviewers: ["superpowers"]` or `["codex"]`. The `-full` orchestrators (`review-brainstorm-full`, `review-plan-full`) drive two phases with `deferMarker = true` and perform exactly one combined write that records both reviewers when Phase 2 ran. `/ptp:review-fix` does NOT drive the loop — it runs a single confirm→fix→verify pass over the frozen findings of the latest review — but it writes the same per-kind marker on completion (reusing the shared schema/location/atomic protocol), mapped to that loop-less pass (see design.md §4a): `kind`/`reviewers` from the frozen review (a frozen code review writes none), `terminalState` = `converged` ONLY on a fully clean post-fix verification (including the all-`REJECTED` no-op) else `cap-reached` in every non-clean post-fix outcome (confirmed findings remain unfixed, OR all findings applied but the post-fix verification still not clean), `iterations` = 1.
- **Dual-reviewer combined outcome.** For `-full` commands, Phase 2 (Codex) runs only if Phase 1 (Superpowers) converged (existing semantics). The combined marker therefore records: `reviewers: ["superpowers"]` if Phase 1 hit the cap (Phase 2 never ran), `["superpowers","codex"]` if both ran; `terminalState` is `converged` only if the last phase that ran converged, else `cap-reached`; `iterations` records the last phase's iteration count.
- **Read-only-audit exemption.** `/ptp:review-brainstorm` and `/ptp:review-plan` never invoke the marker write — they do not drive the fix loop's terminal-state stamping and their hard rules forbid editing any file. A read-only PASS produces no marker; status falls back to the inferred value for that case (documented limitation).
- **Status prefers-marker-else-fallback.** `commands/status.md`'s brainstorm-review row reads `reviews/brainstorm.json`; the plan-review row reads `reviews/plan.json`. If the file exists and parses, the row renders the marker's `terminalState` (e.g. "converged (superpowers+codex, 2 iters)" / "cap-reached"). If the file is absent, unreadable, or malformed JSON, the row falls back to `0014_01`'s inferred / not-tracked value verbatim. Status never writes the file.

## Risks & edge cases

- **Marker breaking validate/archive.** A file under the change folder that OpenSpec does not recognize could in principle trip `--strict`. Mitigation: place markers under a `reviews/` subfolder (not `specs/`, not a top-level proposal artifact) and empirically verify `openspec validate --strict` passes and `openspec archive` carries the folder along. This is an explicit task.
- **cap-reached vs converged.** A marker must distinguish "reviewed & clean" (`DONE` → converged) from "reviewed but hit the cap with findings open" (`ITERATION CAP REACHED` → cap-reached); status renders them differently so the user does not mistake a capped review for a clean one.
- **Dual-reviewer combined outcome.** Recording only one reviewer when both ran (or claiming both ran when Phase 2 was skipped/mode-gated) would mislead status. The combined-marker rule above pins the `reviewers` set and `terminalState` to what actually ran.
- **Stale marker after re-review.** A re-review overwrites the same per-kind file (last-write-wins), so the marker always reflects the latest terminal state; there is no separate staleness mechanism. A marker can still be older than subsequent hand-edits to the artifact — the `timestamp` field surfaces this, but status does not attempt to invalidate the marker against artifact mtimes (out of scope).
- **Read-only audit producing no marker.** A PASS from `/ptp:review-brainstorm` / `/ptp:review-plan` leaves no marker; status then shows the inferred value, not "converged". This is the accepted, documented limitation.
- **Status fallback when marker absent or malformed.** A missing file, an unreadable file, non-JSON content, a `terminalState` outside `{converged, cap-reached}`, or a `kind` that is absent or does not match the row being read must all fall back to the inferred value without erroring — preserving `0014_01`'s tolerant contract verbatim. Status treats such a malformed/mismatched marker exactly like an absent one. A well-formed marker that merely omits or mistypes the *optional* `reviewers`/`iterations` fields is NOT a fallback case: status still renders the `terminalState` and just drops the unusable part of the note.

## Impact

- **MODIFIED capability `review-loop`** — `skills/ptp-review-loop/SKILL.md` owns the loop and its terminal states, so the marker-write contract is added there as a new requirement on the existing `review-loop` capability (`openspec/specs/review-loop/spec.md`). The existing `review.maxIterations` and `brainstorm`-kind requirements are unaffected.
- **MODIFIED capability `status`** — the prefer-marker-else-fallback behavior for the two review columns is a MODIFIED requirement on the `status` capability ADDED by `0014_01`. **This requires `0014_01` to land first** (the `status` capability does not exist until `0014_01` is archived); the spec delta notes this dependency explicitly. Shipping order: `0014_01` then `0014_02`.
- **Backwards-compatibility:** N/A — this is a prompt-command / shared-skill doc change plus a new on-disk marker file in a pre-production developer-tooling plugin. Existing change folders without a `reviews/` marker render exactly as they do under `0014_01` (the fallback path). No migration.
- **Affected files:** `skills/ptp-review-loop/SKILL.md` (terminal-state marker write), the `-full` orchestrator skills that perform the single combined write (`skills/ptp-review-brainstorm-full/SKILL.md` and `skills/ptp-review-plan-full/SKILL.md` if a dedicated skill exists, otherwise `commands/review-plan-full.md`), the seven write-capable command docs that wire it (`review-brainstorm-full.md`, `review-plan-full.md`, `review-loop.md`, `review-plan-loop.md`, `codex-review-loop.md`, `codex-review-plan-loop.md`, `review-fix.md`), and `commands/status.md` (prefer-marker read). The two read-only audit commands and `0014_01`'s non-review columns are untouched. No runtime code, no tests.

## Success criteria

- The `ptp-review-loop` skill's `DONE` terminal state writes `reviews/<kind>.json` with `terminalState: "converged"`; the `ITERATION CAP REACHED` terminal state writes it with `terminalState: "cap-reached"`. Each marker records `kind`, `reviewers`, `iterations`, and `timestamp`.
- The marker file lives under `openspec/changes/<id>/reviews/` (sibling to `specs/`), and `npx -y openspec validate <id> --strict` plus `openspec archive` are unaffected by its presence (to be empirically verified during apply via the Task 1 probe).
- The seven write-capable review commands surface/wire the marker; `/ptp:review-brainstorm` and `/ptp:review-plan` stamp nothing (their read-only hard rules are intact).
- For a dual-reviewer `-full` run where both phases ran, the marker's `reviewers` is `["superpowers","codex"]` and `terminalState` reflects the last phase that ran (so a Phase 2 that ran and hit its cap still records both reviewers with `terminalState: cap-reached`); when Phase 2 did NOT run — Phase 1 hit the cap, or Codex was skipped by `codex.mode` — `reviewers` is `["superpowers"]`.
- `/ptp:status` renders the brainstorm-review and plan-review columns from the marker when present, distinguishing converged from cap-reached, and falls back to `0014_01`'s inferred / not-tracked value when the marker is absent or malformed — without erroring and without writing.
- `npx -y openspec validate 0014_02_review-completion-markers --strict` passes.

## Source

- `E:\git\AlmogMaayan\ptp\openspec\changes\0014_02_review-completion-markers\brainstorm.md`
