# Proposal — `/ptp:config` interactive config editor

## Why

ptp's layered config (`~/.claude/ptp/config.json` + `<repo>/.claude/ptp/config.json`) can today only be set by hand-editing JSON — users must know the path, the exact schema, the valid enum values, and must merge changes without clobbering the `deploy` block. A guided command makes the one knob users actually flip (`codex.mode`) discoverable and safe to set.

## What Changes

- Add a new `/ptp:config` slash command (`commands/config.md`) — a thin entry point that delegates to a new skill.
- Add a `ptp-config` skill (`skills/ptp-config/SKILL.md`) holding the interactive flow, a small parameter registry, path resolution, current-value display, and a safe merge-write methodology (preserve existing keys; refuse to overwrite malformed JSON; create file/dir if absent).
- The flow: select **target** (user/global or project) → select **parameter** (currently only `codex.mode`, "Use Codex for review") → select **value** (`auto` / `required` / `off`) → write the chosen value into the chosen file, merged into existing JSON.
- Document `/ptp:config` in `README.md` near the existing Configuration section.

## Context

ptp reads optional config from two layers — global `~/.claude/ptp/config.json` and project `<repo>/.claude/ptp/config.json`, project overriding global key-by-key (`README.md` §Configuration). The only skill that reads the file at runtime today is `skills/ptp-deploy/SKILL.md` (lines 60–74), which notes it is "the same files `codex.mode` uses". `codex.mode` (`auto` | `required` | `off`, default `auto`) governs whether the dual-reviewer orchestrators use the Codex CLI; it is documented in `README.md` but has no writer.

The gap: setting it means hand-editing JSON with full knowledge of the schema and a careful merge that preserves the `deploy` block. There is no guided, schema-aware front door.

ptp commands are markdown prompts, not code: a command file (`commands/<name>.md`) delegates methodology to a skill (`skills/<name>/SKILL.md`), and file writes are performed by Claude with the Read/Write/Edit tools. This change follows that established `deploy.md` → `ptp-deploy` pattern.

## Goals

- Running `/ptp:config` guides the user target → (parameter) → value and writes the correct file.
- The writer **merges**: an existing `deploy` block and any other keys survive untouched.
- A missing file/dir is created containing only `{ "codex": { "mode": "<chosen>" } }`.
- A malformed (unparseable) existing file is **never** overwritten — the command stops and reports.
- A wrong-shape file — valid JSON whose root is not an object, or whose existing `codex` value is not an object — is likewise never overwritten; the command stops and reports.
- Only `auto` / `required` / `off` can be written for `codex.mode`.
- The command echoes the absolute path it resolved and the value it wrote.

## Non-goals

- Editing the `deploy` block or any key other than `codex.mode`. The parameter registry is built to grow, but only `codex.mode` ships now.
- Displaying a cross-layer *effective merged* value (global+project). The command shows the single target file's current value; cross-layer resolution is an unchanged reader concern.
- Changing how any consumer reads config, or closing the orchestrator-vs-`codex.mode` doc/impl gap (orchestrators currently treat Codex as hard-required regardless of mode — out of scope).
- A non-interactive/argument-driven form (`/ptp:config codex.mode off`). YAGNI for now.
- Version bump of `plugin.json` / `marketplace.json` (a release/deploy concern) and any auto-commit of the user's config change.

## Alternatives considered

- **Command-only (no skill).** Put the whole flow + merge methodology in `commands/config.md`. *Rejected:* the safe read-merge-write methodology (path resolution, deep-merge, preserve-keys, invalid-JSON refusal) is non-trivial and reusable — exactly what ptp factors into a skill — and a skill gives one canonical config-IO description that future parameters can reference. Low blast radius either way, but consistency + extensibility win.
- **Thin command + `ptp-config` skill.** *Chosen.* Matches the `deploy.md` → `ptp-deploy` convention; the parameter registry lives in one place so adding a second parameter later is a localized edit.
- **Free-form dotted-key editor (`/ptp:config <key> <value>`).** Maximally general. *Rejected:* no guardrails, no enum validation, worse UX than guided selection, and it invites writing schema-invalid config. The guided, schema-aware menu is the entire value.

## Design

**Files.** `commands/config.md` (thin: frontmatter + "invoke the `ptp-config` skill" + hard rules). `skills/ptp-config/SKILL.md` (methodology). `README.md` (one entry documenting the command).

**Flow (in the skill), via the harness AskUserQuestion tool:**
1. **Target select** — two options: *User / global* (`~/.claude/ptp/config.json`) and *Project* (`<repo>/.claude/ptp/config.json`). Resolve the absolute path: global via home dir; project via `git rev-parse --show-toplevel` (fallback to CWD, noted, if not in a repo).
2. **Parameter select** — driven by a **parameter registry** in the skill. With exactly one registered parameter (`codex.mode`), the menu is skipped (AskUserQuestion requires ≥2 options); the skill announces the parameter and proceeds. When a second parameter is added, the menu appears automatically.
3. **Read + show current value** — read the resolved target file; show the current `codex.mode` (or "unset → default `auto`"). If the file exists but is **not valid JSON**, STOP and report — do not clobber.
4. **Value select** — three options: `auto` (default), `required`, `off`, each with a one-line description matching the README semantics.
5. **Merge-write** — parse existing JSON (empty/whitespace file ⇒ `{}`). Before setting the path, refuse to write (STOP + report, no overwrite) if the parsed root is not an object or if an existing `codex` parent is not an object — replacing a present non-object value would clobber data; absent parents are created as empty objects. Otherwise set `codex.mode` to the chosen value, preserve all other keys (semantically — re-serialization may normalize layout), create parent dirs + file if absent, write back pretty-printed JSON. Idempotent: if already set, report a no-op.
6. **Report** — the absolute path written and the new value.

**Why interactive is allowed here:** only the plan/apply pipeline is autonomous. `/ptp:config` is an ordinary user-facing command (like the harness `/config`) and uses AskUserQuestion deliberately.

## Risks & edge cases

- **Clobbering user JSON** — mitigated by read-merge-write plus invalid-JSON refusal: a present-but-unparseable file is never overwritten (it may hold hand-edits/comments). Empty or whitespace-only file is treated as `{}` and safely populated.
- **Wrong-shape JSON on the target path** — a file that parses as valid JSON but whose root is not an object (`[]`, a string, `null`), or where `codex` exists but is not an object (`{"codex":"auto"}`), also cannot accept a `codex.mode` key. The writer treats this like the malformed case: STOP and report without overwriting (replacing a present non-object value would destroy data). Absent parents are created as empty objects — that is not clobbering.
- **"Preserve" means semantic, not byte-for-byte** — the write re-serializes as pretty-printed JSON, so indentation and key ordering may be normalized; all other keys/values are preserved as data. Layout drift is expected and harmless; comments cannot survive (strict JSON has none, and a commented file fails the parse first).
- **Wrong file targeted** — mitigated by echoing the absolute resolved path and current value before writing, and confirming what was written where after.
- **Home dir / repo-root resolution on Windows** — global uses the home dir (`C:\Users\<user>\.claude\ptp\config.json`); project uses `git rev-parse --show-toplevel`. Not-in-a-repo falls back to CWD and is noted.
- **Out-of-enum value** — impossible: only the three enum options are offered.
- **Concurrent edits** — out of scope (single-user interactive edit).

## Impact

- **Spec capabilities:** adds a new `config` capability (`openspec/changes/0003_01_config-command/specs/config/spec.md`). No existing capability is modified.
- **Backwards compatibility:** N/A — pre-production; purely additive. No consumer reads change.
- **Docs:** `README.md` gains a `/ptp:config` entry; the Configuration section's schema is unchanged.
- **Telemetry / migration:** none.

## Success criteria

- `/ptp:config` walks target → (parameter) → value and writes the correct, absolute-path-confirmed file.
- An existing `deploy` block and any other keys survive a write untouched (verified by before/after diff of a populated file).
- A missing file/dir is created with exactly `{ "codex": { "mode": "<chosen>" } }`.
- A malformed existing file — or a wrong-shape one (non-object root, or a non-object `codex` value) — causes a STOP-and-report, not an overwrite.
- Only `auto` / `required` / `off` are writable for `codex.mode`.
- `npx -y openspec validate 0003_01_config-command --strict` passes.

## Source

- Brainstorm: `E:\git\AlmogMaayan\ptp\openspec\changes\0003_01_config-command\brainstorm.md`
- Schema reference: `README.md` §Configuration (`codex.mode`, layered global+project).
- Pattern reference: `commands/deploy.md` → `skills/ptp-deploy/SKILL.md` (command→skill delegation; config read at `skills/ptp-deploy/SKILL.md:60-74`).
