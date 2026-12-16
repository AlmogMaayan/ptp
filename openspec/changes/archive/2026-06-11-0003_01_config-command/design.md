# Design — `/ptp:config` interactive config editor

## Architecture

Two new markdown artifacts plus a README entry, following ptp's established command→skill split:

- `commands/config.md` — the slash command. Thin: frontmatter (`description`, `argument-hint`)
  + a short body that invokes the `ptp-config` skill + the hard rules. No methodology lives here.
- `skills/ptp-config/SKILL.md` — the methodology: the parameter registry, target/path resolution,
  the guided AskUserQuestion flow, the current-value read, and the safe merge-write contract.
- `README.md` — one entry documenting `/ptp:config` near the existing Configuration section.

ptp commands are prompts, not code; the "write" is performed by Claude with Read + Write/Edit at
run time. There is no new binary, script, or dependency.

## Component interactions / data flow

```
user runs /ptp:config
        │
        ▼
commands/config.md  ──invokes──▶  skills/ptp-config/SKILL.md
                                       │
            ┌──────────────────────────┼───────────────────────────────┐
            ▼                          ▼                                ▼
   (1) AskUserQuestion         (2) parameter registry          (3) Read target file
       target: user|project        (1 entry → skip menu)            show current codex.mode
            │                                                         │ invalid JSON → STOP
            ▼                                                         ▼
   resolve absolute path                                     (4) AskUserQuestion
     global: home dir                                              value: auto|required|off
     project: git toplevel                                         │
                                                                    ▼
                                                          (5) merge-write (preserve keys,
                                                              create dir/file, pretty JSON)
                                                                    │
                                                                    ▼
                                                          (6) report path + value
```

## Parameter registry (extensibility seam)

The skill carries a small registry so the command grows by data, not by new control flow:

```
parameters = [
  {
    key: "codex.mode",
    label: "Use Codex for review",
    jsonPath: ["codex", "mode"],
    values: [
      { value: "auto",     desc: "Use Codex when on PATH; degrade to Superpowers-only if missing (default)" },
      { value: "required", desc: "Require Codex; dual-reviewer commands STOP if it is missing" },
      { value: "off",      desc: "Skip Codex; run Superpowers-only" }
    ],
    default: "auto"
  }
]
```

**Single-parameter rule:** AskUserQuestion requires ≥2 options. While the registry has exactly
one entry, step (2) is skipped — the skill announces the parameter and proceeds. When a second
entry is added, the parameter menu appears automatically with no other change. This is the one
non-obvious wiring detail and is called out in both the proposal and the skill.

## Path resolution

- **Global:** the user home directory + `\.claude\ptp\config.json` (Windows:
  `C:\Users\<user>\.claude\ptp\config.json`; POSIX: `$HOME/.claude/ptp/config.json`).
- **Project:** `git rev-parse --show-toplevel` + `/.claude/ptp/config.json`. If the command is not
  run inside a git repository, fall back to the current working directory and note the fallback in
  the output so the user can confirm the location.

These are the same two files `skills/ptp-deploy/SKILL.md` (lines 60–74) reads, keeping reader and
writer pointed at one schema.

## Safe merge-write contract (the data-integrity core)

The single subtle requirement. Steps the skill MUST follow when writing:

1. If the file exists, Read it. If its contents are **non-empty and do not parse as JSON**, STOP
   and report — never overwrite (it may hold the user's hand-edits or JSON-with-comments). Empty
   or whitespace-only ⇒ treat as `{}`.
2. If the file does not exist, start from `{}` and ensure the parent directory is created on write.
3. **Validate the shape on the target path before writing.** The parsed root MUST be a JSON
   object, and every existing parent along the registry `jsonPath` (here: the `codex` value) MUST
   either be absent or itself be a JSON object. If the root parses to a non-object (`[]`, a string,
   a number, `null`), or `codex` exists but is not an object (e.g. `{"codex":"auto"}` or
   `{"codex":null}`), STOP and report **without overwriting** — same never-clobber posture as the
   malformed-JSON case (replacing a present non-object value would destroy data). Absent parents
   are created as empty objects (that is not clobbering — nothing is there to lose).
4. Set only the registry `jsonPath` (`codex` → `mode`) to the chosen value; leave every other
   top-level key (notably `deploy`) and nested key untouched.
5. If the value already equals the stored value, report a no-op (still safe to re-write
   byte-identical content, but prefer reporting "already set").
6. Write back as pretty-printed JSON (2-space indent) so the file stays human-editable. Here
   **"preserve" means semantic preservation** of all other JSON keys and values — not byte-for-byte
   formatting: re-serialization may normalize indentation and key ordering, which is expected and
   harmless (the data is unchanged; only layout may differ). Comments cannot survive (strict JSON
   has none) — a commented file would already have failed the parse in step 1. Likewise, duplicate
   object keys (which RFC 8259 says SHOULD NOT occur) collapse to the parser's last-wins value on
   re-serialization — a documented parser-normalization limit, not a guarantee this writer can make.
7. Report the absolute path and the new value.

**Reader vs writer asymmetry (deliberate):** consumers fall back to defaults on a malformed file;
the writer refuses to touch a malformed file *or one whose shape on the target path is wrong*. The
reader's job is to never crash; the writer's job is to never destroy data.

## Error handling

| Situation | Behavior |
|-----------|----------|
| Target file missing | Create dir + file with just the chosen `codex.mode`. |
| Target file empty / whitespace | Treat as `{}`, populate. |
| Target file valid JSON with other keys | Merge; preserve all other keys. |
| Target file present but invalid JSON | STOP, report parse error, do not overwrite. |
| Root parses to a non-object (`[]`, string, number, `null`) | STOP, report, do not overwrite. |
| `codex` present but not an object (`"codex":"auto"`, `"codex":null`) | STOP, report, do not overwrite (replacing it would clobber data). |
| Not in a git repo (project target) | Fall back to CWD `.claude/ptp/config.json`, note it. |
| Value already set | Report no-op. |

## Testing

This change adds markdown prompt/skill files, not executable code, so there are no unit tests.
Verification is (a) `npx -y openspec validate 0003_01_config-command --strict` for the artifacts,
and (b) manual scenarios mapped from the spec deltas, exercised during `/ptp:review`: missing file
creation, deploy-block preservation, malformed-file refusal, enum-only writes, and the
path/value report. These manual scenarios are listed as the final verification task in `tasks.md`.

## Tradeoffs

- **Skill vs command-only:** a skill is slightly more ceremony for a small feature, but it matches
  the repo convention, isolates the merge contract, and makes the registry the single growth point.
- **Interactive vs argument-driven:** guided menus are chosen for discoverability and enum safety;
  an argument-driven form is intentionally deferred (YAGNI).
