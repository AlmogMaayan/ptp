# Design — 0010_01_configurable-review-iteration-cap

## Component map

```
ptp config (layered)                       ptp-review-loop (skills/ptp-review-loop/SKILL.md)
  ~/.claude/ptp/config.json   ── global ──▶   resolve MAX_ITERATIONS at loop start:
  <repo>/.claude/ptp/config.json ─ project ─▶    review.maxIterations  (project overrides global)
        { "review": { "maxIterations": <int> } }   default 5; positive-integer-or-default
                                                    │
                                                    ▼
                          loop runs up to MAX_ITERATIONS → ITERATION CAP REACHED
                                                    ▲
   commands/review-loop.md            ────────────┘  (verbiage only: "configured cap (default 5)")
   commands/codex-review-loop.md
   commands/review-plan-loop.md
   commands/codex-review-plan-loop.md
```

The four `/ptp:*-loop` commands invoke `ptp-review-loop` (with `kind`/`reviewer`). The skill owns
the loop semantics and, with this change, owns resolving the cap from layered config — exactly as
`ptp-codex-mode` owns resolving `codex.mode`. The commands only carry human-facing verbiage about
the cap; they do not re-implement the resolution.

## Resolution (mirror `ptp-codex-mode`)

The new resolver section in `ptp-review-loop/SKILL.md` mirrors the `ptp-codex-mode` "Resolution"
block one-to-one, swapping the key and the validity test:

```
maxIterations = 5                                   # default
for path in [ ~/.claude/ptp/config.json,            # global first
              <repo>/.claude/ptp/config.json ]:      # then project (overrides)
    if file exists and parses as JSON
       and obj.review?.maxIterations is a positive integer (>= 1):
        maxIterations = obj.review.maxIterations
# any missing file / missing key / parse error / invalid value → leave the prior value
# (ultimately 5 if nothing valid is found) — never throw, never STOP
```

**Reader posture (carried verbatim from `ptp-codex-mode`): never crash, never STOP over a config
typo.** A missing file, a missing key, unparseable JSON, or an invalid value all resolve to `5` (or
to whatever the prior layer validly set). This is identical to how `ptp-codex-mode` reads its
`codex.mode` and how `ptp-deploy` reads its `deploy` block — the reader tolerates; only the writer
(`ptp-config`, slice 02) protects against clobbering a malformed file.

## Validity test (the one difference from `codex.mode`)

| Aspect | `codex.mode` | `review.maxIterations` |
|--------|--------------|------------------------|
| JSON shape | `{ "codex": { "mode": <str> } }` | `{ "review": { "maxIterations": <int> } }` |
| Valid value | enum membership `{auto, required, off}` | positive integer `>= 1` |
| Upper bound | n/a | none enforced (YAGNI) |
| Invalid layer → | ignore the layer; prior valid layer or default `auto` | ignore the layer; prior valid layer or default `5` |
| Failure response | silently fall back; never STOP | silently fall back; never STOP (identical) |

"Positive integer `>= 1`" rejects: a non-integer (`5.5`), a JSON string (`"5"`), zero or negative
(`0`, `-1`), a boolean (`true`), and any wrong type. Each such value causes its layer to be ignored —
the prior valid layer remains in force, and the cap is the default `5` only when no layer is valid.

## When resolution happens

Resolved **once, at the start of a loop run**, then held fixed for the duration — the value becomes
the constant it is today. No mid-loop re-read. This keeps the per-iteration cap-check semantics
(step (a): increment `iteration`; if `iteration > MAX_ITERATIONS`, abort to `ITERATION CAP REACHED`)
byte-for-byte unchanged except that `MAX_ITERATIONS` is now a resolved value rather than a literal.

## Edits to `skills/ptp-review-loop/SKILL.md`

1. **State-table row.** Change
   `| MAX_ITERATIONS | 5 | constant (not configurable in v1) |`
   to describe `MAX_ITERATIONS` as *resolved from `review.maxIterations` (layered config) at loop
   start; default 5; held fixed for the run*.
2. **New resolution subsection.** Add a short section (modeled on `ptp-codex-mode`'s "Resolution")
   documenting the global-then-project read, the positive-integer validity test, the default 5, and
   the "never throw, never STOP" posture.
3. **Hard rule.** Replace
   "**Iteration cap is fixed at 5.** There is no `--max-iterations` flag in v1. If the cap is hit,
   report and stop — do not silently increment past it."
   with a rule stating the cap is resolved from `review.maxIterations` (layered config, default 5),
   there is **no** `--max-iterations` CLI flag, and — unchanged — if the cap is hit the loop reports
   and stops, never silently incrementing past it.
4. **Frontmatter description.** The current description says "iteration cap (5)". Update it to
   reflect the configurable cap (default 5) so the description does not contradict the body.

## Edits to the four loop command files

For each of `commands/review-loop.md`, `commands/codex-review-loop.md`,
`commands/review-plan-loop.md`, `commands/codex-review-plan-loop.md`:

- Intro line "…iteration cap (5)…" → "…the configured iteration cap (default 5)…".
- Hard rule "Iteration cap is **5** and is not configurable." → "Iteration cap is configurable via
  `review.maxIterations` in ptp config; default 5." (For the two Codex command files that also carry
  the Codex stdin rule, leave that rule untouched.)
- The frontmatter `description` lines for `codex-review-loop.md` and `codex-review-plan-loop.md` also
  contain "iteration cap (5)"; update them to "configured iteration cap (default 5)" for
  consistency.

No other behavior in these files changes.

## Slice boundary

Do **not** modify `skills/ptp-config/SKILL.md` or `commands/config.md`. Slice 02 adds
`review.maxIterations` to the interactive editor and the parameter registry. Slice 01 makes only the
**reader** (`ptp-review-loop`) honor the key; a user sets the value by hand-editing the JSON in this
slice, exactly as they could for `codex.mode` before it gained an editor entry.

## Error handling

| Situation | Behavior |
|-----------|----------|
| No config file (global or project) | Cap = default 5. |
| Config file exists but no `review` key / no `maxIterations` | Cap = default 5. |
| Config file is unparseable JSON | That layer is skipped; cap = prior valid value or default 5. Never STOP. |
| `review.maxIterations` is a string (`"5"`), float (`5.5`), `0`, negative, boolean, or wrong type | Invalid → that layer is ignored; cap = prior valid layer's value or default 5. Never STOP. |
| Both layers valid | Project value wins (key-by-key override). |
| Valid positive integer (any size) | Honored; no upper bound. |

## Test plan

These are documentation (markdown) artifacts — there is no executable test suite. Verification is by
contract review of the markdown plus the OpenSpec validation:

- Confirm `skills/ptp-review-loop/SKILL.md` has the new resolution subsection mirroring
  `ptp-codex-mode`, the updated state-table row, and the rewritten hard rule, and that the
  "never throw, never STOP" posture sentence is present.
- Confirm no "fixed at 5", "not configurable", or "(5)" cap wording remains in the skill or the four
  command files (grep).
- Confirm the four command files describe "the configured iteration cap (default 5)" and
  `review.maxIterations`.
- Confirm `skills/ptp-config/SKILL.md` and `commands/config.md` are unchanged (git status / diff).
- `npx -y openspec validate 0010_01_configurable-review-iteration-cap --strict` passes.

## Rollback

Purely additive, markdown-only. Rollback = revert `skills/ptp-review-loop/SKILL.md` and the four
command files to their hardcoded-5 wording and delete the change folder. No data or state migration;
default 5 means no runtime behavior depends on the new key being present.
