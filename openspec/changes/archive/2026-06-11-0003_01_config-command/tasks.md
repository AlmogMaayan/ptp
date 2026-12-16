# Tasks — `/ptp:config` interactive config editor

> Implementation is markdown authoring (command + skill) plus a README entry. No executable code,
> so "tests" are `openspec validate` + manual scenario walkthroughs mapped from the spec deltas.

## 1. Author the `ptp-config` skill

- [x] 1.1 Create `skills/ptp-config/SKILL.md` with frontmatter `name: ptp-config` and a one-line
  `description` covering the interactive config-edit flow.
- [x] 1.2 Document the **parameter registry** (currently one entry: `codex.mode` → label "Use
  Codex for review", jsonPath `["codex","mode"]`, values `auto`/`required`/`off`, default `auto`)
  with the value descriptions from `design.md`, matching the README `codex.mode` semantics.
- [x] 1.3 Document **step 1 — target selection** via AskUserQuestion (user/global vs project) and
  **path resolution**: global = home dir `~/.claude/ptp/config.json`; project = `git rev-parse
  --show-toplevel` + `/.claude/ptp/config.json`, with the not-in-a-repo CWD fallback noted.
- [x] 1.4 Document **step 2 — parameter selection** including the single-parameter rule: when the
  registry has exactly one entry, skip the menu, announce the parameter, and proceed.
- [x] 1.5 Document **step 3 — read + show current value**, including the invalid-JSON STOP (do not
  clobber), the empty/whitespace ⇒ `{}` handling, and the **wrong-shape STOP**: if the parsed root
  is not a JSON object, or `codex` exists but is not an object, STOP and report without overwriting
  (absent parents are created as empty objects — that is not clobbering).
- [x] 1.6 Document **step 4 — value selection** via AskUserQuestion offering exactly `auto`,
  `required`, `off` with one-line descriptions; never write an out-of-enum value.
- [x] 1.7 Document **step 5 — safe merge-write**: set only the targeted jsonPath, preserve all
  other keys (notably `deploy`) as data (semantic, not byte-for-byte — re-serialization MAY
  normalize indentation/ordering), create dir/file if absent, pretty-print (2-space) JSON, no-op
  report when already set.
- [x] 1.8 Document **step 6 — report** the absolute path written and the new value.
- [x] 1.9 Add a **Hard rules** section: never commit/push/stage; never overwrite malformed JSON;
  never write an out-of-enum value; never touch keys other than the selected parameter; this is an
  ordinary interactive command (AskUserQuestion is allowed — it is not part of the autonomous
  plan/apply pipeline).

## 2. Author the `/ptp:config` command

- [x] 2.1 Create `commands/config.md` with frontmatter: `description` (interactively set ptp config
  — `codex.mode` in user/global or project `config.json`) and `argument-hint` (no arguments —
  fully interactive).
- [x] 2.2 Body: a thin entry point that invokes the `ptp-config` skill and defers all methodology
  to it (mirror the `commands/deploy.md` → `ptp-deploy` style — do not restate the skill's steps).
- [x] 2.3 Include a short **Hard rules** block consistent with the skill (no commit/push; no
  malformed-file clobber; enum-only).

## 3. Document the command in the README

- [x] 3.1 In `README.md`, add a `/ptp:config` entry near the Configuration section (and/or the
  command quick-reference), describing the guided target → parameter → value flow and that it
  writes the same `~/.claude/ptp/config.json` / `<repo>/.claude/ptp/config.json` files the
  Configuration section documents.

## 4. Validate

- [x] 4.1 Run `npx -y openspec validate 0003_01_config-command --strict` and fix any errors
  without changing the agreed direction.

## 5. Verification (maps to proposal Success criteria)

- [x] 5.1 Manually walk: missing file → `/ptp:config` creates dir + file with just
  `{ "codex": { "mode": "<chosen>" } }`.
- [x] 5.2 Manually walk: file with a pre-existing `deploy` block → after a `codex.mode` write the
  `deploy` block and other keys are intact (before/after diff).
- [x] 5.3 Manually walk: malformed JSON file → command STOPs and reports, file unchanged.
- [x] 5.3a Manually walk: wrong-shape JSON → a non-object root (`[]`, a string, a number like
  `42`, `null`) and a non-object `codex` value (`{"codex":"auto"}`) each cause a STOP-and-report,
  file unchanged.
- [x] 5.4 Manually walk: value selection offers only `auto`/`required`/`off`; the chosen value is
  written verbatim; an already-set value reports a no-op.
- [x] 5.5 Confirm the command reports the absolute path and new value, and that
  `npx -y openspec validate 0003_01_config-command --strict` passes.
