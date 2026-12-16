# Design — reviewTally on the review stage marker

## Field shape

```json
"reviewTally": {
  "ptp":   { "cycles": 2, "found": 7, "accepted": 5, "rejected": 1, "belowThreshold": 1, "droppedManual": 0, "fixed": 5, "capped": 0 },
  "codex": { "cycles": 1, "found": 2, "accepted": 2, "rejected": 0, "belowThreshold": 0, "droppedManual": 0, "fixed": 2, "capped": 0 }
}
```

Keys are reviewer identities from the closed set `ptp` | `codex` — exactly the identities already in
`reviewers`, one key per phase that actually ran. Each value carries the cycle count plus the seven
counters 0059_01 defines, every one of them a **non-negative integer** — `capped` included: 0059_01
defines it as the number of in-scope accepted findings still open at `ITERATION CAP REACHED` and `0`
at `DONE`, not a boolean flag, and 0059_02's `Capped` column is summed into a totals row. The shape is
0059_01's terminal-outcome shape, persisted verbatim: this slice adds no counter, renames none, drops
none, and derives none — `droppedManual` is persisted with the rest so 0059_01's reconciliation
identity `found = droppedManual + belowThreshold + rejected + accepted` stays checkable from the
stored record alone.

## Additive-field and no-migration guarantee

The field is optional. **Absent means unknown**, and unknown is not an error and not a block —
`stage-records` already binds every reader to that for optional fields, so this needs no new read
rule and no reader change. Consequences, all of which are the point of choosing an additive field:

- **No migration and no rewrite.** Every marker written before this change stays valid as-is. No
  writer repairs, backfills, or rewrites a stored record.
- **No version bump.** The marker carries no version; adding an optional field does not create one.
  This is the same move `minSeverity` made (`skills/ptp-review-loop/SKILL.md:338-343`).
- **No validate/archive impact.** `stages/` is not an OpenSpec artifact folder entry, so a new field
  inside a file already there cannot change `openspec validate --strict` or stop `openspec archive`
  from carrying `stages/`.
- **Non-deciding.** `reviewTally` is not one of the six skip-eligibility conditions, is not a
  fingerprint input, and steers no ptp step. Adding it changes no gate.

## Write path — unchanged protocol, one extra key

The field is a member of the same marker object, serialized in the same single atomic
write-temp-then-rename write. No writer gains a second write, a second file, or a second failure
mode; a marker-write failure remains reported-but-not-fatal and still leaves any prior marker intact.

| Writer | Tally source |
|---|---|
| `skills/ptp-review-loop/SKILL.md` standalone run (`deferMarker = false`), both terminal states | its own run, one key |
| `commands/review-full.md`, `commands/review-plan-full.md`, `skills/ptp-review-brainstorm-full/SKILL.md`, `skills/ptp-review-prd-full/SKILL.md` | the deferred phases' returned tallies |
| `agents/ptp-review.md` (inlines its phases, takes no `deferMarker`) | its own two phase loops |
| `commands/review-fix.md` (artifact/brainstorm only; code → no marker, so no tally) | synthesized from its single pass |

**Combination rule for a combined write: a plain key union.** Each phase runs exactly one reviewer,
so phase tallies have disjoint keys and nothing is summed, averaged, or last-phase-wins'd. This is
the opposite of `iterations` / `minSeverity`, which *do* take the last phase that ran — stated here
because a reader who knows that rule would otherwise assume it applies. A phase that did not run
(Phase 1 cap, or a mode-skipped Codex phase) contributes no key, so `reviewTally`'s key set always
equals `reviewers`.

**`/ptp:review-fix` synthesizes**, because it runs no loop — mirroring how it already synthesizes
`iterations: 1` and `minSeverity: "low"`. One key, for the frozen review's single reviewer, with every
counter pinned to a step that command already performs, so nothing is left for an apply agent to
re-decide:

| Counter | Derivation in `/ptp:review-fix` |
|---|---|
| `cycles` | `1` — the one confirm→fix→verify pass, matching its synthesized `iterations: 1` |
| `found` | the size of the **frozen finding set** it was handed |
| `droppedManual` | `0` — it applies no manual-check / tests-required filter; its set is already frozen |
| `belowThreshold` | `0` — it resolves no threshold and fixes every CONFIRMED finding (its `minSeverity` is the constant `"low"`) |
| `rejected` | findings it marked `REJECTED` during confirmation |
| `accepted` | findings it marked `CONFIRMED` |
| `fixed` | CONFIRMED findings whose edit was applied and which survived its post-fix verification |
| `capped` | `0` — it runs no loop, so no finding can be open at an iteration cap |

`found = droppedManual + belowThreshold + rejected + accepted` therefore reduces to
`found = rejected + accepted` here, preserving 0059_01's reconciliation identity. A frozen `code`
review writes no marker from that command, so it writes no tally either.

**Omit, never fabricate.** A writer that cannot produce a tally omits `reviewTally` entirely; there is
no partial tally and no zero-filled placeholder. This matches `fingerprint`'s existing rule. The two
*Preconditions* STOPs that write no marker at all still write none.

**Where the omission is noted.** In the writer's **own terminal report**, as one line beside the
place it already reports a marker-write failure — never a second file, never a log, never a
telemetry record:

```
Review tally omitted from the stage marker (could not be produced).
```

Like a marker-write failure, the note is **reported but not fatal**: it changes no terminal state, no
verdict, and no convergence decision, and the rest of the record is written by the same single atomic
write. The rule is stated once, in `skills/ptp-review-loop/SKILL.md`'s
`## Review-convergence marker` section (task 1.2); every other writer references it rather than
restating the line.

## Slice boundary

This slice owns the field: its name, its shape, the per-writer obligation, the key-union rule, and
the absent-means-unknown read contract. Sibling 0059_01 owns producing the tally on the loop's
terminal outcome; 0059_04 owns what the `-full` orchestrators *report* from it and may not redefine
the persistence rules above. No reader that renders the field is in scope here.

**Unresolved cross-slice conflict with 0059_01 — settle before either slice lands.** 0059_01's
`review-cycle-tally` delta states the tally is in-conversation state that "SHALL add no on-disk side
effect and SHALL NOT modify the review-convergence marker schema", and carries the unconditional
scenario *The tally is never written to disk* ("no `reviewTally` is written to `stages/`, and no
other file records the tally"). This slice does exactly the opposite, deliberately. Both statements
cannot stand in the archived spec set at once. The conflict is 0059_01's to resolve — its
in-conversation-only claim and that scenario must be rescoped to 0059_01's own completion (or
withdrawn) — and this slice must not be applied while that scenario stands unqualified, because an
apply agent editing `skills/ptp-review-loop/SKILL.md` would otherwise be handed two contradictory
instructions for the same paragraph. Nothing in this slice's own deltas silently overrides it.

**Merge-rule wording.** 0059_01 describes the orchestrator merge as "key-wise addition"; because each
phase runs exactly one reviewer the phase key sets are disjoint, so key-wise addition and the key
union stated above are the same operation and no counter is ever actually summed. 0059_04 states the
same verbatim-contribution rule.
