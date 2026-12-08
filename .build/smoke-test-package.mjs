#!/usr/bin/env node

/**
 * Smoke test of a built icon components package, run from the package
 * directory after its build:
 *
 *   node ../../.build/smoke-test-package.mjs
 *
 * The package is packed and unpacked into a throwaway `node_modules`, then
 * loaded from there the way a consumer would. This covers what the unit tests
 * (which import the sources) and `attw` (which skips wildcard subpaths) do
 * not: that every icon and every alias resolves through the `exports` map and
 * that the files it points to are actually published.
 *
 * The names of the icon modules and the package layout come from the package
 * descriptor (`package.recipe.mjs`). The package root is loaded for the
 * default and Hono layouts only: the Angular root needs Angular's compiler to
 * load.
 */

import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import { getAliases, toPascalCase } from './helpers.mjs';

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
const packageDir = process.cwd();

const { default: descriptor } = await import(
  pathToFileURL(path.resolve(packageDir, 'package.recipe.mjs')).href
);
const kebabModules = descriptor.moduleNaming === 'kebab';
const checkRoot = ['default', 'hono'].includes(descriptor.layout ?? 'default');

const toCase = (name) => ({
  module: kebabModules ? name : `Icon${toPascalCase(name)}`,
  exportName: `Icon${toPascalCase(name)}`,
});

const { default: iconsList } = await import(
  pathToFileURL(path.resolve(packageDir, 'dist/esm/icons-list.mjs')).href
);

const cases = {
  name: pkg.name,
  checkRoot,
  icons: iconsList.map((name) => ({ name, ...toCase(name) })),
  aliases: Object.entries(getAliases()).map(([from, to]) => ({
    name: from,
    ...toCase(from),
    target: toCase(to).module,
  })),
};

// Runs inside the temporary install, so every specifier resolves exactly as
// it would in a project depending on the package.
const consumer = `\
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { name, checkRoot, icons, aliases } = JSON.parse(fs.readFileSync('./cases.json', 'utf-8'));

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};
const load = async (specifier) => {
  try {
    return await import(specifier);
  } catch (error) {
    errors.push(\`import('\${specifier}') failed: \${error.message.split('\\n')[0]}\`);
    return {};
  }
};

// In the default layout Node resolves the package root to the CJS build for
// both of these, so the components are not the same objects as the ones of the
// per-icon ESM modules.
const rootImport = checkRoot ? await load(name) : null;
const rootRequire = checkRoot ? require(name) : null;

for (const { module, exportName } of [...icons, ...aliases]) {
  const icon = await load(\`\${name}/icons/\${module}\`);
  check(icon.default, \`\${name}/icons/\${module} has no default export\`);
  if (checkRoot) {
    check(rootImport[exportName], \`\${exportName} is not exported from the package root (import)\`);
    check(rootRequire[exportName], \`\${exportName} is not exported from the package root (require)\`);
  }
}

for (const { module, target } of aliases) {
  const alias = await load(\`\${name}/icons/\${module}\`);
  const icon = await load(\`\${name}/icons/\${target}\`);
  check(alias.default === icon.default, \`alias \${module} is not the same component as \${target}\`);
}

const { default: list } = await load(\`\${name}/icons-list\`);
const { default: dynamicImports } = await load(\`\${name}/dynamic-imports\`);
check(Array.isArray(list) && list.length === icons.length, 'icons-list does not resolve to the list of icons');
check(
  dynamicImports && Object.keys(dynamicImports).length === icons.length,
  'dynamic-imports does not cover every icon',
);
for (const { name: iconName, module } of icons.slice(0, 5)) {
  const icon = await dynamicImports?.[iconName]?.();
  const expected = await load(\`\${name}/icons/\${module}\`);
  check(
    icon?.default && icon.default === expected.default,
    \`dynamic-imports does not load "\${iconName}"\`,
  );
}

if (errors.length) {
  console.error(errors.slice(0, 20).join('\\n'));
  if (errors.length > 20) console.error(\`… and \${errors.length - 20} more\`);
  process.exit(1);
}
`;

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tabler-icons-smoke-'));

try {
  const nodeModules = path.join(tmpDir, 'node_modules');
  const installDir = path.join(nodeModules, pkg.name);

  execFileSync('npm', ['pack', '--silent', '--pack-destination', tmpDir], { stdio: 'pipe' });
  const tarball = fs.readdirSync(tmpDir).find((file) => file.endsWith('.tgz'));

  fs.mkdirSync(installDir, { recursive: true });
  execFileSync('tar', [
    '-xzf',
    path.join(tmpDir, tarball),
    '-C',
    installDir,
    '--strip-components=1',
  ]);

  // Peer dependencies come from the workspace; their own dependencies resolve
  // from their real path.
  for (const peer of Object.keys(pkg.peerDependencies ?? {})) {
    const target = path.join(nodeModules, peer);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(packageDir, 'node_modules', peer)), target);
  }

  fs.writeFileSync(
    path.join(tmpDir, 'package.json'),
    JSON.stringify({ name: 'smoke-test-consumer', private: true }),
  );
  fs.writeFileSync(path.join(tmpDir, 'cases.json'), JSON.stringify(cases));
  fs.writeFileSync(path.join(tmpDir, 'consumer.mjs'), consumer);

  execFileSync(process.execPath, ['consumer.mjs'], { cwd: tmpDir, stdio: 'inherit' });
} catch (error) {
  console.error(`smoke-test: ${pkg.name} failed${error.stderr?.length ? `\n${error.stderr}` : ''}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

if (!process.exitCode) {
  console.log(
    `smoke-test: ${pkg.name} resolves ${cases.icons.length} icons and ${cases.aliases.length} aliases from a packed install`,
  );
}
