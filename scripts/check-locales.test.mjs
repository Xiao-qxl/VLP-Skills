import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../vlp-i18n/scripts/check-locales.mjs', import.meta.url));

function fixture(t, zh, en) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vlp-locales-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 }));
  for (const [locale, files] of [['zh-CN', zh], ['en-US', en]]) {
    fs.mkdirSync(path.join(dir, locale));
    for (const [name, data] of Object.entries(files)) {
      fs.writeFileSync(path.join(dir, locale, name + '.json'),
        typeof data === 'string' ? data : JSON.stringify(data));
    }
  }
  return (...names) => spawnSync(process.execPath, [script, dir, ...names], { encoding: 'utf8' });
}

test('accepts reordered placeholders and respects the selected namespace', t => {
  const run = fixture(t,
    { fleet: { brand: { title: '{name}，共 {0} 条' } }, other: { title: '图例' } },
    { fleet: { brand: { title: '{0} records for {name}' } } },
  );
  assert.equal(run('fleet').status, 0);
  const all = run();
  assert.equal(all.status, 1);
  assert.match(all.stderr, /en-US.*other\.json/);
  assert.equal(run('unknown').status, 1);
});

test('reports missing fields in both languages, empty text and changed parameters', t => {
  const run = fixture(t,
    { fleet: { brand: { title: '品牌', count: '{count}' }, total: '{0}', empty: '空' } },
    { fleet: { brand: { name: 'Name', count: '{num}' }, total: '{1}', empty: ' ' } },
  );
  const result = run();
  assert.equal(result.status, 1);
  for (const pattern of [/brand\.title.*en-US/, /brand\.name.*zh-CN/, /brand\.count.*count.*num/, /total.*0.*1/, /empty.*en-US/]) {
    assert.match(result.stderr, pattern);
  }
});

test('rejects invalid JSON with the offending language and file', t => {
  const run = fixture(t, { fleet: '{' }, { fleet: { title: 'Fleet' } });
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /zh-CN.*fleet\.json/);
});
