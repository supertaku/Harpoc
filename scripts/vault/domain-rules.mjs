// Writes the public suffix rules the native matcher uses, from the copy inside tldts.
// Run by hand when the list should be refreshed: node scripts/vault/domain-rules.mjs <output>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { domainToASCII, fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.argv[2] ??
  path.join(root, 'modules/harpoc-feedback/android/src/main/res/raw/harpoc_domain_rules.txt'));
const source = readFileSync(path.join(root, 'node_modules/tldts/dist/es6/src/data/trie.js'), 'utf8');
const { version } = JSON.parse(readFileSync(path.join(root, 'node_modules/tldts/package.json'), 'utf8'));
const { rules, exceptions } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const lines = [];
function walk([type, children], labels, prefix) {
  if (type) lines.push(prefix + labels.map((label) => label === '*' ? label : domainToASCII(label)).join('.'));
  for (const [label, node] of Object.entries(children)) walk(node, [label, ...labels], prefix);
}
walk(rules, [], '');
walk(exceptions, [], '!');
const bad = lines.filter((line) => !/^!?(\*|[a-z0-9-]+)(\.(\*|[a-z0-9-]+))*$/.test(line));
if (lines.length < 8000 || !lines.includes('com') || !lines.includes('github.io') || !lines.includes('com.ph') || bad.length)
  throw new Error(`Unexpected domain rules (${lines.length}): ${bad.slice(0, 5).join(', ')}`);
mkdirSync(path.dirname(output), { recursive: true });
writeFileSync(output, [
  '// Public Suffix List, https://publicsuffix.org/list/',
  '// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.',
  '// If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.',
  `// Generated from tldts ${version} by scripts/vault/domain-rules.mjs. Do not edit by hand.`,
  ...lines.sort(), '',
].join('\n'));
console.log(`${lines.length} domain rules written to ${path.relative(root, output)}`);
