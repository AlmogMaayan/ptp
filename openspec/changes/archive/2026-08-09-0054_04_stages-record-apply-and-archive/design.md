# Design — 0054_04_stages-record-apply-and-archive

This is a schema-defining slice. The substance below is the stage-record contract: the vocabulary, the
per-kind record shape, the writer assignment, the read rule, and the boundary that keeps every new entry
non-deciding.

## 1. The folder

```
openspec/changes/<change-id>/
  proposal.md  design.md  tasks.md  specs/…
  stages/                      ← after 0054_02 (was reviews/)
    brainstorm.json            ← review kind, unchanged
    plan.json                  ← review kind, unchanged
    prd.json                   ← review kind, unchanged
    code.json                  ← review kind, unchanged (gateState + fingerprint)
    apply.json                 ← NEW
    archive.json               ← NEW (written into the archived copy of the folder)
```

**One file per kind. The file basename *is* the kind.** This is the load-bearing naming rule: a reader
resolves a kind by opening `stages/<kind>.json`, and a record whose `kind` field disagrees with its
basename is not authoritative for anything (§5). No file is ever a list, and there is no index.

`stages/` remains a sibling of `specs/`, is not an OpenSpec artifact, does not affect
`npx -y openspec validate --strict`, and travels with the change folder when `openspec archive` moves it —
all exactly as `reviews/` did.

## 2. Stage vocabulary

Six kinds in two families. The families differ in what "terminal state" means, which is why they do not
share one enum.

| Kind | Family | `terminalState` | Meaning of the terminal state |
|---|---|---|---|
| `brainstorm` | review | `converged` \| `cap-reached` | did the brainstorm review loop converge |
| `plan` | review | `converged` \| `cap-reached` | did the artifact review loop converge |
| `prd` | review | `converged` \| `cap-reached` | did the PRD review loop converge |
| `code` | review | `converged` \| `cap-reached` | did the code review loop converge |
| `apply` | lifecycle | `completed` \| `blocked` \| `failed` | how the implementation run ended |
| `archive` | lifecycle | `archived` | the change was archived successfully |

Two deliberate choices:

**The apply vocabulary is borrowed, not invented.** `agents/ptp-apply.md` already returns
`stageReached ∈ {"completed","blocked","failed"}`, and `workflows/ptp-full-apply.js:93` already validates
exactly that enum in `APPLY_SCHEMA`. Reusing it verbatim means the record persists a verdict the system
already produces, rather than adding a second vocabulary that could drift from the first. `completed`
means every task is checked and validation passed; `blocked` means the run stopped needing something it
could not do itself; `failed` means the run ended in error.

**The archive vocabulary has exactly one value.** A record is written only after the CLI reports success
(§4), so `archived` is the only state that can ever be recorded. There is no `refused` value: a refusal
leaves no record, and "no record" is precisely the tolerant-read `unknown` (§5). This is a deliberate
asymmetry with the review kinds, which record both of their terminal outcomes because both are *outcomes
of a completed run*; an archive refusal is a run that did not happen.

## 3. Record shape

### 3.1 Shared core (every kind)

```json
{
  "kind": "<matches the file basename>",
  "terminalState": "<from that kind's closed vocabulary>",
  "timestamp": "2026-08-08T14:31:07Z"
}
```

`timestamp` is an ISO-8601 UTC instant. These three fields are the whole required set; everything else is
per-kind and optional.

### 3.2 Review kinds — unchanged

`reviewers` (subset of `["superpowers","codex"]`), `iterations`, `minSeverity` (absent reads as `"low"`),
and — for `code` only — `gateState` and, when computable, `fingerprint`. This slice adds nothing to and
removes nothing from the review-kind shape.

### 3.3 `apply`

```json
{
  "kind": "apply",
  "terminalState": "completed",
  "timestamp": "2026-08-08T14:31:07Z",
  "tasksChecked": 12,
  "tasksTotal": 12,
  "validationPassed": true,
  "writer": "ptp-apply-agent"
}
```

`tasksChecked` / `tasksTotal` / `validationPassed` mirror the fields the apply executor already returns
alongside `stageReached`. `writer` distinguishes the two entry points — `"ptp-apply-agent"` (the
`ptp:ptp-apply` workflow agent) or `"ptp-apply-command"` (the `/ptp:apply` subagent) — which is
diagnostic only. **All four are optional**: a reader that cannot use one drops it from its note (§5) and
never falls back on account of it.

**No `fingerprint`.** A fingerprint exists to prove that a *review's* verdict still describes the current
content. An apply record makes no such claim — it says what one run did, not that the tree still matches —
so fingerprinting it would invent a freshness promise nothing can keep and tempt a future reader into
gating on it.

### 3.4 `archive`

```json
{
  "kind": "archive",
  "terminalState": "archived",
  "timestamp": "2026-08-08T14:31:07Z",
  "archivedTo": "openspec/changes/archive/2026-08-08-0054_04_stages-record-apply-and-archive",
  "specsSynced": true,
  "writer": "ptp-archive"
}
```

`specsSynced` is defined by **outcome, not by flag**: `true` when the archive synchronized the change's
delta specs into the main specs, `false` when it synchronized none. On the CLI path that `false` is
exactly the `--skip-specs` case (the change had no spec deltas). The manual-fallback path is reached only
*after* the CLI has rejected the change, so it cannot read a flag off its own successful invocation —
there was none; it determines `specsSynced` from the outcome of the sync it performs by hand: `true` when
it synchronized at least one delta spec, `false` when the change had none to sync. Both paths therefore
report the same fact, which is the one `commands/archive.md` already reports.
`archivedTo` is repo-relative. Both optional.

## 4. Writers

### 4.1 `stages/apply.json` — written by the apply **executor**, never by the orchestrator

`skills/ptp-full-apply/SKILL.md` states in its *Command → workflow handoff* section that **file I/O is
impossible inside a workflow script**. `workflows/ptp-full-apply.js` therefore *cannot* be the writer even
though it is the component that reads `stageReached` today. The writer is the component that produces the
verdict and holds `Write`:

- **workflow path** — the `ptp:ptp-apply` agent (`agents/ptp-apply.md`, tools include `Write`) writes the
  record immediately before returning its `APPLY_SCHEMA` JSON, using the same values it is about to
  return.
- **direct path** — the `/ptp:apply` subagent (`commands/apply.md`, *Subagent responsibilities* step 5)
  writes the record at the same point, immediately before returning its terminal result.

  **The direct path needs a stated mapping, because it does not return `stageReached`.** Only the workflow
  agent returns the `APPLY_SCHEMA` JSON; `commands/apply.md` step 5 says merely "**Return** the terminal
  result", and its *Closing report* reports the `ptp-run-at-model` relay vocabulary
  `completed / refused / needs-human-action`. The direct-path subagent therefore derives its
  `terminalState` from the **same three definitions** `agents/ptp-apply.md` uses, applied to its own run —
  `completed` when every task is checked and validation passed, `blocked` when the run stopped needing
  something it could not do itself (an unchecked task, a failed pre-flight validation, a plan that must go
  back to `/ptp:plan`), `failed` when the run ended in error — so the relay states map on as
  `completed` → `completed`, `refused` / `needs-human-action` → `blocked`, and an errored run → `failed`.
  This adds no new return value to `/ptp:apply` and changes no relay behavior; it only names which of the
  three enum values the record carries on this path.

This placement has a second benefit beyond the workflow constraint: the record exists for a plain
`/ptp:apply` run, not only for runs that went through `/ptp:full-apply`.

The record is written on **every** terminal state, including `blocked` and `failed` — a stopped apply is
exactly the case a later reader most wants explained. `ptp-full-apply`'s halt gate keeps reading the
returned `stageReached` and never reads the file, so the halt behavior is bit-for-bit unchanged.

### 4.2 `stages/archive.json` — written by the archive flow, **after** success, into the archived folder

`commands/archive.md` step 6 runs `npx -y openspec archive <id> --yes` inside a `sonnet.medium` subagent.
The record write is appended to that step, **after** the CLI reports success and before the step's report:

1. Resolve the archive location — from the CLI's own report, else the deterministic
   `openspec/changes/archive/<YYYY-MM-DD>-<change-id>`.
2. If that folder exists, write `<location>/stages/archive.json` (creating `stages/` on demand) via the
   atomic protocol of §6.
3. If the location cannot be resolved or the write fails, **report it and continue** — the archive already
   succeeded; the entry degrades to unknown.

Because `skills/ptp-archive-and-deploy/SKILL.md` Phase A *is* the `/ptp:archive` flow, it inherits this
step with no separate rule; its archive-convergence gate keeps reading the subagent's terminal state, not
the file.

**Why post-success and not pre-move.** A pre-move write is simpler — the CLI's own move would carry the
file along — but the archive gates can refuse *after* it, leaving a durable `archived: true` record on a
change that is still sitting in `openspec/changes/`. Every future reader would then need a "check the
folder actually moved" caveat, which is exactly the kind of conditional truth this family is meant to
eliminate. Post-success costs one path resolution and can never lie.

**`/ptp:archive-force`** (`skills/ptp-archive-force/SKILL.md`) bypasses the ptp gates but still archives;
it writes the record on the same post-success terms. Nothing about the record marks a change as
force-archived — that would be a new signal, and this slice adds no new signals.

## 5. Tolerant read — the rule that makes every entry safe to ignore

A reader resolving stage `K` for change `C` opens `openspec/changes/<C>/stages/<K>.json` and resolves to
exactly one of two outcomes:

**`unknown`** — when the file is absent, is unreadable, is not valid JSON, lacks `terminalState`, carries a
`terminalState` outside `K`'s vocabulary, lacks `kind`, or carries a `kind` other than `K`.

**the recorded terminal state** — otherwise.

Three properties follow, and they are the point of the rule:

1. **`unknown` is never an error.** No reader raises, exits non-zero, warns as a defect, or reports a
   missing artifact because of it. `unknown` means "this folder does not say", which for every change that
   exists today is the truthful answer for `apply` and `archive`.
2. **`unknown` never blocks.** No control flow anywhere may branch on `unknown` into a refusal, halt, or
   retry. It is a rendering value.
3. **Optional-field tolerance is separate from fallback.** A record with a valid `kind` and
   `terminalState` but a missing, mistyped, or semantically odd optional field (`tasksTotal: -1`, a
   non-boolean `specsSynced`, an unknown `writer`) still resolves to its terminal state; the reader drops
   or best-effort-renders the unusable part. This mirrors the tolerance the two existing `/ptp:status`
   review rows already apply, so the two families read alike. **`timestamp` reads under this same
   tolerance** even though §3.1 requires every *writer* to emit it: `kind` and `terminalState` are the
   only two fields the read rule validates, so a missing or unparseable `timestamp` costs the record its
   rendered date, never its terminal state. Anything else would make the read rule's two fallback triggers
   silently three.

Unrecognized **extra files** in `stages/` (a future kind, a leftover temp file) are ignored: readers
enumerate the kinds they render, never the directory listing.

## 6. Write protocol (unchanged, extended to the new writers)

Serialize the record to a uniquely named temporary file **in the same `stages/` directory**, then replace
the live file via a replace-if-exists rename only after the complete write succeeds. On any failure,
clean up the temp file and leave any existing live file untouched. A stage-record write failure is
**reported but never changes the terminal state the writer already reached** — an apply that completed is
still completed, an archive that succeeded is still archived.

**Last-successful-rename-wins per file.** There is no locking and no index. Contention is bounded rather
than impossible: a kind's file is only ever written by that kind's own writers — the two `apply` entry
points (§4.1) are alternatives within a single run, never concurrent — and because every write lands via
one atomic replace, the worst case is that a later run's record supersedes an earlier one. A reader can
never see a partial or blended record, and no writer of one kind can touch another kind's file.

## 7. `/ptp:status` rendering

Seven rows become nine. New rows, in lifecycle order at the end of the table:

| Row | Source | Renders |
|---|---|---|
| **code review** | `stages/code.json` | `converged (…)` / `reviewed but not converged (…)` / `unknown — not tracked` |
| **archive** | `stages/archive.json` | `archived (<timestamp>, specs synced\|skipped)` / `unknown — not archived from this folder's record` |

Both use the same decision the two existing review rows use, with `unknown` in place of
`inferred / not tracked` (the review rows keep their own wording; nothing about them changes here).

**The archive row needs one extra lookup, or it would be dead on arrival.** §4.2 writes the archive record
*only* into the archived folder, while `commands/status.md` Step A resolves only
`openspec/changes/<id>/` and `ptp-change-selector`'s active-change list explicitly excludes
`openspec/changes/archive/`. Left there, the row would render `unknown` for every change that can reach it
and `archived` for none. So the row reads `openspec/changes/<id>/stages/archive.json` and, when that is
absent, `openspec/changes/archive/<YYYY-MM-DD>-<id>/stages/archive.json`; and Step A gains one clause — an
explicit `<change-id>` with no active folder but an archived one renders its table from the archived
folder rather than emitting "no change folder yet". This is a directed per-id lookup, not a change to the
selector's active-change enumeration: a bare `/ptp:status` still lists active changes only, so archived
changes are never swept into the default report. Everything stays read-only, and no other row's
derivation and no recommendation rung changes.

The **apply** and **apply completed** rows keep their derivation *verbatim* — the `tasks.md` checkbox
tally. `stages/apply.json` contributes **only** a supplementary note in the Signal/Notes cell (e.g.
`apply record: blocked (8/12 tasks)`). Where the record and the tally disagree, **the tally wins and the
row renders from the tally**; the note may say so. Derived evidence beats a record that can go stale, and
this keeps the change from quietly making a record load-bearing.

The recommendation ladder (Step E) is **unchanged**. It does not consult any stage record, so no new entry
can steer the recommendation.

`/ptp:status`'s read-only posture is unchanged and absolute: it reads `stages/*.json` and creates,
repairs, overwrites and deletes nothing, and runs no branch guard.

## 8. The non-deciding boundary

The one rule this slice must not blur:

> **Only `stages/code.json`, evaluated through the existing six-condition predicate, may authorize
> skipping an otherwise-mandatory `/ptp:review-full`. No other stage entry — of any kind, in any
> terminal state — may authorize, block, shorten, or otherwise steer any ptp step.**

Concretely: `stages/apply.json` and `stages/archive.json` carry no `fingerprint` and no `gateState`; no
gate, guard, precondition, or skip predicate reads them; `/ptp:backlog-continue`'s review-skip keeps
reading `stages/code.json` and nothing else; and `ptp-full-apply`'s halt gate keeps reading the apply
agent's returned JSON, not the file. The predicate itself is neither restated nor amended here — it stays
where it is defined.

This is stated positively in the new `stage-records` capability so a future reader adding a seventh kind
inherits the constraint rather than rediscovering it.

## 9. Capability boundaries

| Spec | Owns |
|---|---|
| **`stage-records`** (new) | the folder, the six kinds, the record shape, the terminal-state vocabularies, the writer assignment for `apply` and `archive`, the tolerant-read rule, the write protocol restatement for the new writers, the archive carry-along of `stages/`, the non-deciding rule |
| `status` | which rows the table has and how each renders |
| `archive-and-deploy` | that the archive flow performs the post-success write and that Phase A inherits it unchanged |
| `review-loop` | the review kinds themselves — unchanged; gains only a membership statement that the review markers are stage records and that widening the family adds no gate |

A new capability rather than an extension of `review-loop` because the family now has three writer
communities and only one of them is the review loop — and because `0054_02` is concurrently editing
`review-loop`, so restating its requirements here would manufacture a conflict over text this slice does
not intend to change.
