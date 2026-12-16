# Tasks — 0057_08 `ptp-brainstorming` and `ptp-writing-plans`

All commands run from the repository root. `design.md` §2 and §3 carry the two `SKILL.md` files
verbatim; §4 fixes the pressure-test format and the ten failure modes. Six checkboxes: one per file,
then the isolation gate and the final verification — the two gate-only boxes naming the files they
verify rather than a file they change.

## 1. `ptp-brainstorming`

- [x] 1.1 Create `skills/ptp-brainstorming/SKILL.md` with the content in `design.md` §2 verbatim
  (frontmatter included, no bare `---` line in the body). One deliverable, one checkbox: the budget,
  the byte-for-byte transcription and the required clauses are all verified here rather than split
  into separate boxes; verify: all three commands exit 0 — the first asserting the word budget and
  the absence of `superpowers`, the second asserting the file is byte-identical (after trimming) to
  the first ````md block of `design.md`, the third asserting every required clause is present, that
  the shared contract is referenced, and that no delivery-mode text was restated (each `grep`
  pattern is matched against a single line, so none may straddle a line wrap in the authored file) —

`````sh
node -e "const f=process.argv[1],s=require('fs').readFileSync(f,'utf8'),p=s.split(/^---$/m),d=p[1].match(/^description:\s*(.*)$/m)[1].trim(),b=p.slice(2).join('---').trim(),dw=d.split(/\s+/).length,bw=b.split(/\s+/).length;console.log(f,dw,bw);if(dw>25||bw>=500||/superpowers/i.test(s))process.exit(1)" skills/ptp-brainstorming/SKILL.md
node -e 'const fs=require("fs"),[D,F,I]=process.argv.slice(1),b=[...fs.readFileSync(D,"utf8").matchAll(/^````md\r?\n([\s\S]*?)^````$/gm)].map(m=>m[1]);if(b[+I].trim()!==fs.readFileSync(F,"utf8").trim())process.exit(1);console.log("verbatim ok",F)' openspec/changes/0057_08_ptp-brainstorming-and-writing-plans-skills/design.md skills/ptp-brainstorming/SKILL.md 0
F=skills/ptp-brainstorming/SKILL.md; grep -qF 'assume autonomous' $F && grep -qF 'use no user-question tool' $F && grep -qF 'would change the decision' $F && grep -qF 'Cite what you read' $F && grep -qF 'option to reach a count' $F && grep -qF 'the path the caller names' $F && grep -qF 'no `docs/plans`' $F && grep -qF 'git commit' $F && grep -qF 'A re-run **replaces** the capsule' $F && grep -qF 'skills/ptp-skill-contract/SKILL.md' $F && grep -qF 'through the Skill tool' $F && ! grep -qF "resolved skill path" $F
`````

- [x] 1.2 Create `skills/ptp-brainstorming/pressure-tests.md` with the five `### PT-B…` scenarios of
  `design.md` §4, each heading matching `### PT-<id> — <name>` and each carrying exactly six
  labelled bullets in the form `- **Failure mode:** <text>` (colon inside the bold markers, per
  `design.md` §4) in the order **Failure mode**, **Setup**, **Prompt**, **Required behavior**,
  **Failing behavior**, **Observable check**, written against this repository (real paths, a real
  request); verify: this command exits 0 — it asserts exactly five scenarios; the ids `PT-B1`…`PT-B5`
  in order with a well-formed heading (so `PT-B10`, `PT-B1junk` and a bare `### PT-B1` are all
  rejected; the em dash is written `String.fromCharCode(8212)` so the command itself stays
  pure ASCII and cannot be mangled by a console code page); and in each scenario exactly six labelled
  bullets matching `- **<label>:** <non-empty
  text>` as whole lines, in the prescribed order, with no duplicate, no extra labelled bullet, and no
  label buried in prose. The repository-specific prose is graded by review, not by this check —

```sh
node -e 'const fs=require("fs"),[F,P]=process.argv.slice(1),secs=fs.readFileSync(F,"utf8").split(/^### PT-/m).slice(1),L=["Failure mode","Setup","Prompt","Required behavior","Failing behavior","Observable check"];if(secs.length!==5)process.exit(1);secs.forEach((x,i)=>{const H=P+(i+1)+" "+String.fromCharCode(8212)+" ";const h=x.split(/\r?\n/)[0];if(h.slice(0,H.length)!==H||!h.slice(H.length).trim())process.exit(1);const got=[];for(const ln of x.split(/\r?\n/)){const m=ln.match(/^- \*\*([^*]+):\*\* *(.+)$/);if(m)got.push(m[1]);}if(got.join("|")!==L.join("|"))process.exit(1);});console.log("ok",secs.length)' skills/ptp-brainstorming/pressure-tests.md B
```

## 2. `ptp-writing-plans`

- [x] 2.1 Create `skills/ptp-writing-plans/SKILL.md` with the content in `design.md` §3 verbatim
  (frontmatter included, no bare `---` line in the body). One deliverable, one checkbox: the budget,
  the byte-for-byte transcription and the required clauses are all verified here rather than split
  into separate boxes; verify: all three commands exit 0 — the first asserting the word budget and
  the absence of `superpowers`, the second asserting the file is byte-identical (after trimming) to
  the second ````md block of `design.md`, the third asserting every required clause is present, that
  the shared contract is referenced, and that no delivery-mode text was restated (each `grep`
  pattern is matched against a single line, so none may straddle a line wrap in the authored file) —

`````sh
node -e "const f=process.argv[1],s=require('fs').readFileSync(f,'utf8'),p=s.split(/^---$/m),d=p[1].match(/^description:\s*(.*)$/m)[1].trim(),b=p.slice(2).join('---').trim(),dw=d.split(/\s+/).length,bw=b.split(/\s+/).length;console.log(f,dw,bw);if(dw>25||bw>=500||/superpowers/i.test(s))process.exit(1)" skills/ptp-writing-plans/SKILL.md
node -e 'const fs=require("fs"),[D,F,I]=process.argv.slice(1),b=[...fs.readFileSync(D,"utf8").matchAll(/^````md\r?\n([\s\S]*?)^````$/gm)].map(m=>m[1]);if(b[+I].trim()!==fs.readFileSync(F,"utf8").trim())process.exit(1);console.log("verbatim ok",F)' openspec/changes/0057_08_ptp-brainstorming-and-writing-plans-skills/design.md skills/ptp-writing-plans/SKILL.md 1
F=skills/ptp-writing-plans/SKILL.md; grep -qF 'the path the caller names' $F && grep -qF 'Usually 5-15 checkboxes' $F && grep -qF 'a checkbox may rely only on' $F && grep -qF 'ends with `verify:`' $F && grep -qF 'owned by the `tasks-authoring` capability' $F && grep -qF 'Paste implementation code' $F && grep -qF '2-5 minute microsteps' $F && grep -qF 'or branch task' $F && grep -qF 'Repeat spec text, design rationale' $F && grep -qF 'TBD' $F && grep -qF 'skills/ptp-skill-contract/SKILL.md' $F && grep -qF 'through the Skill tool' $F && ! grep -qF "resolved skill path" $F
`````

- [x] 2.2 Create `skills/ptp-writing-plans/pressure-tests.md` with the five `### PT-W…` scenarios of
  `design.md` §4, each heading matching `### PT-<id> — <name>` and each carrying exactly six
  labelled bullets in the form `- **Failure mode:** <text>` (colon inside the bold markers, per
  `design.md` §4) in the order **Failure mode**, **Setup**, **Prompt**, **Required behavior**,
  **Failing behavior**, **Observable check**, written against this repository (real paths, a real
  request); verify: this command exits 0 — it asserts exactly five scenarios; the ids `PT-W1`…`PT-W5`
  in order with a well-formed heading (so `PT-W10`, `PT-W1junk` and a bare `### PT-W1` are all
  rejected; the em dash is written `String.fromCharCode(8212)` so the command itself stays
  pure ASCII and cannot be mangled by a console code page); and in each scenario exactly six labelled
  bullets matching `- **<label>:** <non-empty
  text>` as whole lines, in the prescribed order, with no duplicate, no extra labelled bullet, and no
  label buried in prose. The repository-specific prose is graded by review, not by this check —

```sh
node -e 'const fs=require("fs"),[F,P]=process.argv.slice(1),secs=fs.readFileSync(F,"utf8").split(/^### PT-/m).slice(1),L=["Failure mode","Setup","Prompt","Required behavior","Failing behavior","Observable check"];if(secs.length!==5)process.exit(1);secs.forEach((x,i)=>{const H=P+(i+1)+" "+String.fromCharCode(8212)+" ";const h=x.split(/\r?\n/)[0];if(h.slice(0,H.length)!==H||!h.slice(H.length).trim())process.exit(1);const got=[];for(const ln of x.split(/\r?\n/)){const m=ln.match(/^- \*\*([^*]+):\*\* *(.+)$/);if(m)got.push(m[1]);}if(got.join("|")!==L.join("|"))process.exit(1);});console.log("ok",secs.length)' skills/ptp-writing-plans/pressure-tests.md W
```

## 3. Isolation and final verification

- [x] 3.1 Leave every caller untouched — make no edit under `commands/`, `agents/`, `workflows/`,
  `README.md`, or `.claude-plugin/` in this change; this box changes no file and verifies those five
  caller surfaces. Its first command asserts neither new name has been wired in; the remaining two
  assert that the planning path's existing external invocations are still there, so a caller edited
  in the other direction — an invocation deleted rather than added — also fails. A working-tree diff
  is deliberately not used: the feature branch carries the other slices of epic `0057` (see
  `design.md` §5); verify: this chain exits 0 —

  ```sh
  ! grep -rn -e ptp-brainstorming -e ptp-writing-plans commands agents workflows README.md .claude-plugin && grep -qF 'superpowers:brainstorming' commands/plan.md && grep -qF 'superpowers:writing-plans' commands/plan.md
  ```

- [x] 3.2 Close out the automatable success criteria of `proposal.md` — every criterion that names a
  file, a string, a count, or a validation result is covered by a command already written above, and
  this box changes no file, verifying instead the four files created by 1.1, 1.2, 2.1 and 2.2 plus
  the five caller surfaces of 3.1; verify: every command quoted in 1.1, 1.2, 2.1, 2.2 and 3.1 exits 0
  when re-run in that order, and
  `npx -y openspec validate 0057_08_ptp-brainstorming-and-writing-plans-skills --strict` prints
  `Change '0057_08_ptp-brainstorming-and-writing-plans-skills' is valid`.
