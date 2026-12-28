/**
 * Package descriptor of `@tabler/icons-hono`: what the package recipe
 * (.build/package-recipe.mjs) needs to know about this framework package.
 */

const componentTemplate = ({ type, name, namePascal, children }) => `\
import createHonoComponent from '../createHonoComponent';
export default /* @__PURE__ */ createHonoComponent('${type}', '${name}', '${namePascal}', ${JSON.stringify(children)});`;

/** @type {import('../../.build/package-recipe.mjs').PackageDescriptor} */
export default {
  name: 'icons-hono',
  layout: 'hono',
  componentTemplate,
  external: [/^hono(\/|$)/],
  compactIcons: true,
  iconDts: `\
import type { Icon as TablerIcon } from './tabler-icons-hono.js';

declare const Icon: TablerIcon;
export default Icon;
`,
};
