#!/usr/bin/env node
'use strict';

/**
 * ptp-openspec-version-check.js — SessionStart(startup) hook: inside a ptp workspace, recommends an
 * OpenSpec update when the installed version is behind npm's `latest`. Silent on every failure.
 *
 *   node scripts/ptp-openspec-version-check.js              (hook run)
 *   node scripts/ptp-openspec-version-check.js --self-test  (no network, spawns nothing)
 */

const PACKAGE = '@fission-ai/openspec';
const UPDATE_COMMAND = 'npm install -g @fission-ai/openspec@latest';

const { exec } = require('child_process');
const https = require('https');

function parseVersion(text) {
  if (typeof text !== 'string') return null;
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(text);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function isBehind(installed, latest) {
  if (!Array.isArray(installed) || !Array.isArray(latest)) return false;
  for (let i = 0; i < 3; i++) {
    if (installed[i] !== latest[i]) return installed[i] < latest[i];
  }
  return false;
}

function updateLine(installed, latest) {
  return 'ptp: OpenSpec ' + installed + ' is installed, but ' + latest + ' is available. To update, run: ' + UPDATE_COMMAND;
}

// Resolves to the one-line recommendation or null; never rejects.
async function check(deps) {
  try {
    const gitRoot = deps.findGitRoot(deps.startDir);
    if (!gitRoot) return null;
    const workspace = deps.findWorkspaceRoot(deps.startDir, gitRoot);
    if (!workspace) return null;
    const installedText = await deps.readInstalled();
    const installed = parseVersion(installedText);
    if (!installed) return null;
    const latestText = await deps.fetchLatest();
    const latest = parseVersion(latestText);
    if (!latest) return null;
    return isBehind(installed, latest) ? updateLine(installed.join('.'), latest.join('.')) : null;
  } catch (e) {
    return null;
  }
}

function readInstalled() {
  return new Promise((resolve, reject) => {
    exec('openspec --version', { timeout: 3000, windowsHide: true }, (err, stdout) => {
      if (err) reject(err);
      else resolve(String(stdout));
    });
  });
}

function fetchLatest() {
  return new Promise((resolve, reject) => {
    const req = https.get('https://registry.npmjs.org/@fission-ai%2fopenspec/latest', { timeout: 3000 }, (res) => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error('status')); return; }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; });
      res.on('end', () => {
        try {
          const v = JSON.parse(body).version;
          if (typeof v !== 'string') reject(new Error('no version'));
          else resolve(v);
        } catch (e) { reject(e); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function main() {
  const timer = setTimeout(() => process.exit(0), 5000);
  timer.unref();
  process.on('uncaughtException', () => process.exit(0));
  process.on('unhandledRejection', () => process.exit(0));
  const ws = require('./ptp-resolve-workspace.js');
  const line = await check({
    startDir: process.env.CLAUDE_PROJECT_DIR || process.cwd(),
    findGitRoot: ws.findGitRoot,
    findWorkspaceRoot: ws.findWorkspaceRoot,
    readInstalled,
    fetchLatest,
  });
  if (line) process.stdout.write(JSON.stringify({ systemMessage: line }) + '\n', () => process.exit(0));
  else process.exit(0);
}

function selfTest() {
  const failures = [];
  let passed = 0;
  function expect(name, actual, expected) {
    if (JSON.stringify(actual) === JSON.stringify(expected)) passed++;
    else failures.push(name + ': expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
  }
  function fakes(over) {
    const calls = { installed: 0, latest: 0 };
    const deps = Object.assign({
      startDir: '/x',
      findGitRoot: () => '/x',
      findWorkspaceRoot: () => '/x',
      readInstalled: async () => { calls.installed++; return '1.13.0'; },
      fetchLatest: async () => { calls.latest++; return '2.4.1'; },
    }, over || {});
    if (over && over.readInstalled) { const f = over.readInstalled; deps.readInstalled = async () => { calls.installed++; return f(); }; }
    if (over && over.fetchLatest) { const f = over.fetchLatest; deps.fetchLatest = async () => { calls.latest++; return f(); }; }
    return { deps, calls };
  }
  return (async () => {
    expect('parse-v-prefix', parseVersion('v1.2.3-beta'), [1, 2, 3]);
    expect('parse-none', parseVersion('nope'), null);
    expect('parse-non-string', parseVersion(undefined), null);
    expect('isBehind-garbage', isBehind([1, 0, 0], null), false);

    let r = fakes();
    expect('behind', await check(r.deps), updateLine('1.13.0', '2.4.1'));
    expect('behind-line-content', (await check(fakes().deps) || '').indexOf(UPDATE_COMMAND) > 0, true);
    expect('behind-one-line', /[\r\n]/.test(await check(fakes().deps) || ''), false);

    r = fakes({ readInstalled: () => '2.4.1' });
    expect('equal', await check(r.deps), null);
    r = fakes({ readInstalled: () => '3.0.0' });
    expect('ahead', await check(r.deps), null);
    r = fakes({ readInstalled: () => '1.9.0', fetchLatest: () => '1.10.0' });
    expect('numeric-order', await check(r.deps), updateLine('1.9.0', '1.10.0'));
    expect('numeric-order-reverse', isBehind([1, 10, 0], [1, 9, 0]), false);
    r = fakes({ readInstalled: () => 'garbage' });
    expect('unparseable', await check(r.deps), null);
    expect('unparseable-latest-skips-nothing', r.calls.latest, 0);
    r = fakes({ readInstalled: () => { throw new Error('boom'); } });
    expect('installed-read-fails', await check(r.deps), null);
    expect('installed-read-fails-no-registry', r.calls.latest, 0);
    r = fakes({ fetchLatest: () => { throw new Error('offline'); } });
    expect('registry-read-fails', await check(r.deps), null);
    r = fakes({ findWorkspaceRoot: () => null });
    expect('no-workspace', await check(r.deps), null);
    expect('no-workspace-zero-calls', r.calls.installed + r.calls.latest, 0);
    r = fakes({ findGitRoot: () => null });
    expect('no-git-root', await check(r.deps), null);
    expect('no-git-root-zero-calls', r.calls.installed + r.calls.latest, 0);

    if (failures.length) {
      for (const f of failures) process.stdout.write('FAIL ' + f + '\n');
      process.exit(1);
    }
    process.stdout.write('PASS ' + passed + '\n');
    process.exit(0);
  })();
}

if (require.main === module) {
  if (process.argv.indexOf('--self-test') !== -1) selfTest();
  else main();
}

module.exports = { PACKAGE, UPDATE_COMMAND, parseVersion, isBehind, updateLine, check };
