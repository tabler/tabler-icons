import { buildSync } from 'esbuild';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PACKAGES_DIR } from '../helpers.mjs';
import { readMotion } from './preview.mjs';
import { presets } from './presets.mjs';
import { compileMotion } from './compiler.mjs';

export function generatePresets(dir) {
  const names = Object.keys(presets);
  const tracks = Object.fromEntries(
    names.map((name) => [name, compileMotion(name, ['M0 0h1']).tracks[0]]),
  );
  writeFileSync(
    join(dir, 'icons.ts'),
    `import type {MotionIcon} from './player.js'
export type Preset = ${names.map((name) => JSON.stringify(name)).join('|')}
export const presetTracks: Record<Preset,MotionIcon['tracks'][number]> = ${JSON.stringify(tracks)}
`,
  );
}

// Keep the framework packages self-contained. Rollup can split the runtime
// and the icon-specific data at each dynamic import.
export function generateMotion(
  pkg,
  dir = join(PACKAGES_DIR, pkg, 'src/icons/motion'),
  icons = readMotion(),
) {
  const extension = pkg.startsWith('icons-svelte') ? '.js' : '';

  mkdirSync(join(dir, 'data'), { recursive: true });
  generatePresets(dir);
  for (const file of ['player', 'render', 'index', 'component', 'bridge', 'attach']) {
    const src = join(PACKAGES_DIR, 'icons-motion/src', file + '.ts');
    writeFileSync(
      join(dir, file + '.ts'),
      readFileSync(src, 'utf8').replaceAll(".js'", extension + "'"),
    );
  }
  for (const [name, { paths, tracks }] of Object.entries(icons)) {
    writeFileSync(
      join(dir, 'data', name + '.ts'),
      `import {attachIcon} from '../attach${extension}'
import type {Settings} from '../bridge${extension}'
export const attach=(group:SVGGElement,settings:Settings,clicked:boolean)=>attachIcon(group,${JSON.stringify({ paths, tracks })},settings,clicked)
`,
    );
  }
  if (pkg === 'icons-angular' || pkg === 'icons' || pkg === 'icons-astro' || pkg === 'icons-hono') {
    const loaders = Object.keys(icons).map(
      (name) => JSON.stringify(name) + ":()=>import('./data/" + name + "')",
    );
    writeFileSync(
      join(dir, 'loaders.ts'),
      'export const loaders={' +
        loaders.join(',') +
        '};export const presetNames=new Set<string>(' +
        JSON.stringify(Object.keys(presets)) +
        ')',
    );
  }
  const binding = (name) =>
    `/* @__PURE__ */ motionFor(() => import('./motion/data/${name}${extension}'))`;
  return (name) =>
    Object.hasOwn(icons, name)
      ? {
          imports: `import { motionFor } from './motion/bridge${extension}';\n`,
          binding: binding(name),
          argument: `, ${binding(name)}`,
        }
      : { imports: '', argument: '', binding: '' };
}

// Astro and Hono render plain SVG. Keep the optional browser entry separate
// from the server components and share its implementation with vanilla HTML.
export function generateClient(pkg) {
  const base = join(PACKAGES_DIR, pkg);
  const dir = join(base, pkg === 'icons' ? 'dist/motion-src' : 'src/icons/motion');
  const output = join(base, 'dist/motion');
  const icons = readMotion();
  generateMotion(pkg, dir, icons);
  for (const name of ['html', 'attributes']) {
    const source = readFileSync(new URL(name + '.ts', import.meta.url), 'utf8');
    writeFileSync(join(dir, name + '.ts'), source.replaceAll(".js'", "'"));
  }
  buildSync({
    entryPoints: { index: join(dir, 'html.ts') },
    bundle: true,
    splitting: true,
    format: 'esm',
    target: 'es2020',
    outdir: output,
    outExtension: { '.js': '.mjs' },
    minify: true,
  });
  writeFileSync(
    join(output, 'index.d.mts'),
    'export declare function initMotion(root?: Document | Element): () => void;\n',
  );
}
