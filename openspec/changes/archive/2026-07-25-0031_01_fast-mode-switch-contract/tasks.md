# Tasks — 0031_01_fast-mode-switch-contract

Doc-editing change (Markdown + JSON plugin repo — no test suite). Do **not** touch any `full`-family file:
`workflows/ptp-full-apply.js`, `commands/full.md`, `commands/full-apply.md`, `commands/full-plan.md`,
`skills/ptp-full/SKILL.md`, `skills/ptp-full-apply/SKILL.md`, `agents/ptp-apply.md`, `agents/ptp-review.md`
— those belong to slice `0031_02`.

## 1. skills/ptp-run-at-model/SKILL.md — the switch's single-source section

- [x] 1.1 Add a new section **"Optional caller-side `fast:` switch"** immediately after the existing
  "Optional caller-side `model:` override token" section (before "Effort as a prompt directive"). Open it
  with a one-paragraph statement of what the switch declares (the opus agents this invocation spawns should
  run in Claude Code fast mode), that it is per-invocation and defaults to **off** when absent, and that this
  section is the **single source of truth** for its grammar, validation, refusal contract, and honoring
  semantics — mirroring how the `model:` section is written.
- [x] 1.2 Add a `### Grammar` subsection: `fast:on` | `fast:off`. State the enum plainly (`on` | `off`) and
  note it is a boolean switch, not a dotted `<a>.<b>` body like `model:`.
- [x] 1.3 Add a `### Two-stage detect-then-validate` subsection mirroring the `model:` section's structure:
  (1) detect a whitespace-delimited candidate beginning with the **exact lowercase literal `fast:`** prefix,
  bounded by start-of-string/whitespace on the left and whitespace/end-of-string on the right — a `fast:`
  substring inside a larger word (`breakfast:on`, `x=fast:on`) is not a candidate; (2) validate the value
  case-sensitively against exactly `on` or `off`. State that a lowercase-`fast:`-prefixed candidate whose
  value is not exactly `on`/`off` (`fast:`, `fast:true`, `fast:ON`, `fast:on.high`) is
  **recognized-but-invalid** and REFUSES — it must not fall through as absent — and that a non-lowercase
  prefix (`Fast:on`) is never a candidate and falls through as absent (the one deliberate case-exception,
  exactly as for `model:`). State that at most one candidate is recognized and that two or more candidates
  are invalid, with the refusal reporting **all** detected candidates.
- [x] 1.4 Add a `### Resolution outcomes` subsection: **absent** → **no fast-mode request** (behavior
  identical to before this section existed — no preflight, no announcement, no prompt note);
  **`fast:off`** → no fast-mode request, stated explicitly; valid and stripped; identical to the absent case;
  **`fast:on`** →
  fast requested for this invocation only, nothing persisted, no ptp config read or written; **invalid** →
  the calling command refuses and STOPs in its outer session, reporting the offending candidate(s) and the
  two valid values, **before** any branch guard, any subagent spawn, and any Codex shell-out, never silently
  falling back to OFF. Add one sentence that "fast off" throughout the section means *no fast-mode request was
  made for this invocation* — never a claim about the live session's actual mode, which ptp cannot observe or
  control.
- [x] 1.5 Add a `### Strip-before-use ordering` subsection stating the parse-and-strip runs in the calling
  command's outer session before that command's own argument grammar (change-id derivation,
  selector/free-text classification) and before its branch-name derivation or branch guard — with the same
  two reasons the `model:` section gives (a leftover token contaminates derived descriptions/selectors/branch
  names; an invalid token must abort before a branch is cut). Add that `fast:` and `model:` are
  **independent**: both may appear in the same argument text, both are stripped, and an invalid candidate of
  either kind refuses.
- [x] 1.6 Add a `### Fast-mode preflight` subsection (heading text: *Fast-mode preflight (how `fast:on` is
  honored)*). Lead with the platform
  fact: Claude Code fast mode is a **session-level** setting (`/fast` interactive toggle, `"fastMode": true`
  in a settings file, or `claude -p --settings '{"fastMode": true}'`), it is **not** a parameter of the Agent
  tool, of the workflow `agent()` API, or of subagent frontmatter, and it cannot be toggled programmatically
  mid-session — so this skill **never attempts to enable it**. Then specify the read-only, best-effort
  preflight run by the outer session when fast is ON, after target resolution (step 3) and role resolution
  (step 4) and **before** the spawn (step 5): it considers `CLAUDE_CODE_DISABLE_FAST_MODE` and the
  `fastMode` / `fastModePerSessionOptIn` keys of the layered settings files; it writes nothing; and a
  missing/unreadable/malformed layer is **ignored** rather than failing the command — never by itself decisive,
  since the advisory outcome depends on the **combined** resolution (see 1.6a), not on any single layer.
- [x] 1.6a In that subsection, specify the **resolution semantics** precisely enough that two implementers
  cannot disagree: both keys are resolved by the same forgiving layered read ptp already uses for its own
  config (see `ptp-review-loop`'s `review.maxIterations` reader) over the ordered layers
  `~/.claude/settings.json` → `~/.claude/settings.local.json` → `<repo>/.claude/settings.json` →
  `<repo>/.claude/settings.local.json`, with a later layer's explicitly present value **overriding** an
  earlier one and any missing/unreadable/unparseable/non-boolean layer **ignored** (prior layer stays in
  force). State the three consequences explicitly: an explicit `"fastMode": false` in a later layer beats an
  earlier `true`; a key absent from every layer resolves as not-set (advisory); the verified-on announcement
  names the **highest-precedence layer that supplied the winning value**. State the environment predicate
  once and precisely — `CLAUDE_CODE_DISABLE_FAST_MODE` disables fast mode when its value, **trimmed of leading
  and trailing whitespace and compared case-insensitively**, is non-empty and is neither `0` nor `false` (so
  `1`/`true`/`TRUE` disable; unset, empty, all-whitespace, `0`, `false`, `False`, ` FALSE ` do not) — and it
  overrides every settings layer. Use that exact predicate wherever the variable is mentioned (do not write
  "if set" anywhere). Close with the never-STOP-over-a-settings-typo posture.
- [x] 1.7 In that same subsection, document the four announced outcomes as a short table or bullet list, and
  state up front that **exactly one** outcome is announced, that the outcomes **overlap** (a non-opus target
  may also have `fastMode` set; a `main=codex` invocation may also be unverifiable), and that they are
  therefore evaluated in this fixed **precedence order** with the **first match winning** — listing them in
  that order: (1) **no-op — `main=codex`** → one-line note that the `codex exec` main run has no fast mode and
  its model/effort keep coming from `codex.model` / `codex.reasoningEffort`, documented rather than silently
  ignored (mirroring the `model:` section's own `main=codex` note); (2) **no-op — non-opus target** → one-line
  note that fast mode exists only on Opus (Opus 5 / Opus 4.8), not an error; (3) **verified-on** → announce
  once that fast mode is enabled in configuration, naming the file, and that the spawned opus subagent
  inherits the session's fast mode — phrased as what configuration reports, **not** as a guarantee about the
  live session — then proceed; (4) **advisory (non-blocking)** → fast mode off / not verifiable / disabled by
  env / gated by `fastModePerSessionOptIn` → emit a non-blocking advisory and **proceed** with the request
  recorded, with a one-line rationale that an interactive `/fast` toggle leaves no file trace so a refusal
  would block an already-correct session. The remediation MUST be **specific to why the preflight did not
  verify** — the three mechanisms are not interchangeable — and, because one configuration can trip several
  sub-reasons at once, the sub-reasons MUST themselves be **first-match in this stated order**: (1) *disabled by
  `CLAUDE_CODE_DISABLE_FAST_MODE`* → unset the variable (or set it to `0`) and start a new session, and
  explicitly **do not** offer `/fast` or a settings edit, which the variable overrides; (2) *gated by
  `fastModePerSessionOptIn`* → `/fast` in this session, plus a note that a settings-file `fastMode: true` alone
  will not take effect until the gate is cleared or set to `false`; (3) *not configured / resolved false* → all
  three verbatim (`/fast` in this session, `"fastMode": true` in the user settings file,
  `claude -p --settings '{"fastMode": true}'`). Exactly one of the three sub-reason rows is selected and only
  that row's remediation text is emitted (row 3 legitimately offers three interchangeable enablement options —
  "exactly one" constrains the row, not the number of options inside it), and the advisory
  also carries **one clause noting that fast mode is billed at a higher rate from usage credits**, so a
  remediation never steers a user into enabling it without that cost stated.
  State explicitly that outcomes (1) and (2) **short-circuit**: a no-op invocation
  never emits the advisory's remediation text (it could not make that run fast) and may skip the settings read
  entirely, so outcomes (3)/(4) apply only when the resolved model is `opus` and `main=claude`.
- [x] 1.8 Add a `### Propagation into the spawn prompt` subsection: when fast is ON, the resolved model is
  `opus`, and `main=claude`, the subagent prompt carries **one informational line** next to the effort
  directive recording that fast mode was requested and that it is a session-level setting the run does not
  control (so the agent's report can state the requested mode). State explicitly that this note changes
  neither the `model` parameter nor the effort directive.
- [x] 1.9 Add a `### Caller obligation (generic)` subsection stating once that **every** command referencing
  this skill and accepting free-text/selector arguments recognizes the `fast:` switch and MUST parse-and-strip
  it in the outer session per this section — no command file restates the grammar and no enumerated
  supporting-caller list is introduced or required. Add one sentence that this generic obligation does **not**
  change the narrower enumerated supporting-caller list of the `model:` override token.
- [x] 1.10 Add a scope sentence to the new section: it governs the `ptp-run-at-model` spawn surface; the
  `full`/`full-plan`/`full-apply` family runs its agents through `workflows/ptp-full-apply.js` and is covered
  by slice `0031_02` — so the gap is documented rather than implied. Keep it consistent with the skill's
  existing "The `full`/`full-plan`/`full-apply` family does **not** use this skill" statement.
- [x] 1.11 Add to `## Hard rules` a bullet: **ptp never enables fast mode** — it never writes `fastMode` (or
  any other Claude Code setting) to any settings file, never attempts to toggle the session's fast mode, and
  never reports a *requested* fast mode as an *enabled* one; when fast mode cannot be verified the advisory
  is non-blocking and the run proceeds.
- [x] 1.12 Update the skill's frontmatter `description` with a short clause noting it also owns the optional
  per-invocation `fast:` switch contract (fast mode being session-scoped and never set per spawn). Keep the
  existing description content intact; append rather than rewrite.

## 2. README.md — user-facing documentation

- [x] 2.1 Add a short section documenting the **per-invocation switches** a ptp command accepts in its
  argument text, placed after "## Configuration" (and before "## Change ids and selectors") so it sits next
  to the other knob documentation. Cover: `fast:on` / `fast:off` (default off; declares that this
  invocation's opus agents should run in Claude Code fast mode) and a one-line cross-reference to the
  existing `model:<model>.<effort>` override token with its supporting commands. Keep it brief — the
  authoritative contract is `skills/ptp-run-at-model/SKILL.md`.
- [x] 2.2 In that section, state the honest mechanics in 2–4 sentences: fast mode is a **session-level**
  Claude Code setting (`/fast`, `"fastMode": true` in a settings file, or
  `claude -p --settings '{"fastMode": true}'`), available only on Opus 5 / Opus 4.8, billed at a higher rate
  from usage credits; ptp **cannot** enable it per agent spawn, so `fast:on` verifies what it can from
  settings, otherwise prints a non-blocking advisory carrying the remediation that fits why it could not verify
  (and always records the request). Note the two no-ops (non-opus target, `main=codex`) in one clause, and note that until slice
  `0031_02` lands the switch is honored on the `ptp-run-at-model` surface (i.e. not yet by
  `/ptp:full`, `/ptp:full-plan`, or `/ptp:full-apply`).
- [x] 2.3 Add one line to the "## Quick-reference card" — near the existing `Selectors (anywhere a <sel> /
  change-id is taken)` block — showing the switch **with its scope qualifier**, mirroring how the Selectors
  line states where it applies, e.g.
  `Switches (in the argument text of a ptp-run-at-model-backed command; not the full family until 0031_02)`
  / `fast:on | fast:off (default off)`. The line MUST NOT imply the switch is honored by every command in the
  card — `/ptp:full` / `/ptp:full-apply` / `/ptp:full-plan` appear at the top of that same card and are
  explicitly out of scope for this slice. Do **not** present
  `model:<model>.<effort>` as equally universal on that line: if it is mentioned at all it MUST carry a
  "supported commands only" qualifier, since `fast:` is generic to every `ptp-run-at-model` caller while
  `model:` remains limited to its enumerated supporting commands.
- [x] 2.4 Add a new **top row** to the "## Version history" table for `**0.2.3**`, following the style of the
  `0.2.2` / `0.2.1` rows: describe the new per-invocation `fast:on` / `fast:off` switch (two-stage
  detect-then-validate on a lowercase `fast:` prefix, `on`/`off` values, default off, malformed candidate
  refuses instead of falling through, parse-and-strip before the command's own grammar and branch guard),
  documented **once** in `ptp-run-at-model` and inherited generically by every caller; note that fast mode is
  session-scoped in Claude Code and never set per spawn, so `fast:on` runs a read-only preflight and emits a
  verified/advisory announcement, with non-opus and `main=codex` as documented no-ops; and state that the
  workflow-backed `full` family follows in the next slice. End the row with `(0031_01)`.

## 3. Version bump

- [x] 3.1 Bump `version` in `.claude-plugin/plugin.json` from `0.2.2` to `0.2.3`.
- [x] 3.2 Bump `version` in `.claude-plugin/marketplace.json` to the **same** value (`0.2.3`), keeping the two
  manifests equal.

## 4. Verification

- [x] 4.1 Run `npx -y openspec validate 0031_01_fast-mode-switch-contract --strict` and fix any errors
  without changing the agreed direction.
- [x] 4.2 Consistency read-through against `proposal.md`'s Success criteria: (a) exactly one section in
  `skills/ptp-run-at-model/SKILL.md` is the implementation-facing definition of the `fast:` grammar and no
  **command** file restates it (`grep -rn "fast:on" --include=*.md .` outside `openspec/` returns only that
  skill and README, and the README mentions point at the skill as the authority rather than re-specifying it;
  the `openspec/` spec delta restating the rules in SHALL form is the expected normative mirror, not a
  violation); (b) the
  generic caller obligation is stated without enumerating commands, and the `model:` section's
  supporting-caller list is untouched; (c) the never-enables/never-writes hard rule is present; (d) all four
  preflight outcomes are documented **in the precedence order** `main=codex` no-op → non-opus no-op →
  verified → advisory, with the "exactly one outcome / first match wins / no-ops short-circuit" rule stated; (e)
  `plugin.json` and `marketplace.json` both read `0.2.3` and README has a Version-history row tagged
  `(0031_01)`.
- [x] 4.3 Confirm scope containment: `git diff --name-only` lists no file under `workflows/`, `agents/`,
  `commands/full*.md`, `skills/ptp-full/`, or `skills/ptp-full-apply/`.
