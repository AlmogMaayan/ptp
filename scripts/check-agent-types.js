#!/usr/bin/env node
'use strict';

/*
 * check-agent-types.js — agent-type regression checker for ptp.
 *
 * The rules:
 *
 *   unknown-agent-type  Every `subagent_type` / `agentType` value under `skills/`, `commands/`,
 *                       `workflows/` or `agents/` is a harness built-in type or a `ptp:<name>` with an
 *                       `agents/<name>.md`. A skill's own name is never a valid agent type: the harness
 *                       rejects such a spawn with "Agent type not found".
 *   step5-type          Step 5 of `skills/ptp-run-at-model/SKILL.md` takes `subagent_type` from its
 *                       table and sets no fixed value.
 *   agent-table         That table has exactly the five known types, marks only `ptp:ptp-work-run` as
 *                       default, and is the only place in step 5 that names `general-purpose`, for
 *                       `/ptp:analyze` alone. Each `ptp:` row matches its agent file in `name` and in
 *                       its set of tools.
 *   agent-tools         Every `agents/<name>.md` has a one-line `tools:` value, because an agent without one
 *                       gets every tool.
 *   no-agent-types      The scan finds at least one agent-type value, so the check never passes only
 *                       because it stopped recognizing them.
 *
 * Run from the repository root:
 *   node scripts/check-agent-types.js                # scan the real tree
 *   node scripts/check-agent-types.js --root <dir>    # scan another tree
 *   node scripts/check-agent-types.js --self-test     # in-memory fixtures
 *
 * No dependencies. Exits 0 when every check holds, 1 otherwise.
 */

const fs = require('fs');
const path = require('path');
const { splitFrontmatter } = require('./check-prompt-budgets.js');

const ROOT = path.resolve(__dirname, '..');

const SCAN_DIRS = ['skills', 'commands', 'workflows', 'agents'];
const FILE_EXTS = new Set(['.md', '.js']);

const BUILTIN_AGENT_TYPES = new Set([
  'claude',
  'claude-code-guide',
  'Explore',
  'general-purpose',
  'Plan',
  'statusline-setup',
]);

const STEP5_ANCHOR = /5\.\s*\*\*Run the main work\*\*/;
const STEP5_END = /The prompt MUST contain/;
const STEP5_PHRASE = '`subagent_type` = the type of the matching row';
const STEP5_FIXED_PAIR = /subagent_type["'`]?\s*:\s*["'`]?[A-Za-z0-9_-]/;
const DEFAULT_TYPE = 'ptp:ptp-work-run';
const GENERAL_TYPE = 'general-purpose';
const GENERAL_WORK = '`/ptp:analyze` only';
const TABLE_TYPES = [
  DEFAULT_TYPE,
  'ptp:ptp-review-run',
  'ptp:ptp-archive-run',
  'ptp:ptp-restate-run',
  GENERAL_TYPE,
];
const STEP5_FILE = 'skills/ptp-run-at-model/SKILL.md';

// Matches every documented spelling: the JS form with a space, the no-space colon form, the
// backticked Markdown form, and the quoted-or-bare Markdown form.
const VALUE_RE = /(subagent_type|agentType)\s*:\s*["'`]?([A-Za-z0-9_:-]+)/g;

const RULES = new Set(['step5-type', 'agent-table', 'agent-tools', 'unknown-agent-type', 'no-agent-types']);

// ---------------------------------------------------------------------------
// Tree abstraction (mirrors check-prompt-budgets.js's shape for consistency)
// ---------------------------------------------------------------------------

function makeTree(files) {
  const map = new Map(Object.entries(files));
  return {
    files: map,
    read(p) { return map.has(p) ? map.get(p) : null; },
    hasFile(p) { return map.has(p); },
    list() { return Array.from(map.keys()).sort(); },
  };
}

function readRealTree(root) {
  const files = {};
  const walk = (rel) => {
    const abs = path.join(root, rel);
    let entries;
    try {
      entries = fs.readdirSync(abs, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const ent of entries) {
      const childRel = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        walk(childRel);
      } else if (ent.isFile() && FILE_EXTS.has(path.extname(ent.name))) {
        try {
          files[childRel] = fs.readFileSync(path.join(root, childRel), 'utf8');
        } catch (e) { /* ignore unreadable file */ }
      }
    }
  };
  for (const dir of SCAN_DIRS) walk(dir);
  return makeTree(files);
}

// ---------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------

function isKnownAgentType(value, tree) {
  if (BUILTIN_AGENT_TYPES.has(value)) return true;
  const m = /^ptp:([A-Za-z0-9_-]+)$/.exec(value);
  if (!m) return false;
  return tree.hasFile(`agents/${m[1]}.md`);
}

// Returns the step 5 region as { startLine, lines }, or null after reporting why it was not found.
function findStep5Region(tree, violations) {
  const content = tree.read(STEP5_FILE);
  if (content == null) {
    violations.push({ file: STEP5_FILE, rule: 'step5-type', message: 'step 5 anchor not found (file missing)' });
    return null;
  }
  const lines = String(content).replace(/\r\n?/g, '\n').split('\n');
  let startIdx = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (STEP5_ANCHOR.test(lines[i])) { startIdx = i; break; }
  }
  if (startIdx === -1) {
    violations.push({ file: STEP5_FILE, rule: 'step5-type', message: 'step 5 anchor "5. **Run the main work**" not found' });
    return null;
  }
  let endIdx = -1;
  for (let i = startIdx; i < lines.length; i += 1) {
    if (STEP5_END.test(lines[i])) { endIdx = i; break; }
  }
  if (endIdx === -1) {
    violations.push({ file: STEP5_FILE, rule: 'step5-type', message: 'no "The prompt MUST contain" line found after the step 5 anchor' });
    return null;
  }
  return { startLine: startIdx + 1, lines: lines.slice(startIdx, endIdx + 1) };
}

function checkStep5(region, violations) {
  // SKILL.md is hard-wrapped, so the phrase may span lines.
  const text = region.lines.join('\n').replace(/\s+/g, ' ');
  if (!text.includes(STEP5_PHRASE)) {
    violations.push({
      file: STEP5_FILE,
      rule: 'step5-type',
      message: `step 5 region does not hold the phrase "${STEP5_PHRASE}"`,
    });
  }
  if (STEP5_FIXED_PAIR.test(text)) {
    violations.push({
      file: STEP5_FILE,
      rule: 'step5-type',
      message: 'step 5 region sets a fixed "subagent_type:" value instead of taking it from the table',
    });
  }
}

// The value of a one-line front matter field, without a trailing comment. A value that goes on over
// indented lines is not one line, so it reads as empty.
function readField(content, key) {
  const lines = splitFrontmatter(content).frontmatter || [];
  const i = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (i === -1) return '';
  const next = lines.slice(i + 1).find((line) => line.trim() !== '');
  if (next && /^\s/.test(next)) return '';
  return lines[i].slice(key.length + 1).replace(/(^|\s)#.*$/, '').trim();
}

function splitTools(value) {
  return value.split(',').map((t) => t.trim()).filter(Boolean);
}

// The tools of an agent file, or null when it has no one-line `tools:` value. A YAML list, a block
// scalar, a comment, `~` and a wildcard do not start with a letter, so none of them counts as a value.
function readTools(content) {
  const value = readField(content, 'tools');
  return /^(?!null$)[A-Za-z]/i.test(value) ? splitTools(value) : null;
}

function sameSet(a, b) {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((x) => right.has(x));
}

// Every table line in the region belongs to the agent type table, so a second table is a finding too.
function parseTypeRows(region) {
  const rows = [];
  region.lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line.includes('|')) return; // Markdown lets a row omit its leading pipe
    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
    if (cells[0] === 'Type' || cells.every((c) => /^:?-+:?$/.test(c))) return;
    const m = /`([^`]+)`/.exec(cells[0]);
    rows.push({
      line: region.startLine + i,
      type: m ? m[1] : cells[0],
      isDefault: cells[0].includes('(default)'),
      tools: cells[1] || '',
      work: cells[2] || '',
    });
  });
  return rows;
}

function checkRowAgentFile(tree, row, violations) {
  const name = row.type.slice('ptp:'.length);
  const file = `agents/${name}.md`;
  const add = (message) => violations.push({ file, rule: 'agent-table', message });
  if (!tree.hasFile(file)) {
    add(`missing, but step 5 has a row for "${row.type}"`);
    return;
  }
  const content = tree.read(file);
  const actualName = readField(content, 'name');
  if (actualName !== name) add(`name is "${actualName}"; the step 5 row needs "${name}"`);
  const tools = readTools(content) || [];
  if (!sameSet(tools, splitTools(row.tools))) {
    add(`tools are "${tools.join(', ')}"; the step 5 row has "${row.tools}"`);
  }
}

function checkAgentTable(tree, region, violations) {
  const add = (line, message) => violations.push({ file: STEP5_FILE, line, rule: 'agent-table', message });
  const rows = parseTypeRows(region);
  if (rows.length === 0) {
    add(region.startLine, 'step 5 region holds no agent type table');
    return;
  }

  for (const type of TABLE_TYPES) {
    if (!rows.some((r) => r.type === type)) add(region.startLine, `the table has no row for "${type}"`);
  }
  const seen = new Set();
  for (const row of rows) {
    if (!TABLE_TYPES.includes(row.type)) add(row.line, `"${row.type}" is not one of the ${TABLE_TYPES.length} table types`);
    if (seen.has(row.type)) add(row.line, `"${row.type}" has more than one row`);
    seen.add(row.type);
    if (row.isDefault && row.type !== DEFAULT_TYPE) add(row.line, `"${row.type}" is marked default; only "${DEFAULT_TYPE}" may be`);
    if (!row.isDefault && row.type === DEFAULT_TYPE) add(row.line, `"${DEFAULT_TYPE}" is not marked default`);
    if (row.type === GENERAL_TYPE && row.work !== GENERAL_WORK) add(row.line, `the "${GENERAL_TYPE}" row must cover ${GENERAL_WORK}`);
    if (row.type.startsWith('ptp:')) checkRowAgentFile(tree, row, violations);
  }

  const generalLines = new Set(rows.filter((r) => r.type === GENERAL_TYPE).map((r) => r.line));
  region.lines.forEach((line, i) => {
    const lineNo = region.startLine + i;
    if (line.includes(GENERAL_TYPE) && !generalLines.has(lineNo)) {
      add(lineNo, `step 5 names "${GENERAL_TYPE}" outside its table row`);
    }
  });
}

function checkAgentTools(tree, violations) {
  for (const file of tree.list()) {
    if (!/^agents\/[^/]+\.md$/.test(file)) continue;
    if (!readTools(tree.read(file))) {
      violations.push({ file, rule: 'agent-tools', message: 'no one-line "tools:" value in the front matter, so the agent would get every tool' });
    }
  }
}

function checkValues(tree, violations) {
  let total = 0;
  for (const file of tree.list()) {
    const content = tree.read(file);
    const lines = String(content).replace(/\r\n?/g, '\n').split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      VALUE_RE.lastIndex = 0;
      let m;
      while ((m = VALUE_RE.exec(line)) !== null) {
        total += 1;
        const value = m[2];
        if (!isKnownAgentType(value, tree)) {
          violations.push({
            file,
            line: i + 1,
            rule: 'unknown-agent-type',
            message: `"${value}" is neither a harness built-in agent type nor an existing ptp:<name> agent`,
          });
        }
      }
    }
  }
  return total;
}

function analyze(tree) {
  const violations = [];
  const region = findStep5Region(tree, violations);
  if (region) {
    checkStep5(region, violations);
    checkAgentTable(tree, region, violations);
  }
  checkAgentTools(tree, violations);
  const total = checkValues(tree, violations);
  if (total === 0) {
    violations.push({ file: '(scan)', rule: 'no-agent-types', message: 'no subagent_type/agentType value found anywhere in the scanned tree' });
  }
  return { violations };
}

// ---------------------------------------------------------------------------
// Self-test fixtures
// ---------------------------------------------------------------------------

const GOOD_STEP5 = [
  '5. **Run the main work** as the resolved main agent.',
  '',
  '   - **`main == claude`.** Spawn ONE foreground subagent via the Agent tool with `subagent_type`',
  '     = the type of the matching row, and `model` = the resolved model.',
  '',
  '     | Type | Tools | Work |',
  '     |---|---|---|',
  '     | `ptp:ptp-work-run` (default) | Read, Write, Edit, Bash, Glob, Grep, Skill | every other run |',
  '     | `ptp:ptp-review-run` | Read, Edit, Bash, Glob, Grep, Skill | review runs and their fixes |',
  '     | `ptp:ptp-archive-run` | Read, Edit, Bash, Grep | archive runs |',
  '     | `ptp:ptp-restate-run` | Read, Bash, Glob, Grep | prompt restatement runs |',
  '     | `general-purpose` | all | `/ptp:analyze` only |',
  '',
  '     The prompt MUST contain:',
].join('\n');

function agentFile(name, tools) {
  return `---\nname: ${name}\ndescription: X\ntools: ${tools}\n---\n\n## Inputs\n`;
}

function goodFiles() {
  return {
    [STEP5_FILE]: GOOD_STEP5,
    'agents/ptp-apply.md': agentFile('ptp-apply', 'Read, Bash'),
    'agents/ptp-work-run.md': agentFile('ptp-work-run', 'Read, Write, Edit, Bash, Glob, Grep, Skill'),
    'agents/ptp-review-run.md': agentFile('ptp-review-run', 'Read, Edit, Bash, Glob, Grep, Skill'),
    'agents/ptp-archive-run.md': agentFile('ptp-archive-run', 'Read, Edit, Bash, Grep'),
    'agents/ptp-restate-run.md': agentFile('ptp-restate-run', 'Read, Bash, Glob, Grep'),
    // Four documented spellings, all resolving to known agent types.
    'workflows/example.js': "  agentType: 'general-purpose',\n", // JS form with a space
    'skills/example-a/SKILL.md': "agentType:'ptp:ptp-apply'\n", // no-space colon, quoted
    'skills/example-b/SKILL.md': '`subagent_type: general-purpose`\n', // backticked Markdown
    'skills/example-c/SKILL.md': 'subagent_type: "general-purpose"\n', // quoted Markdown
  };
}

function fixtures() {
  const list = [];
  // `expectFile`, when given, is the file the finding must name.
  const push = (name, rule, expectViolation, mutate, expectFile) => {
    const files = goodFiles();
    if (mutate) mutate(files);
    list.push({ name, rule, expectViolation, files, expectFile });
  };

  push('clean tree with all four spellings', 'step5-type', false, null);
  push('clean tree, no unknown-agent-type', 'unknown-agent-type', false, null);
  push('clean tree, no no-agent-types', 'no-agent-types', false, null);

  push('skill name used as an agent type', 'unknown-agent-type', true, (f) => {
    f['skills/example-d/SKILL.md'] = "subagent_type: 'ptp:ptp-run-at-model'\n";
  });

  push('missing step-5 anchor', 'step5-type', true, (f) => {
    f[STEP5_FILE] = '# ptp-run-at-model\n\nNo step 5 anchor here.\n';
  });

  push('step 5 names a fixed type', 'step5-type', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('and `model`', '`subagent_type: general-purpose`, and `model`');
  });

  push('step 5 phrase missing', 'step5-type', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('the type of the matching row', 'any type');
  });

  push('clean tree, no agent-table', 'agent-table', false, null);

  push('table missing', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.split('\n').filter((l) => !l.trim().startsWith('|')).join('\n');
  });

  push('table row missing', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.split('\n').filter((l) => !l.includes('ptp-restate-run')).join('\n');
  });

  push('sixth table row', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('     | `general-purpose`', '     | `Explore` | Read | scouting |\n     | `general-purpose`');
  });

  push('sixth table row without a leading pipe', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('`/ptp:analyze` only |', '`/ptp:analyze` only |\n     `Explore` | Read | scouting |');
  });

  push('default mark on another row', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace(' (default)', '').replace('| `general-purpose` |', '| `general-purpose` (default) |');
  });

  push('general-purpose outside the analyze row', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('     The prompt MUST', '     When unsure, use `general-purpose`.\n     The prompt MUST');
  });

  push('general-purpose row covers other work', 'agent-table', true, (f) => {
    f[STEP5_FILE] = GOOD_STEP5.replace('`/ptp:analyze` only', '`/ptp:analyze` and `/ptp:learn`');
  });

  push('agent file missing', 'agent-table', true, (f) => {
    delete f['agents/ptp-archive-run.md'];
  }, 'agents/ptp-archive-run.md');

  push('agent name differs', 'agent-table', true, (f) => {
    f['agents/ptp-archive-run.md'] = agentFile('ptp-archive', 'Read, Edit, Bash, Grep');
  }, 'agents/ptp-archive-run.md');

  push('agent tools differ', 'agent-table', true, (f) => {
    f['agents/ptp-archive-run.md'] = agentFile('ptp-archive-run', 'Read, Write, Edit, Bash, Grep');
  }, 'agents/ptp-archive-run.md');

  push('tool order ignored', 'agent-table', false, (f) => {
    f['agents/ptp-archive-run.md'] = agentFile('ptp-archive-run', 'Grep, Bash, Edit, Read');
  });

  push('clean tree, no agent-tools', 'agent-tools', false, null);

  push('agent file without tools', 'agent-tools', true, (f) => {
    f['agents/ptp-apply.md'] = '---\nname: ptp-apply\ndescription: X\n---\n\n## Inputs\n';
  }, 'agents/ptp-apply.md');

  push('agent file with a YAML tool list', 'agent-tools', true, (f) => {
    f['agents/ptp-apply.md'] = '---\nname: ptp-apply\ntools:\n  - Read\n---\n\n## Inputs\n';
  }, 'agents/ptp-apply.md');

  push('agent file with a null tools value', 'agent-tools', true, (f) => {
    f['agents/ptp-apply.md'] = agentFile('ptp-apply', 'null');
  }, 'agents/ptp-apply.md');

  push('agent file with a commented null tools value', 'agent-tools', true, (f) => {
    f['agents/ptp-apply.md'] = agentFile('ptp-apply', 'null # unset');
  }, 'agents/ptp-apply.md');

  push('comment after the tools ignored', 'agent-table', false, (f) => {
    f['agents/ptp-archive-run.md'] = agentFile('ptp-archive-run', 'Read, Edit, Bash, Grep # no Write');
  });

  push('agent tools continued on the next line', 'agent-tools', true, (f) => {
    f['agents/ptp-archive-run.md'] = agentFile('ptp-archive-run', 'Read, Edit, Bash, Grep,\n  Write');
  }, 'agents/ptp-archive-run.md');

  push('zero agent-type values anywhere', 'no-agent-types', true, (f) => {
    for (const k of Object.keys(f)) {
      if (k !== STEP5_FILE && !k.startsWith('agents/')) delete f[k];
    }
  });

  return list;
}

function runSelfTest() {
  const list = fixtures();
  let passed = 0;
  const failures = [];
  for (const fx of list) {
    let result;
    try {
      result = analyze(makeTree(fx.files));
    } catch (err) {
      failures.push(`${fx.name} [${fx.rule}]: threw ${err && err.message}`);
      continue;
    }
    const hit = result.violations.some((v) => v.rule === fx.rule
      && (!fx.expectFile || v.file === fx.expectFile));
    if (hit === fx.expectViolation) {
      passed += 1;
    } else {
      failures.push(`${fx.name} [${fx.rule}]: expected ${fx.expectViolation ? 'violation' : 'clean'}, got ${hit ? 'violation' : 'clean'}`
        + (hit ? '' : ` (other: ${result.violations.map((v) => v.rule).join(',') || 'none'})`));
    }
  }
  for (const f of failures) console.log(`self-test FAIL: ${f}`);
  console.log(`self-test fixtures passed: ${passed}/${list.length}`);
  return failures.length === 0 ? 0 : 1;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function main(argv) {
  if (argv.includes('--self-test')) return runSelfTest();

  let root = ROOT;
  const rootIdx = argv.indexOf('--root');
  if (rootIdx !== -1 && argv[rootIdx + 1]) root = path.resolve(argv[rootIdx + 1]);

  const tree = readRealTree(root);
  const result = analyze(tree);

  for (const v of result.violations) {
    const loc = v.line ? `${v.file}:${v.line}` : v.file;
    console.log(`${loc}: ${v.rule}: ${v.message}`);
  }
  if (result.violations.length) {
    console.log(`${result.violations.length} finding(s)`);
    return 1;
  }
  console.log('all agent types resolve');
  return 0;
}

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}

module.exports = { analyze, makeTree, isKnownAgentType, RULES };
