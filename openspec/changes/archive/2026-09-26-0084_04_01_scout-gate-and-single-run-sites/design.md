Spec deltas own the rules; this file names placement and literals.

## Decisions

- **Gate section.** Append `## The scout gate` to `skills/ptp-run-at-model/references/scout-prestep.md` (0084_03):
  - The token is defined by reference to `SKILL.md` § *Optional caller-side `fast:` switch*: "read `scout:` for `fast:`".
  - Four numbered deltas opening: `Absent is not \`off\``; `Only a command that names this section parses the token`; `independent of \`fast:\`, \`model:\` and \`parallel:\``; `independent of \`tdd-plugin\``.
  - A gate resolving on requests the *Brainstorm scout pre-step*.
  - `Gate off adds nothing`, then: no pre-step, no part (i), no added line, and a byte-identical spawned prompt.
  - `scripts/ptp-resolve-scout-gate.js` embodies it; the section wins.
- **Site lines.** Each file gets one added one-line paragraph. Each resolves the gate "per `ptp-run-at-model`'s `references/scout-prestep.md` § *The scout gate*" and ends `Gate off adds nothing.`
  - `commands/brainstorm.md`: after the `model:` bullets, before "Step 1 (pick the change id)": `**Scout gate (outer session, beside the \`model:\` parse).** Parse and strip \`scout:on|off\` and resolve the gate …; when it resolves on, invoke \`ptp-run-at-model\` below with its *Brainstorm scout pre-step* requested.` Adds `A \`/ptp:brainstorm-decompose\` member runs no scout.`
  - `commands/brainstorm-only.md`: directly under `## Steps`. The same line, headed `**Scout gate (outer session, a read-only token parse before the branch guard).**`, stripping "from the topic".
  - `commands/plan.md`: before "**Codex work-prompt delivery.**", headed `**Scout gate (outer session; parse and strip before the branch guard and step 1).**`. The request needs the gate on **and** *Preconditions* leaving step (a) to brainstorm inline, judged by file presence only (no source; a full story id with only a container `brainstorm.md`; a container input without one); a shallow source requests none. Adds `A \`/ptp:plan-multiple\` member, which runs only steps 2–6, runs no scout.`
  - **In-place edits** (the only ones): `brainstorm-only.md` `**only** outer-session precondition` → `**only** outer-session write precondition`; `plan.md` `and step 1's change-id allocation)` → `step 1's change-id allocation, and the scout gate)`, and `so nothing else needs to stay outer` → `so only the scout gate also stays outer`.
- **Config** (`skills/ptp-config/SKILL.md`), appended last, renumbering no menu item:
  - `key: "brainstorm.scout"`, `label: "Run the brainstorm scout"`, `jsonPath: ["brainstorm","scout"]`, `kind: "enum"`, `values` `off` ("No scout (default)") and `on` ("Run the read-only scout before brainstorm main runs"), and `default: "off"`.
  - Also: the entry count, a final menu item, a `brainstorm` parent-shape STOP bullet, the absent-parents list, parent creation on write, an error-table row, a never-out-of-enum hard rule, and a gate-reads-the-key statement.
- **README.**
  - Config row after `parallel.maxConcurrency`: ``| `brainstorm.scout` | `off` \| `on` | `off` | `on` runs the brainstorm scout; `scout:` overrides it (rule: `references/scout-prestep.md`). |``
  - Switch row after `parallel:`: ``| `scout:on` / `scout:off` | `/ptp:brainstorm`, `/ptp:brainstorm-only`, `/ptp:plan` | Overrides `brainstorm.scout` once. |``
- **Release.** If `plugin.json` reads `0.19.0`, set manifests to `0.20.0` and add a `| **0.20.0** |` row. Else add a "(0084_04_01)" sentence to the current row.

## Interfaces

**`scripts/ptp-resolve-scout-gate.js <argument-text>`** is zero-dependency Node. Reuses `configLayers`/`resolveConfigKey`; exports `parseScoutToken(text)` and `resolveScoutGate(opts)`.
- **Detect:** `(^|\s)(scout:\S*)(?=\s|$)`.
- **Strip:** drop the token and its preceding whitespace run (following, at the start), then trim.
- **Normalizer:** exactly `on` or `off`, else `REJECT`; fallback `off`.
- **Exit 0:** `{"scout":"on"|"off","source":"token"|"workspace"|"project"|"global"|"default","args":"<stripped>"}`.
- **Exit 1:** `{"refused":true,"candidates":[…],"valid":["on","off"]}`.
- **Exit 2:** usage on stderr, empty stdout, for anything but exactly one argument or `--self-test`.
- **`--self-test`** redirects `PTP_HOME_DIR`; checks: no config gives `off`/`default`; global `on`; project over global; an invalid project value keeps global; an invalid value alone gives `default`.

**`tests/cli/scout-gate.json`**: each tree holds `repo/.git`, `repo/openspec` and a `repo/.claude/ptp/config.json` with the listed `brainstorm.scout`. Only token cases pin `source`: workspace and project may coincide.

| Case | argv[0] | Config | Exit | Expect |
|---|---|---|---|---|
| `token-on-beats-config` | `add x scout:on` | `off` | 0 | `scout:"on"`, `source:"token"`, `args:"add x"` |
| `token-off-beats-config` | `scout:off add x` | `on` | 0 | `scout:"off"`, `args:"add x"` |
| `absent-config-on` | `add x` | `on` | 0 | `scout:"on"` |
| `absent-config-off` | `add x` | `off` | 0 | `scout:"off"` |
| `uppercase-prefix-absent` | `Scout:on x` | `off` | 0 | `scout:"off"`, `args:"Scout:on x"` |
| `embedded-not-candidate` | `noscout:on x` | `off` | 0 | `scout:"off"` |
| `other-tokens-preserved` | `fast:on x scout:on model:opus.high` | `off` | 0 | `args:"fast:on x model:opus.high"` |
| `bad-value` | `x scout:true` | `off` | 1 | `candidates:["scout:true"]` |
| `bad-case-value` | `scout:ON` | `off` | 1 | `candidates:["scout:ON"]` |
| `empty-value` | `scout: x` | `off` | 1 | `candidates:["scout:"]` |
| `two-candidates` | `scout:on scout:off` | `off` | 1 | `candidates:["scout:on","scout:off"]` |
| `usage-no-args` | (none) | `off` | 2 | `stdoutEmpty:true` |

**`skills/ptp-run-at-model/behavior-tests.md`** gains `"file": "references/scout-prestep.md"` assertions requiring `## The scout gate`, ``read `scout:` for `fast:` ``, ``Absent is not `off` ``, `brainstorm\.scout`, `Gate off adds nothing`, `byte-identical`, `tdd-plugin` and `ptp-resolve-scout-gate`. Plus a four-label pressure section: an absent token read as off while `brainstorm.scout` is on.
