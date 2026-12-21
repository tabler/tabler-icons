/**
 * Package descriptor of `@tabler/icons-preact`: what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

import { generateMotion } from '../../.build/motion/generate.mjs';
let motion;
const componentTemplate = ({ type, name, namePascal, children }) => {
  motion ??= generateMotion('icons-preact');
  const { imports, argument } = motion(name);
  return `\
${imports}import createPreactComponent from '../createPreactComponent';
export default /* @__PURE__ */ createPreactComponent('${type}', '${name}', '${namePascal}', ${JSON.stringify(children)}${argument});`;
};

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-preact',
  layout: 'default',
  componentTemplate,
  pascalCase: true,
  external: ['preact'],
  iconDts: `\
import type { Icon as TablerIcon } from './tabler-icons-preact.js';

declare const Icon: TablerIcon;
export default Icon;
`,
};
