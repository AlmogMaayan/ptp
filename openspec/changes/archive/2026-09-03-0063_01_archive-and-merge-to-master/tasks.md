# Tasks

- [x] Copy `commands/archive-and-deploy.md` to `commands/archive-and-merge-to-master.md`. Keep
      `argument-hint`, Arguments, and Report sections unchanged. Verify: file exists.
- [x] In the new command file, change `description` to "Archive a reviewed change and then merge it
      to master without deploying, combining the archive and merge-only steps"; keep
      `disable-model-invocation: true`. Verify: `Read` back and confirm the front matter.
- [x] In the new command file's Owner section, point at
      `skills/ptp-archive-and-merge-to-master/SKILL.md`. Verify: `Read` back and confirm the Owner
      line.
- [x] Copy `skills/ptp-archive-and-deploy/SKILL.md` to
      `skills/ptp-archive-and-merge-to-master/SKILL.md`. Set front matter `name:
      ptp-archive-and-merge-to-master` and a `description` naming the archive-then-merge-only flow.
      Verify: file exists with updated front matter.
- [x] Rename every `/ptp:archive-and-deploy` reference in the new skill file to
      `/ptp:archive-and-merge-to-master`, including the Purpose section's opening sentence. Verify:
      `Grep` the file for `archive-and-deploy` and confirm no match remains.
- [x] Rewrite the Phase B section: heading "Phase B — merge (the ptp-deploy merge-only flow),
      exactly once, only on convergence"; invoke `ptp-deploy` via `ptp-run-at-model` at
      `sonnet.medium` with start phase `commit`, mode `merge-only` (per `skills/ptp-deploy/SKILL.md`
      routing), never mode `deploy`. Verify: `Grep` the file for `merge-only` and confirm it appears
      in the Phase B section.
- [x] Update the `needs-human-action` follow-up in Phase B and the Terminal report to "re-run
      `/ptp:archive-and-merge-to-master`" (never `/ptp:deploy-pr-approved`), and update the ship
      summary to report the merge result with the deploy phase skipped by design (no run id).
      Verify: `Grep` the file for `deploy-pr-approved` and confirm no match remains.
- [x] Leave every other section (Inputs, Outer preconditions, Phase A, the archive-convergence gate,
      and every hard rule not specific to the deploy-vs-merge-only dial) unchanged in content.
      Verify: diff the new skill file against `skills/ptp-archive-and-deploy/SKILL.md` and confirm
      only the Purpose, Phase B, and Terminal report sections differ.
- [x] Run `npx -y openspec validate 0063_01_archive-and-merge-to-master --strict` and confirm it
      exits 0.
- [x] Run `node scripts/ptp-compact-lint.js --workspace . --change
      0063_01_archive-and-merge-to-master --assume-contract=ptp-compact` and confirm no `high`
      findings remain.
