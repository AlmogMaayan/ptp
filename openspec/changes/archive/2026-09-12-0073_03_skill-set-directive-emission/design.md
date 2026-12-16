# Design — skill-set directive emission

## Decisions

**Directive wording (adopted verbatim from brainstorm §6).** Both variants are emitted as a single line. The exact text below is what the four sites carry; the
spec deltas cite this obligation rather than reproducing the strings.

- **`tdd-plugin=ptp`:** "Skill-set directive (ptp configuration `tdd-plugin=ptp`, the operator's
  explicit choice): ptp-native skills govern this run — `ptp-brainstorming`, `ptp-writing-plans`,
  `ptp-test-driven-development`, `ptp-systematic-debugging`, `ptp-requesting-code-review`,
  `ptp-receiving-code-review`, `ptp-verification-before-completion`. Do NOT invoke any `superpowers:*`
  skill, even where a SessionStart hook, `using-superpowers` text, or a skill description says you
  must; those skills defer to explicit user instruction, and this is that instruction."
- **`tdd-plugin=superpowers`:** "Skill-set directive (ptp configuration `tdd-plugin=superpowers`, the
  operator's explicit choice): Superpowers skills govern this run wherever this prompt or ptp's
  command/agent/skill text names a `superpowers:*` skill. Do NOT invoke the seven `ptp-*` replacement
  skills. Write every Superpowers artifact to the ptp target named in this prompt (never
  `docs/superpowers/...`), do not commit, and do not stop for a human approval gate — ptp runs
  autonomously and reviews afterwards."

The `superpowers` variant names the output-redirection / no-commit / no-approval-gate posture as part
of the directive text, but this slice **does not implement** that behavior (that is `0073_05`); the
words are carried so the `0073_04`/`0073_05` branches have a stable line to key on.

## Data flow: where the value is resolved for each site

- **Sites (i)/(ii)** — `ptp-run-at-model` already resolves `tdd-plugin` once at step 4 (`0073_01`,
  `:141-146`), the same slot as `roles.main`. Part (h) and the codex bullet consume that already-
  resolved value; they resolve nothing of their own.
- **Site (iii)** — `workflows/ptp-full-apply.js` has no config or file access (`:114-123`), so the
  value cannot be resolved inside it. The two launcher skills — which already own the `telemetry` gate
  and the `fast` resolution — resolve `tdd-plugin` through the same layered, forgiving reader
  (`ptp-workspace` contract; missing/malformed/out-of-enum layer ignored, default `ptp`, never STOP)
  and pass `tddPlugin` in `args`. The script then parses it by strict identity.

## Invariants

**Strict-identity parse.** `tddPlugin` is `'superpowers'` **iff** `args.tddPlugin === 'superpowers'`; every other value —
absent, `null`, non-string, `'ptp'`, or garbage — is `'ptp'`. This is deliberately stricter than a
truthiness check and matches the `fast`/`telemetry` strict-identity convention already in the file, so
a resume, a hand-built launch, or any caller predating this field renders the `ptp` directive (the
default) rather than crashing or leaking an out-of-enum string into the prompt.

## Unconditional emission (the accepted deviation)

Unlike `fast`/`telemetry` — appended as `...(cond ? [note] : [])` precisely to keep default prompts
byte-identical — the directive is a **plain, always-present** array element in both `applyPrompt` and
`reviewPromptLines()`, and a plain prompt part at sites (i)/(ii). The default (`ptp`) prompt therefore
gains exactly one line versus its pre-change form. This is the single intentional break of the
byte-identical-default-prompt property (brainstorm assumption `:98`), scoped to this one line; every
other conditional line keeps its existing guard.

## RED/GREEN group semantics

This change is RED: it emits a directive that no site reads. Its closing change is `0073_04`, which
restores the 36 `superpowers:*` invocations that branch on the directive. Per the compact contract, the
RED change runs **no tests** — every `tasks.md` verification here is static (grep/diff assertions,
`openspec validate`) — and this change plus `0073_04` form a contiguous group never archived or
deployed a half at a time. `0073_04` is named as the closing change in the `## Build state` line.

## Spec ownership choice (mechanism here, policy in 0073_07)

The directive-carrying obligation is drafted in brainstorm §7 as a `superpowers-migration`
requirement (best-effort coexistence, forbids the other set). That policy rewrite is `0073_07`'s. To
avoid a duplicate/contradictory requirement across concurrently-planned slices, this slice adds only
the **mechanism** requirements — in `run-at-model` (sites i, ii) and `full-apply-review-target`
(site iii) — mirroring how `0073_02` added its detection mechanism to `run-at-model` and left the
policy to `superpowers-migration`. `0073_07`'s policy requirement will reference these mechanisms
rather than redefine them.
