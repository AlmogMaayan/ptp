## Decisions

The exact text is fixed here, so the apply step transcribes it and makes no wording choice.

The outcome lives in `references/opus-recut.md`, because only the pass sets it.  The render rule lives in `SKILL.md`, because it must load when the pass never ran.

A slice the pass never walked gets a line whatever its rating.  The pass read no rating for it, and reading `effort.md` at report time would break the in-session rule (`skills/ptp-full/SKILL.md:281`).

### `skills/ptp-full/references/opus-recut.md`: append a new last section

```text
## Report outcomes

The pass keeps one outcome in the session for each slice it walks, a slice spliced in during the pass included.  It sets the outcome when it leaves that slice.  The *Opus re-cut* report section of `skills/ptp-full/SKILL.md` renders these outcomes and never reads them from a file.

A successful split's outcome is `split into <child ids>`.  Every other walked slice's outcome is `not split, because <reason>`, with one of these reasons:

- `effort.md line 1 is missing or unparseable` — Phase B will apply it as `opus.high`.
- `already sonnet` or `already haiku` — line 1 names that model.  The report prints no line for these two.
- `opus.xhigh`.
- `id already re-cut`, `over-cap lock`, `depth cap` or `growth cap` — the guard or cap that declined it.
- `no container brainstorm.md`.
- `declares RED`, or `closing change of <RED id>`.
- `no size signal`.
- `fallback, plan kept`.
- `no pre-call snapshot` — the *Failure* listing could not be taken.
- `failed attempt: <reason the re-cut reported>` — the implementation-already-started STOP, a failure that changed nothing, or a failure that STOPs the run, even after a cut.
- `kept opus child of split parent <X>` — a descendant of opus split `<X>` from this invocation whose line 1 is `opus`.
```

### `skills/ptp-full/SKILL.md:215`: replace the last sentence

Old: `An opus-trigger decline stops no lineage, so it reports and recommends nothing.`

```text
An opus-trigger decline stops no lineage and recommends nothing, and no section but *Opus re-cut* names it.
```

### `skills/ptp-full/SKILL.md:303-304`: replace the closing clause

Old: `` and a decline that never reached `/ptp:plan-multiple` is not named. ``

```text
and a decline that never reached `/ptp:plan-multiple` is named in no section but *Opus re-cut*.
```

### `skills/ptp-full/SKILL.md`: a new bullet after the *Auto re-cut slices* bullet (ends at `:305`), last in *Terminal report*

```text
- **Opus re-cut** — rendered on **every** report once Phase A has started: each Phase A step-1
  STOP, each opus-pass STOP, each plan-convergence STOP, and the ran-to-completion / apply-phase halt report, beside
  *Auto re-cut slices*, whose rule above is unchanged. The Phase 0 STOP and the `required` +
  `codex` missing report render none. One line per slice, in ascending change id order: each slice
  the opus pass walked whose `effort.md` line 1 is `opus`, missing or unparseable, as
  `<id>: split into <child ids>` or `<id>: not split, because <reason>`, with the outcome the pass
  kept (`skills/ptp-full/references/opus-recut.md`, *Report outcomes*); each slice a step-1 STOP or
  a pass STOP left unwalked, as `<id>: did not run`; and each slice spliced in after the pass ended,
  as `<id>: not checked`. A walked slice keeps its line after a later re-cut replaces it. Then one
  summary line counting the lines above: `Opus re-cut: <s> split, <n> not split, <d> did not run, <c> not checked`.
  With no slice ids the section is the line `Opus re-cut: did not run` alone. Every line comes from
  in-session state, never from a file, as the tally rule above does.
```

### `README.md:210` and `README.md:211`: replace `and a declined attempt is a no-op` in each row

```text
and a declined attempt is a no-op; once Phase A starts, the final report has an *Opus re-cut* section with per-slice outcomes and a summary line
```

### `README.md`: a new changelog row directly above the `| **0.41.1** |` row (`README.md:395`)

```text
| **0.42.0** | `/ptp:full`, `/ptp:full-plan`, backlog runs and `/ptp:prompt-write-and-full` show the opus re-cut outcome. The `ptp-full` terminal report gains an *Opus re-cut* section on every report once Phase A has started, beside *Auto re-cut slices*, whose rule is unchanged. It prints one line per slice the pass walked whose `effort.md` line 1 is `opus`, missing or unparseable: `split into <ids>`, or `not split, because <reason>`, with the reasons named in `skills/ptp-full/references/opus-recut.md`. A slice a STOP left unwalked reads `did not run`, and a slice added after the pass reads `not checked`. One summary line closes the section; with no slice ids it is `Opus re-cut: did not run` alone. The Phase 0 STOP and the Codex-missing report show none. Every line comes from the run itself, never from a file, so a declined opus slice is no longer silent (0106_01). |
```

## Invariants

- The README insertions hold no `|` inside a cell, so no table gains a column.

- The changelog row is one physical line, and no existing row changes.

- Each manifest changes only its version string, `0.41.1` to `0.42.0`.

- The *Auto re-cut slices* render condition (`SKILL.md:286-288`) and `opus-recut.md:1-30` keep their text.
