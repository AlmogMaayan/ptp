# Codex-as-main support under tdd-plugin=superpowers

## Why

`roles.main=codex` landed after the Superpowers removal (epic 0067), so this is **net-new**, not a
restoration. A Codex main run is a write-capable `codex exec` shell-out with **no Skill tool** and no
inherited context, so a restored `superpowers:<x>` arm is inert unless the outer session delivers the
Superpowers `SKILL.md` **text** into `$WORK_PROMPT` (or a verified path). Under `tdd-plugin=superpowers`
that delivery must happen — and when Superpowers is present and enabled but its text cannot reach the
Codex run, the run must hard stop non-silently rather than degrade to `ptp-*`.

## What Changes

- **Widen `ptp-skill-contract` § *Agent neutrality*.** In `skills/ptp-skill-contract/SKILL.md`,
  generalize mode 2's "plugin root" (`:70-74`) to also name the **Superpowers install root** (from
  `installed_plugins.json`'s `installPath` for `superpowers@claude-plugins-official`, the source 0073_02
  reads), and state the two modes and the closure rule (`:76-79`) also govern delivering Superpowers
  skill text to a Codex role under `tdd-plugin=superpowers`, taking the same non-silent hard stop
  (`:81-84`) when neither mode delivers.
- **Codex-direction delivery + hard stop in `ptp-run-at-model`.** In *The `main=codex` direction*, state
  that under `tdd-plugin=superpowers` the outer session delivers the applicable Superpowers closure into
  `$WORK_PROMPT` (mode 1 default) or as verified paths (mode 2), accompanied by the 0073_03 directive and
  0073_05 ptp target that override Superpowers' own path/commit/gate text; and that a delivery failure
  returns `refused`/`needs-human-action` via *Result relay* — **distinct** from 0073_02's presence stop —
  naming the undelivered file and "set `tdd-plugin=ptp`", never a silent `ptp-*` degrade.
- **Spec deltas.** MODIFIED `skill-contract` (*two admissible delivery modes*); ADDED `run-at-model`
  (codex-direction Superpowers delivery + delivery-failure hard stop).
- **Stubbed test.** `scripts/ptp-superpowers-delivery-tests.js` (zero-dependency Node) stubs the two
  modes and the hard-stop trigger over a synthetic Superpowers skills tree.

## Context

Part of splitting the TDD-plugin-superpowers-switch request into epic 0073's slices
`0073_01_tdd-plugin-config-key`, `0073_02_superpowers-presence-hard-stop`,
`0073_03_skill-set-directive-emission`, `0073_04_restore-superpowers-call-sites`,
`0073_05_superpowers-output-redirection-autonomy`, `0073_06_codex-main-superpowers-support`,
`0073_07_spec-policy-rewrite-and-version`. This slice depends on `0073_01_tdd-plugin-config-key`,
`0073_03_skill-set-directive-emission`, and `0073_04_restore-superpowers-call-sites`.

## Build state

GREEN

## Success criteria

- Under `tdd-plugin=superpowers` + `main=codex`, the governing Superpowers closure (each in-scope skill's
  whole directory + in-scope siblings) reaches the `codex exec` run by mode 1 (default) or a verified
  mode 2 path under the Superpowers install root, never a paraphrase.
- Present-and-enabled-but-undeliverable returns `refused`/`needs-human-action` naming the file and "set
  `tdd-plugin=ptp`", writes nothing, never degrades to `ptp-*` — distinct from 0073_02's stop.
- `main=claude` byte-identical; `tdd-plugin=ptp` unaffected; the read-only Codex reviewer gets no
  Superpowers text.
- `openspec validate --strict` exits 0; compact linter, `ptp-skill-behavior-tests.js`, and
  `ptp-superpowers-delivery-tests.js` pass.
