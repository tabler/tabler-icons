import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';
import ts from 'typescript';

const base = process.env.MOTION_BASE || 'HEAD';
if (base !== 'HEAD' && !/^[a-f0-9]{40}$/.test(base)) throw new Error('Invalid MOTION_BASE');
function source(pkg, file) {
  return execFileSync('git', ['show', base + ':packages/icons-' + pkg + '/src/' + file], {
    encoding: 'utf8',
  });
}

test('existing web icon props remain assignable', () => {
  const files = new Map();
  for (const pkg of [
    'react',
    'vue',
    'preact',
    'svelte',
    'svelte-runes',
    'solidjs',
    'angular',
    'astro',
    'hono',
  ]) {
    const dir = resolve('packages/icons-' + pkg + '/src');
    const name = pkg === 'angular' ? 'TablerIcon' : 'IconProps';
    files.set(join(dir, 'previous.d.ts'), source(pkg, 'types.ts'));
    files.set(
      join(dir, 'check-compat.ts'),
      `
 import type { ${name} as Previous } from './previous'
 import type { ${name} as Current } from './types'
 declare const previous: Previous
 const compatible: Current = previous
 `,
    );
  }
  const options = {
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    types: [],
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ESNext,
  };
  const host = ts.createCompilerHost(options);
  const { readFile, fileExists } = host;
  host.readFile = (file) => files.get(file) ?? readFile(file);
  host.fileExists = (file) => files.has(file) || fileExists(file);
  const program = ts.createProgram([...files.keys()], options, host);
  const errors = ts.getPreEmitDiagnostics(program);
  assert.equal(errors.length, 0, ts.formatDiagnostics(errors, host));
});

// Reuse the current geometry with both versions of the renderer. An intentional
// path edit should not be mistaken for an API regression.
const angularDir = resolve('packages/icons-angular/dist/esm/icons');
const names = readdirSync(angularDir).filter(
  (file) => file.endsWith('.mjs') && file.startsWith('Icon'),
);
const descriptors = new Map();
for (const file of names) {
  const { default: icon } = await import(join(angularDir, file));
  descriptors.set(file.slice(0, -4), icon);
}
test('Angular icons are plain, cloneable data', () => {
  assert.ok(names.includes('IconAlarm.mjs'));
  for (const [file, icon] of descriptors) {
    assert.deepEqual(Object.keys(icon), ['name', 'type', 'nodes'], file);
    assert.deepEqual(structuredClone(icon), icon, file);
  }
});

for (const fw of ['react', 'vue']) {
  const dir = resolve('packages/icons-' + fw);
  const require = createRequire(join(dir, 'package.json'));
  const factory = fw === 'react' ? 'createReactComponent' : 'createVueComponent';
  test(fw + ' preserves static SVG and custom attributes', async (t) => {
    const tmp = mkdtempSync(join(dir, 'node_modules/.compat-'));
    t.after(() => rmSync(tmp, { recursive: true, force: true }));
    for (const file of [factory + '.ts', 'defaultAttributes.ts'])
      writeFileSync(join(tmp, file), source(fw, file));
    const outfile = join(tmp, 'baseline.cjs');
    buildSync({
      entryPoints: [join(tmp, factory + '.ts')],
      outfile,
      format: 'cjs',
      platform: 'node',
      external: [fw],
      bundle: true,
    });
    const previous = require(outfile).default;
    const icons = require('@tabler/icons-' + fw);
    const h = fw === 'react' ? require('react').createElement : require('vue').h;
    const render =
      fw === 'react'
        ? require('react-dom/server').renderToStaticMarkup
        : require('vue/server-renderer').renderToString;
    const props = {
      title: 'Example',
      color: 'tomato',
      size: 36,
      stroke: 1.75,
      animate: 'custom-animation',
      'aria-label': 'Test',
      'data-id': 'example',
    };
    assert.ok(descriptors.size);
    for (const [key, icon] of descriptors) {
      const nodes = icon.nodes.map(([tag, original], i) => {
        const attrs = { ...original, key: 'svg-' + i };
        if (fw === 'react' && 'stroke-width' in attrs) {
          attrs.strokeWidth = attrs['stroke-width'];
          delete attrs['stroke-width'];
        }
        return [tag, attrs];
      });
      const old = previous(icon.type, icon.name, key.slice(4), nodes);
      assert.ok(icons[key], key);
      for (const input of [{}, props]) {
        const rendered = await render(h(icons[key], input));
        assert.equal(rendered, await render(h(old, input)), key);
        if (input === props) assert.match(rendered, / animate="custom-animation"/);
      }
    }
    t.diagnostic(descriptors.size + ' icons checked against ' + base);
  });
  test(fw + ' initial bundle size stays within budget', () => {
    for (const [name, budget] of Object.entries({ IconAccessible: 1024, IconAlarm: 1400 })) {
      const { outputFiles } = buildSync({
        entryPoints: [join(dir, 'dist/esm/icons/' + name + '.mjs')],
        bundle: true,
        external: [fw],
        write: false,
        minify: true,
        format: 'esm',
        splitting: true,
        outdir: 'out',
      });
      const entry = outputFiles.find((file) => file.path.endsWith('/' + name + '.js'));
      const bytes = gzipSync(entry.contents).length;
      assert.ok(bytes <= budget, name + ' initial gzip size ' + bytes + ' exceeds ' + budget);
    }
  });
}
