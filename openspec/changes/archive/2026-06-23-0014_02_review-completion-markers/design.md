# Design — durable per-kind review-convergence markers

This drills into the marker schema, the precise write points in `ptp-review-loop`, per-kind file naming,
the dual-reviewer combined outcome, how `/ptp:status` parses-prefers-falls-back, and the read-only
invariants. It does not restate the proposal; it pins the mechanics `/ptp:apply` will implement.

## 1. Marker file: location, naming, lifecycle

- **Folder.** `openspec/changes/<change-id>/reviews/` — a subfolder sibling to `specs/`. Created on demand by the loop's terminal state (mkdir-if-absent). It is NOT an OpenSpec artifact folder.
- **Per-kind file naming** (one file per `/ptp:status` review column):
  - loop `kind = brainstorm` → `reviews/brainstorm.json` (status "brainstorm review" column)
  - loop `kind = artifact`   → `reviews/plan.json`       (status "plan review" column)
  - loop `kind = code`       → **no review-column marker is written** (the `0014_01` table has no code-review column). A code loop's terminal states keep their existing reports unchanged; they simply skip the marker write.
- **Lifecycle.** Last-write-wins: each terminal state overwrites the same per-kind file with the full current marker object. A re-review (re-running a loop for the same kind) replaces the previous marker. There is no append, no history, no separate expiry/removal mechanism.
- **Atomic overwrite (all writers).** The marker is written via write-temp-then-rename: serialize the full marker object to a uniquely named temporary file in the SAME `reviews/` directory (e.g. `reviews/<kind>.json.<pid-or-rand>.tmp`) and, only after the complete write succeeds, replace `reviews/<kind>.json` with it using a **replace-if-exists** rename (the destination already existing MUST NOT cause failure — on Windows this is the `MoveFileEx(MOVEFILE_REPLACE_EXISTING)` / `ReplaceFile` semantic; on POSIX a plain `rename(2)` over the destination). If the write or the replace fails, the temporary file MUST be cleaned up and the live `reviews/<kind>.json` left untouched. This is what makes the "if a re-review's write fails the prior marker remains intact" guarantee (§4, *Risks & edge cases*) hold: a partial/failed write never truncates or corrupts the existing marker, because the live file is replaced in a single step or not at all. **Every** marker writer uses this protocol — the standalone `-loop` run (§3), the `-full` orchestrator's single combined write (§4), and `/ptp:review-fix` (§4a) — since the orchestrator and review-fix write the marker independently of the shared loop's write path.

## 2. Marker JSON schema

Exact shape written to `reviews/<kind>.json`:

```json
{
  "kind": "brainstorm",
  "terminalState": "converged",
  "reviewers": ["superpowers", "codex"],
  "iterations": 2,
  "timestamp": "2026-06-23T12:34:56Z"
}
```

| Field | Type | Values / meaning |
|-------|------|------------------|
| `kind` | string | `"brainstorm"` or `"plan"` — the status column this marker feeds (derived from the loop `kind`: `brainstorm`→`"brainstorm"`, `artifact`→`"plan"`). |
| `terminalState` | string | `"converged"` (loop reached `DONE`) or `"cap-reached"` (loop reached `ITERATION CAP REACHED`). |
| `reviewers` | string[] | The reviewers that actually ran: `["superpowers"]`, `["codex"]`, or `["superpowers","codex"]` (both). |
| `iterations` | integer | The iteration count of the last phase that ran (≥ 1). |
| `timestamp` | string | ISO-8601 UTC instant the marker was written. |

Status requires `kind` and `terminalState` to render a marker authoritatively (a missing/mismatched `kind` or an invalid `terminalState` → fall back, per §5); `reviewers`, `iterations`, and `timestamp` are optional for rendering — present-but-omitted, mistyped, OR semantically odd values (e.g. `iterations: 0`, an empty `reviewers: []`, a `reviewers` entry outside `{superpowers, codex}`) just drop or best-effort-render the unusable part of the note and never trigger a fallback or error. The writer always records all five fields with valid values; the optionality and odd-value tolerance are reader-side rules.

## 3. Precise write points in `ptp-review-loop` (`skills/ptp-review-loop/SKILL.md`)

The skill has exactly two terminal-state sections under `## Terminal states`. The marker write is appended to each, after the existing report items, guarded by `kind ∈ {brainstorm, artifact}`:

- **`### DONE`** (reached when step (f) finds zero CONFIRMED findings):
  - After producing the existing per-iteration summary / totals / next-command report, write `reviews/<kind>.json` with `terminalState: "converged"`, `reviewers` = the reviewer(s) that ran this loop run, `iterations` = the final `iteration` value, `timestamp` = now (UTC ISO-8601). Skip entirely for `kind = code`.
- **`### ITERATION CAP REACHED`** (reached when step (a) increments past `MAX_ITERATIONS`):
  - After producing the existing open-findings / summary report, write `reviews/<kind>.json` with `terminalState: "cap-reached"`, the same `reviewers` / `iterations` (the cap value) / `timestamp`. Skip entirely for `kind = code`.

The write is the loop's only on-disk side effect beyond the artifact edits it already makes; it does not change convergence semantics, the iteration cap, or any existing report content. A failure to write the marker (e.g. read-only FS) is reported but does not change the terminal state (the review already happened) — consistent with the loop's "verification failure is reported, not fatal" posture.

Because a single `ptp-review-loop` invocation processes one `kind` with one `reviewer`, a single-reviewer `-loop` run writes `reviewers: ["<that reviewer>"]`. The combined dual-reviewer set is assembled by the `-full` orchestrator (next section).

**Defer flag for `-full` phases (single authoritative write).** When a loop runs as a *phase of a `-full` orchestrator* (rather than a standalone `-loop` command), the orchestrator passes a `deferMarker = true` signal into the loop. A loop invoked with `deferMarker = true` performs all its normal work and produces its normal terminal report but **does NOT write the marker itself** — it instead returns its terminal outcome (`terminalState`, `reviewer`, `iterations`) to the orchestrator, which performs exactly one marker write after the whole `-full` run resolves (§4). A standalone `-loop` run uses `deferMarker = false` (the default) and writes its marker directly as above. `deferMarker` is a **loop input only**; `/ptp:review-fix` does not invoke `ptp-review-loop` at all (it runs a single confirm→fix→verify pass) and writes its marker independently per §4a — it neither receives nor honors `deferMarker`. This makes the `-full` path a **single** authoritative marker write — there is no provisional per-phase marker that could survive a later failed write.

## 4. Dual-reviewer combined outcome (`-full` commands)

`-full` orchestrators (`ptp-review-brainstorm-full` / `review-plan-full`) drive two sequential phases: Phase 1 `reviewer = superpowers`, Phase 2 `reviewer = codex`, and **Phase 2 runs only if Phase 1 terminated `DONE`** (existing semantics; also gated by `codex.mode`). The combined marker is written **only by the orchestrator** (never by a phase loop — every phase runs with `deferMarker = true`), so the single per-kind file reflects the whole `-full` run:

| Phase 1 result | Phase 2 ran? | `reviewers` | `terminalState` | `iterations` |
|----------------|--------------|-------------|-----------------|--------------|
| `ITERATION CAP REACHED` | no (Phase 1 gated it off) | `["superpowers"]` | `cap-reached` | Phase 1's count |
| `DONE`, Codex skipped (mode=auto-missing/off) | no | `["superpowers"]` | `converged` | Phase 1's count |
| `DONE`, Phase 2 `DONE` | yes | `["superpowers","codex"]` | `converged` | Phase 2's count |
| `DONE`, Phase 2 `ITERATION CAP REACHED` | yes | `["superpowers","codex"]` | `cap-reached` | Phase 2's count |

Rule: `reviewers` is the union of phases that actually ran; `terminalState` is that of the **last phase that ran**; `iterations` is the last phase's count.

**Combined-write ordering (single authoritative write, no misleading intermediate marker).** In a `-full` run, each phase's loop is invoked with `deferMarker = true` (§3), so **no phase writes the marker itself**. Each phase instead returns its terminal outcome to the orchestrator. After both phases resolve (or after Phase 1 if Phase 2 is gated off), the orchestrator performs **exactly one** marker write carrying the combined set per the table above: `reviewers` = the union of phases that actually ran, `terminalState` = the last phase that ran, `iterations` = the last phase's count. Because there is never a provisional per-phase marker on disk, there is no window *within a single run* in which the marker can under-report the reviewer set. Failure semantics depend on whether a prior marker exists: on a **first** review (no prior marker), a failed single orchestrator write leaves **no** marker, so status falls back to the inferred value — never a fabricated single-reviewer marker. On a **re-review** (a prior run's marker already exists), a failed overwrite leaves the **prior** marker in place; that prior marker is itself a real terminal state from an earlier run (not a fabricated partial), so status renders it authoritatively but possibly stale. This is the same accepted staleness limitation documented under *Risks & edge cases* (the `timestamp` field surfaces it); per the non-goals there is deliberately **no** freshness/expiry mechanism, and status does not invalidate a marker against artifact mtimes. A marker-write failure remains "reported but does not change the terminal state." (Last-write-wins still governs a successful re-review overwrite.)

## 4a. `/ptp:review-fix` marker mapping (single-pass, not a loop)

`/ptp:review-fix` does NOT drive the shared `ptp-review-loop`; it performs ONE confirm→fix→verify pass over the frozen findings of the latest review in the conversation, then re-validates. It therefore has no loop `iteration` counter and no `DONE` / `ITERATION CAP REACHED` loop terminal states. Its marker is mapped explicitly:

- **`kind`** — derived from the frozen review's kind: a frozen artifact review (`/ptp:review-plan` / `/ptp:codex-review-plan`) stamps `reviews/plan.json`; a frozen brainstorm review stamps `reviews/brainstorm.json`; a frozen **code** review stamps **no** marker (no code-review column), exactly as a code-kind loop writes none.
- **`reviewers`** — the reviewer(s) of the frozen review being fixed (`["superpowers"]` for a Superpowers review, `["codex"]` for a Codex review). `/ptp:review-fix` does not itself run a second reviewer, so it never synthesizes a combined set.
- **`terminalState`** — `"converged"` when, after the fix pass, the verification step is clean (every CONFIRMED finding was fixed AND `npx -y openspec validate <id> --strict` passes / the re-check is clean); `"cap-reached"` in **every** non-clean post-fix outcome — whether CONFIRMED findings remain unfixed (`CONFIRMED but could not fix`) OR all findings were applied but the post-fix verification is still not clean (e.g. a fix introduced a validation error). Only a fully clean post-fix verification writes `"converged"`; any other outcome writes `"cap-reached"`. `cap-reached` is the shared, **cause-agnostic** "reviewed but not converged — findings remain open" value (the loop reaches it via the iteration cap; `/ptp:review-fix` reaches it via unfixed findings or a non-clean post-fix verification). `/ptp:review-fix` hits no iteration cap because it runs no loop, and `/ptp:status` renders `cap-reached` generically without asserting a cap was hit (§5), so reusing the value is honest.
- **`iterations`** — `1` (the single confirm-fix-verify pass; `/ptp:review-fix` runs no loop, so there is no higher count).
- **`timestamp`** — now (UTC ISO-8601), as for the loop.

If the frozen review's findings are all `REJECTED` (review-fix fixed nothing, a valid outcome), it still stamps `terminalState: "converged"` for the corresponding kind/reviewer — the artifact is clean as-reviewed. A read-only code review fixed via review-fix still writes no marker (code kind).

## 5. `/ptp:status` parse-prefer-fallback (`commands/status.md`)

For each resolved change, the two review rows are derived as:

- **brainstorm review row** → attempt to read `openspec/changes/<id>/reviews/brainstorm.json`.
- **plan review row** → attempt to read `openspec/changes/<id>/reviews/plan.json`.

Decision per row (identical logic):

1. File absent → fall back to `0014_01`'s inferred / not-tracked value verbatim.
2. File present but unreadable or not valid JSON, or valid JSON missing the required `terminalState` field, or carrying a `terminalState` value other than `"converged"` / `"cap-reached"`, or with a `kind` field that is absent or does not match the row being read (e.g. `reviews/plan.json` whose `kind` is missing or is not `"plan"`) → treat exactly as absent (fall back). No error. (Requiring `kind` to be present and matching guards against a kind-less, mis-stamped, or wrong-row file rendering an authoritative-but-wrong cell.)
3. File present and well-formed (valid JSON, `terminalState` ∈ {`converged`, `cap-reached`}, and `kind` present and matching the row) → render the marker: a converged/cap-reached status cell plus a note carrying the reviewer set and iteration count, e.g. `converged (superpowers+codex, 2 iters)` or `cap-reached (superpowers, 5 iters)`. `cap-reached` is rendered as the generic "reviewed but not converged" state, not a claim that the iteration cap was specifically hit and not an assertion that findings necessarily remain open (a `/ptp:review-fix` pass may have applied every finding yet left the post-fix verification unclean — §4a); the rendering is deliberately cause-agnostic. Optionally surface the timestamp. If a well-formed marker omits the optional `reviewers` and/or `iterations` fields, or carries them with an unexpected type, still render the `terminalState` cell and simply omit the unusable part of the note (do not error, do not fall back on account of a missing or mistyped optional field).

Status performs only reads. It does NOT create, repair, or delete the marker, and it does NOT run a branch guard (it stays exactly as read-only as `0014_01` made it).

## 6. Read-only invariants

- **Audit commands.** `/ptp:review-brainstorm` and `/ptp:review-plan` do not drive the fix loop's terminal-state stamping and their hard rules forbid editing any file; they therefore write no marker. A read-only PASS leaves the row at the inferred value (documented limitation). This invariant is asserted in their spec (unchanged) and re-checked by a verification task.
- **Status.** `/ptp:status` reads markers and never writes them; the existing read-only hard rule is preserved.
- **Marker placement vs OpenSpec.** `reviews/` is not `specs/` and is not a recognized proposal artifact, so `openspec validate --strict` ignores it and `openspec archive` carries it along. This is verified empirically (create a throwaway `reviews/x.json` under an active change, run validate, confirm pass) before the contract is relied upon.

## 7. Dependency note

The `status` MODIFIED requirement targets the `status` capability that `0014_01` ADDs. Two distinct validation contexts must be kept separate:

1. **Change-level strict validation** (`npx -y openspec validate 0014_02_review-completion-markers --strict`) checks this change's own delta documents in isolation; it does NOT resolve the MODIFIED delta against the synced base spec. It therefore passes regardless of `0014_01`'s archive state — empirically confirmed to pass now, with `0014_01` not yet archived.
2. **Archive-time resolution** applies the MODIFIED delta onto the synced base `status` spec. That base requirement does not exist in the synced specs until `0014_01` is archived, so `0014_02` must be archived *after* `0014_01` for the MODIFIED delta to resolve cleanly.

These are not in tension: change-level `--strict` (context 1) passes today; the `0014_01`-first ordering is required only for archive-time resolution (context 2). The `review-loop` ADDED requirement is independent of `0014_01` in both contexts. Shipping/archiving order is `0014_01` then `0014_02`.
