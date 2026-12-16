# Brainstorm — `/ptp:config` interactive config editor (0003_01_config-command)

> Autonomous brainstorm produced by `/ptp:plan` (no user Q&A; assumptions documented inline).

## Context / current state

ptp reads optional layered config from two files (project overrides global, key-by-key):

| Layer | Path |
|-------|------|
| Global / user | `~/.claude/ptp/config.json` |
| Project | `<repo>/.claude/ptp/config.json` |

Today the **only documented way to set these** is to hand-edit the JSON. The schema (README §Configuration) is:

```json
{
  "codex": { "mode": "auto" },          // auto | required | off  (default auto)
  "deploy": { "mergeMethod": "squash", "maxFixRounds": 3, "workflow": null, "inputs": {} }
}
```

`codex.mode` governs whether the dual-reviewer orchestrators use the Codex CLI. Consumers: `README.md` documents it; `skills/ptp-deploy/SKILL.md` is the only skill that currently *reads* the file at runtime (for its `deploy` block) and explicitly notes it is "the same files `codex.mode` uses". There is no helper to *write* the file.

**Gap:** users must know the exact path, JSON shape, and valid enum values, and must hand-merge without clobbering the `deploy` block. Error-prone and undiscoverable.

## The idea

A `/ptp:config` command that walks the user through editing the config interactively:

1. **Select target** — user/global (`~/.claude/ptp/config.json`) or project (`<repo>/.claude/ptp/config.json`).
2. **Select parameter** — currently only "Use Codex for review" (`codex.mode`).
3. **Select value** — `auto` / `required` / `off`.
4. **Write** the chosen value into the chosen file, **merging** into existing JSON without losing other keys (notably the `deploy` block), creating the file/dir if absent.

This is a *writer* counterpart to the existing *reader* behavior, and a discoverable front door to a schema that today lives only in the README.

## Mechanism (how ptp commands work)

ptp commands are **markdown prompts**, not code. A command file (`commands/<name>.md`) is a Claude Code slash command; a skill (`skills/<name>/SKILL.md`) holds reusable methodology a command delegates to. The "write" is performed by Claude using Read + Write/Edit tools (read JSON → merge in-context → write back). No external script/binary is added. This matches every other ptp command (`deploy.md` → `ptp-deploy` skill, etc.).

Interactivity is via the harness **AskUserQuestion** tool. This is legitimate here: only the *plan/apply pipeline* is autonomous; the command being authored is a normal user-facing interactive command (like the harness `/config`).

## Approaches considered

### A. Command-only (no skill)
Put the whole flow + merge methodology inside `commands/config.md`.
- **Pros:** one fewer file; everything in one place.
- **Cons:** the safe read-merge-write methodology is non-trivial (path resolution, deep-merge, preserve-keys, invalid-JSON refusal) and is exactly the kind of reusable contract ptp factors into skills. No single source of truth for config IO.

### B. Thin command + `ptp-config` skill  ← CHOSEN
`commands/config.md` is a thin entry point (frontmatter + "invoke the `ptp-config` skill" + hard rules). `skills/ptp-config/SKILL.md` owns the interactive flow, the config schema/registry, path resolution, and the safe merge-write methodology.
- **Pros:** matches ptp's command→skill convention (`deploy`→`ptp-deploy`); establishes a canonical config-IO description that future params and other commands can reference; keeps the schema registry in one place so adding a second parameter later is a localized edit.
- **Cons:** two files instead of one. Worth it — consistency + extensibility.

### C. Free-form config editor (arbitrary key/path)
Accept a dotted key path and value as arguments and set anything.
- **Pros:** maximally general.
- **Cons:** no guardrails — easy to write invalid schema; no enum validation; worse UX than guided selection. Rejected (YAGNI + safety). The guided menu is the point.

**Decision: B.** Guided, schema-aware, thin-command-plus-skill.

## Key design decisions & assumptions

- **Single-parameter step.** AskUserQuestion requires ≥2 options. With only `codex.mode` defined today, the parameter-selection question can't be a 2-option menu. **Assumption/decision:** when exactly one parameter is registered, skip the parameter question, announce the parameter being set, and go straight to value selection. The skill carries a small **parameter registry**; when a second parameter is added the menu appears automatically. (Forward-compatible, no awkward one-item menu.)
- **Show current effective value.** Before asking for the new value, read the target file and show the current value (or "unset → default `auto`"). Improves UX and confirms the right file is being edited.
- **Merge, never clobber.** Read existing JSON, set only `codex.mode`, preserve every other key (`deploy`, unknown keys). Create parent dirs + file if absent.
- **Invalid-JSON safety (writer ≠ reader).** The *reader* falls back to defaults on a malformed file, but a *writer* must NOT overwrite a malformed-but-meaningful file (it may hold the user's hand-edits). **Decision:** if the existing file is present but not parseable as JSON, STOP and report; do not clobber. Offer to let the user fix it. Empty file (0 bytes / whitespace) is treated as `{}` and is safe to populate.
- **Path resolution.** Global = home dir (`~` → `C:\Users\<user>\.claude\ptp\config.json` on Windows / `$HOME/.claude/...` elsewhere). Project = `git rev-parse --show-toplevel` + `/.claude/ptp/config.json`. If not in a git repo, project target falls back to CWD and is noted.
- **Enum validation.** Only `auto` / `required` / `off` are offered; the writer never writes an out-of-enum value.
- **Idempotent.** Setting the value already present is a no-op write (report "already set to X").
- **No version bump / no auto-commit.** Authoring this command does not bump `plugin.json`/`marketplace.json` (release concern, handled at deploy) and the command never commits the user's config change.

## Non-goals

- Editing the `deploy` block or any key other than `codex.mode` (the registry is built to grow, but only `codex.mode` ships now).
- Reading/merging the two layers for *display* of an effective merged value across global+project (we show the single target file's value). Cross-layer effective resolution is a reader concern, unchanged.
- Changing how any consumer *reads* config or closing the orchestrator/`codex.mode` doc-vs-impl gap.
- A non-interactive/argument-driven form (`/ptp:config codex.mode off`). Could be added later; YAGNI now.

## Risks & edge cases

- **Clobbering user JSON** — mitigated by merge + invalid-JSON refusal (never overwrite unparseable file).
- **Wrong file targeted** — mitigated by echoing the absolute resolved path + current value before writing, and a final confirmation of what was written where.
- **Home dir / repo root resolution on Windows** — use the harness's home and `git rev-parse --show-toplevel`; note fallback when not in a repo.
- **Trailing-comments / JSON5** — config is strict JSON; if a user added comments it won't parse → caught by invalid-JSON refusal (safe).
- **Concurrent edits** — out of scope; single-user interactive edit.

## Success criteria

- Running `/ptp:config` walks target → (parameter) → value and writes the correct file.
- An existing `deploy` block (and any other keys) survive the write untouched.
- A missing file/dir is created with just `{ "codex": { "mode": "<chosen>" } }`.
- A malformed existing file is **not** overwritten — the command stops and reports.
- Only `auto`/`required`/`off` can be written.
- The command reports the absolute path written and the new value.

## Chosen direction (summary)

Add `commands/config.md` (thin) + `skills/ptp-config/SKILL.md` (methodology with a parameter registry, path resolution, current-value display, guided AskUserQuestion flow, and safe merge-write incl. invalid-JSON refusal). Document the command in `README.md` alongside the existing Configuration section. No code, no tests beyond manual verification; spec delta lives in a new `config` capability.
