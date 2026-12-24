## Decisions

**Two inputs, `target` and `review-target`.**  `ptp-brainstorm-full` keeps `target` for Phase A and gains `review-target` for Phase B.  The old name stays valid for the brainstorm run, and only the review run needs a new one.  Rejected: `brainstorm-target` plus `review-target`, which renames a working input.

**The outer session resolves both inputs.**  The skill never scores and never reads `models.brainstorm`.  `/ptp:brainstorm-full` and `/ptp:full` Phase 0 each resolve the pair once.  Each input carries its source, because the skill prints both target lines.

| Source | `target` | `review-target` |
|---|---|---|
| valid `model:` token (`/ptp:brainstorm-full` only) | token | token |
| else valid `models.brainstorm` entry | entry | entry |
| else | score | `opus.high` |

**Order of the outer steps.**  Token parse, change id, target, branch guard, scout, run.  The change id comes first because the lookup of `prompt.md` and `analysis.md` needs it.  The target comes before the guard because the guard can start `ptp-branch-prep`, and the target is resolved before any spawn.  When a token or an entry sets the target, the two files are not read for scoring.

**Decompose members are the one exception to "before any spawn".**  Their scope exists only after beat 2 returns.  The outer session then scores each unpinned member from its parsed slice line, before the first member starts.  Beat 2 does not return a target, so its return grammar stays the one `/ptp:plan-multiple` owns.  Rejected: a target field in the slice line, which would fork that grammar.

**A member's target line starts with its slice id.**  0113_01's line names no run.  With several members started together, the reader could not tell the lines apart.

**The config default is 0113_01's display text.**  `scored per task` is only shown, never written.  The registry field holds one string, so the README row says that brainstorm reviews still default to `opus.high`.

## Text for the two tables of 0113_01

Row for *Input and floor* in `commands/effort.md`:

```
| brainstorm | a decompose slice's scope and dependency notes; else the token-stripped request, with the `prompt.md` and `analysis.md` found by `ptp-change-selector` §4c; never a `brainstorm.md` | `sonnet.high` |
```

Row and note for *Scored target* in `family-default-target.md`:

```
| brainstorm | the main run of `/ptp:brainstorm` and `/ptp:brainstorm-only`, Phase A of `ptp-brainstorm-full` (under `/ptp:full` too), and each `/ptp:brainstorm-decompose` member |

The one exception to *Resolution*'s "before it spawns anything": a decompose member needing a score is scored on its own, after beat 2 returns and before the first member starts. Its target line starts with its slice id.
```

## Requirements shared with 0113_01

- `config`, *The parameter registry carries per-family model entries*: 0113_01 changes the default shown for `models.prompt`.  The `MODIFIED` text here is that slice's block with `brainstorm` added, so archiving this slice second keeps it.

- `run-at-model`, *Family commands resolve their default target from the family config entry*: 0113_01 inserts the scored step there.  This change leaves that requirement alone and adds separate requirements, so it cannot overwrite 0113_01's text.

## Invariants

- The scored step can never lower a review run or beat 2.

- No agent is started to score.

- Command files cite the rubric, the scored step and the printing rule, and copy none of them.

- Under `main=codex` nothing is scored, and the printed values follow 0113_01's Codex rule.

## Risks

- 0113_01 is not applied yet, so its sections could be missing → task 1.2 stops when the rubric is absent.

- A long `analysis.md` costs outer-session tokens → it is read only when the score is needed.
