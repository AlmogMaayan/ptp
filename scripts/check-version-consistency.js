#!/usr/bin/env node
'use strict';

/*
 * check-version-consistency.js — release version consistency check for ptp.
 *
 * The version in `.claude-plugin/plugin.json` must equal the version of the `ptp` entry in
 * `.claude-plugin/marketplace.json`, and README.md must carry a `| **<version>** |` row after its
 * `## Changelog` heading.
 *
 * Run from anywhere:
 *   node scripts/check-version-consistency.js               # check the real repo files
 *   node scripts/check-version-consistency.js --self-test   # in-memory fixtures
 *
 * No dependencies. Exits 0 when the versions agree, 1 otherwise.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function parseJson(text, label, problems) {
  try {
    return JSON.parse(text);
  } catch (e) {
    problems.push(label + ' is not valid JSON');
    return undefined;
  }
}

// All three arguments are raw file texts. Returns an array of problem strings; empty means agree.
function checkVersions({ pluginJson, marketplaceJson, readme }) {
  const problems = [];
  const plugin = parseJson(String(pluginJson), 'plugin.json', problems);
  const market = parseJson(String(marketplaceJson), 'marketplace.json', problems);

  let pluginVersion = null;
  if (plugin !== undefined) {
    pluginVersion = plugin && typeof plugin.version === 'string' ? plugin.version : null;
    if (pluginVersion === null) problems.push('plugin.json has no version');
  }

  let marketVersion = null;
  if (market !== undefined) {
    const entries = market && Array.isArray(market.plugins) ? market.plugins : [];
    const entry = entries.find((p) => p && p.name === 'ptp');
    if (!entry) {
      problems.push('marketplace.json has no plugins entry named ptp');
    } else {
      marketVersion = typeof entry.version === 'string' ? entry.version : null;
      if (marketVersion === null) problems.push('marketplace.json ptp entry has no version');
    }
  }

  if (pluginVersion !== null && marketVersion !== null && pluginVersion !== marketVersion) {
    problems.push(
      'plugin.json version ' + pluginVersion + ' differs from marketplace.json ptp version ' + marketVersion
    );
  }

  if (pluginVersion !== null) {
    const text = String(readme);
    const idx = text.search(/^## Changelog\s*$/m);
    const after = idx < 0 ? '' : text.slice(idx);
    const row = '| **' + pluginVersion + '** |';
    if (idx < 0) {
      problems.push('README.md has no ## Changelog heading');
    } else if (!after.split(/\r?\n/).some((l) => l.indexOf(row) === 0)) {
      problems.push('README.md changelog has no row ' + row);
    }
  }

  return problems;
}

function selfTest() {
  const plugin = (v) => JSON.stringify({ name: 'ptp', version: v });
  const market = (v) => JSON.stringify({ plugins: [{ name: 'ptp', version: v }] });
  const readme = (v) => '# ptp\n\n## Changelog\n\n| Version | Changes |\n|---|---|\n| **' + v + '** | x |\n';
  const cases = [
    { name: 'agreeing', input: { pluginJson: plugin('0.50.0'), marketplaceJson: market('0.50.0'), readme: readme('0.50.0') }, want: 0 },
    { name: 'manifest mismatch', input: { pluginJson: plugin('0.50.0'), marketplaceJson: market('0.49.0'), readme: readme('0.50.0') }, want: 1, match: /0\.50\.0.*0\.49\.0/ },
    { name: 'missing row', input: { pluginJson: plugin('0.50.0'), marketplaceJson: market('0.50.0'), readme: readme('0.49.0') }, want: 1, match: /no row/ },
    { name: 'missing ptp entry', input: { pluginJson: plugin('0.50.0'), marketplaceJson: JSON.stringify({ plugins: [{ name: 'other', version: '0.50.0' }] }), readme: readme('0.50.0') }, want: 1, match: /no plugins entry/ },
    { name: 'null marketplace root', input: { pluginJson: plugin('0.50.0'), marketplaceJson: 'null', readme: readme('0.50.0') }, want: 1, match: /no plugins entry/ },
    { name: 'bad json', input: { pluginJson: '{nope', marketplaceJson: market('0.50.0'), readme: readme('0.50.0') }, want: 1, match: /not valid JSON/ },
  ];
  let failed = 0;
  for (const c of cases) {
    const problems = checkVersions(c.input);
    const ok = (c.want === 0 ? problems.length === 0 : problems.length > 0) &&
      (!c.match || problems.some((p) => c.match.test(p)));
    process.stdout.write((ok ? 'ok   ' : 'FAIL ') + c.name + '\n');
    if (!ok) failed++;
  }
  return failed === 0 ? 0 : 1;
}

function main(argv) {
  if (argv.includes('--self-test')) return selfTest();
  const read = (rel) => {
    try {
      return fs.readFileSync(path.join(ROOT, rel), 'utf8');
    } catch (e) {
      return '';
    }
  };
  const problems = checkVersions({
    pluginJson: read('.claude-plugin/plugin.json'),
    marketplaceJson: read('.claude-plugin/marketplace.json'),
    readme: read('README.md'),
  });
  for (const p of problems) process.stdout.write(p + '\n');
  return problems.length === 0 ? 0 : 1;
}

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}

module.exports = { checkVersions };
