import { toPascalCase } from '../../.build/helpers.mjs';
import { generatePresets } from '../../.build/motion/generate.mjs';
import { copyFileSync, mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { readMotion } from '../../.build/motion/preview.mjs';

const icons = readMotion();
mkdirSync('dist/icons', { recursive: true });
copyFileSync('../../LICENSE', 'LICENSE');
for (const file of readdirSync('dist/icons')) {
  if (file.endsWith('.js') && !Object.hasOwn(icons, file.slice(0, -3)))
    unlinkSync('dist/icons/' + file);
}
for (const [name, { paths, tracks }] of Object.entries(icons)) {
  writeFileSync(
    'dist/icons/' + name + '.js',
    'export default ' + JSON.stringify({ paths, tracks }) + ';\n',
  );
}
writeFileSync(
  'dist/icon.d.ts',
  "import type { MotionIcon } from './index.js';\ndeclare const icon: MotionIcon;\nexport default icon;\n",
);
console.log('Generated ' + Object.keys(icons).length + ' motion icons');

// Compile the shared presets once. Only framework adapters import the lookup table.
generatePresets('src');

for (const framework of ['react', 'vue']) {
  const header = framework === 'react' ? "'use client';\n" : '';
  const js = [header, `import {createComponent} from './${framework}.js';`];
  const types = [`import type {createComponent} from './${framework}.js';`];
  for (const lines of [js, types]) lines.push(`export {IconMotion} from './${framework}.js';`);
  types.push("export type {Preset} from './icons.js';");
  if (framework === 'react') types.push("export type {MotionIconProps} from './react.js';");
  for (const name of Object.keys(icons)) {
    const component = 'Icon' + toPascalCase(name);
    js.push(
      `import data${component} from './icons/${name}.js';`,
      `export const ${component} = /* @__PURE__ */ createComponent('${component}',data${component});`,
    );
    types.push(`export declare const ${component}: ReturnType<typeof createComponent>;`);
  }
  writeFileSync('dist/' + framework + '-icons.js', js.join('\n') + '\n');
  writeFileSync('dist/' + framework + '-icons.d.ts', types.join('\n') + '\n');
}
