import { buildSync } from 'esbuild';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ICONS_SRC_DIR, parseMatter } from '../helpers.mjs';
import { compileMotion, sourcePaths } from './compiler.mjs';

export function readMotion(selected = null) {
  const dir = join(ICONS_SRC_DIR, 'outline');
  const icons = Object.create(null);
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith('.svg')) continue;
    const name = file.slice(0, -4);
    if (selected && !selected.has(name)) continue;
    const { data, content } = parseMatter(join(dir, file));
    if (!Object.hasOwn(data, 'animation')) continue;
    try {
      const source = sourcePaths(content);
      icons[name] = {
        tags: (data.tags ?? []).join(' '),
        source,
        ...compileMotion(data.animation, source, name),
      };
    } catch (error) {
      throw new Error(file + ': ' + error.message, { cause: error });
    }
  }
  return icons;
}
let runtime;
export function renderPreview(icons) {
  runtime ??= buildSync({
    entryPoints: [
      fileURLToPath(new URL('../../packages/icons-motion/src/index.ts', import.meta.url)),
    ],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'TablerMotion',
    target: 'es2020',
  }).outputFiles[0].text;
  const template = readFileSync(new URL('preview.html', import.meta.url), 'utf8');
  const json = JSON.stringify(icons, (key, value) =>
    key === 'source' ? undefined : value,
  ).replaceAll('<', '\\u003c');
  return template
    .replace('/* MOTION_RUNTIME */', () => runtime)
    .replace('{} /* MOTION_DATA */', () => json);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const icons = readMotion();
  writeFileSync('motion-preview.html', renderPreview(icons));
  console.log('motion-preview.html — ' + Object.keys(icons).length + ' icons');
}
