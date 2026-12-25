import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { checkExports, crudExports } from '../vlp-crud/scripts/check-exports.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'skills-manifest.json'), 'utf8'));

function collectExamples() {
  const examples = [];
  for (const skill of manifest.skills) {
    const folder = path.join(root, skill.source);
    const files = ['SKILL.md', ...fs.readdirSync(path.join(folder, 'references'))
      .filter(name => name.endsWith('.md')).map(name => path.join('references', name))];
    let count = 0;
    for (const file of files) {
      const source = fs.readFileSync(path.join(folder, file), 'utf8').replaceAll('\r\n', '\n');
      const blocks = source.matchAll(/^<!-- vlp-check -->\n```(ts|vue)\n([\s\S]*?)^```[ \t]*$/gm);
      const previous = count;
      for (const [, extension, code] of blocks) {
        examples.push({ file: `${skill.name}-${++count}.${extension}`, code, source: path.join(skill.name, file) });
      }
      if (count - previous !== source.split('<!-- vlp-check -->').length - 1) {
        throw new Error(`Malformed example marker in ${skill.name}/${file}`);
      }
    }
    if (!count) throw new Error(`${skill.name} has no marked TypeScript or Vue example`);
  }
  return examples;
}

// The stylesheet is a CSS-only export. A successful vue-tsc run can't tell
// whether the shared page and monitor classes still ship in the application.
function checkThemeStyles(root) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const entry = pkg.exports?.['./styles/antdv-next'];
  const file = typeof entry === 'string' ? entry : entry?.default;
  if (!file) throw new Error(`${root}: missing ./styles/antdv-next`);
  const css = fs.readFileSync(path.resolve(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const classes = new Set([...css.matchAll(/\.(vlp-[\w-]+)/g)].map(match => match[1]));
  const missing = [
    'vlp-page-stack', 'vlp-page-bar', 'vlp-page-title', 'vlp-page-panel', 'vlp-page-tabs',
    'vlp-monitor-meta', 'vlp-monitor-grid', 'vlp-monitor-charts', 'vlp-monitor-table',
  ].filter(name => !classes.has(name));
  if (missing.length) throw new Error(`${root}: missing theme classes ${missing.join(', ')}`);
}

function validate(workspace) {
  const app = path.join(workspace, 'VConn-Web');
  const require = createRequire(path.join(app, 'package.json'));
  const tsc = require.resolve('vue-tsc/bin/vue-tsc.js');
  const installed = fs.realpathSync(path.join(app, 'node_modules/@vlp/web-base'));
  const { version } = JSON.parse(fs.readFileSync(path.join(installed, 'package.json'), 'utf8'));
  console.log(`Checking @vlp/web-base@${version} at ${installed}`);
  if (version !== manifest.webBaseVersion) {
    console.warn(`The documented Web-Base baseline is ${manifest.webBaseVersion}. Checking compatibility.`);
  }
  const examples = collectExamples();
  const findings = checkExports(workspace, {
    ...crudExports,
    '.': { values: ['createApp', 'registerPageGlob', 'registerRouteModules', 'registerLocaleMap'], types: ['AppPlugin', 'AppPluginContext'] },
    './api/request': { values: ['requestClient', 'baseRequestClient'] },
    './locales': { values: ['$t', '$te', 'useI18n', 'loadLocalesMapFromDir'] },
    './types': { values: [], types: ['ComponentRecordType', 'RouteRecordStringComponent'] },
    './auth': { values: ['PasswordLogin'] },
    './data-views': { values: ['VlpDataView', 'VlpCardView', 'VlpTagsView', 'VlpKanbanView', 'VlpTimelineView', 'VlpDirectoryView'] },
    './split-divider': { values: ['VlpSplitDivider'] },
    './common-ui': { values: ['Page', 'useVbenForm', 'useVbenModal', 'useVbenDrawer'] },
    './common-ui/form': { values: ['useVbenForm', 'z'], types: ['VbenFormSchema'] },
    './plugins/vxe-table': { values: ['useVbenVxeGrid'], types: ['VxeTableGridOptions'] },
  });
  if (findings.length) throw new Error(findings.join('\n'));
  for (const dir of new Set([fs.realpathSync(path.join(workspace, 'VLP-Web-Base')), installed])) {
    checkThemeStyles(dir);
  }

  // Isolate the examples while retaining the consumer's module resolution.
  const tmp = path.join(app, '.tmp');
  const created = fs.mkdirSync(tmp, { recursive: true });
  const dir = fs.mkdtempSync(path.join(tmp, 'vlp-examples-'));
  try {
    for (const example of examples) {
      fs.writeFileSync(path.join(dir, example.file), example.code);
    }
    const config = path.join(dir, 'tsconfig.json');
    fs.writeFileSync(config, JSON.stringify({
      extends: '../../tsconfig.json',
      compilerOptions: { noEmit: true, skipLibCheck: true },
      include: ['./*.ts', './*.vue'],
    }));
    const result = spawnSync(process.execPath, [tsc, '--project', config, '--pretty', 'false'], {
      cwd: app, stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      for (const { file, source } of examples) console.error(`${file} → ${source}`);
      throw new Error('Example typecheck failed.');
    }
    console.log(`Verified Web-Base exports, theme classes and ${examples.length} typed examples for ${manifest.skills.length} skills.`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
    if (created) {
      try {
        fs.rmdirSync(tmp);
      } catch (error) {
        if (!['ENOTEMPTY', 'EEXIST', 'ENOENT'].includes(error.code)) throw error;
      }
    }
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length && (args[0] !== '--workspace' || args.length !== 2)) {
    throw new Error('Usage: node validate-examples.mjs [--workspace <VLP-Web root>]');
  }
  validate(path.resolve(args[1] || '.'));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
