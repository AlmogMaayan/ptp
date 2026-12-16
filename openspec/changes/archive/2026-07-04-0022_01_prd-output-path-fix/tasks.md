# Tasks — 0022_01_prd-output-path-fix

Apply in order. Each task is independently verifiable. The path rename is the same everywhere:
`openspec/prds/<epic>-<slug>.md` → `openspec/changes/<id>/prd.md`, and
`openspec/prds/reviews/<epic>-<slug>.json` → `openspec/changes/<id>/reviews/prd.json`; remove any
"create `openspec/prds/` at runtime" note.

## 1. Writer skill

- [x] 1.1 In `skills/ptp-prd/SKILL.md`, update the Purpose paragraph and the
  "`openspec/prds/` folder is created at runtime" note to describe writing into the change folder
  (`openspec/changes/<id>/prd.md`); remove the standalone-folder creation note.
- [x] 1.2 Update the **Relocate output** step: move the fresh `.taskmaster/docs/prd.md` to
  `openspec/changes/<id>/prd.md` (no `openspec/prds/` mkdir).
- [x] 1.3 Update the **Output naming** rule: keep the lowest-story (active + archived) resolution, but the
  output is the constant `prd.md` under the resolved change folder (no `<slug>` in the filename).
- [x] 1.4 Update the **Inline fallback** write target to `openspec/changes/<id>/prd.md`.
- [x] 1.5 Update the Hard rules "Output directory" line to the change folder.

## 2. Reader / orchestrator skills

- [x] 2.1 In `skills/ptp-review-prd/SKILL.md`, retarget "Locating the PRD" and all
  `openspec/prds/<epic>-<slug>.md` mentions to `openspec/changes/<id>/prd.md`.
- [x] 2.2 In `skills/ptp-review-prd-full/SKILL.md`, retarget all PRD-path mentions to
  `openspec/changes/<id>/prd.md` and the combined marker write to
  `openspec/changes/<id>/reviews/prd.json`.
- [x] 2.3 In `skills/ptp-prd-full/SKILL.md`, retarget the prd-gate read path and all PRD mentions to
  `openspec/changes/<id>/prd.md`.

## 3. Shared review loop

- [x] 3.1 In `skills/ptp-review-loop/SKILL.md`, update the frontmatter `description` (the
  `kind=prd` epic-scoped marker note) to the change-folder path.
- [x] 3.2 Update the **Review-convergence marker** "Location" + per-kind file-naming so `kind = prd` →
  `openspec/changes/<id>/reviews/prd.json` (same change-folder `reviews/` as brainstorm/artifact);
  remove the epic-scoped special-case prose.
- [x] 3.3 Update the `kind = prd` review-pass and fix-pass path mentions (steps b / g) to
  `openspec/changes/<id>/prd.md`.
- [x] 3.4 Update the `kind = prd` stable-key to `artifact_filename = "prd.md"`.
- [x] 3.5 Update both terminal-state marker-write blocks (DONE / ITERATION CAP REACHED) and the Hard
  rules marker line so `kind = prd` writes `openspec/changes/<id>/reviews/prd.json`.

## 4. Commands

- [x] 4.1 `commands/prd.md` — retarget every `openspec/prds/...` mention to `openspec/changes/<id>/prd.md`.
- [x] 4.2 `commands/prd-full.md` — same; also the prd-gate path.
- [x] 4.3 `commands/review-prd.md` — same.
- [x] 4.4 `commands/review-prd-full.md` — same; also the marker path
  `openspec/changes/<id>/reviews/prd.json`.
- [x] 4.5 `commands/codex-review-prd.md` — same.
- [x] 4.6 `commands/codex-review-prd-loop.md` — same; also the marker path.

## 5. Active delta specs (correct in place — NOT new deltas)

- [x] 5.1 `openspec/changes/0019_01_prd-command-and-skill/specs/prd-authoring/spec.md` — retarget all
  `openspec/prds/<epic>-<slug>.md` mentions and the "shared `openspec/prds/` folder" prose to
  `openspec/changes/<id>/prd.md`.
- [x] 5.2 `openspec/changes/0021_01_prd-review-and-loop/specs/review-loop/spec.md` — retarget the
  `kind = prd` PRD path and the epic-scoped marker requirement/scenarios to
  `openspec/changes/<id>/prd.md` and `openspec/changes/<id>/reviews/prd.json`; the stable-key basename to
  `prd.md`.
- [x] 5.3 `openspec/changes/0021_01_prd-review-and-loop/specs/review-prd/spec.md` — retarget all PRD-path
  and marker mentions.
- [x] 5.4 `openspec/changes/0021_02_prd-full-orchestrators/specs/review-prd/spec.md` — retarget all
  PRD-path and marker mentions.

## 6. Docs + version

- [x] 6.1 `README.md` — retarget the PRD-family command descriptions and the `ptp-prd` / `ptp-review-loop`
  skill-table rows to the new paths.
- [x] 6.2 `README.md` — add a `0.1.32` changelog row describing the PRD relocation.
- [x] 6.3 `.claude-plugin/plugin.json` — bump `version` `0.1.31` → `0.1.32`.
- [x] 6.4 `.claude-plugin/marketplace.json` — bump the plugin `version` `0.1.31` → `0.1.32`.

## 7. Verification (maps to Success criteria)

- [x] 7.1 Run `grep -r "openspec/prds" skills commands README.md openspec/changes/0019_01_prd-command-and-skill/specs openspec/changes/0021_01_prd-review-and-loop/specs openspec/changes/0021_02_prd-full-orchestrators/specs` and confirm **no** live references remain. Scope the grep to the **edit surface only** — the four active delta `spec.md` files (under each change's `specs/`), not the whole change folders: each change's own `brainstorm.md`/`proposal.md`/`design.md`/`tasks.md`/`TLDR.md` legitimately still describe the old path and are explicitly out of scope per Non-goals, so grepping the full `0019_01*`/`0021_01*`/`0021_02*` trees would surface those historical hits and falsely fail. (The new `0022_01` spec intentionally mentions the old path only in "no standalone folder remains" scenarios — that is fine, and it is not in the grep scope above.)
- [x] 7.2 Confirm `plugin.json` and `marketplace.json` both read `0.1.32`.
- [x] 7.3 Run `npx -y openspec validate 0022_01_prd-output-path-fix --strict` and confirm it passes.
- [x] 7.4 Positive spot-read (the negative grep in 7.1 cannot confirm correct *replacements*): read each touched
  skill/command and confirm the **new** paths are present and correct — `openspec/changes/<id>/prd.md` for the
  PRD and `openspec/changes/<id>/reviews/prd.json` for the marker. Specifically confirm: (a) `skills/ptp-prd`
  writes to `openspec/changes/<id>/prd.md` and the standalone-folder creation note is gone; (b)
  `skills/ptp-review-loop` documents the `kind = prd` marker at `openspec/changes/<id>/reviews/prd.json` with
  `artifact_filename = "prd.md"` and the epic-scoped special case (separate Location paragraph, per-kind naming
  row, slug-based stable-key) is removed; (c) the active-or-archived change-folder resolution is preserved in
  the reader prose; (d) the marker still uses the atomic write-temp-then-rename protocol with `kind: "prd"`.
