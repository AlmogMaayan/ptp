#!/usr/bin/env node
/**
 * ptp-check — validate, lint and size one change in a single call.
 *
 * Invocation:
 *   node scripts/ptp-check.js --workspace <root> --change <id>
 *   node scripts/ptp-check.js --workspace <root> --change <id> --sizes-only
 *   node scripts/ptp-check.js --sizes-only --path <file> [--workspace <root>]
 *   node scripts/ptp-check.js --self-test
 *
 * Each value flag also takes the `--flag=value` form.
 *
 * Output, in order: the validation line, the lint line with its findings and notes, and one size row
 * per file that exists. `--sizes-only` prints the rows alone, starts no process and lints nothing.
 *
 * Exit codes of a full run report validation only: 0 passed, 1 failed, 2 could not run or a usage
 * error. With `--sizes-only`: 0 when at least one word count was printed, else 2.
 *
 * It writes nothing in the workspace. Words and budgets come from `ptp-compact-lint.js`.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const childProcess = require('child_process');
const lint = require('./ptp-compact-lint.js');

const USAGE = 'Usage: ptp-check.js --workspace <root> --change <id> [--sizes-only] | --sizes-only --path <file> [--workspace <root>] | --self-test';

// The change id goes into a shell command string, so its characters are restricted.
const CHANGE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

class UsageError extends Error {}

function parseArgs(argv) {
  const args = { sizesOnly: false, selfTest: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const eq = arg.indexOf('=');
    const flag = eq === -1 ? arg : arg.slice(0, eq);
    if (arg === '--sizes-only') {
      args.sizesOnly = true;
    } else if (arg === '--self-test') {
      args.selfTest = true;
    } else if (flag === '--workspace' || flag === '--change' || flag === '--path') {
      let value;
      if (eq !== -1) {
        value = arg.slice(eq + 1);
      } else {
        i += 1;
        value = argv[i];
      }
      if (!value || (eq === -1 && value.startsWith('--'))) throw new UsageError('Missing value for ' + flag);
      args[flag.slice(2)] = value;
    } else {
      throw new UsageError('Unknown argument: ' + arg);
    }
  }
  return args;
}

function checkArgs(args) {
  if (args.path !== undefined) {
    if (!args.sizesOnly) throw new UsageError('--path needs --sizes-only');
    if (args.change !== undefined) throw new UsageError('--path excludes --change');
    return;
  }
  if (args.change === undefined) throw new UsageError(USAGE);
  if (args.workspace === undefined) throw new UsageError('--change needs --workspace');
  if (!CHANGE_ID_RE.test(args.change)) throw new UsageError('Invalid change id: ' + args.change);
}

function oneLine(text) {
  return String(text).replace(/\s*[\r\n]+\s*/g, ' ');
}

// --- Validation ---

/** Runs OpenSpec validation in `root`. Returns { code, lines }, `code` being the exit code. */
function validate(root, id) {
  // One command string through the system shell: on Windows `npx` is a `.cmd` file.
  const run = childProcess.spawnSync('npx -y openspec validate ' + id + ' --strict', {
    cwd: root,
    // Without this, `cmd.exe` runs an `npx.cmd` of the workspace before the one on PATH.
    env: { ...process.env, NoDefaultCurrentDirectoryInExePath: '1' },
    shell: true,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (!run.error && run.status === 0) return { code: 0, lines: ['validate: pass'] };

  const output = [run.stdout, run.stderr]
    .map((s) => String(s || '').replace(/\r\n/g, '\n').replace(/\n+$/, ''))
    .filter((s) => s.length > 0)
    .join('\n');
  const all = output.length > 0 ? output.split('\n') : [];
  const verdict = "Change '" + id + "' has issues";

  if (!run.error && run.status !== null && output.includes(verdict)) {
    const kept = [];
    for (const line of all) {
      if (line.startsWith('Next steps:')) break;
      if (line.trim() === '' || line.includes(verdict)) continue;
      kept.push(line);
    }
    return { code: 1, lines: ['validate: fail', ...kept] };
  }

  let reason;
  if (run.error) reason = run.error.message;
  else if (run.signal) reason = 'signal ' + run.signal;
  else reason = 'exit ' + run.status;
  return { code: 2, lines: ['validate: could not run (' + oneLine(reason) + ')', ...all] };
}

// --- Lint ---

function lintLines(root, dir, id) {
  try {
    const report = lint.lintChange(dir, id, undefined, lint.resolveBudgets(root), root);
    if (report.skipped) {
      return ['lint: skipped (' + (report.contract === 'container' ? 'container' : 'legacy') + ')'];
    }
    return ['lint: ' + lint.summaryCounts(report.summary), ...lint.findingLines(report)];
  } catch (err) {
    return ['lint: could not run (' + oneLine(err.message) + ')'];
  }
}

// --- Size rows ---

function readText(file) {
  return lint.normalizeLineEndings(fs.readFileSync(file, 'utf8'));
}

function countRow(name, words, budget, extra) {
  const rest = words > budget ? words - budget + ' over' : budget - words + ' left';
  return { name, cells: [words + '/' + budget, rest, extra || ''] };
}

/** One row, or an `unreadable` row when `build` throws. */
function row(name, build) {
  try {
    return build();
  } catch (err) {
    return { name, error: 'unreadable (' + oneLine(err.message) + ')' };
  }
}

function fileRow(name, file, budget, extra) {
  return row(name, () => {
    const text = readText(file);
    return countRow(name, lint.countWords(text), budget, extra ? extra(text) : '');
  });
}

function specsRow(dir, root, budget) {
  const name = 'specs (sum)';
  const specs = path.join(dir, 'specs');
  if (!fs.existsSync(specs)) return null;
  return row(name, () => {
    const texts = {};
    for (const file of lint.walkFiles(specs)) {
      if (!file.endsWith('.md')) continue;
      texts[path.relative(dir, file).split(path.sep).join('/')] = readText(file);
    }
    const sum = lint.sumSpecDeltas(texts, root);
    if (sum.files === 0) return null;
    const per = Object.keys(sum.byCapability).sort().map((c) => c + ' ' + sum.byCapability[c]).join(', ');
    return countRow(name, sum.total, budget, per);
  });
}

function changeRows(dir, root) {
  const budgets = lint.resolveBudgets(root);
  const rows = [];
  const add = (name, budget, extra) => {
    const file = path.join(dir, name);
    if (fs.existsSync(file)) rows.push(fileRow(name, file, budget, extra));
  };
  add('brainstorm.md', lint.BRAINSTORM_BUDGET, () => 'soft');
  add('proposal.md', budgets.keyed['proposal.md']);
  add('design.md', budgets.keyed['design.md']);
  add('tasks.md', budgets.keyed['tasks.md'], (text) => {
    const boxes = lint.extractCheckboxes(text);
    const longest = boxes.reduce((max, box) => Math.max(max, lint.checkboxWordCount(box)), 0);
    return boxes.length + ' checkboxes, longest ' + longest + '/' + budgets.checkboxWords;
  });
  const specs = specsRow(dir, root, budgets.keyed['specs/**/spec.md']);
  if (specs !== null) rows.push(specs);
  const tldr = lint.findTldrName(dir);
  if (tldr !== null) add(tldr, lint.SOFT_BUDGETS['tldr.md'], () => 'soft');
  return rows;
}

function formatRows(rows) {
  const width = (values) => values.reduce((max, v) => Math.max(max, v.length), 0);
  const nameWidth = width(rows.map((r) => r.name));
  const counted = rows.filter((r) => r.cells);
  const widths = [0, 1].map((i) => width(counted.map((r) => r.cells[i])));
  return rows.map((r) => {
    const cells = r.cells ? [r.cells[0].padEnd(widths[0]), r.cells[1].padEnd(widths[1]), r.cells[2]] : [r.error];
    return [r.name.padEnd(nameWidth), ...cells].join('  ').trimEnd();
  });
}

// --- Command line ---

function print(lines) {
  if (lines.length > 0) process.stdout.write(lines.join('\n') + '\n');
}

function changeDir(args) {
  const dir = path.join(args.workspace, 'openspec', 'changes', args.change);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    throw new UsageError('Change directory not found: ' + dir);
  }
  return dir;
}

function printSizes(rows, what) {
  print(formatRows(rows));
  if (rows.length === 0) process.stderr.write('Nothing to measure: ' + what + '\n');
  return rows.some((r) => r.cells) ? 0 : 2;
}

function run(args) {
  checkArgs(args);
  if (args.path !== undefined) {
    const file = path.resolve(args.workspace || process.cwd(), args.path);
    if (!fs.existsSync(file)) throw new UsageError('File not found: ' + file);
    return printSizes([fileRow(path.basename(file), file, lint.BRAINSTORM_BUDGET, () => 'soft')], file);
  }
  const root = path.resolve(args.workspace);
  const dir = changeDir(args);
  if (args.sizesOnly) return printSizes(changeRows(dir, root), dir);

  const validation = validate(root, args.change);
  print(validation.lines);
  print(lintLines(root, dir, args.change));
  try {
    print(formatRows(changeRows(dir, root)));
  } catch (err) {
    print(['sizes: could not run (' + oneLine(err.message) + ')']);
  }
  return validation.code;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.selfTest) {
      process.exitCode = selfTest();
      return;
    }
    process.exitCode = run(args);
  } catch (err) {
    process.stderr.write(oneLine(err.message) + '\n');
    process.exitCode = 2;
  }
}

// --- Self-test ---

// Stands in for `npx`: records its arguments and working directory, then answers as the case says.
const NPX_STUB = [
  "const fs = require('fs');",
  'fs.writeFileSync(process.env.STUB_LOG, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }));',
  "process.stdout.write(process.env.STUB_OUT || '');",
  "process.stderr.write(process.env.STUB_ERR || '');",
  'process.exitCode = Number(process.env.STUB_EXIT || 0);',
  '',
].join('\n');

// Preloaded into the script under test: makes one file unreadable, on every system.
const UNREADABLE_PRELOAD = [
  "const fs = require('fs');",
  "const path = require('path');",
  'const real = fs.readFileSync;',
  'fs.readFileSync = function (file, ...rest) {',
  "  if (String(file).endsWith(path.join('specs', 'b', 'spec.md'))) throw new Error('denied');",
  '  return real.call(this, file, ...rest);',
  '};',
  '',
].join('\n');

// Preloaded into the script under test: records any attempt to start a process.
const NO_PROCESS_PRELOAD = [
  "const fs = require('fs');",
  "const cp = require('child_process');",
  "for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {",
  '  cp[name] = () => {',
  "    fs.writeFileSync(process.env.STUB_LOG, name);",
  "    throw new Error('a process was started');",
  '  };',
  '}',
  '',
].join('\n');

function words(n) {
  return new Array(n).fill('word').join(' ') + '\n';
}

function selfTest() {
  const os = require('os');
  const assert = require('assert');
  const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ptp-check-')));
  const root = path.join(tmp, 'repo');
  const bin = path.join(tmp, 'bin');
  const empty = path.join(tmp, 'empty');
  const log = path.join(tmp, 'stub-log');

  const write = (rel, content) => {
    const file = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    return file;
  };
  const change = (id, files) => {
    fs.mkdirSync(path.join(root, 'openspec', 'changes', id), { recursive: true });
    for (const [rel, content] of Object.entries(files)) write(path.join('repo/openspec/changes', id, rel), content);
  };

  fs.mkdirSync(empty, { recursive: true });
  write('home/.keep', '');
  const stub = write('bin/npx-stub.js', NPX_STUB);
  if (process.platform === 'win32') {
    write('bin/npx.cmd', '@"' + process.execPath + '" "' + stub + '" %*\r\n');
  } else {
    fs.chmodSync(write('bin/npx', '#!/bin/sh\nexec "' + process.execPath + '" "' + stub + '" "$@"\n'), 0o755);
  }
  const unreadable = write('unreadable.js', UNREADABLE_PRELOAD);
  const noProcess = write('no-process.js', NO_PROCESS_PRELOAD);

  write('repo/.claude/ptp/config.json', JSON.stringify({
    artifact: { maxProposalWords: 10, maxDesignWords: 20, maxTasksWords: 100, maxSpecDeltaWords: 30, maxTaskWords: 12 },
  }));
  const tasks = '## 1. Work\n\n' + [1, 2, 3, 4, 5].map((n) => '- [ ] 1.' + n + ' Add part ' + n + '; verify: exits 0\n').join('');
  const story = {
    'brainstorm.md': words(5),
    'proposal.md': '## Why\n\nA demo.\n\n## Build state\n\nGREEN\n',
    'design.md': '## Decisions\n\nKeep it.\n',
    'tasks.md': tasks,
    'specs/b/spec.md': '## ADDED Requirements\r\n\r\nfour five\r\n',
    'specs/a/spec.md': '## ADDED Requirements\n\none two three\n',
    'tldr.md': words(151),
    'effort.md': 'opus.high\n',
  };
  change('0001_01_demo', story);
  change('0001_02_legacy-name', { 'TLDR.md': words(3) });
  change('0001_00_demo', { 'brainstorm.md': words(7) });
  change('0001_03_compact', Object.assign({ '.openspec.yaml': 'schema: ptp-compact\n' }, story, {
    'proposal.md': '## Why\n\nA demo story with too many words.\n\n## Build state\n\nGREEN\n',
    'tldr.md': 'Short.\n',
  }));
  change('0001_04_schema', { '.openspec.yaml': 'schema: other\n', 'design.md': words(2) });
  write('repo/notes/x-brainstorm.md', words(4));

  const storyRows = [
    'brainstorm.md  5/400    395 left  soft',
    'proposal.md    8/10     2 left',
    'design.md      4/20     16 left',
    'tasks.md       53/100   47 left   5 checkboxes, longest 10/12',
    'specs (sum)    11/30    19 left   a 6, b 5',
    'tldr.md        151/150  1 over    soft',
  ];

  const compactRows = [
    'brainstorm.md  5/400   395 left  soft',
    'proposal.md    13/10   3 over',
    'design.md      4/20    16 left',
    'tasks.md       53/100  47 left   5 checkboxes, longest 10/12',
    'specs (sum)    11/30   19 left   a 6, b 5',
    'tldr.md        1/150   149 left  soft',
  ];

  const invoke = (args, opts) => {
    const o = opts || {};
    const env = Object.assign({}, process.env);
    for (const key of Object.keys(env)) if (/^(path|NoDefaultCurrentDirectoryInExePath)$/i.test(key)) delete env[key];
    Object.assign(env, { PATH: o.path || bin, PTP_HOME_DIR: path.join(tmp, 'home'), STUB_LOG: log }, o.env);
    fs.rmSync(log, { force: true });
    const preload = o.preload ? ['-r', o.preload] : [];
    const r = childProcess.spawnSync(process.execPath, [...preload, __filename, ...args], { cwd: tmp, env, encoding: 'utf8' });
    return { status: r.status, stdout: r.stdout.replace(/\r\n/g, '\n'), stderr: r.stderr };
  };
  const full = (id, opts) => invoke(['--workspace', root, '--change', id], opts);
  const sizes = (id, opts) => invoke(['--workspace=' + root, '--change=' + id, '--sizes-only'], opts);
  const text = (lines) => lines.join('\n') + '\n';
  const expect = (r, status, lines) => assert.deepStrictEqual({ status: r.status, stdout: r.stdout }, { status, stdout: text(lines) }, r.stderr);

  const cases = {
    'story sizes': () => {
      expect(sizes('0001_01_demo'), 0, storyRows);
    },
    'legacy TLDR name': () => {
      expect(sizes('0001_02_legacy-name'), 0, ['TLDR.md  3/150  147 left  soft']);
    },
    'container sizes': () => {
      expect(sizes('0001_00_demo'), 0, ['brainstorm.md  7/400  393 left  soft']);
    },
    'path sizes': () => {
      const row = ['x-brainstorm.md  4/400  396 left  soft'];
      expect(invoke(['--sizes-only', '--path', 'notes/x-brainstorm.md', '--workspace', root]), 0, row);
      expect(invoke(['--sizes-only', '--path=repo/notes/x-brainstorm.md']), 0, row);
    },
    'capability named like an object member': () => {
      change('0001_07_member', { 'specs/constructor/spec.md': '## ADDED Requirements\n\none two\n' });
      expect(sizes('0001_07_member'), 0, ['specs (sum)  5/30  25 left  constructor 5']);
    },
    'unreadable file row': () => {
      change('0001_05_dir', { 'design.md': words(2) });
      fs.mkdirSync(path.join(root, 'openspec', 'changes', '0001_05_dir', 'proposal.md'), { recursive: true });
      const r = sizes('0001_05_dir');
      assert.strictEqual(r.status, 0, r.stderr);
      assert.match(r.stdout, /^proposal\.md  unreadable \(EISDIR[^\n]*\)\ndesign\.md    2\/20  18 left\n$/);
    },
    'unreadable spec delta': () => {
      const r = sizes('0001_01_demo', { preload: unreadable });
      assert.strictEqual(r.status, 0, r.stderr);
      assert.match(r.stdout, /^specs \(sum\)    unreadable \(denied\)$/m);
      assert.strictEqual(r.stdout.split('\n').length, storyRows.length + 1);
    },
    'sizes-only starts no process': () => {
      const r = sizes('0001_01_demo', { preload: noProcess });
      assert.strictEqual(r.status, 0, r.stderr);
      assert.strictEqual(fs.existsSync(log), false, 'a process was started');
      assert.doesNotMatch(r.stdout, /validate:|lint:/);
    },
    'validate pass': () => {
      expect(full('0001_01_demo'), 0, ['validate: pass', 'lint: skipped (legacy)', ...storyRows]);
    },
    'validate fail': () => {
      const out = [
        "Change '0001_01_demo' has issues",
        '✗ [ERROR] file: Change must have a delta',
        '',
        'Next steps:',
        '  - Fix it',
      ].join('\n');
      expect(full('0001_01_demo', { env: { STUB_EXIT: '1', STUB_ERR: out + '\n' } }), 1,
        ['validate: fail', '✗ [ERROR] file: Change must have a delta', 'lint: skipped (legacy)', ...storyRows]);
    },
    'npx missing': () => {
      const r = full('0001_01_demo', { path: empty });
      assert.strictEqual(r.status, 2, r.stderr);
      assert.match(r.stdout, /^validate: could not run \(exit \d+\)\n/);
      assert.match(r.stdout, /npx/);
      assert.ok(r.stdout.endsWith(text(['lint: skipped (legacy)', ...storyRows])), r.stdout);
    },
    'npx in the workspace is not run': () => {
      const name = process.platform === 'win32' ? 'npx.cmd' : 'npx';
      fs.copyFileSync(path.join(bin, name), path.join(root, name));
      try {
        const r = full('0001_01_demo', { path: empty });
        assert.strictEqual(fs.existsSync(log), false, 'the npx of the workspace was run');
        assert.strictEqual(r.status, 2, r.stdout);
      } finally {
        fs.rmSync(path.join(root, name));
      }
    },
    'exit 1 without a verdict': () => {
      expect(full('0001_01_demo', { env: { STUB_EXIT: '1', STUB_OUT: 'fetch failed\n\nno network\n' } }), 2,
        ['validate: could not run (exit 1)', 'fetch failed', '', 'no network', 'lint: skipped (legacy)', ...storyRows]);
    },
    'npx runs in the workspace root': () => {
      const r = full('0001_01_demo');
      assert.strictEqual(r.status, 0, r.stderr);
      const seen = JSON.parse(fs.readFileSync(log, 'utf8'));
      assert.deepStrictEqual(seen.args, ['-y', 'openspec', 'validate', '0001_01_demo', '--strict']);
      assert.strictEqual(fs.realpathSync(seen.cwd), root);
    },
    'lint findings keep exit 0': () => {
      expect(full('0001_03_compact'), 0, [
        'validate: pass',
        'lint: high=1 medium=0 low=0',
        'high BUDGET_EXCEEDED proposal.md — proposal.md is 13 words, over its 10-word budget. The budget is an acceptance criterion: remove text, or split the change.',
        ...compactRows,
      ]);
    },
    'row agrees with finding': () => {
      change('0001_06_over', {
        '.openspec.yaml': 'schema: ptp-compact\n',
        'proposal.md': '## Why\n\nA demo.\n\n## Build state\n\nGREEN\n',
        'design.md': '## Decisions\n\n' + words(22),
        'tasks.md': tasks,
        'tldr.md': 'Short.\n',
        'effort.md': 'opus.high\n',
      });
      expect(full('0001_06_over'), 0, [
        'validate: pass',
        'lint: high=1 medium=0 low=0',
        'high BUDGET_EXCEEDED design.md — design.md is 24 words, over its 20-word budget. The budget is an acceptance criterion: remove text, or split the change.',
        'proposal.md  8/10    2 left',
        'design.md    24/20   4 over',
        'tasks.md     53/100  47 left   5 checkboxes, longest 10/12',
        'tldr.md      1/150   149 left  soft',
      ]);
    },
    'legacy skip prints rows': () => {
      expect(full('0001_02_legacy-name'), 0, ['validate: pass', 'lint: skipped (legacy)', 'TLDR.md  3/150  147 left  soft']);
    },
    'linter error prints rows': () => {
      expect(full('0001_04_schema'), 0, [
        'validate: pass',
        'lint: could not run (Unsupported schema recorded in .openspec.yaml: other)',
        'design.md  2/20  18 left',
      ]);
    },
  };

  let failed = 0;
  try {
    for (const [name, fn] of Object.entries(cases)) {
      try {
        fn();
        process.stdout.write('PASS ' + name + '\n');
      } catch (err) {
        failed += 1;
        process.stdout.write('FAIL ' + name + ': ' + err.message + '\n');
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return failed === 0 ? 0 : 1;
}

if (require.main === module) main();
