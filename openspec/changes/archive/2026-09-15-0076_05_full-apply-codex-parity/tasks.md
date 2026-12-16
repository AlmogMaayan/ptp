# Tasks — 0076_05_full-apply-codex-parity

- [x] 1. In `workflows/ptp-full-apply.js`, after the `revMdl`/`revEff` block, add a forgiving read of `codexApplyModel`, `codexApplyEffort`, `codexReviewModel`, `codexReviewEffort` (trim strings, else `''`) and a `codexDispatchDirective(model, effort)` helper naming only the set dimensions; add to `scripts/ptp-apply-role-tests.js` a `kind: "requires"` assertion for `/function codexDispatchDirective/` (the helper definition, not a field read). verify: `node --check workflows/ptp-full-apply.js` exits 0 and `node scripts/ptp-apply-role-tests.js` passes.

- [x] 2. In the same file, append `codexDispatchDirective(...)` to `applyPrompt` **iff** an apply Codex field is non-empty; leave the array byte-identical otherwise; add to `scripts/ptp-apply-role-tests.js` a `kind: "requires"` assertion for the guarded apply call `/codexDispatchDirective\(codexApplyModel/` (the injection, distinct from task 1's read). verify: `node --check` exits 0 and `node scripts/ptp-apply-role-tests.js` passes.

- [x] 3. In the same file, append the directive inside `reviewPromptLines(...)` **iff** a review Codex field is non-empty; thread the two review fields into `reviewPromptLines`; add to `scripts/ptp-apply-role-tests.js` a `kind: "requires"` assertion for the review call `/codexDispatchDirective\(codexReviewModel/` (the injection, not task 1's read). verify: `node --check` exits 0 and `node scripts/ptp-apply-role-tests.js` passes.

- [x] 4. In `agents/ptp-apply.md`, add a `Codex dispatch target` input and, in *The codex direction*, a clause: prefer a prompt-supplied Codex model/effort over resolving flat `codex.*`; absent one, resolve per `ptp-codex-mode` as today. verify: `rg -n "Codex dispatch target" agents/ptp-apply.md` matches.

- [x] 5. In `agents/ptp-review.md`, add the same `Codex dispatch target` input and prefer-prompt-supplied clause for its Codex review and fix shell-out dispatch. verify: `rg -n "Codex dispatch target" agents/ptp-review.md` matches.

- [x] 6. In `skills/ptp-full-apply/SKILL.md`'s effort-read step, resolve `roles.main` once and, under `main=codex`, add the four Codex fields per story (targets resolved by reference per design.md); add none under `main=claude`. Update the handoff `stories` shape/launch snippet. verify: `rg -n "codexApplyModel|codexReviewModel|judgment tier" skills/ptp-full-apply/SKILL.md` matches.

- [x] 7. In `skills/ptp-full/SKILL.md` Phase B, make the identical per-story Codex resolution and update its `stories` shape/launch snippet. verify: `rg -n "codexApplyModel|codexReviewModel|judgment tier" skills/ptp-full/SKILL.md` matches.

- [x] 8. Add spec deltas in `specs/full-apply-review-target/spec.md` (ADDED requirements: launcher per-story Codex resolution; workflow prompt injection; agent prompt-preference; each with scenarios incl. byte-identical `main=claude`). verify: `npx -y openspec validate 0076_05_full-apply-codex-parity --strict` passes.

- [x] 9. Bump `.claude-plugin/plugin.json` and `.claude-plugin/marketplace.json` to the next version and add a `README.md` changelog row naming `0076_05`. verify: a `node -e` check asserts the two JSON versions are equal and semver-greater than the `git show HEAD:` baseline, and `rg -n "0076_05" README.md` matches the top changelog row.

- [x] 10. Final verification: run `node scripts/ptp-test.js`, `npx -y openspec validate 0076_05_full-apply-codex-parity --strict`, and `node scripts/ptp-compact-lint.js --workspace "E:\git\AlmogMaayan\ptp" --change 0076_05_full-apply-codex-parity`. verify: the suite passes, validate passes, and the linter reports no keyed budget overrun.
