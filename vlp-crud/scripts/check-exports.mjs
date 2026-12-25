import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const crud = [
  'CrudPage', 'CrudMasterDetail', 'CrudMasterDetailEmpty', 'CRUD_POPUP_SIZES',
  'createCrudApiAdapter', 'createCrudDuplicateCheckRule', 'createCrudUrls',
  'createRequestCrudApiAdapter', 'createStandardCrudSchema', 'defineCrudSchema',
  'useCrudPage', 'useCrudFormPanel', 'createCrudSearchFormConfig',
  'createCrudValidStatusColumn', 'createCrudUpdateByColumn', 'createCrudUpdateTimeColumn',
  'DEFAULT_CRUD_TIME_COLUMN_WIDTH', 'isCrudTimeColumn',
];

export const crudExports = {
  './crud': { values: crud, types: ['CrudViewConfig', 'CrudMasterDetailConfig', 'CrudSchema'] },
  './icons': { values: ['VlpIcon', 'registerVlpIconfont'], types: ['VlpIconfontOptions'] },
};

// Read the package's actual entry points. Importing UI modules in Node would
// execute browser code and require the application's Vite plugins.
export function checkExports(workspace, contract = crudExports) {
  const app = path.join(workspace, 'VConn-Web');
  const base = path.join(workspace, 'VLP-Web-Base');
  const require = createRequire(path.join(app, 'package.json'));
  const ts = require('typescript');
  const findings = [];
  const checks = new Map();
  function add(file, names) {
    if (!fs.existsSync(file)) {
      findings.push(`${path.relative(workspace, file)}: missing file, check install or build`);
      return;
    }
    checks.set(fs.realpathSync(file), names);
  }
  const sources = {
    './crud': 'src/crud/index.ts',
    './icons': 'runtime-src/packages/icons/src/index.ts',
  };
  for (const [key, file] of Object.entries(sources)) {
    const { values, types } = contract[key];
    add(path.join(base, file), [...values, ...types]);
  }
  const roots = new Set();
  for (const dir of [base, path.join(app, 'node_modules/@vlp/web-base')]) {
    if (!fs.existsSync(path.join(dir, 'package.json'))) {
      findings.push(`${dir}: @vlp/web-base package missing`);
      continue;
    }
    const root = fs.realpathSync(dir);
    if (roots.has(root)) continue;
    roots.add(root);
    const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    for (const [key, { values, types = [] }] of Object.entries(contract)) {
      const entry = manifest.exports?.[key];
      if (!entry?.default || !entry.types) {
        findings.push(`${dir} (${manifest.version}): missing runtime or types entry for ${key}`);
        continue;
      }
      add(path.resolve(root, entry.default), values);
      add(path.resolve(root, entry.types), [...values, ...types]);
    }
  }
  const program = ts.createProgram([...checks.keys()], {
    allowJs: true, noEmit: true, skipLibCheck: true, types: [],
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler,
  });
  const checker = program.getTypeChecker();
  for (const [filename, names] of checks) {
    const file = program.getSourceFile(filename);
    const symbol = file && checker.getSymbolAtLocation(file);
    const exports = new Set(symbol ? checker.getExportsOfModule(symbol).map(item => item.name) : []);
    const missing = names.filter(name => !exports.has(name));
    if (missing.length) findings.push(`${path.relative(workspace, filename)}: missing exports ${missing.join(', ')}`);
  }
  return findings;
}
