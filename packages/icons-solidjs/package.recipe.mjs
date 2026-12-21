/**
 * Package descriptor of `@tabler/icons-solidjs`: what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

import { generateMotion } from '../../.build/motion/generate.mjs';
let motion;
const componentTemplate = ({ type, name, namePascal, children }) => {
  motion ??= generateMotion('icons-solidjs');
  const { imports, argument } = motion(name);
  return `\
${imports}import createSolidComponent from '../createSolidComponent';
export default /* @__PURE__ */ createSolidComponent('${type}', '${name}', '${namePascal}', ${JSON.stringify(children)}${argument});`;
};

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-solidjs',
  layout: 'solid',
  componentTemplate,
};
