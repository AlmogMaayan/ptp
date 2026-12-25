# Bounded review — the acceptance bar, removal-first fixes, and the size-budget halt

Loaded by `skills/ptp-review-loop/SKILL.md` when dispatching a review pass, rejecting a finding,
carrying out a fix, applying step (h)'s budget check, or returning `openFindings`. It states the detail behind the short rules
in that file and introduces no loop behavior that file does not name.

## Why a bar exists

Review effort scales with the number of claims a document makes. An adversarial reviewer with no
stated acceptance criterion always finds something and has no finite stopping point, so an unbounded
artifact is an unbounded review — and every finding resolved by *adding* text enlarges the surface
the next round reviews. Round count and finding count cannot see that happening; artifact size can.

## The bar (step (b))

*Does the artifact or diff contain a defect that would produce wrong behaviour, wrong data, or a
failed apply?*

Style, thoroughness, and completeness-of-rationale are **not** findings. The sentence is carried into
the reviewer's instructions **verbatim**, the Codex prompt included, alongside whatever rubric the
`(kind, reviewer)` pair dispatches to. It narrows what counts as a finding; it changes no severity
label, no `MIN_SEVERITY` partition, and no stable key.

## Rejecting a finding (step (e))

**Rejection requires verification, not assertion.** A finding is marked `REJECTED` only after the
step states what it checked — the file read, the grep run, the requirement cited — and that stated
check is what the terminal report's rejection reason carries. "Not actionable" with nothing behind it
is not a rejection.

A bar that only filters is half a bar: the same rigor that keeps a style note out of the finding set
keeps a real defect in it.

## Fixing (step (g2))

**Prefer removal.** Where a finding can be resolved by removing or tightening text rather than
adding, resolve it that way. A review pass that grows the artifact is suspect.

**Pay for each addition by deleting.** When a round must add text to fix a defect, delete equivalent
duplicated or pure-rationale text in the same round — a restated test, duplicated mapping prose, an
aside no requirement depends on. A round can be net-negative while fixing several defects, and that
is the target shape rather than an accident.

Neither rule licenses dropping content a defect depends on. Removal that loses a normative fact is a
new defect, not a fix.

A size trim (`size-repair.md`) follows these rules too.

## The size measurement and the halt (step (h))

For `kind` ∈ {`artifact`, `brainstorm`}, measure after the fix pass and append one
`artifact_sizes` entry for the iteration: the word count of each artifact this `kind` owns, with the
spec deltas counted as their sum. The counts are the word-count rows of `scripts/ptp-check.js`:

| Measured | Call |
|---|---|
| `artifact` | the rows of step (h)'s one full run: `node scripts/ptp-check.js --workspace <root> --change <id>` |
| `brainstorm` | `node scripts/ptp-check.js --workspace <root> --change <id> --sizes-only`, `<id>` naming the folder that holds the file, which can be an epic container |
| a file under `openspec/brainstorms/` | `node scripts/ptp-check.js --workspace <root> --path <file> --sizes-only` |

`<root>` is the resolved workspace root, passed as an argument and never as a `cd`. Read the printed
lines, not the exit code. The row `specs (sum)` is the document `specs`; every other row carries its
file name. Record only the documents this `kind` owns: never `tldr.md`, and not `brainstorm.md` for
`artifact`. A row that says `soft` has no keyed budget.

When a document that the kind owns exists but has no row, or its row says `unreadable`, the loop counts the words itself, as
the compact artifact contract defines a word (`skills/ptp-artifact-contract/SKILL.md`), and applies the
same conditions.

An artifact breaches when either holds:

1. **Any artifact over its keyed budget** — the budgets, their config keys, and their resolution are
   the artifact contract's, restated nowhere here.
2. **Any artifact strictly larger than in each of the previous two entries** (three consecutive
   growing rounds).

A breach goes to the size repair in `size-repair.md` before any halt. That file says when the run halts
with no trim. A halt **replaces** the next iteration. `kind = code` and `kind = prompt` measure nothing and
can never halt this way: they edit source or passed text, not budgeted artifacts.

## `ARTIFACT BUDGET EXCEEDED` — the report and the marker

Report:

1. **Tally table** (`deferMarker=false`), from the `tally` call (`review-tally-table.md`).
2. **Which condition fired** — over-budget, or three-round growth — naming the artifact. When the extra
   review ran or its call failed, name the extra review and its open items as the reason.
3. **The `artifact_sizes` series**, one row per iteration, so the growth is visible, then the trim lines
   of `size-repair.md` when a trim ran.
4. **Open findings**, printing `openFindings`, then the **Rejected / carry-over set**, **Below
   threshold**, and the **Per-iteration summary table**, each exactly as `ITERATION CAP REACHED`
   renders them.
5. Explicit statement: "Do not archive. Do not run `/ptp:apply`. This change is too large to review
   within budget — split it and re-plan."

Finalize `fixed` and `capped` (`review-cycle-tally.md`) and `openFindings` before the report's `tally`
call, so item 1's table and the returned `reviewTally` hold them. Both `deferMarker` modes return `reviewTally`, `openFindings` and
`trimmedDocuments` (`size-repair.md`).

**Marker write.** Identical to `ITERATION CAP REACHED`'s, with `terminalState: "cap-reached"` and
`iterations` = the iteration reached. The marker's `terminalState` domain stays the **two** values it
has: this is a non-converged halt and is recorded as one, its distinctness preserved in the report
and in the terminal outcome returned to an orchestrator — the same choice the `-full` mode-skip green
state already makes. Under `deferMarker = true` the write is deferred exactly as at the other
terminal states, and the returned outcome carries `terminalState = budget-exceeded` so the
orchestrator can tell the two halts apart.

## `openFindings`

For `kind` ∈ {`artifact`, `brainstorm`}, the terminal outcome carries `openFindings` at every terminal state, in both `deferMarker` modes.

Each item has `severity`, `location`, `description` and `suggestedFix`, copied from the review finding. The mark `(fixed, not checked)` is added at the end of `description`. A failed verify has only a `description`, `verify failed: <result>`, and so does a failed extra review call, `review failed: <result>`.

| End of the run | Items |
|---|---|
| `DONE` | none, an empty list |
| after a final-pass fix check | what the check left open |
| no fix check ran, not `DONE` | from the last completed pass: confirmed in-scope findings not fixed, a failed verify, and the marked fixes; plus a failed extra review call |

A below-threshold finding is never an item. A missing field means "not reported", never "nothing open". The list is returned to the caller and never enters the stage marker. The tally does not read it.
