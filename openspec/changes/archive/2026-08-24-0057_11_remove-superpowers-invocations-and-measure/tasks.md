# Tasks — 0057_11 remove Superpowers invocations and measure B2

All commands run from the repository root in a POSIX shell (Git Bash on Windows). `design.md` §1 holds
the rewiring map, §3 the identity rename, §4 the result-field shapes, §7 the measurement contract.

## 1. Preflight and baseline capture

- [x] 1.1 Confirm every dependency artifact this slice rewires onto exists; verify: this command exits 0
  and prints `PREFLIGHT OK` —
  `for s in brainstorming writing-plans test-driven-development systematic-debugging requesting-code-review receiving-code-review verification-before-completion; do test -f "skills/ptp-$s/SKILL.md" || { echo "MISSING skills/ptp-$s/SKILL.md"; exit 1; }; done; test -f skills/ptp-skill-contract/SKILL.md && test -f scripts/ptp-token-baseline.js && echo PREFLIGHT OK`

- [x] 1.2 Capture the pre-rewiring word baseline **before this slice modifies any measured source-surface
  file** — the files under `commands/`, `agents/`, `skills/`, `workflows/`, `scripts/`, `README.md` and
  `.claude-plugin/` that `b2-scope.json` classifies. (The change's own planning artifacts under
  `openspec/changes/` already exist and are deliberately outside the measured scope, per `design.md` §7;
  §8 puts this capture immediately after the preflight and before every editing step, so nothing this
  slice rewrites can contaminate it); verify: this command exits 0 and the record exists —
  `node scripts/ptp-token-baseline.js capture --name b2-pre && test -f baselines/b2-pre.json`

- [x] 1.3 Enumerate the current invocation surface into `openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt`
  (one `file:line:token` per site) so the rewiring is checked against the tree rather than against
  `design.md` §1, searching the same roots as the gate in 2.1 so a site under `scripts/` cannot be
  missed; verify: this command exits 0 and reports at least 20 sites —
  `grep -rn -o "superpowers:[a-z-]*" commands agents skills workflows scripts README.md .claude-plugin > openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt; n=$(wc -l < openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt); echo "sites=$n"; [ "$n" -ge 20 ]`

- [x] 1.4 Snapshot the README changelog rows that name Superpowers, verbatim, so 6.3 can prove they were
  preserved byte-for-byte rather than merely counted; verify: this command exits 0 and reports at least 4
  captured rows —
  `grep "^| \*\*0\..*Superpowers" README.md > openspec/changes/0057_11_remove-superpowers-invocations-and-measure/changelog-rows.txt; n=$(wc -l < openspec/changes/0057_11_remove-superpowers-invocations-and-measure/changelog-rows.txt); echo "captured=$n"; [ "$n" -ge 4 ]`

## 2. Rewire every invocation

- [x] 2.1 Replace every `superpowers:<capability>` invocation with its `ptp-<capability>` skill across the
  files listed in `rewire-sites.txt` (the gate below filters **tokens**, not lines, so an invocation that
  shares a line with the admitted `superpowers:using-superpowers` citation is still caught), keeping each sentence's structure and its `Skill` tool framing;
  verify: two conditions, because absence alone would also be satisfied by *deleting* the call sites. The
  first is that no old token survives; the second consumes `rewire-sites.txt` — the whole reason 1.3
  captured it — and requires each enumerated **file+capability pair** to carry at least as many
  `ptp-<capability>` references as that file had invocations of it. Counting per file rather than globally
  is what makes deletion fail the check: a call site removed from one file cannot be covered by unrelated
  prose in another. This command exits 0 and prints `NO INVOCATIONS` —
  `n=$(grep -rno 'superpowers:[a-z-]*' commands agents skills workflows scripts README.md .claude-plugin | grep -v ':superpowers:using-superpowers$' | wc -l); echo "invocations=$n"; [ "$n" -eq 0 ] || exit 1; sed 's/^\([^:]*\):[0-9]*:superpowers:/\1 /' openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt | grep -v ' using-superpowers$' | sort | uniq -c | while read want file cap; do got=$(grep -o "ptp-$cap" "$file" | wc -l); echo "$file $cap: enumerated=$want replaced=$got"; [ "$got" -ge "$want" ] || echo "UNDER-REPLACED $file $cap"; done | tee /tmp/rewire-check.txt; grep -q UNDER-REPLACED /tmp/rewire-check.txt && exit 1; echo NO INVOCATIONS`

- [x] 2.2 Confirm each rewired call site names a skill that exists — no call site may reference a
  `ptp-*` skill without a `SKILL.md` — searching the **same roots** 1.3 enumerated and 2.1 gated, so a site
  a sibling added under `scripts/`, `README.md` or `.claude-plugin/` is covered too; verify: this command
  exits 0 and prints `ALL SKILLS RESOLVE` —
  `for s in $(grep -rho "ptp-\(brainstorming\|writing-plans\|test-driven-development\|systematic-debugging\|requesting-code-review\|receiving-code-review\|verification-before-completion\)" commands agents skills workflows scripts README.md .claude-plugin | sort -u); do test -f "skills/$s/SKILL.md" || { echo "UNRESOLVED $s"; exit 1; }; done; echo ALL SKILLS RESOLVE`

- [x] 2.3 Delete the Superpowers-override prose that the replacement skills now state themselves — the
  `docs/plans/` default-path override and the "the skill defaults to …" framing in
  `commands/brainstorm.md`, `commands/brainstorm-only.md` and `commands/plan.md` — restating each output
  path positively, and leaving the commands' own autonomy rules in place; verify: this command exits 0
  and prints `OVERRIDE PROSE GONE`. It checks all **three** files, not just `plan.md`: each must have lost
  the defaults framing and gained its own positive output path, so a command that simply dropped its
  output-path instruction fails —
  `! grep -rn "docs/plans" commands || exit 1; ! grep -rni "defaults to" commands/brainstorm.md commands/brainstorm-only.md commands/plan.md || exit 1; grep -q "openspec/changes/<change-id>/brainstorm.md" commands/brainstorm.md || { echo "NO POSITIVE PATH IN brainstorm.md"; exit 1; }; grep -q "openspec/brainstorms/" commands/brainstorm-only.md || { echo "NO POSITIVE PATH IN brainstorm-only.md"; exit 1; }; grep -q "openspec/changes/<change-id>/brainstorm.md" commands/plan.md || { echo "NO POSITIVE PATH IN plan.md"; exit 1; }; echo OVERRIDE PROSE GONE`

## 3. Terminology

- [x] 3.1 Rewrite the generic Superpowers phase/reviewer terminology across `commands/`, `agents/`,
  `skills/`, `workflows/` per `design.md` §2 — "the Superpowers phase/loop/reviewer" becomes the
  main-agent wording, "Superpowers-only" becomes "main-only", and a sentence naming the *agent* at
  `roles.main=claude` says "Claude"; verify: this command exits 0 and prints `TERMINOLOGY CLEAN` —
  `! grep -rn -i "superpowers phase\|superpowers loop\|superpowers reviewer\|superpowers-only\|superpowers review" commands agents skills workflows && echo TERMINOLOGY CLEAN`

- [x] 3.2 Confirm every surviving mention of Superpowers in an active file is either the migration note
  or a legacy-tolerance clause — no file may still name Superpowers as a dependency, a phase, or a
  reviewer. `README.md` is inside this check, not only inside 6.1–6.3's targeted string checks, because it
  is the user-facing documentation the dependency-surface requirement constrains; its preserved historical
  changelog rows are the one README exemption, and they are recognized by their `| **0.` row prefix rather
  than by any word. The exemptions are **phrases, not bare words** — `legacy literal` / `legacy value` /
  `legacy result`, `superpowersFixes`, `SessionStart`, `absent or disabled`, `Superpowers migration`,
  `migration note` — so a current-state dependency claim cannot exempt itself merely by containing the word
  "migration". A surviving line that pairs Superpowers with `required`, `prerequisite`, `install` or
  `depends on` fails on its own, independently of the accounting count above — with one narrow carve-out,
  applied because it is the exact inverse of a dependency claim rather than an instance of one: the
  migration note's own sentence, that conflict-free operation *requires the plugin absent or disabled* and
  that its `SessionStart` hook is outside PTP's reach. Only lines carrying `absent or disabled` or
  `SessionStart` are read that way; every other dependency-shaped line fails. Verify: this command exits 0 and prints `MENTIONS ACCOUNTED FOR` —
  `all=$(grep -rni superpowers commands agents skills workflows scripts .claude-plugin README.md | grep -v '^README.md:[0-9]*:| \*\*0\.'); n=$(echo "$all" | grep -v '^$' | grep -vi -e 'legacy literal' -e 'legacy value' -e 'legacy result' -e superpowersfixes -e 'SessionStart' -e 'absent or disabled' -e 'Superpowers migration' -e 'migration note' | wc -l); echo "unaccounted=$n"; echo "$all" | grep -iE 'superpowers' | grep -iE 'required|prerequisite|\binstall\b|depends on' | grep -vi -e 'absent or disabled' -e 'SessionStart' && { echo "DEPENDENCY CLAIM SURVIVES"; exit 1; }; [ "$n" -eq 0 ] && echo MENTIONS ACCOUNTED FOR`

## 4. Identity rename with legacy-tolerant readers

- [x] 4.1 In `skills/ptp-review-loop/SKILL.md`, `agents/ptp-review.md`, `commands/review-loop.md`,
  `commands/review-plan-loop.md`, `commands/review-full.md`, `commands/review-plan-full.md`,
  `commands/review-fix.md`, `skills/ptp-review-brainstorm-full/SKILL.md` and
  `skills/ptp-review-prd-full/SKILL.md`, write the main phase's identity as `ptp`. `/ptp:review-fix` is a
  writer too: it copies a frozen review's reviewer set into a new marker, so it must normalize
  `superpowers` to `ptp` on the way out while leaving the frozen review untouched (the `reviewer` argument, the `reviewers` marker values, the terminal
  labels); verify: this command exits 0 and prints `IDENTITY WRITTEN`. The pattern is delimiter- and
  quote-tolerant — `reviewer = superpowers`, `reviewer: superpowers`, `reviewer=superpowers`,
  `"superpowers"` and `'superpowers'` all count as leaks — because a writer emitting any of those forms
  would still be writing the legacy identity; only lines that are explicit legacy-alias clauses are exempt —
  `n=$(grep -rnE "reviewers?[[:space:]]*[:=][[:space:]]*[\"']?superpowers|[\"']superpowers[\"']" commands agents skills workflows | grep -vi legacy | wc -l); echo "identity-leaks=$n"; [ "$n" -eq 0 ] && grep -qF '"ptp"' skills/ptp-review-loop/SKILL.md && echo IDENTITY WRITTEN`

- [x] 4.2 State the legacy alias at each of the three reading sites — `/ptp:status`'s marker note, the
  code-marker skip predicate's condition 6, and the `-full` orchestrators' reviewer-union rule — so a
  marker whose `reviewers` contains `superpowers` is read as `ptp`; verify: this command exits 0 and
  prints `ALIAS STATED` —
  `for f in commands/status.md skills/ptp-review-loop/SKILL.md commands/review-full.md; do grep -qi "legacy" "$f" || { echo "NO ALIAS IN $f"; exit 1; }; done; grep -qi "legacy" skills/ptp-review-loop/SKILL.md && echo ALIAS STATED`

- [x] 4.3 Make the alias clause at each reading site falsifiable instead of merely present. Write it as a
  single sentence on one line carrying all three of `legacy`, `"superpowers"` and `"ptp"`, so the check
  below cannot be satisfied by two unrelated mentions elsewhere in the file: each of the three sites must
  name **both** literals in the same clause, and the condition-6 text must state
  explicitly that a `["superpowers","codex"]` marker satisfies it, so a reader implementing that site
  alone cannot miss the two-phase case. Every line carrying the literal `"superpowers"` MUST also carry
  the word `legacy`, so that 4.1's identity-leak check (which exempts exactly those lines) still passes;
  verify: this command exits 0 and prints `ALIAS IS SPECIFIC` (a check the prose cannot pass by merely
  containing the word "legacy") —
  `for f in commands/status.md skills/ptp-review-loop/SKILL.md commands/review-full.md; do grep -F '"superpowers"' "$f" | grep -F '"ptp"' | grep -qi legacy || { echo "NO SINGLE-CLAUSE ALIAS IN $f"; exit 1; }; done; grep -qF '["superpowers","codex"]' skills/ptp-review-loop/SKILL.md && echo ALIAS IS SPECIFIC`

## 5. Workflow result fields

- [x] 5.1 In `workflows/ptp-full-apply.js`, rename the review result schema's `superpowersFixes` and
  `codexFixes` to `mainFixes` and `reviewerFixes`, add optional `mainAgent` and `reviewerAgent` string
  properties, add neither to `required`, and update the explanatory comment to describe the role/agent
  split; verify: this command exits 0 and prints `SCHEMA RENAMED`. It rejects **both** legacy names as
  schema properties (quoted or unquoted — they may still appear in the legacy-read prose 5.2 adds, which is
  not a property declaration), requires each of the four new names to appear as an actual property
  declaration rather than merely somewhere in the file, and proves none of them was added to a `required`
  list —
  `node -e "const s=require('fs').readFileSync('workflows/ptp-full-apply.js','utf8');const NEW=['mainFixes','reviewerFixes','mainAgent','reviewerAgent'];const t=s.replace(/['\"]/g,'');for(const k of NEW)if(!t.includes(k+':'))process.exit(1);if(/(superpowersFixes|codexFixes)\s*:\s*\{/.test(t))process.exit(1);for(const m of s.match(/required\s*:\s*\[[^\]]*\]/g)||[])for(const k of NEW)if(m.includes(k))process.exit(1);console.log('SCHEMA RENAMED')"`

- [x] 5.2 Make the consumer read a legacy result. Resolve each role **independently**, not as a pair:
  for the main role prefer `mainFixes` and fall back to `superpowersFixes`; for the reviewer role prefer
  `reviewerFixes` and fall back to `codexFixes` — so a mixed result such as
  `{ mainFixes, codexFixes }` is read correctly rather than treated as legacy-only or as new-only. Where a
  role resolves through its legacy field, name the agent it implies (`mainAgent: "claude"`,
  `reviewerAgent: "codex"`); where a role has neither field, report that role's count as unknown rather
  than `0`; verify: this command
  exits 0 and prints `LEGACY READ OK` — the check naming **both** legacy fields and both role-named
  targets, so a half-done mapping that migrates only `superpowersFixes` fails it —
  `node -e "const s=require('fs').readFileSync('workflows/ptp-full-apply.js','utf8');for(const k of ['superpowersFixes','codexFixes','mainFixes','reviewerFixes'])if(!s.includes(k))process.exit(1);if(!/unknown/i.test(s))process.exit(1);console.log('LEGACY READ OK')"`

- [x] 5.3 Update `agents/ptp-review.md`'s returned-object contract to the new field set — all **four**
  fields, the two role-named counts and the two agent-identity fields, since carrying the agent explicitly
  is what keeps the rename from losing the information the agent-named counts used to imply — with the
  legacy mapping stated once; verify: this command exits 0 and prints `AGENT CONTRACT UPDATED` —
  `for k in mainFixes reviewerFixes mainAgent reviewerAgent; do grep -q "$k" agents/ptp-review.md || { echo "MISSING $k"; exit 1; }; done; grep -qi "legacy" agents/ptp-review.md && echo AGENT CONTRACT UPDATED`

- [x] 5.4 Confirm `workflows/ptp-full-apply.js` still parses and its schema is still valid JSON-shaped
  JavaScript; verify: this command exits 0 —
  `node --check workflows/ptp-full-apply.js`

## 6. Dependency surface

- [x] 6.1 Remove the Superpowers prerequisite row and the "Without Superpowers, PtP falls back …"
  sentence from `README.md`, rewrite the composed-with sentence as OpenSpec + Codex, update the command
  descriptions in the catalog tables, and keep the changelog rows byte-identical; verify: this command
  exits 0 and prints `README CLEAN` —
  `! grep -n "superpowers-marketplace\|Without Superpowers" README.md && grep -q "OpenSpec" README.md && echo README CLEAN`

- [x] 6.2 Keep the README's migration note accurate: it states that conflict-free PTP operation requires
  Superpowers absent or disabled, that an installed plugin's `SessionStart` hook is outside PTP's reach,
  and that it cites the hook skill by its literal token — the one occurrence the independence gate admits,
  which the gate's filter cannot itself prove is still there. Verify: this command exits 0 and prints
  `MIGRATION NOTE PRESENT`; it requires the citation to appear **exactly once across every root the gate
  searches**, and that sole occurrence to be in `README.md` — so neither deleting it, nor scattering extra
  copies the gate would silently filter elsewhere, passes —
  `grep -qi "SessionStart" README.md && grep -qi "absent or disabled" README.md || exit 1; all=$(grep -rno "superpowers:using-superpowers" commands agents skills workflows scripts README.md .claude-plugin | wc -l); rm=$(grep -o "superpowers:using-superpowers" README.md | wc -l); echo "citations=$all (README=$rm)"; [ "$all" -eq 1 ] && [ "$rm" -eq 1 ] && echo MIGRATION NOTE PRESENT`

- [x] 6.3 Confirm the README changelog table was not rewritten — byte-for-byte, not merely by row count:
  compare the rows against the verbatim snapshot 1.4 took before any edit, so a row whose wording or order
  changed fails. The comparison is over row **contents**, not line numbers: 6.1 deletes the prerequisite row
  higher up in `README.md`, which legitimately shifts every later line without altering a single changelog
  row. Verify: this command exits 0 and prints `CHANGELOG PRESERVED` —
  `grep "^| \*\*0\..*Superpowers" README.md > /tmp/changelog-rows-now.txt; diff -u openspec/changes/0057_11_remove-superpowers-invocations-and-measure/changelog-rows.txt /tmp/changelog-rows-now.txt && echo CHANGELOG PRESERVED`

- [x] 6.4 Drop `superpowers` from `.claude-plugin/plugin.json`'s `keywords` and rewrite `description` to
  name OpenSpec and Codex, leaving `version` untouched (0057_12 owns the bump); verify: this command
  exits 0 and prints `MANIFEST CLEAN` —
  `node -e "const p=require('./.claude-plugin/plugin.json');if(p.keywords.includes('superpowers'))process.exit(1);if(/Superpowers/i.test(p.description))process.exit(1);if(!/OpenSpec/.test(p.description)||!/Codex/.test(p.description))process.exit(1);if(!/^0\./.test(p.version))process.exit(1);console.log('MANIFEST CLEAN')"`

- [x] 6.5 Rewrite the `codex.mode` option text in `skills/ptp-config/SKILL.md` and `commands/config.md`
  so the degraded mode is described as main-only rather than Superpowers-only; verify: this command exits
  0 and prints `CONFIG TEXT CLEAN` —
  `! grep -rn -i "superpowers" skills/ptp-config/SKILL.md commands/config.md && echo CONFIG TEXT CLEAN`

## 7. Independence proof

- [x] 7.1 Run the static independence gate defined by the `superpowers-migration` capability; verify:
  this command exits 0 and prints `INDEPENDENT` —
  `n=$(grep -rno 'superpowers:[a-z-]*' commands agents skills workflows scripts README.md .claude-plugin | grep -v ':superpowers:using-superpowers$' | wc -l); echo "invocations=$n"; [ "$n" -eq 0 ] && echo INDEPENDENT`

- [x] 7.2 Run PTP end to end using only PTP-owned skills — **one planning path and one review path**, as
  the `superpowers-migration` independence requirement and `design.md` §6 both demand. On the throwaway
  change id `zz_tmp_independence_check`: (a) produce a brainstorm capsule and a full OpenSpec artifact set
  by following `commands/plan.md` as rewired, invoking `ptp-brainstorming` and `ptp-writing-plans`; then
  (b) run one artifact-review pass over those artifacts by following `commands/review-plan-full.md` as
  rewired — that being the plan-review command `rewire-sites.txt` actually enumerates, and the one whose
  `superpowers:receiving-code-review` invocation this slice replaces; `commands/review-plan.md` carries no
  invocation and so proves nothing about independence — invoking `ptp-receiving-code-review` to confirm
  findings, and write that pass's outcome to
  `openspec/changes/zz_tmp_independence_check/stages/plan.json`. Load no Superpowers file in either path.
  Verify: this command exits 0 and prints `E2E OK` — it requires BOTH paths to have left evidence (the
  planning artifacts and the review marker, whose `reviewers` names `ptp`) before the folder is deleted. The
  cleanup runs from an `EXIT` trap, so the throwaway folder is removed whether the assertions pass or fail
  and 7.3's no-residue check cannot be left with something it can only report —
  `d=openspec/changes/zz_tmp_independence_check; trap 'rm -rf "$d"' EXIT; test -f $d/proposal.md && test -f $d/tasks.md && test -d $d/specs && node -e "const m=require('./'+process.argv[1]);if(m.kind!=='plan'||!JSON.stringify(m.reviewers).includes('ptp'))process.exit(1)" $d/stages/plan.json && npx -y openspec validate zz_tmp_independence_check --strict && rm -rf $d && echo E2E OK`

- [x] 7.3 Confirm the throwaway change left nothing behind; verify: this command exits 0 and prints
  `NO RESIDUE` —
  `test ! -e openspec/changes/zz_tmp_independence_check && echo NO RESIDUE`

## 8. Measurement

- [x] 8.1 Implement `compare` in `scripts/ptp-token-baseline.js` per `design.md` §7 — `--before`,
  `--after`, `--scope`, `--out`; per-file classification `b2` / `shared` / `external`; headline over `b2`
  files only; `shared` files listed as excluded; an unmeasurable external block recorded `unavailable`
  with its reason; the output record frozen and refusing overwrite. Extend the tool's existing
  `--selftest` harness (0057_01's convention: every later task adds assertions to it) with `compare`
  assertions covering the spec scenarios no other task exercises — a `shared` entry excluded from the
  headline, an unreadable `external` entry recorded `unavailable` with its reason rather than `0`, a
  scope-listed path present in neither record reported as a scope defect, and two records with different
  `countingRule` values refused — so the verification below is not vacuous; verify: this command exits 0
  and its output names the `compare` assertions. The self-test's **own** exit status decides: it is captured
  before the output is inspected, so a failing self-test cannot be masked by a pipeline whose status comes
  from `grep` —
  `out=$(node scripts/ptp-token-baseline.js --selftest); rc=$?; echo "$out"; [ "$rc" -eq 0 ] || { echo "selftest failed"; exit 1; }; echo "$out" | grep -qi compare`

- [x] 8.2 Pin the program baseline and write the B2 scope list. Read 0057_01's own artifacts to learn the
  exact name its frozen program-baseline record was captured under, and record that path in the scope file
  under a `programBaseline` key. That key is **metadata, not a classified path**: it carries a record path
  rather than a `b2`/`shared`/`external` classification, so the classification check below skips it by
  name. It exists so the attribution comparison names its `--before` record explicitly rather than
  inferring it from what happens to sit in `baselines/`. Then write the B2 scope list to
  `openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json`, classifying every
  **measured source file** this slice or 0057_07–0057_10 changed — the runtime surfaces under `commands/`,
  `agents/`, `skills/`, `workflows/`, `scripts/`, `README.md` and `.claude-plugin/` — plus the cached
  Superpowers skill bodies as `external`. The measurement's own outputs are **not** scope entries and MUST
  NOT be listed: `baselines/*.json` (including the two comparison records, which do not exist when either
  capture is taken) and this change's own artifacts under `openspec/changes/` (`rewire-sites.txt`,
  `changelog-rows.txt`, `b2-scope.json`, and the `proposal.md` edit 8.6 makes after `b2-post`). Listing any
  of them would name a path present in neither captured record, which the `token-baseline` requirement
  defines as a scope defect;
  verify: this command exits 0 and prints `SCOPE OK`. Completeness is derived, not asserted by a magic
  count: every file `rewire-sites.txt` enumerated must be classified, and every capability it enumerated
  must have its own `external` entry — the Superpowers body PTP stops loading for that capability — so the
  external block cannot report one body and silently omit the other six —
  `node -e "const s=require('./openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json');if(typeof s.programBaseline!=='string'||!s.programBaseline)process.exit(1);const paths=Object.entries(s).filter(([k])=>k!=='programBaseline');const cls=new Set(paths.map(([,v])=>v.class||v));for(const c of cls)if(!['b2','shared','external'].includes(c))process.exit(1);const named=new Set(paths.map(([k])=>k));const rewired=new Set(require('fs').readFileSync('openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt','utf8').split('\n').filter(Boolean).map(l=>l.split(':')[0]));for(const f of rewired)if(!named.has(f)){console.error('SCOPE MISSING REWIRED FILE '+f);process.exit(1)}const caps=new Set(require('fs').readFileSync('openspec/changes/0057_11_remove-superpowers-invocations-and-measure/rewire-sites.txt','utf8').split('\n').filter(Boolean).map(l=>l.split('superpowers:')[1]).filter(c=>c&&c!=='using-superpowers'));const ext=paths.filter(([,v])=>(v.class||v)==='external').map(([k])=>k);for(const c of caps)if(!ext.some(k=>k.includes(c))){console.error('NO external ENTRY FOR '+c);process.exit(1)}console.log('SCOPE OK')"`

- [x] 8.3 Capture the post-rewiring corpus; verify: this command exits 0 —
  `node scripts/ptp-token-baseline.js capture --name b2-post && test -f baselines/b2-post.json`

- [x] 8.4 Produce the slice-local figure — the rewiring delta of this slice alone; verify: this command
  exits 0 and the record's headline covers only `b2`-classified files, **every** `shared` path in the scope
  list appears in `excluded`, and **every** `external` path appears with a status — carrying a non-empty
  reason when that status is `unavailable` —
  `node scripts/ptp-token-baseline.js compare --before baselines/b2-pre.json --after baselines/b2-post.json --scope openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json --out baselines/b2-result.json && node -e "const r=require('./baselines/b2-result.json');if(!r.frozen)process.exit(1);if(!r.headline||r.headline.scope!=='b2')process.exit(1);if(!Array.isArray(r.excluded))process.exit(1);if(!r.external||!('status' in r.external))process.exit(1);if(!r.countingRule)process.exit(1);for(const s of ['before','after']){const e=r.sources&&r.sources[s];if(!e||!e.name||!e.digest)process.exit(1)}const sc=require('./openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json');const cls=p=>{const v=sc[p];return v&&(v.class||v)};const want=Object.keys(sc).filter(k=>k!=='programBaseline');const shared=want.filter(p=>cls(p)==='shared');const exts=want.filter(p=>cls(p)==='external');const got=new Set(r.excluded.map(e=>e.path||e));for(const p of shared)if(!got.has(p)){console.error('SHARED NOT EXCLUDED '+p);process.exit(1)}const eents=r.external.entries||[];for(const p of exts){const e=eents.find(x=>(x.path||x)===p);if(!e){console.error('EXTERNAL MISSING '+p);process.exit(1)}if(e.status==='unavailable'&&!e.reason){console.error('UNAVAILABLE WITHOUT REASON '+p);process.exit(1)}}console.log('B2 RESULT OK')"`

- [x] 8.4b Produce the program-scope figure — B2's cost and saving measured against the frozen 0057_01
  baseline (the record pinned as `programBaseline` in `b2-scope.json` by 8.2, not whichever record happens
  to sit in `baselines/`), so the seven skill
  files added by 0057_08–0057_10 are counted as B2's cost; verify: this command exits 0 and prints
  `B2 ATTRIBUTION OK` —
  `base=$(node -e "const s=require('./openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json');if(!s.programBaseline)process.exit(1);process.stdout.write(s.programBaseline)"); test -f "$base" || { echo "pinned programBaseline not found: $base"; exit 1; }; echo "baseline=$base"; node scripts/ptp-token-baseline.js compare --before "$base" --after baselines/b2-post.json --scope openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json --out baselines/b2-attribution.json && node -e "const r=require('./baselines/b2-attribution.json');if(!r.frozen||r.headline.scope!=='b2')process.exit(1);if(!r.excluded.length)process.exit(1);if(!r.countingRule)process.exit(1);for(const s of ['before','after']){const e=r.sources&&r.sources[s];if(!e||!e.name||!e.digest)process.exit(1)}console.log('B2 ATTRIBUTION OK')"`

- [x] 8.5 Confirm the result is frozen against re-derivation — both halves of the guarantee: the refused
  run must exit non-zero **and** leave the existing record byte-identical, so a rerun that corrupts the
  record before failing does not pass; verify: this command exits 0 and prints `FROZEN` —
  `before=$(md5sum baselines/b2-result.json); node scripts/ptp-token-baseline.js compare --before baselines/b2-pre.json --after baselines/b2-post.json --scope openspec/changes/0057_11_remove-superpowers-invocations-and-measure/b2-scope.json --out baselines/b2-result.json; rc=$?; after=$(md5sum baselines/b2-result.json); [ "$rc" -ne 0 ] || { echo "compare did not refuse"; exit 1; }; [ "$before" = "$after" ] || { echo "record was modified by a refused run"; exit 1; }; echo FROZEN`

- [x] 8.6 Record B2's reported result in `proposal.md > Impact` as three labelled figures — slice-local
  delta, B2-scope attribution with the excluded shared files named, external skill bodies measured or
  `unavailable` — asserting no B1 saving. Each figure must be the **value** from the corresponding frozen
  record, not a label or a placeholder: the check below reads `b2-result.json` and `b2-attribution.json`
  and requires their headline totals and the excluded-file count to appear in the Impact text. Verify: this
  command exits 0 and prints `RESULT RECORDED` —
  `imp=$(sed -n '/^## Impact/,/^## Success/p' openspec/changes/0057_11_remove-superpowers-invocations-and-measure/proposal.md); for s in "slice-local delta" "B2-scope attribution" "external skill bodies"; do echo "$imp" | grep -qF "$s" || { echo "MISSING LABEL: $s"; exit 1; }; done; node -e "const fs=require('fs');const imp=process.argv[1];const need=[];for(const f of ['./baselines/b2-result.json','./baselines/b2-attribution.json']){const r=require(f);need.push(String(r.headline.total))}const ex=require('./baselines/b2-result.json').excluded;if(ex.length)need.push(String(ex.length));for(const n of need)if(!imp.includes(n)){console.error('IMPACT MISSING VALUE '+n);process.exit(1)}" "$imp" && echo "$imp" | grep -qiE "excluded|shared" && echo "$imp" | grep -qiE "measured|unavailable" && echo "$imp" | grep -qi "no B1" && echo RESULT RECORDED`

## 9. Final verification

- [x] 9.1 Verify the automatable success criteria of `proposal.md`: re-run the commands from 2.1, 2.2,
  3.2, 4.1, 4.3, 5.1, 5.2, 6.1, 6.3, 6.4 and 7.1 (all exit 0). Do **not** re-run 8.4 or 8.4b — their
  `--out` records now exist and `compare` is required to refuse an existing output path, which is exactly
  what 8.5 asserts; re-running them here would demand the opposite outcome. Assert the two frozen records
  already written instead (this command exits 0 and prints `RECORDS OK`) —
  `node -e "for(const f of ['./baselines/b2-result.json','./baselines/b2-attribution.json']){const r=require(f);if(!r.frozen||!r.headline||r.headline.scope!=='b2'||!Array.isArray(r.excluded))process.exit(1)}console.log('RECORDS OK')"` —
  then run
  `npx -y openspec validate 0057_11_remove-superpowers-invocations-and-measure --strict` and confirm it
  reports the change as valid.
