import fs from 'node:fs';
import path from 'node:path';

const usage = 'Usage: node check-locales.mjs <langs-directory> [namespace ...]';
const locales = ['zh-CN', 'en-US'];

function readMessages(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const messages = new Map();
  function visit(value, parts) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value)) visit(child, [...parts, key]);
    } else {
      // Keep nested paths distinct from keys containing literal dots.
      messages.set(JSON.stringify(parts), value);
    }
  }
  visit(data, []);
  if (!messages.size || messages.has('[]')) throw new Error('Expected a nonempty message object');
  return messages;
}

function placeholders(message) {
  const names = [...message.matchAll(/\{\s*([A-Za-z_][\w$-]*|\d+)\s*\}/g)].map(match => match[1]);
  return [...new Set(names)].sort().join(', ');
}

function check(root, requested) {
  const files = locales.map(lang => new Set(
    fs.readdirSync(path.join(root, lang), { withFileTypes: true })
      .filter(file => file.isFile() && file.name.endsWith('.json'))
      .map(file => file.name.slice(0, -5)),
  ));
  const namespaces = new Set(requested.length ? requested : [...files[0], ...files[1]]);
  if (!namespaces.size) throw new Error('No top-level JSON files at ' + root);
  const errors = [];
  let count = 0;
  for (const name of namespaces) {
    const dictionaries = locales.map((lang, index) => {
      const file = path.join(lang, name + '.json');
      if (!files[index].has(name)) {
        errors.push('Missing file: ' + file);
        return;
      }
      try {
        return readMessages(path.join(root, file));
      } catch (error) {
        errors.push(file + ': ' + error.message);
      }
    });
    const [zh, en] = dictionaries;
    if (!zh || !en) continue;
    for (const key of new Set([...zh.keys(), ...en.keys()])) {
      count++;
      const label = [name, ...JSON.parse(key)].join('.');
      const invalid = dictionaries.findIndex(dict => typeof dict.get(key) !== 'string' || !dict.get(key).trim());
      if (invalid !== -1) {
        errors.push(label + ' missing or empty in ' + locales[invalid]);
        continue;
      }
      const a = placeholders(zh.get(key));
      const b = placeholders(en.get(key));
      if (a !== b) errors.push(label + ' placeholders differ: zh-CN [' + a + '], en-US [' + b + ']');
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Matched zh-CN and en-US: ' + count + ' messages across ' + namespaces.size + ' namespaces.');
}

try {
  const [root, ...names] = process.argv.slice(2);
  if (root === '--help' || root === '-h') console.log(usage);
  else if (!root) throw new Error(usage);
  else check(path.resolve(root), names);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
